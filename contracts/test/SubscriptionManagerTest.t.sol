// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {ProviderRegistry} from "../src/ProviderRegistry.sol";
import {SubscriptionManager} from "../src/SubscriptionManager.sol";
import {IERC20} from "../src/interfaces/IERC20.sol";

contract SubscriptionManagerTest {
    ProviderRegistry internal registry;
    SubscriptionManager internal manager;
    MockERC20 internal token;
    ProviderActor internal provider;
    UserActor internal user;

    constructor() {
        registry = new ProviderRegistry();
        manager = new SubscriptionManager(address(registry));
        token = new MockERC20();
        provider = new ProviderActor();
        user = new UserActor();
        provider.register(registry, address(token), 1 ether, "meta");
    }

    function testCreatePlanStoresConfig() public {
        uint256 planId = provider.createPlan(
            manager,
            2 ether,
            30 days,
            20,
            address(token)
        );
        require(planId == 1, "plan id increments");
        (
            uint96 price,
            uint96 overage,
            uint32 period,
            uint32 calls,
            address tokenAddr,
            bool active,
            bool transferable,
            address hook
        ) = manager.plans(address(provider), uint64(planId));
        require(
            price == 2 ether &&
                period == 30 days &&
                calls == 20 &&
                tokenAddr == address(token) &&
                active,
            "plan data"
        );
        require(overage == 0, "overage init");
        require(!transferable, "transferable init");
        require(hook == address(0), "hook init");
    }

    function testCreatePlanValidatesInputs() public {
        bool reverted = false;
        try provider.createPlan(manager, 0, 30 days, 10, address(token)) {
            reverted = false;
        } catch {
            reverted = true;
        }
        require(reverted, "price > 0");

        reverted = false;
        try provider.createPlan(manager, 1 ether, 10, 10, address(token)) {
            reverted = false;
        } catch {
            reverted = true;
        }
        require(reverted, "period >= 1 day");
    }

    function testSubscribeAndConsume() public {
        uint256 planId = provider.createPlan(
            manager,
            1 ether,
            30 days,
            3,
            address(token)
        );
        token.mint(address(user), 5 ether);
        user.approveToken(IERC20(address(token)), address(manager), 5 ether);
        user.subscribe(manager, address(provider), planId);
        SubscriptionManager.Subscription memory sub = manager.getSubscription(
            address(provider),
            address(user)
        );
        require(sub.remainingCalls == 3, "credits loaded");

        provider.consume(manager, address(user));
        sub = manager.getSubscription(address(provider), address(user));
        require(sub.remainingCalls == 2, "decrements");
    }

    function testSubscribeInactivePlanReverts() public {
        uint256 planId = provider.createPlan(
            manager,
            1 ether,
            30 days,
            2,
            address(token)
        );
        provider.togglePlan(manager, planId, false);
        token.mint(address(user), 2 ether);
        user.approveToken(IERC20(address(token)), address(manager), 2 ether);
        bool reverted = false;
        try user.subscribe(manager, address(provider), planId) {
            reverted = false;
        } catch {
            reverted = true;
        }
        require(reverted, "inactive plan");
    }

    function testConsumeWithoutCreditsReverts() public {
        uint256 planId = provider.createPlan(
            manager,
            1 ether,
            30 days,
            1,
            address(token)
        );
        token.mint(address(user), 2 ether);
        user.approveToken(IERC20(address(token)), address(manager), 2 ether);
        user.subscribe(manager, address(provider), planId);
        provider.consume(manager, address(user));
        bool reverted = false;
        try provider.consume(manager, address(user)) {
            reverted = false;
        } catch {
            reverted = true;
        }
        require(reverted, "no credits");
    }
}

contract MockERC20 {
    string public name = "Mock";
    string public symbol = "MOCK";
    uint8 public decimals = 18;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    function mint(address to, uint256 value) external {
        balanceOf[to] += value;
    }

    function transfer(address to, uint256 value) external returns (bool) {
        require(balanceOf[msg.sender] >= value, "BALANCE");
        balanceOf[msg.sender] -= value;
        balanceOf[to] += value;
        return true;
    }

    function approve(address spender, uint256 value) external returns (bool) {
        allowance[msg.sender][spender] = value;
        return true;
    }

    function transferFrom(
        address from,
        address to,
        uint256 value
    ) external returns (bool) {
        uint256 allowed = allowance[from][msg.sender];
        require(allowed >= value, "ALLOWANCE");
        require(balanceOf[from] >= value, "BALANCE");
        allowance[from][msg.sender] = allowed - value;
        balanceOf[from] -= value;
        balanceOf[to] += value;
        return true;
    }
}

contract ProviderActor {
    function register(
        ProviderRegistry registry,
        address token,
        uint256 price,
        string calldata metadata
    ) external {
        registry.registerProvider(token, price, metadata);
    }

    function createPlan(
        SubscriptionManager manager,
        uint256 price,
        uint256 period,
        uint256 calls,
        address token
    ) external returns (uint256) {
        return
            manager.createPlan(
                price,
                0,
                period,
                calls,
                token,
                false,
                address(0)
            );
    }

    function togglePlan(
        SubscriptionManager manager,
        uint256 planId,
        bool active
    ) external {
        manager.togglePlan(planId, active);
    }

    function consume(SubscriptionManager manager, address user) external {
        manager.consumeCall(address(this), user);
    }
}

contract UserActor {
    function approveToken(
        IERC20 token,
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

    function consume(SubscriptionManager manager, address provider) external {
        manager.consumeCall(provider, address(this));
    }
}
