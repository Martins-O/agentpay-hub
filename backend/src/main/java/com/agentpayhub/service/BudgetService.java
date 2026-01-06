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
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.methods.response.Log;

/**
 * Service to monitor agent budgets and provide analytics.
 * Tracks budget utilization, sends alerts, and provides portfolio insights.
 */
@Service
public class BudgetService {
    private static final Logger log = LoggerFactory.getLogger(BudgetService.class);

    private static final Event SPEND_RECORDED_EVENT = new Event(
            "SpendRecorded",
            java.util.List.of(
                    TypeReference.create(Address.class, true),
                    TypeReference.create(Uint256.class),
                    TypeReference.create(Address.class),
                    TypeReference.create(Uint256.class)));

    private static final Event BUDGET_WARNING_EVENT = new Event(
            "BudgetWarning",
            java.util.List.of(
                    TypeReference.create(Address.class, true),
                    TypeReference.create(Uint256.class),
                    TypeReference.create(Uint256.class),
                    TypeReference.create(Uint256.class)));

    private static final Event BUDGET_EXCEEDED_EVENT = new Event(
            "BudgetExceeded",
            java.util.List.of(
                    TypeReference.create(Address.class, true),
                    TypeReference.create(Uint256.class),
                    TypeReference.create(Uint256.class)));

    private final Web3j web3j;
    private final AgentPayProperties properties;

    // In-memory cache of budget utilization (agent -> utilization %)
    private final Map<String, BudgetUtilization> budgetCache = new ConcurrentHashMap<>();

    public BudgetService(Web3j web3j, AgentPayProperties properties) {
        this.web3j = web3j;
        this.properties = properties;
    }

    /**
     * Process a SpendRecorded event from the budget manager contract
     */
    public void processSpendRecorded(Log eventLog) {
        try {
            java.util.List<String> topics = eventLog.getTopics();
            if (topics.size() < 2) {
                return;
            }

            String agent = "0x" + topics.get(1).substring(26);
            java.util.List<Type> decoded = FunctionReturnDecoder.decode(
                    eventLog.getData(), SPEND_RECORDED_EVENT.getNonIndexedParameters());

            if (decoded.size() < 3) {
                return;
            }

            BigInteger amount = ((Uint256) decoded.get(0)).getValue();
            Address token = (Address) decoded.get(1);
            BigInteger remaining = ((Uint256) decoded.get(2)).getValue();

            log.debug("Agent {} spent {} of token {}, remaining budget: {}",
                    agent, amount, token.toString(), remaining);

            // Update cache
            BudgetUtilization util = budgetCache.computeIfAbsent(agent, k -> new BudgetUtilization());
            util.lastSpend = amount;
            util.remainingBudget = remaining;
            util.tokenAddress = token.toString();

        } catch (Exception e) {
            log.warn("Failed to process SpendRecorded event: {}", e.getMessage());
        }
    }

    /**
     * Process a BudgetWarning event (80%+ utilization)
     */
    public void processBudgetWarning(Log eventLog) {
        try {
            java.util.List<String> topics = eventLog.getTopics();
            if (topics.size() < 2) {
                return;
            }

            String agent = "0x" + topics.get(1).substring(26);
            java.util.List<Type> decoded = FunctionReturnDecoder.decode(
                    eventLog.getData(), BUDGET_WARNING_EVENT.getNonIndexedParameters());

            if (decoded.size() < 3) {
                return;
            }

            BigInteger spent = ((Uint256) decoded.get(0)).getValue();
            BigInteger limit = ((Uint256) decoded.get(1)).getValue();
            BigInteger percentUsed = ((Uint256) decoded.get(2)).getValue();

            log.warn("Budget warning for agent {}: {}% used ({}/{})",
                    agent, percentUsed, spent, limit);

            // Update cache
            BudgetUtilization util = budgetCache.computeIfAbsent(agent, k -> new BudgetUtilization());
            util.percentUsed = percentUsed.intValue();
            util.spent = spent;
            util.limit = limit;
            util.warningTriggered = true;

            // TODO: Send alert notification (email, webhook, etc.)

        } catch (Exception e) {
            log.warn("Failed to process BudgetWarning event: {}", e.getMessage());
        }
    }

    /**
     * Process a BudgetExceeded event
     */
    public void processBudgetExceeded(Log eventLog) {
        try {
            java.util.List<String> topics = eventLog.getTopics();
            if (topics.size() < 2) {
                return;
            }

            String agent = "0x" + topics.get(1).substring(26);
            java.util.List<Type> decoded = FunctionReturnDecoder.decode(
                    eventLog.getData(), BUDGET_EXCEEDED_EVENT.getNonIndexedParameters());

            if (decoded.size() < 2) {
                return;
            }

            BigInteger spent = ((Uint256) decoded.get(0)).getValue();
            BigInteger limit = ((Uint256) decoded.get(1)).getValue();

            log.error("Budget exceeded for agent {}: spent {} vs limit {}",
                    agent, spent, limit);

            // Update cache
            BudgetUtilization util = budgetCache.computeIfAbsent(agent, k -> new BudgetUtilization());
            util.spent = spent;
            util.limit = limit;
            util.exceeded = true;

            // TODO: Send critical alert notification

        } catch (Exception e) {
            log.warn("Failed to process BudgetExceeded event: {}", e.getMessage());
        }
    }

    /**
     * Get current budget utilization for an agent
     */
    public BudgetUtilization getBudgetUtilization(String agentAddress) {
        return budgetCache.getOrDefault(agentAddress.toLowerCase(), new BudgetUtilization());
    }

    /**
     * Get all agents with budget warnings
     */
    public Map<String, BudgetUtilization> getAgentsWithWarnings() {
        Map<String, BudgetUtilization> warnings = new HashMap<>();
        budgetCache.forEach((agent, util) -> {
            if (util.warningTriggered || util.exceeded) {
                warnings.put(agent, util);
            }
        });
        return warnings;
    }

    /**
     * Clear budget cache for an agent (e.g., after budget reset)
     */
    public void clearAgentCache(String agentAddress) {
        budgetCache.remove(agentAddress.toLowerCase());
    }

    /**
     * Budget utilization data structure
     */
    public static class BudgetUtilization {
        public BigInteger spent = BigInteger.ZERO;
        public BigInteger limit = BigInteger.ZERO;
        public BigInteger remainingBudget = BigInteger.ZERO;
        public BigInteger lastSpend = BigInteger.ZERO;
        public String tokenAddress = "";
        public int percentUsed = 0;
        public boolean warningTriggered = false;
        public boolean exceeded = false;

        public double getUtilizationPercent() {
            if (limit.equals(BigInteger.ZERO)) {
                return 0.0;
            }
            return spent.multiply(BigInteger.valueOf(100))
                    .divide(limit)
                    .doubleValue();
        }
    }
}
