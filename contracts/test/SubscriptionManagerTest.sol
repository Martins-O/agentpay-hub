// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {SubscriptionManager} from "../src/SubscriptionManager.sol";
import {MockERC20} from "./mocks/MockERC20.sol";
import {ProviderRegistry} from "../src/ProviderRegistry.sol";
import {IDynamicPricingStrategy} from "../src/interfaces/IDynamicPricingStrategy.sol";

contract SubscriptionManagerTest {
    SubscriptionManager public manager;
    ProviderRegistry public registry;
    MockERC20 public token;

    ProviderActor public provider;
    UserActor public user;
    UserActor public user2;

    uint256 constant PRICE = 100 ether;
    uint256 constant OVERAGE_PRICE = 1 ether;
    uint256 constant PERIOD = 30 days;
    uint256 constant INCLUDED = 10;

    function setUp() public {
        registry = new ProviderRegistry();
        manager = new SubscriptionManager(address(registry));
        token = new MockERC20("Test", "TST");
        provider = new ProviderActor();
        user = new UserActor();
        user2 = new UserActor();

        // Register provider
        provider.register(registry, address(token));

        // Mint tokens to users
        token.mint(address(user), 1000 ether);
        token.mint(address(user2), 1000 ether);
    }

    function testCreatePlan() public {
        uint256 planId = provider.createPlan(
            manager,
            PRICE,
            OVERAGE_PRICE,
            PERIOD,
            INCLUDED,
            address(token),
            true, // transferable
            address(0) // hook
        );

        require(planId == 1, "plan id 1");
    }

    function testSubscribeUseAndOverage() public {
        uint256 planId = provider.createPlan(
            manager,
            PRICE,
            OVERAGE_PRICE,
            PERIOD,
            2,
            address(token),
            true,
            address(0)
        );

        user.approve(token, address(manager), 1000 ether);
        user.subscribe(manager, address(provider), planId);

        // Use 2 included calls
        provider.consumeCall(manager, address(user)); // 1 left
        provider.consumeCall(manager, address(user)); // 0 left

        // 3rd call should trigger overage
        uint256 balanceBefore = token.balanceOf(address(provider));
        provider.consumeCall(manager, address(user));
        uint256 balanceAfter = token.balanceOf(address(provider));

        require(balanceAfter - balanceBefore == OVERAGE_PRICE, "overage paid");
    }

    function testTransferSubscription() public {
        uint256 planId = provider.createPlan(
            manager,
            PRICE,
            0,
            PERIOD,
            10,
            address(token),
            true,
            address(0)
        );

        user.approve(token, address(manager), PRICE);
        user.subscribe(manager, address(provider), planId);

        // Transfer to user2
        user.transferSubscription(manager, address(provider), address(user2));

        // Verify user2 has sub
        SubscriptionManager.Subscription memory sub = manager.getSubscription(
            address(provider),
            address(user2)
        );
        require(sub.planId == planId, "transferred");
        require(sub.remainingCalls == 10, "calls preserved");

        // Verify user1 lost sub (or at least cannot transfer again/use)
        SubscriptionManager.Subscription memory subOld = manager
            .getSubscription(address(provider), address(user));
        require(subOld.planId == 0, "old sub deleted");
    }

    function testCannotTransferNonTransferable() public {
        uint256 planId = provider.createPlan(
            manager,
            PRICE,
            0,
            PERIOD,
            10,
            address(token),
            false,
            address(0)
        );

        user.approve(token, address(manager), PRICE);
        user.subscribe(manager, address(provider), planId);

        bool reverted = false;
        try
            user.transferSubscription(
                manager,
                address(provider),
                address(user2)
            )
        {
            reverted = false;
        } catch {
            reverted = true;
        }
        require(reverted, "should revert non-transferable");
    }

    function testDynamicPricing() public {
        MockPricingStrategy strategy = new MockPricingStrategy();
        uint256 planId = provider.createPlan(
            manager,
            PRICE,
            0,
            PERIOD,
            10,
            address(token),
            false,
            address(strategy)
        );

        // Strategy returns 50% price
        uint256 expectedPrice = PRICE / 2;
        user.approve(token, address(manager), PRICE); // Approve full, but expect half

        uint256 balanceBefore = token.balanceOf(address(user));
        user.subscribe(manager, address(provider), planId);
        uint256 balanceAfter = token.balanceOf(address(user));

        require(
            balanceBefore - balanceAfter == expectedPrice,
            "discounted price paid"
        );
    }
}

contract MockPricingStrategy is IDynamicPricingStrategy {
    function getPrice(
        address provider,
        address user,
        uint256 planId,
        uint256 basePrice
    ) external pure returns (uint256) {
        return basePrice / 2; // 50% discount
    }
}

contract ProviderActor {
    function register(ProviderRegistry registry, address token) external {
        registry.registerProvider(token, 1 ether, "ipfs://meta");
    }

    function createPlan(
        SubscriptionManager manager,
        uint256 price,
        uint256 overage,
        uint256 period,
        uint256 included,
        address token,
        bool transferable,
        address hook
    ) external returns (uint256) {
        return
            manager.createPlan(
                price,
                overage,
                period,
                included,
                token,
                transferable,
                hook
            );
    }

    function consumeCall(SubscriptionManager manager, address user) external {
        manager.consumeCall(address(this), user);
    }
}

contract UserActor {
    function approve(
        MockERC20 token,
        address spender,
        uint256 amount
    ) external {
        token.approve(spender, amount);
    }

    function subscribe(
        SubscriptionManager manager,
        address provider,
        uint256 planId
    ) external {
        manager.subscribe(provider, planId);
    }

    function transferSubscription(
        SubscriptionManager manager,
        address provider,
        address to
    ) external {
        manager.transferSubscription(provider, to);
    }
}
