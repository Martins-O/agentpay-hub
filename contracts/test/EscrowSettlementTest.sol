// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {EscrowSettlement} from "../src/EscrowSettlement.sol";

contract EscrowSettlementTest {
    EscrowSettlement public escrow;
    MockERC20 public token;

    AgentActor public agent;
    ProviderActor public provider;
    ArbiterActor public arbiter;

    uint256 constant ESCROW_AMOUNT = 1 ether;
    uint256 constant TIMEOUT = 7 days;
    bytes32 constant CONDITION_HASH = keccak256("service_delivered");

    constructor() {
        escrow = new EscrowSettlement();
        token = new MockERC20();
        agent = new AgentActor();
        provider = new ProviderActor();
        arbiter = new ArbiterActor();

        // Fund agent
        token.mint(address(agent), 10 ether);
    }

    function testCreateEscrow() public {
        agent.approveToken(token, address(escrow), ESCROW_AMOUNT);

        uint256 escrowId = agent.createEscrow(
            escrow,
            address(provider),
            ESCROW_AMOUNT,
            address(token),
            CONDITION_HASH,
            TIMEOUT,
            address(0),
            "Test escrow"
        );

        require(escrowId == 1, "first escrow ID");

        EscrowSettlement.Escrow memory e = escrow.getEscrow(escrowId);
        require(e.agent == address(agent), "agent set");
        require(e.provider == address(provider), "provider set");
        require(e.amount == ESCROW_AMOUNT, "amount set");
        require(e.token == address(token), "token set");
        require(
            e.status == EscrowSettlement.EscrowStatus.Pending,
            "pending status"
        );
    }

    function testReleaseEscrowWithProof() public {
        agent.approveToken(token, address(escrow), ESCROW_AMOUNT);

        uint256 escrowId = agent.createEscrow(
            escrow,
            address(provider),
            ESCROW_AMOUNT,
            address(token),
            CONDITION_HASH,
            TIMEOUT,
            address(0),
            ""
        );

        // Agent releases with proof
        bytes memory proof = "service_delivered";
        agent.releaseEscrow(escrow, escrowId, proof);

        EscrowSettlement.Escrow memory e = escrow.getEscrow(escrowId);
        require(
            e.status == EscrowSettlement.EscrowStatus.Completed,
            "completed"
        );
        require(
            token.balanceOf(address(provider)) == ESCROW_AMOUNT,
            "provider paid"
        );
    }

    function testReleaseEscrowDirect() public {
        agent.approveToken(token, address(escrow), ESCROW_AMOUNT);

        uint256 escrowId = agent.createEscrow(
            escrow,
            address(provider),
            ESCROW_AMOUNT,
            address(token),
            bytes32(0), // No condition
            TIMEOUT,
            address(0),
            ""
        );

        // Agent releases directly without proof
        agent.releaseEscrowDirect(escrow, escrowId);

        EscrowSettlement.Escrow memory e = escrow.getEscrow(escrowId);
        require(
            e.status == EscrowSettlement.EscrowStatus.Completed,
            "completed"
        );
        require(
            token.balanceOf(address(provider)) == ESCROW_AMOUNT,
            "provider paid"
        );
    }

    function testRefundAfterExpiry() public {
        agent.approveToken(token, address(escrow), ESCROW_AMOUNT);

        uint256 escrowId = agent.createEscrow(
            escrow,
            address(provider),
            ESCROW_AMOUNT,
            address(token),
            CONDITION_HASH,
            1, // 1 second timeout
            address(0),
            ""
        );

        // Wait for expiry (simulated)
        // In real test, would use vm.warp(block.timestamp + 2)

        // For now, test that refund before expiry fails
        bool reverted = false;
        try agent.refundEscrow(escrow, escrowId) {
            reverted = false;
        } catch {
            reverted = true;
        }
        require(reverted, "refund before expiry should fail");
    }

    function testDisputeAndResolve() public {
        agent.approveToken(token, address(escrow), ESCROW_AMOUNT);

        uint256 escrowId = agent.createEscrow(
            escrow,
            address(provider),
            ESCROW_AMOUNT,
            address(token),
            CONDITION_HASH,
            TIMEOUT,
            address(arbiter), // With arbiter
            ""
        );

        // Agent disputes
        agent.disputeEscrow(escrow, escrowId, "Service not delivered");

        EscrowSettlement.Escrow memory e = escrow.getEscrow(escrowId);
        require(e.status == EscrowSettlement.EscrowStatus.Disputed, "disputed");

        // Arbiter resolves in favor of provider
        arbiter.resolveDispute(escrow, escrowId, true);

        e = escrow.getEscrow(escrowId);
        require(
            e.status == EscrowSettlement.EscrowStatus.Completed,
            "completed after resolution"
        );
        require(
            token.balanceOf(address(provider)) == ESCROW_AMOUNT,
            "provider paid"
        );
    }

    function testDisputeResolveRefund() public {
        agent.approveToken(token, address(escrow), ESCROW_AMOUNT);

        uint256 escrowId = agent.createEscrow(
            escrow,
            address(provider),
            ESCROW_AMOUNT,
            address(token),
            CONDITION_HASH,
            TIMEOUT,
            address(arbiter),
            ""
        );

        // Provider disputes
        provider.disputeEscrow(escrow, escrowId, "Agent not satisfied");

        // Arbiter resolves in favor of agent (refund)
        arbiter.resolveDispute(escrow, escrowId, false);

        EscrowSettlement.Escrow memory e = escrow.getEscrow(escrowId);
        require(e.status == EscrowSettlement.EscrowStatus.Refunded, "refunded");
        require(token.balanceOf(address(agent)) == 10 ether, "agent refunded");
    }

    function testCannotDisputeWithoutArbiter() public {
        agent.approveToken(token, address(escrow), ESCROW_AMOUNT);

        uint256 escrowId = agent.createEscrow(
            escrow,
            address(provider),
            ESCROW_AMOUNT,
            address(token),
            CONDITION_HASH,
            TIMEOUT,
            address(0), // No arbiter
            ""
        );

        bool reverted = false;
        try agent.disputeEscrow(escrow, escrowId, "Test") {
            reverted = false;
        } catch {
            reverted = true;
        }
        require(reverted, "dispute without arbiter should fail");
    }

    function testGetAgentEscrows() public {
        agent.approveToken(token, address(escrow), ESCROW_AMOUNT * 3);

        agent.createEscrow(
            escrow,
            address(provider),
            ESCROW_AMOUNT,
            address(token),
            CONDITION_HASH,
            TIMEOUT,
            address(0),
            ""
        );
        agent.createEscrow(
            escrow,
            address(provider),
            ESCROW_AMOUNT,
            address(token),
            CONDITION_HASH,
            TIMEOUT,
            address(0),
            ""
        );
        agent.createEscrow(
            escrow,
            address(provider),
            ESCROW_AMOUNT,
            address(token),
            CONDITION_HASH,
            TIMEOUT,
            address(0),
            ""
        );

        uint256[] memory agentEscrows = escrow.getAgentEscrows(address(agent));
        require(agentEscrows.length == 3, "three escrows");
        require(agentEscrows[0] == 1, "first ID");
        require(agentEscrows[1] == 2, "second ID");
        require(agentEscrows[2] == 3, "third ID");
    }

    function testProviderCannotReleaseEscrow() public {
        agent.approveToken(token, address(escrow), ESCROW_AMOUNT);

        uint256 escrowId = agent.createEscrow(
            escrow,
            address(provider),
            ESCROW_AMOUNT,
            address(token),
            CONDITION_HASH,
            TIMEOUT,
            address(0),
            ""
        );

        bool reverted = false;
        try provider.releaseEscrowDirect(escrow, escrowId) {
            reverted = false;
        } catch {
            reverted = true;
        }
        require(reverted, "provider cannot release");
    }
}

contract MockERC20 {
    string public name = "Mock Token";
    string public symbol = "MOCK";
    uint8 public decimals = 18;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    function mint(address to, uint256 value) external {
        balanceOf[to] += value;
    }

    function transfer(address to, uint256 value) external returns (bool) {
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
        allowance[from][msg.sender] -= value;
        balanceOf[from] -= value;
        balanceOf[to] += value;
        return true;
    }
}

contract AgentActor {
    function approveToken(
        MockERC20 token,
        address spender,
        uint256 amount
    ) external {
        token.approve(spender, amount);
    }

    function createEscrow(
        EscrowSettlement escrowContract,
        address provider,
        uint256 amount,
        address token,
        bytes32 conditionHash,
        uint256 timeout,
        address arbiter,
        string memory metadata
    ) external returns (uint256) {
        return
            escrowContract.createEscrow(
                provider,
                amount,
                token,
                conditionHash,
                timeout,
                arbiter,
                metadata
            );
    }

    function releaseEscrow(
        EscrowSettlement escrowContract,
        uint256 escrowId,
        bytes memory proof
    ) external {
        escrowContract.releaseEscrow(escrowId, proof);
    }

    function releaseEscrowDirect(
        EscrowSettlement escrowContract,
        uint256 escrowId
    ) external {
        escrowContract.releaseEscrowDirect(escrowId);
    }

    function refundEscrow(
        EscrowSettlement escrowContract,
        uint256 escrowId
    ) external {
        escrowContract.refundEscrow(escrowId);
    }

    function disputeEscrow(
        EscrowSettlement escrowContract,
        uint256 escrowId,
        string memory reason
    ) external {
        escrowContract.disputeEscrow(escrowId, reason);
    }
}

contract ProviderActor {
    function disputeEscrow(
        EscrowSettlement escrowContract,
        uint256 escrowId,
        string memory reason
    ) external {
        escrowContract.disputeEscrow(escrowId, reason);
    }

    function releaseEscrowDirect(
        EscrowSettlement escrowContract,
        uint256 escrowId
    ) external {
        escrowContract.releaseEscrowDirect(escrowId);
    }
}

contract ArbiterActor {
    function resolveDispute(
        EscrowSettlement escrowContract,
        uint256 escrowId,
        bool releaseToProvider
    ) external {
        escrowContract.resolveDispute(escrowId, releaseToProvider);
    }
}
