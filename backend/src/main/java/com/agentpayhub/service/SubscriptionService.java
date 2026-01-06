package com.agentpayhub.service;

import com.agentpayhub.config.AgentPayProperties;
import java.math.BigInteger;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.web3j.abi.EventEncoder;
import org.web3j.abi.FunctionReturnDecoder;
import org.web3j.abi.TypeReference;
import org.web3j.abi.datatypes.Address;
import org.web3j.abi.datatypes.Bool;
import org.web3j.abi.datatypes.Event;
import org.web3j.abi.datatypes.Type;
import org.web3j.abi.datatypes.generated.Uint256;
import org.web3j.abi.datatypes.generated.Uint96;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.methods.response.Log;

@Service
public class SubscriptionService {
    private static final Logger log = LoggerFactory.getLogger(SubscriptionService.class);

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
    private final Map<String, SubscriptionState> subscriptionCache = new ConcurrentHashMap<>();

    public SubscriptionService(Web3j web3j, AgentPayProperties properties) {
        this.web3j = web3j;
        this.properties = properties;
    }

    public void processPlanCreated(Log eventLog) {
        try {
            java.util.List<String> topics = eventLog.getTopics();
            String provider = "0x" + topics.get(1).substring(26);
            BigInteger planId = new BigInteger(topics.get(2).substring(2), 16);
            log.info("Plan created: provider={}, planId={}", provider, planId);
        } catch (Exception e) {
            log.warn("Failed to process PlanCreated: {}", e.getMessage());
        }
    }

    public void processSubscribed(Log eventLog) {
        try {
            java.util.List<String> topics = eventLog.getTopics();
            String provider = "0x" + topics.get(1).substring(26);
            String user = "0x" + topics.get(2).substring(26);

            java.util.List<Type> decoded = FunctionReturnDecoder.decode(
                    eventLog.getData(), SUBSCRIBED_EVENT.getNonIndexedParameters());

            BigInteger planId = ((Uint256) decoded.get(0)).getValue();
            BigInteger expiry = ((Uint256) decoded.get(1)).getValue();
            BigInteger credits = ((Uint256) decoded.get(2)).getValue();

            String key = provider + "-" + user;
            SubscriptionState state = new SubscriptionState();
            state.provider = provider;
            state.user = user;
            state.planId = planId;
            state.expiryTimestamp = expiry.longValue();
            state.remainingCredits = credits.longValue();
            state.active = true;

            subscriptionCache.put(key, state);
            log.info("New subscription: {} -> {} (Plan {})", user, provider, planId);
        } catch (Exception e) {
            log.warn("Failed to process Subscribed: {}", e.getMessage());
        }
    }

    public void processSubscriptionConsumed(Log eventLog) {
        try {
            java.util.List<String> topics = eventLog.getTopics();
            String provider = "0x" + topics.get(1).substring(26);
            String user = "0x" + topics.get(2).substring(26);

            java.util.List<Type> decoded = FunctionReturnDecoder.decode(
                    eventLog.getData(), SUBSCRIPTION_CONSUMED_EVENT.getNonIndexedParameters());

            BigInteger remaining = ((Uint256) decoded.get(0)).getValue();
            BigInteger overagePaid = ((Uint256) decoded.get(1)).getValue();

            String key = provider + "-" + user;
            SubscriptionState state = subscriptionCache.get(key);
            if (state != null) {
                state.remainingCredits = remaining.longValue();
                state.totalUsage++;
                if (overagePaid.compareTo(BigInteger.ZERO) > 0) {
                    state.totalOveragePaid = state.totalOveragePaid.add(overagePaid);
                }
            }
            log.info("Subscription usage: {} -> {} (remaining: {}, overage: {})",
                    user, provider, remaining, overagePaid);
        } catch (Exception e) {
            log.warn("Failed to process SubscriptionConsumed: {}", e.getMessage());
        }
    }

    public SubscriptionState getSubscription(String provider, String user) {
        return subscriptionCache.get(provider + "-" + user);
    }

    public Map<String, SubscriptionState> getUserSubscriptions(String user) {
        Map<String, SubscriptionState> result = new HashMap<>();
        subscriptionCache.forEach((k, v) -> {
            if (v.user.equalsIgnoreCase(user)) {
                result.put(k, v);
            }
        });
        return result;
    }

    public static class SubscriptionState {
        public String provider;
        public String user;
        public BigInteger planId;
        public long expiryTimestamp;
        public long remainingCredits;
        public long totalUsage;
        public BigInteger totalOveragePaid = BigInteger.ZERO;
        public boolean active;
    }
}
