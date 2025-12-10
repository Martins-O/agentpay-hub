// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {AgentPayRouter, BatchPaymentRequest} from "../src/AgentPayRouter.sol";
import {ProviderRegistry} from "../src/ProviderRegistry.sol";
import {IERC20} from "../src/interfaces/IERC20.sol";

contract MaliciousTokenTest {
    ProviderRegistry internal registry;
    AgentPayRouter internal router;
    EvilToken internal evilToken;
    ProviderActor internal provider;
    UserActor internal user;

    constructor() {
        registry = new ProviderRegistry();
        router = new AgentPayRouter(address(registry), address(0xBEEF), 0);
        evilToken = new EvilToken();
        provider = new ProviderActor();
        user = new UserActor();
        provider.register(registry, address(evilToken), 1 ether, "evil");
        evilToken.mint(address(user), 5 ether);
        user.approveToken(IERC20(address(evilToken)), address(router), 5 ether);
    }

    function testReentrancyIsBlocked() public {
        evilToken.setReenter(address(router));
        bool reverted = false;
        try user.pay(router, address(provider), keccak256("evil"), 1 ether, address(evilToken)) {
            reverted = false;
        } catch {
            reverted = true;
        }
        require(reverted, "reentrancy should revert");
    }
}

contract EvilToken {
    string public name = "Evil";
    string public symbol = "EVIL";
    uint8 public decimals = 18;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    address public reenterTarget;

    function setReenter(address target) external {
        reenterTarget = target;
    }

    function mint(address to, uint256 value) external {
        balanceOf[to] += value;
    }

    function approve(address spender, uint256 value) external returns (bool) {
        allowance[msg.sender][spender] = value;
        return true;
    }

    function transfer(address, uint256) external pure returns (bool) {
        return true;
    }

    function transferFrom(address from, address to, uint256 value) external returns (bool) {
        require(balanceOf[from] >= value, "BALANCE");
        allowance[from][msg.sender] -= value;
        balanceOf[from] -= value;
        balanceOf[to] += value;
        if (reenterTarget != address(0)) {
            AgentPayRouter(payable(reenterTarget)).payForResource(address(0xdead), keccak256("re"), 1, address(this));
        }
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
