// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {AgentPayRouter, BatchPaymentRequest, ProviderRegistry} from "../src/AgentPayRouter.sol";
import {SettlementBatcher} from "../src/SettlementBatcher.sol";
import {MockERC20} from "./mocks/MockERC20.sol";

contract SettlementBatcherTest {
    ProviderRegistry registry;
    AgentPayRouter router;
    SettlementBatcher batcher;
    MockERC20 token;

    address provider = address(0x111);
    uint256 constant PK_PAYER = 0xA11CE;
    address payer;
    address relayer = address(0x999);

    bytes32 constant DOMAIN_TYPEHASH =
        keccak256(
            "EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"
        );

    bytes32 constant SETTLEMENT_TYPEHASH =
        keccak256(
            "SettlementRequest(address payer,address provider,bytes32 resourceId,uint256 amount,address token,uint256 nonce,uint256 deadline)"
        );

    Vm vm = Vm(0x7109709ECfa91a80626fF3989D68f67F5b1DD12D);

    function setUp() public {
        registry = new ProviderRegistry();
        router = new AgentPayRouter(address(registry), address(0), 0);
        batcher = new SettlementBatcher(address(router));
        token = new MockERC20("Test", "TST");

        payer = vm.addr(PK_PAYER);

        // Setup provider
        vm.prank(provider);
        registry.registerProvider(address(token), 1 ether, "ipfs://meta");

        // Setup payer
        token.mint(payer, 100 ether);
        vm.prank(payer);
        token.approve(address(router), 100 ether);

        // Authorize batcher
        router.setBatcher(address(batcher), true);
    }

    function testSignedBatchSettlement() public {
        bytes32 resourceId = keccak256("service1");
        uint256 amount = 10 ether;
        uint256 nonce = 0;
        uint256 deadline = block.timestamp + 1 hours;

        // Create request
        SettlementBatcher.SettlementRequest memory req = SettlementBatcher
            .SettlementRequest({
                payer: payer,
                provider: provider,
                resourceId: resourceId,
                amount: amount,
                token: address(token),
                nonce: nonce,
                deadline: deadline
            });

        // Hash it
        bytes32 domainSeparator = keccak256(
            abi.encode(
                DOMAIN_TYPEHASH,
                keccak256("AgentPaySettlement"),
                keccak256("1"),
                block.chainid,
                address(batcher)
            )
        );

        bytes32 structHash = keccak256(
            abi.encode(
                SETTLEMENT_TYPEHASH,
                req.payer,
                req.provider,
                req.resourceId,
                req.amount,
                req.token,
                req.nonce,
                req.deadline
            )
        );

        bytes32 digest = keccak256(
            abi.encodePacked("\x19\x01", domainSeparator, structHash)
        );

        // Sign
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(PK_PAYER, digest);
        bytes memory signature = abi.encodePacked(r, s, v);

        // Prepare batch
        SettlementBatcher.SettlementRequest[]
            memory requests = new SettlementBatcher.SettlementRequest[](1);
        requests[0] = req;
        bytes[] memory signatures = new bytes[](1);
        signatures[0] = signature;

        // Relayer submits
        vm.prank(relayer);
        batcher.processSettlements(requests, signatures);

        // Verify
        require(token.balanceOf(provider) == 10 ether, "provider paid");
        require(batcher.nonces(payer) == 1, "nonce incremented");
    }

    function testReplayProtection() public {
        // Reuse signature from testSignedBatchSettlement setup (copy paste logic)
        bytes32 resourceId = keccak256("service1");
        uint256 amount = 10 ether;
        uint256 nonce = 0;
        uint256 deadline = block.timestamp + 1 hours;

        SettlementBatcher.SettlementRequest memory req = SettlementBatcher
            .SettlementRequest({
                payer: payer,
                provider: provider,
                resourceId: resourceId,
                amount: amount,
                token: address(token),
                nonce: nonce,
                deadline: deadline
            });

        bytes32 domainSeparator = keccak256(
            abi.encode(
                DOMAIN_TYPEHASH,
                keccak256("AgentPaySettlement"),
                keccak256("1"),
                block.chainid,
                address(batcher)
            )
        );
        bytes32 structHash = keccak256(
            abi.encode(
                SETTLEMENT_TYPEHASH,
                req.payer,
                req.provider,
                req.resourceId,
                req.amount,
                req.token,
                req.nonce,
                req.deadline
            )
        );
        bytes32 digest = keccak256(
            abi.encodePacked("\x19\x01", domainSeparator, structHash)
        );
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(PK_PAYER, digest);
        bytes memory signature = abi.encodePacked(r, s, v);

        SettlementBatcher.SettlementRequest[]
            memory requests = new SettlementBatcher.SettlementRequest[](1);
        requests[0] = req;
        bytes[] memory signatures = new bytes[](1);
        signatures[0] = signature;

        batcher.processSettlements(requests, signatures);

        // Try again
        bool reverted = false;
        try batcher.processSettlements(requests, signatures) {
            reverted = false;
        } catch {
            reverted = true;
        }
        require(reverted, "replay prevented");
    }
}

// Minimal VM interface needed for signing
interface Vm {
    function sign(
        uint256 privateKey,
        bytes32 digest
    ) external returns (uint8 v, bytes32 r, bytes32 s);

    function addr(uint256 privateKey) external returns (address);

    function prank(address) external;
}
