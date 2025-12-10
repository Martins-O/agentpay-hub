// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {Ownable} from "./utils/Ownable.sol";

/// @title ProviderRegistry
/// @notice Tracks API/data providers that support AgentPay payments
contract ProviderRegistry is Ownable {
    struct Provider {
        address acceptedToken;
        uint96 basePricePerCall;
        string metadataUri;
        bool exists;
    }

    struct ProviderCache {
        address acceptedToken;
        uint96 basePricePerCall;
        bytes32 metadataHash;
    }

    mapping(address => Provider) private providers;
    mapping(address => ProviderCache) private providerCache;

    event ProviderRegistered(address indexed provider, address token, uint256 basePricePerCall, string metadataUri);
    event ProviderUpdated(address indexed provider, address token, uint256 basePricePerCall, string metadataUri);
    event ProviderCacheUpdated(address indexed provider, address token, uint96 basePricePerCall, bytes32 metadataHash);

    /// @notice Register the caller as a provider with pricing metadata
    /// @dev Assumes the accepted token follows the ERC-20 standard without transferring fees.
    function registerProvider(address token, uint256 basePricePerCall, string calldata metadataUri) external {
        Provider storage record = providers[msg.sender];
        require(!record.exists, "ALREADY_REGISTERED");
        require(token != address(0), "INVALID_TOKEN");
        require(basePricePerCall <= type(uint96).max, "PRICE_TOO_HIGH");
        providers[msg.sender] = Provider({
            acceptedToken: token,
            basePricePerCall: uint96(basePricePerCall),
            metadataUri: metadataUri,
            exists: true
        });
        emit ProviderRegistered(msg.sender, token, basePricePerCall, metadataUri);
        _updateCache(msg.sender);
    }

    /// @notice Update an existing provider entry
    function updateProvider(address token, uint256 basePricePerCall, string calldata metadataUri) external {
        Provider storage record = providers[msg.sender];
        require(record.exists, "NOT_REGISTERED");
        if (token != address(0)) {
            record.acceptedToken = token;
        }
        if (basePricePerCall > 0) {
            require(basePricePerCall <= type(uint96).max, "PRICE_TOO_HIGH");
            record.basePricePerCall = uint96(basePricePerCall);
        }
        record.metadataUri = metadataUri;
        emit ProviderUpdated(msg.sender, record.acceptedToken, basePricePerCall, metadataUri);
        _updateCache(msg.sender);
    }

    /// @notice Fetch provider metadata
    function getProvider(address provider) external view returns (Provider memory) {
        return providers[provider];
    }

    function getProviderFastPath(address provider) external view returns (ProviderCache memory) {
        return providerCache[provider];
    }

    /// @notice Check if a provider is active
    function isProvider(address provider) external view returns (bool) {
        return providers[provider].exists;
    }

    function _updateCache(address provider) internal {
        Provider storage record = providers[provider];
        bytes32 metadataHash = keccak256(bytes(record.metadataUri));
        providerCache[provider] = ProviderCache({
            acceptedToken: record.acceptedToken,
            basePricePerCall: record.basePricePerCall,
            metadataHash: metadataHash
        });
        emit ProviderCacheUpdated(provider, record.acceptedToken, record.basePricePerCall, metadataHash);
    }
}
