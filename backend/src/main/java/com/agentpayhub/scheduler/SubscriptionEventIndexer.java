package com.agentpayhub.scheduler;

import com.agentpayhub.config.AgentPayProperties;
import com.agentpayhub.service.SubscriptionService;
import java.io.IOException;
import java.math.BigInteger;
import java.util.concurrent.atomic.AtomicBoolean;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.web3j.abi.EventEncoder;
import org.web3j.abi.TypeReference;
import org.web3j.abi.datatypes.Address;
import org.web3j.abi.datatypes.Event;
import org.web3j.abi.datatypes.generated.Uint256;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.DefaultBlockParameterNumber;
import org.web3j.protocol.core.methods.request.EthFilter;
import org.web3j.protocol.core.methods.response.EthBlockNumber;
import org.web3j.protocol.core.methods.response.EthLog;
import org.web3j.protocol.core.methods.response.Log;

@Component
public class SubscriptionEventIndexer {
    private static final Logger log = LoggerFactory.getLogger(SubscriptionEventIndexer.class);

    private static final Event PLAN_CREATED_EVENT = new Event(
            "PlanCreated",
            java.util.List.of(
                    TypeReference.create(Address.class, true),
                    TypeReference.create(Uint256.class, true),
                    TypeReference.create(Uint256.class),
                    TypeReference.create(Address.class)));

    private static final Event SUBSCRIBED_EVENT = new Event(
            "Subscribed",
            java.util.List.of(
                    TypeReference.create(Address.class, true),
                    TypeReference.create(Address.class, true),
                    TypeReference.create(Uint256.class),
                    TypeReference.create(Uint256.class),
                    TypeReference.create(Uint256.class)));

    private static final Event SUBSCRIPTION_CONSUMED_EVENT = new Event(
            "SubscriptionConsumed",
            java.util.List.of(
                    TypeReference.create(Address.class, true),
                    TypeReference.create(Address.class, true),
                    TypeReference.create(Uint256.class),
                    TypeReference.create(Uint256.class)));

    private final Web3j web3j;
    private final AgentPayProperties properties;
    private final SubscriptionService subscriptionService;
    private BigInteger lastBlock = BigInteger.ZERO;
    private final AtomicBoolean running = new AtomicBoolean(false);

    public SubscriptionEventIndexer(Web3j web3j, AgentPayProperties properties,
            SubscriptionService subscriptionService) {
        this.web3j = web3j;
        this.properties = properties;
        this.subscriptionService = subscriptionService;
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
            // Check if subscription manager is configured
            if (properties.getSubscriptionManagerAddress() == null
                    || properties.getSubscriptionManagerAddress().isEmpty()) {
                return;
            }

            EthBlockNumber blockNumber = web3j.ethBlockNumber().send();
            BigInteger latest = blockNumber.getBlockNumber();
            if (lastBlock.equals(BigInteger.ZERO)) {
                lastBlock = latest.subtract(BigInteger.valueOf(100)); // Start from reasonable default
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
                    properties.getSubscriptionManagerAddress());

            filter.addOptionalTopics(
                    EventEncoder.encode(PLAN_CREATED_EVENT),
                    EventEncoder.encode(SUBSCRIBED_EVENT),
                    EventEncoder.encode(SUBSCRIPTION_CONSUMED_EVENT));

            EthLog logs = web3j.ethGetLogs(filter).send();
            if (logs.hasError()) {
                log.warn("Failed to fetch subscription logs: {}", logs.getError().getMessage());
                return;
            }
            for (EthLog.LogResult<?> result : logs.getLogs()) {
                Log eventLog = (Log) result.get();
                String topic = eventLog.getTopics().get(0);

                if (topic.equals(EventEncoder.encode(PLAN_CREATED_EVENT))) {
                    subscriptionService.processPlanCreated(eventLog);
                } else if (topic.equals(EventEncoder.encode(SUBSCRIBED_EVENT))) {
                    subscriptionService.processSubscribed(eventLog);
                } else if (topic.equals(EventEncoder.encode(SUBSCRIPTION_CONSUMED_EVENT))) {
                    subscriptionService.processSubscriptionConsumed(eventLog);
                }
            }
            lastBlock = latest;
        } catch (IOException e) {
            log.warn("Subscription indexer error: {}", e.getMessage());
        }
    }
}
