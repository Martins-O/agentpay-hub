// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {IERC20} from "./interfaces/IERC20.sol";
import {SafeERC20} from "./libraries/SafeERC20.sol";
import {ReentrancyGuard} from "./utils/ReentrancyGuard.sol";

/// @title EscrowSettlement
/// @notice Manages escrow-based settlements with dispute resolution for conditional payments
/// @dev Supports multi-party escrow with optional arbiter for disputes
contract EscrowSettlement is ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum EscrowStatus {
        Pending, // Funds locked, awaiting release
        Completed, // Released to provider
        Disputed, // Under dispute
        Refunded, // Refunded to agent
        Expired // Timeout expired, can be claimed
    }

    struct Escrow {
        address agent; // Agent who created escrow
        address provider; // Service provider
        address arbiter; // Optional dispute arbiter
        uint256 amount; // Escrowed amount
        address token; // ERC-20 token address
        bytes32 conditionHash; // Hash of condition to be met
        uint256 expiryTimestamp; // When escrow expires
        EscrowStatus status; // Current status
        uint256 createdAt; // Creation timestamp
        string metadata; // Optional metadata (IPFS hash, etc.)
    }

    struct DisputeInfo {
        string reason; // Dispute reason
        uint256 disputedAt; // When dispute was raised
        bool resolved; // Whether resolved
        bool releaseToProvider; // Resolution: true = provider, false = agent
    }

    // Escrow ID counter
    uint256 public escrowCount;

    // Escrow ID => Escrow data
    mapping(uint256 => Escrow) public escrows;

    // Escrow ID => Dispute info
    mapping(uint256 => DisputeInfo) public disputes;

    // Agent => list of their escrow IDs
    mapping(address => uint256[]) private agentEscrows;

    // Provider => list of their escrow IDs
    mapping(address => uint256[]) private providerEscrows;

    // Events
    event EscrowCreated(
        uint256 indexed escrowId,
        address indexed agent,
        address indexed provider,
        uint256 amount,
        address token,
        uint256 expiryTimestamp
    );

    event EscrowReleased(
        uint256 indexed escrowId,
        address indexed provider,
        uint256 amount
    );

    event EscrowRefunded(
        uint256 indexed escrowId,
        address indexed agent,
        uint256 amount
    );

    event EscrowDisputed(
        uint256 indexed escrowId,
        address indexed initiator,
        string reason
    );

    event DisputeResolved(
        uint256 indexed escrowId,
        address indexed arbiter,
        bool releaseToProvider
    );

    event EscrowExpired(uint256 indexed escrowId, address indexed claimer);

    /// @notice Create a new escrow
    /// @param provider Service provider address
    /// @param amount Amount to escrow
    /// @param token ERC-20 token address
    /// @param conditionHash Hash of the condition to be met
    /// @param timeoutSeconds Timeout in seconds (0 = no timeout)
    /// @param arbiter Optional arbiter address (address(0) for none)
    /// @param metadata Optional metadata string
    /// @return escrowId The created escrow ID
    function createEscrow(
        address provider,
        uint256 amount,
        address token,
        bytes32 conditionHash,
        uint256 timeoutSeconds,
        address arbiter,
        string calldata metadata
    ) external nonReentrant returns (uint256 escrowId) {
        require(provider != address(0), "INVALID_PROVIDER");
        require(amount > 0, "ZERO_AMOUNT");
        require(token != address(0), "INVALID_TOKEN");

        // Transfer tokens to escrow
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);

        escrowId = ++escrowCount;
        uint256 expiry = timeoutSeconds > 0
            ? block.timestamp + timeoutSeconds
            : type(uint256).max;

        escrows[escrowId] = Escrow({
            agent: msg.sender,
            provider: provider,
            arbiter: arbiter,
            amount: amount,
            token: token,
            conditionHash: conditionHash,
            expiryTimestamp: expiry,
            status: EscrowStatus.Pending,
            createdAt: block.timestamp,
            metadata: metadata
        });

        agentEscrows[msg.sender].push(escrowId);
        providerEscrows[provider].push(escrowId);

        emit EscrowCreated(
            escrowId,
            msg.sender,
            provider,
            amount,
            token,
            expiry
        );
    }

    /// @notice Release escrow to provider with proof
    /// @param escrowId Escrow ID
    /// @param proof Proof data (can be tx hash, signature, etc.)
    function releaseEscrow(
        uint256 escrowId,
        bytes calldata proof
    ) external nonReentrant {
        Escrow storage escrow = escrows[escrowId];
        require(escrow.status == EscrowStatus.Pending, "NOT_PENDING");
        require(msg.sender == escrow.agent, "ONLY_AGENT");

        // Verify proof matches condition hash (simplified - in production, implement proper verification)
        bytes32 proofHash = keccak256(proof);
        require(
            proofHash == escrow.conditionHash ||
                escrow.conditionHash == bytes32(0),
            "INVALID_PROOF"
        );

        escrow.status = EscrowStatus.Completed;
        IERC20(escrow.token).safeTransfer(escrow.provider, escrow.amount);

        emit EscrowReleased(escrowId, escrow.provider, escrow.amount);
    }

    /// @notice Release escrow without proof (agent trusts provider)
    /// @param escrowId Escrow ID
    function releaseEscrowDirect(uint256 escrowId) external nonReentrant {
        Escrow storage escrow = escrows[escrowId];
        require(escrow.status == EscrowStatus.Pending, "NOT_PENDING");
        require(msg.sender == escrow.agent, "ONLY_AGENT");

        escrow.status = EscrowStatus.Completed;
        IERC20(escrow.token).safeTransfer(escrow.provider, escrow.amount);

        emit EscrowReleased(escrowId, escrow.provider, escrow.amount);
    }

    /// @notice Refund escrow to agent (only if provider agrees or timeout)
    /// @param escrowId Escrow ID
    function refundEscrow(uint256 escrowId) external nonReentrant {
        Escrow storage escrow = escrows[escrowId];
        require(escrow.status == EscrowStatus.Pending, "NOT_PENDING");
        require(
            msg.sender == escrow.agent || msg.sender == escrow.provider,
            "UNAUTHORIZED"
        );

        // Agent can refund if provider agrees OR if expired
        if (msg.sender == escrow.agent) {
            require(block.timestamp >= escrow.expiryTimestamp, "NOT_EXPIRED");
        }

        escrow.status = EscrowStatus.Refunded;
        IERC20(escrow.token).safeTransfer(escrow.agent, escrow.amount);

        emit EscrowRefunded(escrowId, escrow.agent, escrow.amount);
    }

    /// @notice Raise a dispute on an escrow
    /// @param escrowId Escrow ID
    /// @param reason Dispute reason
    function disputeEscrow(uint256 escrowId, string calldata reason) external {
        Escrow storage escrow = escrows[escrowId];
        require(escrow.status == EscrowStatus.Pending, "NOT_PENDING");
        require(
            msg.sender == escrow.agent || msg.sender == escrow.provider,
            "UNAUTHORIZED"
        );
        require(escrow.arbiter != address(0), "NO_ARBITER");

        escrow.status = EscrowStatus.Disputed;
        disputes[escrowId] = DisputeInfo({
            reason: reason,
            disputedAt: block.timestamp,
            resolved: false,
            releaseToProvider: false
        });

        emit EscrowDisputed(escrowId, msg.sender, reason);
    }

    /// @notice Resolve a dispute (arbiter only)
    /// @param escrowId Escrow ID
    /// @param releaseToProvider If true, release to provider; if false, refund to agent
    function resolveDispute(
        uint256 escrowId,
        bool releaseToProvider
    ) external nonReentrant {
        Escrow storage escrow = escrows[escrowId];
        require(escrow.status == EscrowStatus.Disputed, "NOT_DISPUTED");
        require(msg.sender == escrow.arbiter, "ONLY_ARBITER");

        DisputeInfo storage dispute = disputes[escrowId];
        dispute.resolved = true;
        dispute.releaseToProvider = releaseToProvider;

        if (releaseToProvider) {
            escrow.status = EscrowStatus.Completed;
            IERC20(escrow.token).safeTransfer(escrow.provider, escrow.amount);
            emit EscrowReleased(escrowId, escrow.provider, escrow.amount);
        } else {
            escrow.status = EscrowStatus.Refunded;
            IERC20(escrow.token).safeTransfer(escrow.agent, escrow.amount);
            emit EscrowRefunded(escrowId, escrow.agent, escrow.amount);
        }

        emit DisputeResolved(escrowId, msg.sender, releaseToProvider);
    }

    /// @notice Claim expired escrow (anyone can trigger after expiry)
    /// @param escrowId Escrow ID
    function claimExpired(uint256 escrowId) external nonReentrant {
        Escrow storage escrow = escrows[escrowId];
        require(escrow.status == EscrowStatus.Pending, "NOT_PENDING");
        require(block.timestamp >= escrow.expiryTimestamp, "NOT_EXPIRED");
        require(escrow.expiryTimestamp != type(uint256).max, "NO_EXPIRY");

        escrow.status = EscrowStatus.Expired;
        // Default: refund to agent on expiry
        IERC20(escrow.token).safeTransfer(escrow.agent, escrow.amount);

        emit EscrowExpired(escrowId, msg.sender);
        emit EscrowRefunded(escrowId, escrow.agent, escrow.amount);
    }

    /// @notice Get escrow details
    /// @param escrowId Escrow ID
    /// @return escrow Escrow data
    function getEscrow(
        uint256 escrowId
    ) external view returns (Escrow memory escrow) {
        return escrows[escrowId];
    }

    /// @notice Get dispute details
    /// @param escrowId Escrow ID
    /// @return dispute Dispute data
    function getDispute(
        uint256 escrowId
    ) external view returns (DisputeInfo memory dispute) {
        return disputes[escrowId];
    }

    /// @notice Get all escrow IDs for an agent
    /// @param agent Agent address
    /// @return escrowIds Array of escrow IDs
    function getAgentEscrows(
        address agent
    ) external view returns (uint256[] memory escrowIds) {
        return agentEscrows[agent];
    }

    /// @notice Get all escrow IDs for a provider
    /// @param provider Provider address
    /// @return escrowIds Array of escrow IDs
    function getProviderEscrows(
        address provider
    ) external view returns (uint256[] memory escrowIds) {
        return providerEscrows[provider];
    }

    /// @notice Check if escrow is expired
    /// @param escrowId Escrow ID
    /// @return expired Whether escrow has expired
    function isExpired(uint256 escrowId) external view returns (bool expired) {
        Escrow memory escrow = escrows[escrowId];
        return
            block.timestamp >= escrow.expiryTimestamp &&
            escrow.expiryTimestamp != type(uint256).max;
    }
}
