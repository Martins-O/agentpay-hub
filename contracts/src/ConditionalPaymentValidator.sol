// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

/// @title ConditionalPaymentValidator
/// @notice Validates conditions before releasing escrow payments
/// @dev Supports multiple validation types: data quality, oracle, multi-sig, time-based
contract ConditionalPaymentValidator {
    enum ValidationType {
        DataQuality, // Validate data quality thresholds
        Oracle, // Oracle-based confirmation
        MultiSig, // Multi-signature approval
        TimeBased // Time-based conditions
    }

    struct Validation {
        ValidationType validationType;
        bytes32 conditionHash;
        bool validated;
        uint256 validatedAt;
        address validator;
    }

    // Condition hash => Validation data
    mapping(bytes32 => Validation) public validations;

    // Authorized validators for each validation type
    mapping(ValidationType => mapping(address => bool))
        public authorizedValidators;

    // Contract owner
    address public owner;

    // Events
    event ValidationRegistered(
        bytes32 indexed conditionHash,
        ValidationType validationType
    );
    event ValidationCompleted(
        bytes32 indexed conditionHash,
        address indexed validator
    );
    event ValidatorAuthorized(
        ValidationType validationType,
        address indexed validator,
        bool authorized
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "ONLY_OWNER");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    /// @notice Register a new validation condition
    /// @param conditionHash Hash of the condition
    /// @param validationType Type of validation required
    function registerValidation(
        bytes32 conditionHash,
        ValidationType validationType
    ) external {
        require(
            validations[conditionHash].conditionHash == bytes32(0),
            "ALREADY_REGISTERED"
        );

        validations[conditionHash] = Validation({
            validationType: validationType,
            conditionHash: conditionHash,
            validated: false,
            validatedAt: 0,
            validator: address(0)
        });

        emit ValidationRegistered(conditionHash, validationType);
    }

    /// @notice Validate a condition (authorized validators only)
    /// @param conditionHash Hash of the condition
    /// @param proof Proof data for validation
    function validateCondition(
        bytes32 conditionHash,
        bytes calldata proof
    ) external {
        Validation storage validation = validations[conditionHash];
        require(validation.conditionHash != bytes32(0), "NOT_REGISTERED");
        require(!validation.validated, "ALREADY_VALIDATED");
        require(
            authorizedValidators[validation.validationType][msg.sender],
            "UNAUTHORIZED"
        );

        // Perform validation based on type
        bool isValid = false;

        if (validation.validationType == ValidationType.DataQuality) {
            isValid = _validateDataQuality(proof);
        } else if (validation.validationType == ValidationType.Oracle) {
            isValid = _validateOracle(proof);
        } else if (validation.validationType == ValidationType.MultiSig) {
            isValid = _validateMultiSig(proof);
        } else if (validation.validationType == ValidationType.TimeBased) {
            isValid = _validateTimeBased(proof);
        }

        require(isValid, "VALIDATION_FAILED");

        validation.validated = true;
        validation.validatedAt = block.timestamp;
        validation.validator = msg.sender;

        emit ValidationCompleted(conditionHash, msg.sender);
    }

    /// @notice Check if a condition is validated
    /// @param conditionHash Hash of the condition
    /// @return validated Whether condition is validated
    function isValidated(
        bytes32 conditionHash
    ) external view returns (bool validated) {
        return validations[conditionHash].validated;
    }

    /// @notice Authorize a validator for a specific validation type
    /// @param validationType Type of validation
    /// @param validator Validator address
    /// @param authorized Whether to authorize
    function authorizeValidator(
        ValidationType validationType,
        address validator,
        bool authorized
    ) external onlyOwner {
        authorizedValidators[validationType][validator] = authorized;
        emit ValidatorAuthorized(validationType, validator, authorized);
    }

    // Internal validation functions

    function _validateDataQuality(
        bytes calldata proof
    ) internal pure returns (bool) {
        // Simplified: check if proof length meets minimum threshold
        // In production, implement actual data quality checks
        return proof.length >= 32;
    }

    function _validateOracle(
        bytes calldata proof
    ) internal pure returns (bool) {
        // Simplified: verify oracle signature
        // In production, verify actual oracle signature
        return proof.length >= 65; // Signature length
    }

    function _validateMultiSig(
        bytes calldata proof
    ) internal pure returns (bool) {
        // Simplified: check for multiple signatures
        // In production, verify M-of-N signatures
        return proof.length >= 130; // At least 2 signatures
    }

    function _validateTimeBased(
        bytes calldata proof
    ) internal view returns (bool) {
        // Simplified: check if current time meets condition
        // In production, decode time condition from proof
        if (proof.length < 32) return false;
        uint256 targetTime = abi.decode(proof, (uint256));
        return block.timestamp >= targetTime;
    }
}
