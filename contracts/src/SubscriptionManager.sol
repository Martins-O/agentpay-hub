// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {ProviderRegistry} from "./ProviderRegistry.sol";
import {IERC20} from "./interfaces/IERC20.sol";
import {SafeERC20} from "./libraries/SafeERC20.sol";
import {IDynamicPricingStrategy} from "./interfaces/IDynamicPricingStrategy.sol";

/// @title SubscriptionManager
/// @notice Minimal recurring subscription system linked to AgentPay provider registry
contract SubscriptionManager {
    using SafeERC20 for IERC20;

    ProviderRegistry public immutable REGISTRY;

    struct Plan {
        uint96 pricePerPeriod;
        uint96 overagePrice; // Price per call after included calls are exhausted
        uint32 periodSeconds;
        uint32 includedCalls;
        address token;
        bool active;
        bool isTransferable; // Whether subscription can be transferred
        address pricingHook; // Optional contract for dynamic pricing
    }

    struct Subscription {
        uint64 expiry;
        uint32 remainingCalls;
        uint64 planId;
        uint256 totalUsage; // Total calls made in this period
    }

    mapping(address => uint64) public providerPlanCount;
    mapping(address => mapping(uint64 => Plan)) public plans;
    mapping(address => mapping(address => Subscription)) public subscriptions; // provider => user => data

    event PlanCreated(
        address indexed provider,
        uint256 indexed planId,
        uint256 price,
        address token
    );
    event PlanUpdated(
        address indexed provider,
        uint256 indexed planId,
        bool active
    );
    event Subscribed(
        address indexed provider,
        address indexed user,
        uint256 planId,
        uint256 expiry,
        uint256 credits
    );
    event SubscriptionConsumed(
        address indexed provider,
        address indexed user,
        uint256 remainingCalls,
        uint256 overagePaid
    );
    event SubscriptionTransferred(
        address indexed provider,
        address indexed from,
        address indexed to,
        uint256 planId
    );

    constructor(address registryAddress) {
        require(registryAddress != address(0), "INVALID_REGISTRY");
        REGISTRY = ProviderRegistry(registryAddress);
    }

    modifier onlyProvider(address provider) {
        require(provider == msg.sender, "ONLY_PROVIDER");
        _;
    }

    function createPlan(
        uint256 pricePerPeriod,
        uint256 overagePrice,
        uint256 periodSeconds,
        uint256 includedCalls,
        address token,
        bool isTransferable,
        address pricingHook
    ) external onlyProvider(msg.sender) returns (uint256 planId) {
        require(
            pricePerPeriod > 0 && pricePerPeriod <= type(uint96).max,
            "INVALID_PRICE"
        );
        require(
            periodSeconds >= 1 days && periodSeconds <= type(uint32).max,
            "PERIOD_RANGE"
        );
        require(
            includedCalls > 0 && includedCalls <= type(uint32).max,
            "INVALID_CALLS"
        );
        require(token != address(0), "INVALID_TOKEN");
        require(REGISTRY.isProvider(msg.sender), "UNREGISTERED");

        uint64 newPlanId = providerPlanCount[msg.sender] + 1;
        providerPlanCount[msg.sender] = newPlanId;
        plans[msg.sender][newPlanId] = Plan({
            pricePerPeriod: uint96(pricePerPeriod),
            overagePrice: uint96(overagePrice),
            periodSeconds: uint32(periodSeconds),
            includedCalls: uint32(includedCalls),
            token: token,
            active: true,
            isTransferable: isTransferable,
            pricingHook: pricingHook
        });

        emit PlanCreated(msg.sender, newPlanId, pricePerPeriod, token);
        return newPlanId;
    }

    function togglePlan(
        uint256 planId,
        bool active
    ) external onlyProvider(msg.sender) {
        require(planId <= type(uint64).max, "PLAN_RANGE");
        Plan storage plan = plans[msg.sender][uint64(planId)];
        require(plan.token != address(0), "PLAN_MISSING");
        plan.active = active;
        emit PlanUpdated(msg.sender, planId, active);
    }

    function subscribe(address provider, uint256 planId) external {
        require(planId > 0 && planId <= type(uint64).max, "PLAN_RANGE");
        Plan memory plan = plans[provider][uint64(planId)];
        require(plan.active, "PLAN_INACTIVE");

        uint256 price = plan.pricePerPeriod;
        if (plan.pricingHook != address(0)) {
            price = IDynamicPricingStrategy(plan.pricingHook).getPrice(
                provider,
                msg.sender,
                planId,
                price
            );
        }

        IERC20(plan.token).safeTransferFrom(msg.sender, provider, price);

        Subscription storage sub = subscriptions[provider][msg.sender];
        uint256 expiryCalc = block.timestamp + plan.periodSeconds;
        require(expiryCalc <= type(uint64).max, "EXP_RANGE");
        uint64 newExpiry = uint64(expiryCalc);
        sub.expiry = newExpiry;
        sub.remainingCalls = plan.includedCalls;
        sub.planId = uint64(planId);
        sub.totalUsage = 0;

        emit Subscribed(
            provider,
            msg.sender,
            planId,
            newExpiry,
            plan.includedCalls
        );
    }

    function consumeCall(
        address provider,
        address user
    ) external onlyProvider(provider) {
        Subscription storage sub = subscriptions[provider][user];
        require(sub.expiry >= block.timestamp, "SUBSCRIPTION_EXPIRED");

        Plan memory plan = plans[provider][sub.planId];
        uint256 overagePaid = 0;

        // Check if we have credits, otherwise try overage
        if (sub.remainingCalls > 0) {
            sub.remainingCalls -= 1;
        } else {
            require(plan.overagePrice > 0, "NO_CREDITS_NO_OVERAGE");
            // Charge overage
            IERC20(plan.token).safeTransferFrom(
                user,
                provider,
                plan.overagePrice
            );
            overagePaid = plan.overagePrice;
        }

        sub.totalUsage += 1;
        emit SubscriptionConsumed(
            provider,
            user,
            sub.remainingCalls,
            overagePaid
        );
    }

    /// @notice Transfer a subscription to another user
    function transferSubscription(address provider, address to) external {
        Subscription storage sub = subscriptions[provider][msg.sender];
        require(sub.expiry >= block.timestamp, "SUBSCRIPTION_EXPIRED");

        Plan memory plan = plans[provider][sub.planId];
        require(plan.isTransferable, "NOT_TRANSFERABLE");
        require(to != address(0) && to != msg.sender, "INVALID_RECIPIENT");
        require(
            subscriptions[provider][to].expiry < block.timestamp,
            "RECIPIENT_HAS_ACTIVE_SUB"
        );

        // Move subscription
        subscriptions[provider][to] = sub;
        delete subscriptions[provider][msg.sender];

        emit SubscriptionTransferred(provider, msg.sender, to, sub.planId);
    }

    /// @notice Return the active subscription info for a provider/user pair
    function getSubscription(
        address provider,
        address user
    ) external view returns (Subscription memory) {
        return subscriptions[provider][user];
    }
}
