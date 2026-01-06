// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {AgentPayRouter, BatchPaymentRequest, ProviderRegistry} from "./AgentPayRouter.sol";
import {Ownable} from "./utils/Ownable.sol";
import {ReentrancyGuard} from "./utils/ReentrancyGuard.sol";

/// @title SettlementBatcher
/// @notice Handles meta-transactions for AgentPay
contract SettlementBatcher is Ownable, ReentrancyGuard {
    AgentPayRouter public immutable ROUTER;

    struct SettlementRequest {
        address payer;
        address provider;
        bytes32 resourceId;
        uint256 amount;
        address token;
        uint256 nonce;
        uint256 deadline;
    }

    bytes32 public constant DOMAIN_TYPEHASH =
        keccak256(
            "EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"
        );

    bytes32 public constant SETTLEMENT_TYPEHASH =
        keccak256(
            "SettlementRequest(address payer,address provider,bytes32 resourceId,uint256 amount,address token,uint256 nonce,uint256 deadline)"
        );

    bytes32 public immutable DOMAIN_SEPARATOR;

    mapping(address => uint256) public nonces;

    event SettlementExecuted(
        address indexed payer,
        uint256 indexed nonce,
        bytes32 resourceId
    );

    constructor(address routerAddress) {
        require(routerAddress != address(0), "INVALID_ROUTER");
        ROUTER = AgentPayRouter(routerAddress);

        DOMAIN_SEPARATOR = keccak256(
            abi.encode(
                DOMAIN_TYPEHASH,
                keccak256("AgentPaySettlement"),
                keccak256("1"),
                block.chainid,
                address(this)
            )
        );
    }

    /// @notice Process multiple signed settlement requests
    function processSettlements(
        SettlementRequest[] calldata requests,
        bytes[] calldata signatures
    ) external nonReentrant {
        require(requests.length > 0, "EMPTY_BATCH");
        require(requests.length == signatures.length, "LENGTH_MISMATCH");

        BatchPaymentRequest[] memory batch = new BatchPaymentRequest[](
            requests.length
        );
        ProviderRegistry.ProviderCache[]
            memory hints = new ProviderRegistry.ProviderCache[](0);

        for (uint256 i = 0; i < requests.length; i++) {
            _verifyAndProcess(requests[i], signatures[i]);

            batch[i] = BatchPaymentRequest({
                provider: requests[i].provider,
                resourceId: requests[i].resourceId,
                amount: requests[i].amount,
                token: requests[i].token,
                payer: requests[i].payer
            });
        }

        ROUTER.batchPayForResources(hints, batch);
    }

    function _verifyAndProcess(
        SettlementRequest calldata req,
        bytes calldata signature
    ) internal {
        require(block.timestamp <= req.deadline, "EXPIRED");
        require(nonces[req.payer] == req.nonce, "INVALID_NONCE");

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
            abi.encodePacked("\x19\x01", DOMAIN_SEPARATOR, structHash)
        );

        address signer = _recoverSigner(digest, signature);
        require(signer == req.payer, "INVALID_SIGNATURE");

        // Increment nonce
        nonces[req.payer]++;

        emit SettlementExecuted(req.payer, req.nonce, req.resourceId);
    }

    function _recoverSigner(
        bytes32 digest,
        bytes calldata signature
    ) internal pure returns (address) {
        require(signature.length == 65, "INVALID_SIG_LENGTH");
        bytes32 r;
        bytes32 s;
        uint8 v;
        assembly {
            r := calldataload(signature.offset)
            s := calldataload(add(signature.offset, 32))
            v := byte(0, calldataload(add(signature.offset, 64)))
        }
        return ecrecover(digest, v, r, s);
    }
}
