// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {ProviderRegistry} from "./ProviderRegistry.sol";
import {IERC20} from "./interfaces/IERC20.sol";
import {SafeERC20} from "./libraries/SafeERC20.sol";

/// @title SubscriptionManager
/// @notice Minimal recurring subscription system linked to AgentPay provider registry
contract SubscriptionManager {
    using SafeERC20 for IERC20;

    ProviderRegistry public immutable registry;

    struct Plan {
        uint256 pricePerPeriod;
        uint256 periodSeconds;
        uint256 includedCalls;
        address token;
        bool active;
    }

    struct Subscription {
        uint256 expiry;
        uint256 remainingCalls;
        uint256 planId;
    }

    mapping(address => uint256) public providerPlanCount;
    mapping(address => mapping(uint256 => Plan)) public plans;
    mapping(address => mapping(address => Subscription)) public subscriptions; // provider => user => data

    event PlanCreated(address indexed provider, uint256 indexed planId, uint256 price, address token);
    event PlanUpdated(address indexed provider, uint256 indexed planId, bool active);
    event Subscribed(address indexed provider, address indexed user, uint256 planId, uint256 expiry, uint256 credits);
    event SubscriptionConsumed(address indexed provider, address indexed user, uint256 remainingCalls);

    constructor(address registryAddress) {
        require(registryAddress != address(0), "INVALID_REGISTRY");
        registry = ProviderRegistry(registryAddress);
    }

    modifier onlyProvider(address provider) {
        require(provider == msg.sender, "ONLY_PROVIDER");
        _;
    }

    function createPlan(
        uint256 pricePerPeriod,
        uint256 periodSeconds,
        uint256 includedCalls,
        address token
    ) external onlyProvider(msg.sender) returns (uint256 planId) {
        require(pricePerPeriod > 0, "INVALID_PRICE");
        require(periodSeconds >= 1 days, "PERIOD_TOO_SHORT");
        require(includedCalls > 0, "INVALID_CALLS");
        require(token != address(0), "INVALID_TOKEN");
        require(registry.isProvider(msg.sender), "UNREGISTERED");

        planId = ++providerPlanCount[msg.sender];
        plans[msg.sender][planId] = Plan({
            pricePerPeriod: pricePerPeriod,
            periodSeconds: periodSeconds,
            includedCalls: includedCalls,
            token: token,
            active: true
        });

        emit PlanCreated(msg.sender, planId, pricePerPeriod, token);
    }

    function togglePlan(uint256 planId, bool active) external onlyProvider(msg.sender) {
        Plan storage plan = plans[msg.sender][planId];
        require(plan.token != address(0), "PLAN_MISSING");
        plan.active = active;
        emit PlanUpdated(msg.sender, planId, active);
    }

    function subscribe(address provider, uint256 planId) external {
        Plan memory plan = plans[provider][planId];
        require(plan.active, "PLAN_INACTIVE");

        IERC20(plan.token).safeTransferFrom(msg.sender, provider, plan.pricePerPeriod);

        Subscription storage sub = subscriptions[provider][msg.sender];
        uint256 newExpiry = block.timestamp + plan.periodSeconds;
        sub.expiry = newExpiry;
        sub.remainingCalls = plan.includedCalls;
        sub.planId = planId;

        emit Subscribed(provider, msg.sender, planId, newExpiry, plan.includedCalls);
    }

    function consumeCall(address provider, address user) external {
        Subscription storage sub = subscriptions[provider][user];
        require(sub.expiry >= block.timestamp, "SUBSCRIPTION_EXPIRED");
        require(sub.remainingCalls > 0, "NO_CREDITS");
        sub.remainingCalls -= 1;
        emit SubscriptionConsumed(provider, user, sub.remainingCalls);
    }

    /// @notice Return the active subscription info for a provider/user pair
    function getSubscription(address provider, address user) external view returns (Subscription memory) {
        return subscriptions[provider][user];
    }
}
