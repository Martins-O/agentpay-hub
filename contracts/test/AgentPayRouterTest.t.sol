// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {ProviderRegistry} from "../src/ProviderRegistry.sol";
import {AgentPayRouter, BatchPaymentRequest} from "../src/AgentPayRouter.sol";
import {IERC20} from "../src/interfaces/IERC20.sol";

contract AgentPayRouterTest {
    ProviderRegistry internal registry;
    AgentPayRouter internal router;
    MockERC20 internal token;
    MockERC20 internal otherToken;
    ProviderActor internal provider;
    UserActor internal user;
    UserActor internal secondUser;
    BatchActor internal batchActor;
    address internal feeRecipient;

    constructor() {
        registry = new ProviderRegistry();
        token = new MockERC20();
        otherToken = new MockERC20();
        provider = new ProviderActor();
        user = new UserActor();
        secondUser = new UserActor();
        batchActor = new BatchActor();
        feeRecipient = address(0xFEE);
        router = new AgentPayRouter(address(registry), feeRecipient, 500);
    }

    function _registerProvider() internal {
        provider.register(registry, address(token), 1 ether, "ipfs://router");
    }

    function _approveAndMint(UserActor actor, uint256 amount) internal {
        token.mint(address(actor), amount);
        actor.approveToken(IERC20(address(token)), address(router), amount);
    }

    function testPayDistributesFees() public {
        _registerProvider();
        _approveAndMint(user, 100 ether);
        bytes32 resourceId = keccak256("res");
        user.pay(router, address(provider), resourceId, 10 ether, address(token));
        uint256 expectedFee = (10 ether * router.protocolFeeBps()) / router.BPS_DENOMINATOR();
        uint256 providerAmount = 10 ether - expectedFee;
        require(token.balanceOf(address(provider)) == providerAmount, "provider paid");
        require(token.balanceOf(feeRecipient) == expectedFee, "fee paid");
    }

    function testUnknownProviderReverts() public {
        _approveAndMint(user, 1 ether);
        bool reverted = false;
        try user.pay(router, address(0x1234), keccak256("demo"), 1 ether, address(token)) {
            reverted = false;
        } catch {
            reverted = true;
        }
        require(reverted, "expected revert for unknown provider");
    }

    function testTokenMismatchReverts() public {
        _registerProvider();
        otherToken.mint(address(user), 1 ether);
        user.approveToken(IERC20(address(otherToken)), address(router), 1 ether);
        bool reverted = false;
        try user.pay(router, address(provider), keccak256("demo"), 1 ether, address(otherToken)) {
            reverted = false;
        } catch {
            reverted = true;
        }
        require(reverted, "token mismatch should revert");
    }

    function testZeroAmountReverts() public {
        _registerProvider();
        _approveAndMint(user, 1 ether);
        bool reverted = false;
        try user.pay(router, address(provider), keccak256("demo"), 0, address(token)) {
            reverted = false;
        } catch {
            reverted = true;
        }
        require(reverted, "zero amount should revert");
    }

    function testBatchPaymentsWithHints() public {
        _registerProvider();
        _approveAndMint(user, 20 ether);
        _approveAndMint(secondUser, 40 ether);

        // Authorize batchActor as a batcher
        router.setBatcher(address(batchActor), true);

        BatchPaymentRequest[] memory reqs = new BatchPaymentRequest[](2);
        reqs[0] = BatchPaymentRequest({
            provider: address(provider),
            resourceId: keccak256("a"),
            amount: 5 ether,
            token: address(token),
            payer: address(user)
        });
        reqs[1] = BatchPaymentRequest({
            provider: address(provider),
            resourceId: keccak256("b"),
            amount: 7 ether,
            token: address(token),
            payer: address(secondUser)
        });

        ProviderRegistry.ProviderCache[] memory hints = new ProviderRegistry.ProviderCache[](2);
        hints[0] = registry.getProviderFastPath(address(provider));
        hints[1] = hints[0];
        batchActor.batchPay(router, hints, reqs);

        uint256 providerBalance = token.balanceOf(address(provider));
        require(providerBalance > 0, "provider credited");
    }

    function testBatchMismatchedHintsReverts() public {
        _registerProvider();
        _approveAndMint(user, 5 ether);
        BatchPaymentRequest[] memory reqs = new BatchPaymentRequest[](1);
        reqs[0] = BatchPaymentRequest({
            provider: address(provider),
            resourceId: keccak256("z"),
            amount: 1 ether,
            token: address(token),
            payer: address(user)
        });
        ProviderRegistry.ProviderCache[] memory hints = new ProviderRegistry.ProviderCache[](2);
        bool reverted = false;
        try batchActor.batchPay(router, hints, reqs) {
            reverted = false;
        } catch {
            reverted = true;
        }
        require(reverted, "mismatched hints should revert");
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

    function transferFrom(address from, address to, uint256 value) external returns (bool) {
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
    function register(ProviderRegistry registry, address token, uint256 price, string calldata metadata) external {
        registry.registerProvider(token, price, metadata);
    }
}

contract UserActor {
    function approveToken(IERC20 token, address spender, uint256 amount) external {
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
}

contract BatchActor {
    function batchPay(
        AgentPayRouter router,
        ProviderRegistry.ProviderCache[] calldata hints,
        BatchPaymentRequest[] calldata reqs
    ) external {
        router.batchPayForResources(hints, reqs);
    }
}
