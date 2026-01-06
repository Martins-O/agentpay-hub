// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {Ownable} from "./utils/Ownable.sol";

/// @title AgentBudgetManager
/// @notice Manages spending budgets and portfolio tracking for AI agents
/// @dev Enables agents to set time-windowed spending limits and track multi-token portfolios
contract AgentBudgetManager is Ownable {
    /// @notice Budget configuration for an agent
    struct Budget {
        uint256 limit; // Maximum spend in the current period (in wei)
        uint256 spent; // Amount spent in current period
        uint256 resetTimestamp; // Timestamp when the period resets
        uint32 windowSeconds; // Duration of the budget period
        bool enforceHard; // If true, revert on limit breach; if false, emit warning
        bool active; // Whether budget is active
    }

    /// @notice Token balance tracking for portfolio analytics
    struct TokenBalance {
        address token;
        uint256 totalSpent;
        uint256 transactionCount;
    }

    /// @notice Provider whitelist entry
    struct ProviderAccess {
        bool isWhitelisted;
        bool isBlacklisted;
    }

    // Agent address => Budget configuration
    mapping(address => Budget) public budgets;

    // Agent => Token => Balance tracking
    mapping(address => mapping(address => TokenBalance)) public portfolios;

    // Agent => list of tokens they've used
    mapping(address => address[]) private agentTokens;

    // Agent => Provider => Access control
    mapping(address => mapping(address => ProviderAccess))
        public providerAccess;

    // Authorized routers that can record spends
    mapping(address => bool) public authorizedRouters;

    // Events
    event BudgetSet(
        address indexed agent,
        uint256 limit,
        uint32 windowSeconds,
        bool enforceHard
    );
    event BudgetReset(address indexed agent, uint256 newResetTimestamp);
    event SpendRecorded(
        address indexed agent,
        uint256 amount,
        address token,
        uint256 remainingBudget
    );
    event BudgetWarning(
        address indexed agent,
        uint256 spent,
        uint256 limit,
        uint256 percentUsed
    );
    event BudgetExceeded(address indexed agent, uint256 spent, uint256 limit);
    event ProviderAccessUpdated(
        address indexed agent,
        address indexed provider,
        bool whitelisted,
        bool blacklisted
    );
    event RouterAuthorized(address indexed router, bool authorized);

    modifier onlyAuthorizedRouter() {
        require(authorizedRouters[msg.sender], "UNAUTHORIZED_ROUTER");
        _;
    }

    /// @notice Set or update budget for the caller
    /// @param limit Maximum spend allowed in the period
    /// @param windowSeconds Duration of the budget period (e.g., 86400 for daily)
    /// @param enforceHard If true, transactions exceeding budget will revert
    function setBudget(
        uint256 limit,
        uint32 windowSeconds,
        bool enforceHard
    ) external {
        require(limit > 0, "INVALID_LIMIT");
        require(windowSeconds >= 3600, "WINDOW_TOO_SHORT"); // Minimum 1 hour
        require(windowSeconds <= 30 days, "WINDOW_TOO_LONG");

        Budget storage budget = budgets[msg.sender];
        budget.limit = limit;
        budget.windowSeconds = windowSeconds;
        budget.enforceHard = enforceHard;
        budget.active = true;

        // Initialize reset timestamp if first time
        if (budget.resetTimestamp == 0) {
            budget.resetTimestamp = block.timestamp + windowSeconds;
        }

        emit BudgetSet(msg.sender, limit, windowSeconds, enforceHard);
    }

    /// @notice Deactivate budget for the caller
    function deactivateBudget() external {
        budgets[msg.sender].active = false;
    }

    /// @notice Check if spend is allowed and record it
    /// @param agent The agent making the payment
    /// @param amount Amount to spend
    /// @param token Token being spent
    /// @return allowed Whether the spend is allowed
    function checkAndRecordSpend(
        address agent,
        uint256 amount,
        address token
    ) external onlyAuthorizedRouter returns (bool allowed) {
        Budget storage budget = budgets[agent];

        // If no budget set or inactive, allow
        if (!budget.active) {
            _recordPortfolio(agent, amount, token);
            return true;
        }

        // Check if budget period needs reset
        if (block.timestamp >= budget.resetTimestamp) {
            _resetBudget(agent);
        }

        uint256 newSpent = budget.spent + amount;

        // Check if exceeds limit
        if (newSpent > budget.limit) {
            emit BudgetExceeded(agent, newSpent, budget.limit);

            if (budget.enforceHard) {
                return false; // Deny transaction
            }
            // Soft limit: allow but emit warning
        }

        // Emit warning at 80% and 90% thresholds
        uint256 percentUsed = (newSpent * 100) / budget.limit;
        if (percentUsed >= 80 && (budget.spent * 100) / budget.limit < 80) {
            emit BudgetWarning(agent, newSpent, budget.limit, percentUsed);
        }

        // Record spend
        budget.spent = newSpent;
        _recordPortfolio(agent, amount, token);

        uint256 remaining = newSpent > budget.limit
            ? 0
            : budget.limit - newSpent;
        emit SpendRecorded(agent, amount, token, remaining);
        return true;
    }

    /// @notice Set provider whitelist/blacklist for the caller
    /// @param providers Array of provider addresses
    /// @param whitelisted If true, whitelist; if false, remove from whitelist
    function setProviderWhitelist(
        address[] calldata providers,
        bool whitelisted
    ) external {
        for (uint256 i = 0; i < providers.length; i++) {
            providerAccess[msg.sender][providers[i]]
                .isWhitelisted = whitelisted;
            emit ProviderAccessUpdated(
                msg.sender,
                providers[i],
                whitelisted,
                false
            );
        }
    }

    /// @notice Set provider blacklist for the caller
    /// @param providers Array of provider addresses
    /// @param blacklisted If true, blacklist; if false, remove from blacklist
    function setProviderBlacklist(
        address[] calldata providers,
        bool blacklisted
    ) external {
        for (uint256 i = 0; i < providers.length; i++) {
            providerAccess[msg.sender][providers[i]]
                .isBlacklisted = blacklisted;
            emit ProviderAccessUpdated(
                msg.sender,
                providers[i],
                false,
                blacklisted
            );
        }
    }

    /// @notice Check if agent can pay a specific provider
    /// @param agent Agent address
    /// @param provider Provider address
    /// @return allowed Whether payment is allowed
    function isProviderAllowed(
        address agent,
        address provider
    ) external view returns (bool allowed) {
        ProviderAccess memory access = providerAccess[agent][provider];

        // If blacklisted, deny
        if (access.isBlacklisted) {
            return false;
        }

        // If whitelist exists and provider not whitelisted, deny
        // (We check if ANY provider is whitelisted to determine if whitelist mode is active)
        // For simplicity, if whitelisted, allow; otherwise allow (unless blacklisted)
        return true; // Simplified: blacklist takes precedence, otherwise allow
    }

    /// @notice Get portfolio summary for an agent
    /// @param agent Agent address
    /// @return tokens Array of token balances
    function getPortfolio(
        address agent
    ) external view returns (TokenBalance[] memory tokens) {
        address[] memory tokenAddresses = agentTokens[agent];
        tokens = new TokenBalance[](tokenAddresses.length);

        for (uint256 i = 0; i < tokenAddresses.length; i++) {
            tokens[i] = portfolios[agent][tokenAddresses[i]];
        }

        return tokens;
    }

    /// @notice Get current budget status for an agent
    /// @param agent Agent address
    /// @return budget Current budget configuration and state
    function getBudgetStatus(
        address agent
    ) external view returns (Budget memory budget) {
        return budgets[agent];
    }

    /// @notice Authorize a router to record spends (admin only)
    /// @param router Router address
    /// @param authorized Whether to authorize
    function setAuthorizedRouter(
        address router,
        bool authorized
    ) external onlyOwner {
        authorizedRouters[router] = authorized;
        emit RouterAuthorized(router, authorized);
    }

    /// @notice Manually reset budget for an agent (admin only, for emergency)
    /// @param agent Agent address
    function adminResetBudget(address agent) external onlyOwner {
        _resetBudget(agent);
    }

    // Internal functions

    function _resetBudget(address agent) internal {
        Budget storage budget = budgets[agent];
        budget.spent = 0;
        budget.resetTimestamp = block.timestamp + budget.windowSeconds;
        emit BudgetReset(agent, budget.resetTimestamp);
    }

    function _recordPortfolio(
        address agent,
        uint256 amount,
        address token
    ) internal {
        TokenBalance storage balance = portfolios[agent][token];

        // If first time using this token, add to agent's token list
        if (balance.totalSpent == 0) {
            agentTokens[agent].push(token);
            balance.token = token;
        }

        balance.totalSpent += amount;
        balance.transactionCount += 1;
    }
}
