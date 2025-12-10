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
import java.util.Locale;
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
import org.web3j.protocol.core.methods.response.Transaction;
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
    private static final String PAY_FOR_RESOURCE_SELECTOR = "0x2a808247";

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
            MeterRegistry registry) {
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
                "web3-verification",
                CircuitBreakerConfig.custom()
                        .failureRateThreshold(50)
                        .slidingWindowSize(10)
                        .waitDurationInOpenState(Duration.ofSeconds(5))
                        .build());
        this.verificationTimer = registry.timer("agentpay.payment.verification.latency");
        this.verificationSuccess = registry.counter("agentpay.payment.verification.success");
        this.verificationFailure = registry.counter("agentpay.payment.verification.failure");
    }

    public void validateOrThrow(PaymentValidationContext context) {
        if (!StringUtils.hasText(context.txHash())) {
            throw validationException(ErrorCode.INVALID_PROOF, "missing tx hash");
        }
        if (Boolean.TRUE.equals(paymentProofCache.getIfPresent(context.txHash()))) {
            verificationSuccess.increment();
            return;
        }

        CompletableFuture<Boolean> result = CompletableFuture.supplyAsync(() -> verify(context), verificationExecutor);
        if (!result.join()) {
            throw validationException(ErrorCode.INVALID_PROOF, "unknown proof");
        }
        paymentProofCache.put(context.txHash(), Boolean.TRUE);
        verificationSuccess.increment();
    }

    private boolean verify(PaymentValidationContext context) {
        Timer.Sample sample = Timer.start();
        try {
            Optional<PaymentRecord> existingRecord = paymentRepository.findByTxHashIgnoreCase(context.txHash());
            if (existingRecord.isPresent()) {
                PaymentRecord record = existingRecord.get();
                if (!record.getProviderAddress().equalsIgnoreCase(context.providerAddress())
                        || !record.getResourceId().equalsIgnoreCase(context.resourceId())) {
                    throw validationException(ErrorCode.REPLAY_DETECTED, "tx hash already used for another resource");
                }
                return true;
            }

            TransactionReceipt receipt = fetchReceipt(context.txHash());
            Transaction tx = fetchTransaction(context.txHash());
            if (tx.getTo() == null || !tx.getTo().equalsIgnoreCase(properties.getRouterAddress())) {
                throw validationException(ErrorCode.WRONG_TARGET, "transaction not sent to router");
            }
            String input = tx.getInput();
            if (input == null || !input.toLowerCase(Locale.ROOT).startsWith(PAY_FOR_RESOURCE_SELECTOR)) {
                throw validationException(ErrorCode.INVALID_FUNCTION, "unexpected function call");
            }
            ensureConfirmations(receipt);

            Log matchedLog = null;
            for (Log log : receipt.getLogs()) {
                if (!log.getAddress().equalsIgnoreCase(properties.getRouterAddress())) {
                    continue;
                }
                if (!log.getTopics().isEmpty() && log.getTopics().get(0).equals(EventEncoder.encode(PAYMENT_EXECUTED_EVENT))) {
                    matchedLog = log;
                    break;
                }
            }
            if (matchedLog == null) {
                throw validationException(ErrorCode.INVALID_PROOF, "no payment event found");
            }
            validateLog(context, matchedLog);
            return true;
        } catch (PaymentValidationException e) {
            verificationFailure.increment();
            throw e;
        } catch (Exception e) {
            verificationFailure.increment();
            throw validationException(ErrorCode.UNKNOWN_TX, e.getMessage());
        } finally {
            sample.stop(verificationTimer);
        }
    }

    private void ensureConfirmations(TransactionReceipt receipt) throws IOException {
        int required = properties.getSecurity().getMinConfirmations();
        if (required <= 1) {
            return;
        }
        BigInteger receiptBlock = receipt.getBlockNumber();
        BigInteger latest = web3j.ethBlockNumber().send().getBlockNumber();
        BigInteger diff = latest.subtract(receiptBlock == null ? BigInteger.ZERO : receiptBlock);
        if (diff.compareTo(BigInteger.valueOf(required - 1L)) < 0) {
            throw validationException(ErrorCode.UNCONFIRMED_TX, "transaction not sufficiently confirmed");
        }
    }

    private void validateLog(PaymentValidationContext context, Log log) {
        if (log.getTopics().size() < 4) {
            throw validationException(ErrorCode.INVALID_PROOF, "malformed event");
        }
        String provider = "0x" + log.getTopics().get(1).substring(26);
        String payer = "0x" + log.getTopics().get(2).substring(26);
        String resource = log.getTopics().get(3);
        if (!provider.equalsIgnoreCase(context.providerAddress())) {
            throw validationException(ErrorCode.WRONG_PROVIDER, "provider mismatch");
        }
        if (!resource.equalsIgnoreCase(context.resourceId())) {
            throw validationException(ErrorCode.WRONG_RESOURCE, "resource mismatch");
        }
        if (StringUtils.hasText(context.expectedPayer()) && !payer.equalsIgnoreCase(context.expectedPayer())) {
            throw validationException(ErrorCode.WRONG_PAYER, "payer mismatch");
        }

        java.util.List<Type> decoded = FunctionReturnDecoder.decode(log.getData(), PAYMENT_EXECUTED_EVENT.getNonIndexedParameters());
        if (decoded.size() < 3) {
            throw validationException(ErrorCode.INVALID_PROOF, "unable to decode event");
        }
        Uint256 amount = (Uint256) decoded.get(0);
        Address token = (Address) decoded.get(1);
        if (!token.toString().equalsIgnoreCase(context.expectedToken())) {
            throw validationException(ErrorCode.WRONG_TOKEN, "token mismatch");
        }
        if (amount.getValue().compareTo(context.minimumAmount()) < 0) {
            throw validationException(ErrorCode.INSUFFICIENT_AMOUNT, "amount too low");
        }
        persistPayment(provider, payer, resource, amount.getValue(), token.toString(), context.txHash());
    }

    private TransactionReceipt fetchReceipt(String txHash) throws IOException {
        Optional<TransactionReceipt> receiptOpt = executeWeb3Call(() -> web3j.ethGetTransactionReceipt(txHash).send().getTransactionReceipt());
        return receiptOpt.orElseThrow(() -> validationException(ErrorCode.UNKNOWN_TX, "receipt missing"));
    }

    private Transaction fetchTransaction(String txHash) throws IOException {
        Optional<Transaction> transactionOpt = executeWeb3Call(() -> web3j.ethGetTransactionByHash(txHash).send().getTransaction());
        return transactionOpt.orElseThrow(() -> validationException(ErrorCode.UNKNOWN_TX, "transaction missing"));
    }

    private <T> T executeWeb3Call(CheckedSupplier<T> supplier) throws IOException {
        java.util.function.Supplier<T> wrapped = () -> {
            try {
                return supplier.get();
            } catch (RuntimeException e) {
                throw e;
            } catch (Exception e) {
                throw new RuntimeException(e);
            }
        };
        java.util.function.Supplier<T> retried = Retry.decorateSupplier(rpcRetry, wrapped);
        java.util.function.Supplier<T> guarded = CircuitBreaker.decorateSupplier(circuitBreaker, retried);
        try {
            return guarded.get();
        } catch (RuntimeException e) {
            if (e.getCause() instanceof IOException io) {
                throw io;
            }
            throw e;
        }
    }

    @FunctionalInterface
    interface CheckedSupplier<T> {
        T get() throws Exception;
    }

    private void persistPayment(
            String providerAddress, String payer, String resourceId, BigInteger amount, String token, String txHash) {
        PaymentRecord record = paymentRepository.findByTxHashIgnoreCase(txHash).orElseGet(PaymentRecord::new);
        record.setProviderAddress(providerAddress);
        record.setPayerAddress(payer);
        record.setResourceId(resourceId);
        record.setAmount(amount);
        record.setTokenAddress(token);
        record.setTxHash(txHash);
        paymentRepository.save(record);
    }

    private PaymentValidationException validationException(ErrorCode code, String message) {
        return new PaymentValidationException(code, message);
    }

    public PaymentRequirementResponse buildErrorResponse(
            PaymentValidationException exception, String providerAddress, String resourceId, String tokenAddress, BigInteger amount) {
        PaymentRequirementResponse requirement = requirementFactory.buildRequirement(providerAddress, resourceId, amount, tokenAddress);
        requirement.setErrorCode(exception.getCode().name());
        requirement.setMessage(exception.getMessage());
        return requirement;
    }

    public enum ErrorCode {
        INVALID_PROOF,
        UNKNOWN_TX,
        WRONG_PROVIDER,
        WRONG_RESOURCE,
        WRONG_PAYER,
        WRONG_TOKEN,
        INSUFFICIENT_AMOUNT,
        WRONG_TARGET,
        INVALID_FUNCTION,
        UNCONFIRMED_TX,
        REPLAY_DETECTED
    }

    public record PaymentValidationContext(
            String txHash,
            String providerAddress,
            String resourceId,
            String expectedToken,
            BigInteger minimumAmount,
            String expectedPayer) {}

    public static class PaymentValidationException extends RuntimeException {
        private final ErrorCode code;

        public PaymentValidationException(ErrorCode code, String message) {
            super(message);
            this.code = code;
        }

        public ErrorCode getCode() {
            return code;
        }
    }
}
