// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {ProviderRegistry} from "../src/ProviderRegistry.sol";
import {AgentPayRouter, BatchPaymentRequest} from "../src/AgentPayRouter.sol";
import {SubscriptionManager} from "../src/SubscriptionManager.sol";
import {IERC20} from "../src/interfaces/IERC20.sol";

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

    function update(
        ProviderRegistry registry,
        address token,
        uint256 price,
        string calldata metadata
    ) external {
        registry.updateProvider(token, price, metadata);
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

    function consumeCall(
        SubscriptionManager manager,
        address user
    ) external {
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

    function pay(
        AgentPayRouter router,
        address provider,
        bytes32 resourceId,
        uint256 amount,
        address token
    ) external {
        router.payForResource(provider, resourceId, amount, token);
    }

    function subscribe(
        SubscriptionManager manager,
        address provider,
        uint256 planId
    ) external {
        manager.subscribe(provider, planId);
    }
}

contract AgentPayTest {
    ProviderRegistry registry;
    AgentPayRouter router;
    SubscriptionManager subscriptionManager;
    MockERC20 token;
    ProviderActor provider;
    UserActor user;
    UserActor userTwo;
    address feeRecipient;

    constructor() {
        registry = new ProviderRegistry();
        token = new MockERC20();
        provider = new ProviderActor();
        user = new UserActor();
        userTwo = new UserActor();
        feeRecipient = address(0xFEE);
        router = new AgentPayRouter(address(registry), feeRecipient, 500);
        subscriptionManager = new SubscriptionManager(address(registry));
    }

    function _registerProvider() internal {
        provider.register(registry, address(token), 1 ether, "ipfs://metadata");
    }

    function testRegisterProvider() public {
        _registerProvider();
        ProviderRegistry.Provider memory info = registry.getProvider(
            address(provider)
        );
        require(info.exists, "provider missing");
        require(info.acceptedToken == address(token), "token mismatch");
    }

    function testProviderFastPathCache() public {
        _registerProvider();
        ProviderRegistry.ProviderCache memory cache = registry
            .getProviderFastPath(address(provider));
        require(cache.acceptedToken == address(token), "cache token mismatch");
        require(cache.basePricePerCall == 1 ether, "cache price mismatch");
        require(
            cache.metadataHash == keccak256(bytes("ipfs://metadata")),
            "cache hash mismatch"
        );
    }

    function testRouterTransfersWithFee() public {
        _registerProvider();
        token.mint(address(user), 100 ether);
        user.approveToken(IERC20(address(token)), address(router), 100 ether);
        bytes32 resourceId = keccak256("demo");
        user.pay(
            router,
            address(provider),
            resourceId,
            20 ether,
            address(token)
        );

        uint256 providerBalance = token.balanceOf(address(provider));
        uint256 feeBalance = token.balanceOf(feeRecipient);
        require(providerBalance == 19 ether, "provider amount incorrect");
        require(feeBalance == 1 ether, "fee incorrect");
    }

    function testSubscriptionLifecycle() public {
        _registerProvider();
        uint256 planId = provider.createPlan(
            subscriptionManager,
            5 ether,
            30 days,
            10,
            address(token)
        );
        token.mint(address(user), 10 ether);
        user.approveToken(
            IERC20(address(token)),
            address(subscriptionManager),
            10 ether
        );
        user.subscribe(subscriptionManager, address(provider), planId);

        SubscriptionManager.Subscription memory sub = subscriptionManager
            .getSubscription(address(provider), address(user));
        require(sub.remainingCalls == 10, "credit missing");

        provider.consumeCall(subscriptionManager, address(user));
        sub = subscriptionManager.getSubscription(
            address(provider),
            address(user)
        );
        require(sub.remainingCalls == 9, "consume failed");
    }

    function testBatchPayments() public {
        _registerProvider();
        token.mint(address(user), 40 ether);
        token.mint(address(userTwo), 60 ether);
        user.approveToken(IERC20(address(token)), address(router), 40 ether);
        userTwo.approveToken(IERC20(address(token)), address(router), 60 ether);

        // Authorize test contract as a batcher
        router.setBatcher(address(this), true);

        BatchPaymentRequest[] memory requests = new BatchPaymentRequest[](2);
        requests[0] = BatchPaymentRequest({
            provider: address(provider),
            resourceId: keccak256("demo-a"),
            amount: 10 ether,
            token: address(token),
            payer: address(user)
        });
        requests[1] = BatchPaymentRequest({
            provider: address(provider),
            resourceId: keccak256("demo-b"),
            amount: 20 ether,
            token: address(token),
            payer: address(userTwo)
        });

        ProviderRegistry.ProviderCache[]
            memory hints = new ProviderRegistry.ProviderCache[](0);
        router.batchPayForResources(hints, requests);

        uint256 expectedProvider = ((10 ether) * 9500) /
            10000 +
            ((20 ether) * 9500) /
            10000;
        uint256 expectedFee = ((10 ether) * 500) /
            10000 +
            ((20 ether) * 500) /
            10000;
        require(
            token.balanceOf(address(provider)) == expectedProvider,
            "batch provider balance"
        );
        require(
            token.balanceOf(feeRecipient) == expectedFee,
            "batch fee balance"
        );
        require(
            token.balanceOf(address(user)) == 30 ether,
            "payer one debited"
        );
        require(
            token.balanceOf(address(userTwo)) == 40 ether,
            "payer two debited"
        );
    }
}
