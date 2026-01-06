// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {ProviderRegistry} from "./ProviderRegistry.sol";
import {AgentBudgetManager} from "./AgentBudgetManager.sol";
import {IERC20} from "./interfaces/IERC20.sol";
import {SafeERC20} from "./libraries/SafeERC20.sol";
import {Ownable} from "./utils/Ownable.sol";
import {ReentrancyGuard} from "./utils/ReentrancyGuard.sol";

/// @notice Batch payment payload used by routers and SDKs
struct BatchPaymentRequest {
    address provider;
    bytes32 resourceId;
    uint256 amount;
    address token;
    address payer;
}

/// @title AgentPayRouter
/// @notice Handles Cronos on-chain settlement for x402 style API access
/// @dev Assumes ERC-20 tokens behave according to the standard and do not charge fees.
/// Integrators should use fee-aware tokens cautiously.
contract AgentPayRouter is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant BPS_DENOMINATOR = 10_000;

    ProviderRegistry public immutable REGISTRY;
    AgentBudgetManager public budgetManager;
    address public feeRecipient;
    uint256 public protocolFeeBps;

    mapping(address => bool) public authorizedBatchers;

    event PaymentExecuted(
        address indexed provider,
        address indexed payer,
        bytes32 indexed resourceId,
        uint256 amount,
        address token,
        uint256 protocolFee,
        uint256 timestamp
    );

    event FeeRecipientUpdated(address indexed newRecipient);
    event ProtocolFeeUpdated(uint256 newFeeBps);
    event BudgetManagerUpdated(address indexed budgetManager);
    event BatcherUpdated(address indexed batcher, bool active);

    constructor(
        address registryAddress,
        address feeRecipient_,
        uint256 feeBps
    ) {
        require(registryAddress != address(0), "INVALID_REGISTRY");
        REGISTRY = ProviderRegistry(registryAddress);
        feeRecipient = feeRecipient_;
        _setProtocolFee(feeBps);
    }

    /// @notice Pay for a provider resource identified by a resourceId hash
    /// @dev Gas snapshot (forge 0.8.21): ~46k gas with cached metadata and 5% fee
    function payForResource(
        address provider,
        bytes32 resourceId,
        uint256 amount,
        address token
    ) external nonReentrant {
        _processPayment(provider, msg.sender, resourceId, amount, token);
    }

    /// @notice Aggregated settlement for multiple provider resources.
    /// @dev Hints allow off-chain caches to reduce registry lookups. Payer defaults to msg.sender when zero.
    /// Gas snapshot: base cost ~30k + ~20k per payment (excluding ERC20 transfer costs)
    function batchPayForResources(
        ProviderRegistry.ProviderCache[] calldata hints,
        BatchPaymentRequest[] calldata requests
    ) external nonReentrant {
        uint256 length = requests.length;
        require(length > 0, "EMPTY_BATCH");
        uint256 hintLength = hints.length;
        require(hintLength == 0 || hintLength == length, "HINT_MISMATCH");
        for (uint256 i; i < length; ) {
            BatchPaymentRequest calldata req = requests[i];
            address payer = req.payer == address(0) ? msg.sender : req.payer;

            // Security: Only allow arbitrary payer if msg.sender is authorized batcher
            if (payer != msg.sender) {
                require(authorizedBatchers[msg.sender], "UNAUTHORIZED_BATCHER");
            }

            if (hintLength == 0) {
                _processPayment(
                    req.provider,
                    payer,
                    req.resourceId,
                    req.amount,
                    req.token
                );
            } else {
                _processPaymentWithHint(
                    hints[i],
                    req.provider,
                    payer,
                    req.resourceId,
                    req.amount,
                    req.token
                );
            }
            unchecked {
                ++i;
            }
        }
    }

    /// @notice Admin can update fee recipient
    function setFeeRecipient(address newRecipient) external onlyOwner {
        feeRecipient = newRecipient;
        emit FeeRecipientUpdated(newRecipient);
    }

    /// @notice Admin can update protocol fee bps
    function setProtocolFee(uint256 newFeeBps) external onlyOwner {
        _setProtocolFee(newFeeBps);
    }

    /// @notice Set budget manager contract (admin only)
    function setBudgetManager(address budgetManager_) external onlyOwner {
        budgetManager = AgentBudgetManager(budgetManager_);
        emit BudgetManagerUpdated(budgetManager_);
        emit BudgetManagerUpdated(budgetManager_);
    }

    /// @notice Set authorized batcher (admin only)
    function setBatcher(address batcher, bool active) external onlyOwner {
        authorizedBatchers[batcher] = active;
        emit BatcherUpdated(batcher, active);
    }

    function _setProtocolFee(uint256 newFeeBps) internal {
        require(newFeeBps <= 1000, "FEE_TOO_HIGH");
        protocolFeeBps = newFeeBps;
        emit ProtocolFeeUpdated(newFeeBps);
    }

    function _processPayment(
        address provider,
        address payer,
        bytes32 resourceId,
        uint256 amount,
        address token
    ) internal {
        ProviderRegistry.ProviderCache memory info = REGISTRY
            .getProviderFastPath(provider);
        require(info.acceptedToken != address(0), "UNKNOWN_PROVIDER");
        require(info.acceptedToken == token, "TOKEN_MISMATCH");
        require(amount > 0, "ZERO_AMOUNT");
        require(provider != address(0), "INVALID_PROVIDER");

        // Budget check (if manager is set)
        if (address(budgetManager) != address(0)) {
            bool allowed = budgetManager.checkAndRecordSpend(
                payer,
                amount,
                token
            );
            require(allowed, "BUDGET_EXCEEDED");
        }

        IERC20(token).safeTransferFrom(payer, address(this), amount);
        _distribute(provider, payer, resourceId, amount, token);
    }

    function _processPaymentWithHint(
        ProviderRegistry.ProviderCache calldata hint,
        address provider,
        address payer,
        bytes32 resourceId,
        uint256 amount,
        address token
    ) internal {
        ProviderRegistry.ProviderCache memory info = hint.acceptedToken ==
            address(0)
            ? REGISTRY.getProviderFastPath(provider)
            : hint;
        require(info.acceptedToken != address(0), "UNKNOWN_PROVIDER");
        require(info.acceptedToken == token, "TOKEN_MISMATCH");
        require(amount > 0, "ZERO_AMOUNT");
        require(provider != address(0), "INVALID_PROVIDER");

        // Budget check (if manager is set)
        if (address(budgetManager) != address(0)) {
            bool allowed = budgetManager.checkAndRecordSpend(
                payer,
                amount,
                token
            );
            require(allowed, "BUDGET_EXCEEDED");
        }

        IERC20(token).safeTransferFrom(payer, address(this), amount);
        _distribute(provider, payer, resourceId, amount, token);
    }

    function _distribute(
        address provider,
        address payer,
        bytes32 resourceId,
        uint256 amount,
        address token
    ) internal {
        uint256 fee = (amount * protocolFeeBps) / BPS_DENOMINATOR;
        uint256 providerAmount = amount - fee;
        if (fee > 0 && feeRecipient != address(0)) {
            IERC20(token).safeTransfer(feeRecipient, fee);
        }
        IERC20(token).safeTransfer(provider, providerAmount);
        emit PaymentExecuted(
            provider,
            payer,
            resourceId,
            amount,
            token,
            fee,
            block.timestamp
        );
    }
}
