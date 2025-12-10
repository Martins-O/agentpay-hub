package com.agentpayhub.service;

import com.agentpayhub.config.AgentPayProperties;
import com.agentpayhub.model.PaymentRecord;
import com.agentpayhub.model.PaymentRequirementResponse;
import com.agentpayhub.repository.PaymentRecordRepository;
import java.io.IOException;
import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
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
import org.web3j.protocol.core.DefaultBlockParameterName;
import org.web3j.protocol.core.methods.request.EthFilter;
import org.web3j.protocol.core.methods.response.Log;
import org.web3j.protocol.core.methods.response.TransactionReceipt;
import org.web3j.utils.Numeric;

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
    private final Map<String, Instant> verifiedProofs = new ConcurrentHashMap<>();

    public PaymentVerificationService(
            Web3j web3j,
            AgentPayProperties properties,
            PaymentRecordRepository paymentRepository,
            PaymentRequirementFactory requirementFactory) {
        this.web3j = web3j;
        this.properties = properties;
        this.paymentRepository = paymentRepository;
        this.requirementFactory = requirementFactory;
    }

    public void validateOrThrow(String txHash, String providerAddress, String resourceId) {
        if (!StringUtils.hasText(txHash)) {
            throw paymentRequired(providerAddress, resourceId);
        }
        if (Boolean.TRUE.equals(verifiedProofs.containsKey(txHash))) {
            return;
        }
        boolean valid = verifyOnChain(txHash, providerAddress, resourceId);
        if (!valid) {
            throw paymentRequired(providerAddress, resourceId);
        }
        verifiedProofs.put(txHash, Instant.now());
    }

    private boolean verifyOnChain(String txHash, String providerAddress, String resourceId) {
        try {
            Optional<TransactionReceipt> receiptOpt = web3j.ethGetTransactionReceipt(txHash).send().getTransactionReceipt();
            if (receiptOpt.isEmpty()) {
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
                    return true;
                }
            }
        } catch (IOException e) {
            return false;
        }
        return false;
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
