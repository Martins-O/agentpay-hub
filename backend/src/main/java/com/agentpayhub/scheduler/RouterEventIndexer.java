package com.agentpayhub.scheduler;

import com.agentpayhub.config.AgentPayProperties;
import com.agentpayhub.model.PaymentRecord;
import com.agentpayhub.repository.PaymentRecordRepository;
import java.io.IOException;
import java.math.BigInteger;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.web3j.abi.EventEncoder;
import org.web3j.abi.FunctionReturnDecoder;
import org.web3j.abi.TypeReference;
import org.web3j.abi.datatypes.Address;
import org.web3j.abi.datatypes.Event;
import org.web3j.abi.datatypes.Type;
import org.web3j.abi.datatypes.generated.Bytes32;
import org.web3j.abi.datatypes.generated.Uint256;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.DefaultBlockParameterNumber;
import org.web3j.protocol.core.methods.request.EthFilter;
import org.web3j.protocol.core.methods.response.EthBlockNumber;
import org.web3j.protocol.core.methods.response.EthLog;
import org.web3j.protocol.core.methods.response.Log;

@Component
public class RouterEventIndexer {
    private static final Logger log = LoggerFactory.getLogger(RouterEventIndexer.class);
    private static final Event PAYMENT_EXECUTED_EVENT = new Event(
            "PaymentExecuted",
            List.of(
                    TypeReference.create(Address.class, true),
                    TypeReference.create(Address.class, true),
                    TypeReference.create(Bytes32.class, true),
                    TypeReference.create(Uint256.class),
                    TypeReference.create(Address.class),
                    TypeReference.create(Uint256.class),
                    TypeReference.create(Uint256.class)));

    private final Web3j web3j;
    private final AgentPayProperties properties;
    private final PaymentRecordRepository repository;
    private BigInteger lastBlock = BigInteger.ZERO;
    private final AtomicBoolean running = new AtomicBoolean(false);

    public RouterEventIndexer(Web3j web3j, AgentPayProperties properties, PaymentRecordRepository repository) {
        this.web3j = web3j;
        this.properties = properties;
        this.repository = repository;
    }

    @Scheduled(fixedDelayString = "${agentpay.indexerDelay:15000}")
    public void poll() {
        if (!running.compareAndSet(false, true)) {
            return;
        }
        try {
            runInternal();
        } finally {
            running.set(false);
        }
    }

    private void runInternal() {
        try {
            EthBlockNumber blockNumber = web3j.ethBlockNumber().send();
            BigInteger latest = blockNumber.getBlockNumber();
            if (lastBlock.equals(BigInteger.ZERO)) {
                lastBlock = latest.subtract(BigInteger.valueOf(100));
                if (lastBlock.compareTo(BigInteger.ZERO) < 0) {
                    lastBlock = BigInteger.ZERO;
                }
            }
            if (latest.compareTo(lastBlock) <= 0) {
                return;
            }
            BigInteger from = lastBlock.add(BigInteger.ONE);
            EthFilter filter = new EthFilter(
                    new DefaultBlockParameterNumber(from),
                    new DefaultBlockParameterNumber(latest),
                    properties.getRouterAddress());
            filter.addSingleTopic(EventEncoder.encode(PAYMENT_EXECUTED_EVENT));
            EthLog logs = web3j.ethGetLogs(filter).send();
            if (logs.hasError()) {
                log.warn("Failed to fetch router logs: {}", logs.getError().getMessage());
                return;
            }
            for (EthLog.LogResult<?> result : logs.getLogs()) {
                Log eventLog = (Log) result.get();
                persist(eventLog);
            }
            lastBlock = latest;
        } catch (IOException e) {
            log.warn("Indexer error: {}", e.getMessage());
        }
    }

    private void persist(Log logEntry) {
        List<String> topics = logEntry.getTopics();
        if (topics.size() < 4) {
            return;
        }
        List<Type> decoded = FunctionReturnDecoder.decode(logEntry.getData(),
                PAYMENT_EXECUTED_EVENT.getNonIndexedParameters());
        if (decoded.size() < 3) {
            return;
        }
        String provider = "0x" + topics.get(1).substring(26);
        String payer = "0x" + topics.get(2).substring(26);
        String resourceId = topics.get(3);
        BigInteger amount = ((Uint256) decoded.get(0)).getValue();
        Address token = (Address) decoded.get(1);

        PaymentRecord record = repository.findByTxHashIgnoreCase(logEntry.getTransactionHash())
                .orElseGet(PaymentRecord::new);
        record.setProviderAddress(provider);
        record.setPayerAddress(payer);
        record.setResourceId(resourceId);
        record.setAmount(amount);
        record.setTokenAddress(token.toString());
        record.setTxHash(logEntry.getTransactionHash());
        record.setObservedAt(Instant.now());
        repository.save(record);
    }
}
