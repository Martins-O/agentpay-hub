// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {ProviderRegistry} from "./ProviderRegistry.sol";
import {IERC20} from "./interfaces/IERC20.sol";
import {SafeERC20} from "./libraries/SafeERC20.sol";
import {Ownable} from "./utils/Ownable.sol";

/// @title AgentPayRouter
/// @notice Handles Cronos on-chain settlement for x402 style API access
contract AgentPayRouter is Ownable {
    using SafeERC20 for IERC20;

    uint256 public constant BPS_DENOMINATOR = 10_000;

    ProviderRegistry public immutable REGISTRY;
    address public feeRecipient;
    uint256 public protocolFeeBps;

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

    constructor(address registryAddress, address feeRecipient_, uint256 feeBps) {
        require(registryAddress != address(0), "INVALID_REGISTRY");
        REGISTRY = ProviderRegistry(registryAddress);
        feeRecipient = feeRecipient_;
        _setProtocolFee(feeBps);
    }

    /// @notice Pay for a provider resource identified by a resourceId hash
    function payForResource(address provider, bytes32 resourceId, uint256 amount, address token) external {
        require(REGISTRY.isProvider(provider), "UNKNOWN_PROVIDER");
        ProviderRegistry.Provider memory info = REGISTRY.getProvider(provider);
        require(info.acceptedToken == token, "TOKEN_MISMATCH");
        require(amount > 0, "ZERO_AMOUNT");

        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);

        uint256 fee = (amount * protocolFeeBps) / BPS_DENOMINATOR;
        uint256 providerAmount = amount - fee;

        if (fee > 0 && feeRecipient != address(0)) {
            IERC20(token).safeTransfer(feeRecipient, fee);
        }
        IERC20(token).safeTransfer(provider, providerAmount);

        emit PaymentExecuted(provider, msg.sender, resourceId, amount, token, fee, block.timestamp);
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

    function _setProtocolFee(uint256 newFeeBps) internal {
        require(newFeeBps <= 1000, "FEE_TOO_HIGH");
        protocolFeeBps = newFeeBps;
        emit ProtocolFeeUpdated(newFeeBps);
    }
}
