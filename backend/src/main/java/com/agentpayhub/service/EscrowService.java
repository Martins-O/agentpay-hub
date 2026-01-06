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
import org.web3j.abi.datatypes.Event;
import org.web3j.abi.datatypes.Type;
import org.web3j.abi.datatypes.generated.Uint256;
import org.web3j.abi.datatypes.generated.Uint8;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.methods.response.Log;

/**
 * Service to monitor escrow settlements and provide analytics
 */
@Service
public class EscrowService {
    private static final Logger log = LoggerFactory.getLogger(EscrowService.class);

    private static final Event ESCROW_CREATED_EVENT = new Event(
            "EscrowCreated",
            java.util.List.of(
                    TypeReference.create(Uint256.class, true),
                    TypeReference.create(Address.class, true),
                    TypeReference.create(Address.class, true),
                    TypeReference.create(Uint256.class),
                    TypeReference.create(Address.class),
                    TypeReference.create(Uint256.class)));

    private static final Event ESCROW_RELEASED_EVENT = new Event(
            "EscrowReleased",
            java.util.List.of(
                    TypeReference.create(Uint256.class, true),
                    TypeReference.create(Address.class, true),
                    TypeReference.create(Uint256.class)));

    private static final Event ESCROW_REFUNDED_EVENT = new Event(
            "EscrowRefunded",
            java.util.List.of(
                    TypeReference.create(Uint256.class, true),
                    TypeReference.create(Address.class, true),
                    TypeReference.create(Uint256.class)));

    private static final Event ESCROW_DISPUTED_EVENT = new Event(
            "EscrowDisputed",
            java.util.List.of(
                    TypeReference.create(Uint256.class, true),
                    TypeReference.create(Address.class, true)));

    private final Web3j web3j;
    private final AgentPayProperties properties;

    // In-memory cache of escrow states
    private final Map<BigInteger, EscrowState> escrowCache = new ConcurrentHashMap<>();

    public EscrowService(Web3j web3j, AgentPayProperties properties) {
        this.web3j = web3j;
        this.properties = properties;
    }

    /**
     * Process EscrowCreated event
     */
    public void processEscrowCreated(Log eventLog) {
        try {
            java.util.List<String> topics = eventLog.getTopics();
            if (topics.size() < 4) {
                return;
            }

            BigInteger escrowId = new BigInteger(topics.get(1).substring(2), 16);
            String agent = "0x" + topics.get(2).substring(26);
            String provider = "0x" + topics.get(3).substring(26);

            java.util.List<Type> decoded = FunctionReturnDecoder.decode(
                    eventLog.getData(), ESCROW_CREATED_EVENT.getNonIndexedParameters());

            if (decoded.size() < 3) {
                return;
            }

            BigInteger amount = ((Uint256) decoded.get(0)).getValue();
            Address token = (Address) decoded.get(1);
            BigInteger expiryTimestamp = ((Uint256) decoded.get(2)).getValue();

            log.info("Escrow created: ID={}, agent={}, provider={}, amount={}",
                    escrowId, agent, provider, amount);

            EscrowState state = new EscrowState();
            state.escrowId = escrowId;
            state.agent = agent;
            state.provider = provider;
            state.amount = amount;
            state.tokenAddress = token.toString();
            state.expiryTimestamp = expiryTimestamp;
            state.status = EscrowStatus.PENDING;
            state.createdAt = System.currentTimeMillis();

            escrowCache.put(escrowId, state);

        } catch (Exception e) {
            log.warn("Failed to process EscrowCreated event: {}", e.getMessage());
        }
    }

    /**
     * Process EscrowReleased event
     */
    public void processEscrowReleased(Log eventLog) {
        try {
            java.util.List<String> topics = eventLog.getTopics();
            if (topics.size() < 3) {
                return;
            }

            BigInteger escrowId = new BigInteger(topics.get(1).substring(2), 16);
            String provider = "0x" + topics.get(2).substring(26);

            java.util.List<Type> decoded = FunctionReturnDecoder.decode(
                    eventLog.getData(), ESCROW_RELEASED_EVENT.getNonIndexedParameters());

            if (decoded.size() < 1) {
                return;
            }

            BigInteger amount = ((Uint256) decoded.get(0)).getValue();

            log.info("Escrow released: ID={}, provider={}, amount={}", escrowId, provider, amount);

            EscrowState state = escrowCache.get(escrowId);
            if (state != null) {
                state.status = EscrowStatus.COMPLETED;
                state.completedAt = System.currentTimeMillis();
            }

        } catch (Exception e) {
            log.warn("Failed to process EscrowReleased event: {}", e.getMessage());
        }
    }

    /**
     * Process EscrowRefunded event
     */
    public void processEscrowRefunded(Log eventLog) {
        try {
            java.util.List<String> topics = eventLog.getTopics();
            if (topics.size() < 3) {
                return;
            }

            BigInteger escrowId = new BigInteger(topics.get(1).substring(2), 16);
            String agent = "0x" + topics.get(2).substring(26);

            log.info("Escrow refunded: ID={}, agent={}", escrowId, agent);

            EscrowState state = escrowCache.get(escrowId);
            if (state != null) {
                state.status = EscrowStatus.REFUNDED;
                state.completedAt = System.currentTimeMillis();
            }

        } catch (Exception e) {
            log.warn("Failed to process EscrowRefunded event: {}", e.getMessage());
        }
    }

    /**
     * Process EscrowDisputed event
     */
    public void processEscrowDisputed(Log eventLog) {
        try {
            java.util.List<String> topics = eventLog.getTopics();
            if (topics.size() < 3) {
                return;
            }

            BigInteger escrowId = new BigInteger(topics.get(1).substring(2), 16);
            String initiator = "0x" + topics.get(2).substring(26);

            log.warn("Escrow disputed: ID={}, initiator={}", escrowId, initiator);

            EscrowState state = escrowCache.get(escrowId);
            if (state != null) {
                state.status = EscrowStatus.DISPUTED;
                state.disputedAt = System.currentTimeMillis();
            }

            // TODO: Send dispute notification to arbiter

        } catch (Exception e) {
            log.warn("Failed to process EscrowDisputed event: {}", e.getMessage());
        }
    }

    /**
     * Get escrow state by ID
     */
    public EscrowState getEscrowState(BigInteger escrowId) {
        return escrowCache.get(escrowId);
    }

    /**
     * Get all escrows for an agent
     */
    public Map<BigInteger, EscrowState> getAgentEscrows(String agentAddress) {
        Map<BigInteger, EscrowState> result = new HashMap<>();
        escrowCache.forEach((id, state) -> {
            if (state.agent.equalsIgnoreCase(agentAddress)) {
                result.put(id, state);
            }
        });
        return result;
    }

    /**
     * Get all escrows for a provider
     */
    public Map<BigInteger, EscrowState> getProviderEscrows(String providerAddress) {
        Map<BigInteger, EscrowState> result = new HashMap<>();
        escrowCache.forEach((id, state) -> {
            if (state.provider.equalsIgnoreCase(providerAddress)) {
                result.put(id, state);
            }
        });
        return result;
    }

    /**
     * Get all disputed escrows
     */
    public Map<BigInteger, EscrowState> getDisputedEscrows() {
        Map<BigInteger, EscrowState> result = new HashMap<>();
        escrowCache.forEach((id, state) -> {
            if (state.status == EscrowStatus.DISPUTED) {
                result.put(id, state);
            }
        });
        return result;
    }

    /**
     * Escrow status enum
     */
    public enum EscrowStatus {
        PENDING,
        COMPLETED,
        DISPUTED,
        REFUNDED,
        EXPIRED
    }

    /**
     * Escrow state data structure
     */
    public static class EscrowState {
        public BigInteger escrowId;
        public String agent;
        public String provider;
        public BigInteger amount;
        public String tokenAddress;
        public BigInteger expiryTimestamp;
        public EscrowStatus status;
        public long createdAt;
        public long completedAt;
        public long disputedAt;

        public boolean isExpired() {
            if (expiryTimestamp == null) {
                return false;
            }
            long currentTime = System.currentTimeMillis() / 1000;
            return currentTime >= expiryTimestamp.longValue();
        }
    }
}
