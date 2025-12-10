package com.agentpayhub.service;

import com.agentpayhub.config.AgentPayProperties;
import com.agentpayhub.model.PaymentRecord;
import com.agentpayhub.model.PaymentRequirementResponse;
import com.agentpayhub.repository.PaymentRecordRepository;
import com.github.benmanes.caffeine.cache.Cache;
import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import io.github.resilience4j.circuitbreaker.CircuitBreakerConfig;
import io.github.resilience4j.retry.Retry;
import io.github.resilience4j.retry.RetryConfig;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import java.io.IOException;
import java.math.BigInteger;
import java.time.Duration;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.web3j.abi.EventEncoder;
import org.web3j.abi.FunctionReturnDecoder;
import org.web3j.abi.TypeReference;
import org.web3j.abi.datatypes.Address;
import org.web3j.abi.datatypes.Event;
import org.web3j.abi.datatypes.Type;
import org.web3j.abi.datatypes.generated.Bytes32;
import org.web3j.abi.datatypes.generated.Uint256;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.methods.response.Log;
import org.web3j.protocol.core.methods.response.TransactionReceipt;

@Service
public class PaymentVerificationService {

    private static final Event PAYMENT_EXECUTED_EVENT = new Event(
            "PaymentExecuted",
            java.util.List.of(
                    TypeReference.create(Address.class, true),
                    TypeReference.create(Address.class, true),
                    TypeReference.create(Bytes32.class, true),
                    TypeReference.create(Uint256.class),
                    TypeReference.create(Address.class),
                    TypeReference.create(Uint256.class),
                    TypeReference.create(Uint256.class)));

    private final Web3j web3j;
    private final AgentPayProperties properties;
    private final PaymentRecordRepository paymentRepository;
    private final PaymentRequirementFactory requirementFactory;
    private final Cache<String, Boolean> paymentProofCache;
    private final Executor verificationExecutor;
    private final Retry rpcRetry;
    private final CircuitBreaker circuitBreaker;
    private final Timer verificationTimer;
    private final Counter verificationSuccess;
    private final Counter verificationFailure;

    public PaymentVerificationService(
            Web3j web3j,
            AgentPayProperties properties,
            PaymentRecordRepository paymentRepository,
            PaymentRequirementFactory requirementFactory,
            Cache<String, Boolean> paymentProofCache,
            Executor verificationExecutor,
            MeterRegistry meterRegistry) {
        this.web3j = web3j;
        this.properties = properties;
        this.paymentRepository = paymentRepository;
        this.requirementFactory = requirementFactory;
        this.paymentProofCache = paymentProofCache;
        this.verificationExecutor = verificationExecutor;
        this.rpcRetry = Retry.of(
                "web3-retry",
                RetryConfig.custom()
                        .maxAttempts(properties.getRpcRetry().getMaxAttempts())
                        .waitDuration(Duration.ofMillis(properties.getRpcRetry().getBackoffMs()))
                        .retryExceptions(IOException.class)
                        .build());
        this.circuitBreaker = CircuitBreaker.of(
                "web3-receipt",
                CircuitBreakerConfig.custom()
                        .failureRateThreshold(50)
                        .slidingWindowSize(10)
                        .waitDurationInOpenState(Duration.ofSeconds(5))
                        .build());
        this.verificationTimer = meterRegistry.timer("agentpay.payment.verification.latency");
        this.verificationSuccess = meterRegistry.counter("agentpay.payment.verification.success");
        this.verificationFailure = meterRegistry.counter("agentpay.payment.verification.failure");
    }

    public void validateOrThrow(String txHash, String providerAddress, String resourceId) {
        if (!StringUtils.hasText(txHash)) {
            throw paymentRequired(providerAddress, resourceId);
        }
        if (Boolean.TRUE.equals(paymentProofCache.getIfPresent(txHash))) {
            verificationSuccess.increment();
            return;
        }
        CompletableFuture<Boolean> future =
                CompletableFuture.supplyAsync(() -> verifyOnChain(txHash, providerAddress, resourceId), verificationExecutor);
        boolean valid = future.join();
        if (!valid) {
            throw paymentRequired(providerAddress, resourceId);
        }
        paymentProofCache.put(txHash, Boolean.TRUE);
        verificationSuccess.increment();
    }

    private boolean verifyOnChain(String txHash, String providerAddress, String resourceId) {
        Timer.Sample sample = Timer.start();
        boolean result = false;
        try {
            Optional<TransactionReceipt> receiptOpt = decorateSupplier(() -> safeFetch(txHash)).get();
            if (receiptOpt.isEmpty()) {
                verificationFailure.increment();
                return false;
            }
            TransactionReceipt receipt = receiptOpt.get();
            for (Log log : receipt.getLogs()) {
                if (!log.getAddress().equalsIgnoreCase(properties.getRouterAddress())) {
                    continue;
                }
                if (!log.getTopics().isEmpty() && log.getTopics().get(0).equals(EventEncoder.encode(PAYMENT_EXECUTED_EVENT))) {
                    if (log.getTopics().size() < 4) {
                        continue;
                    }
                    String providerTopic = "0x" + log.getTopics().get(1).substring(26);
                    String resourceTopic = log.getTopics().get(3);
                    if (!providerTopic.equalsIgnoreCase(providerAddress)) {
                        continue;
                    }
                    if (!resourceTopic.equalsIgnoreCase(resourceId)) {
                        continue;
                    }
                    java.util.List<Type> decoded = FunctionReturnDecoder.decode(log.getData(), PAYMENT_EXECUTED_EVENT.getNonIndexedParameters());
                    if (decoded.size() < 3) {
                        continue;
                    }
                    Uint256 amount = (Uint256) decoded.get(0);
                    Address token = (Address) decoded.get(1);
                    persistPayment(providerAddress, log.getTopics().get(2), resourceId, amount.getValue(), token.toString(), txHash);
                    result = true;
                    break;
                }
            }
            if (!result) {
                verificationFailure.increment();
            }
            return result;
        } catch (Exception e) {
            verificationFailure.increment();
            return false;
        } finally {
            sample.stop(verificationTimer);
        }
    }

    private Optional<TransactionReceipt> fetchReceipt(String txHash) throws IOException {
        return web3j.ethGetTransactionReceipt(txHash).send().getTransactionReceipt();
    }

    private Optional<TransactionReceipt> safeFetch(String txHash) {
        try {
            return fetchReceipt(txHash);
        } catch (IOException e) {
            throw new RuntimeException(e);
        }
    }

    private java.util.function.Supplier<Optional<TransactionReceipt>> decorateSupplier(
            java.util.function.Supplier<Optional<TransactionReceipt>> supplier) {
        java.util.function.Supplier<Optional<TransactionReceipt>> retrySupplier = Retry.decorateSupplier(rpcRetry, supplier);
        return CircuitBreaker.decorateSupplier(circuitBreaker, retrySupplier);
    }

    private void persistPayment(
            String providerAddress, String payerTopic, String resourceId, BigInteger amount, String token, String txHash) {
        PaymentRecord record = paymentRepository
                .findByTxHashIgnoreCase(txHash)
                .orElseGet(PaymentRecord::new);
        record.setProviderAddress(providerAddress);
        record.setPayerAddress("0x" + payerTopic.substring(26));
        record.setResourceId(resourceId);
        record.setAmount(amount);
        record.setTokenAddress(token);
        record.setTxHash(txHash);
        paymentRepository.save(record);
    }

    private PaymentRequiredException paymentRequired(String providerAddress, String resourceId) {
        PaymentRequirementResponse requirement = requirementFactory.buildRequirement(
                providerAddress,
                resourceId,
                BigInteger.valueOf(1_000_000_000_000_000L)); // demo price 0.001 token units
        return new PaymentRequiredException(requirement);
    }

    public static class PaymentRequiredException extends RuntimeException {
        private final PaymentRequirementResponse requirement;

        public PaymentRequiredException(PaymentRequirementResponse requirement) {
            super("x402 payment required");
            this.requirement = requirement;
        }

        public PaymentRequirementResponse getRequirement() {
            return requirement;
        }
    }
}
