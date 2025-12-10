// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {Ownable} from "./utils/Ownable.sol";

/// @title ProviderRegistry
/// @notice Tracks API/data providers that support AgentPay payments
contract ProviderRegistry is Ownable {
    struct Provider {
        address providerAddress;
        address acceptedToken;
        uint256 basePricePerCall;
        string metadataURI;
        bool exists;
    }

    mapping(address => Provider) private providers;

    event ProviderRegistered(address indexed provider, address token, uint256 basePricePerCall, string metadataURI);
    event ProviderUpdated(address indexed provider, address token, uint256 basePricePerCall, string metadataURI);

    /// @notice Register the caller as a provider with pricing metadata
    function registerProvider(address token, uint256 basePricePerCall, string calldata metadataURI) external {
        Provider storage record = providers[msg.sender];
        require(!record.exists, "ALREADY_REGISTERED");
        require(token != address(0), "INVALID_TOKEN");
        providers[msg.sender] = Provider({
            providerAddress: msg.sender,
            acceptedToken: token,
            basePricePerCall: basePricePerCall,
            metadataURI: metadataURI,
            exists: true
        });
        emit ProviderRegistered(msg.sender, token, basePricePerCall, metadataURI);
    }

    /// @notice Update an existing provider entry
    function updateProvider(address token, uint256 basePricePerCall, string calldata metadataURI) external {
        Provider storage record = providers[msg.sender];
        require(record.exists, "NOT_REGISTERED");
        if (token != address(0)) {
            record.acceptedToken = token;
        }
        record.basePricePerCall = basePricePerCall;
        record.metadataURI = metadataURI;
        emit ProviderUpdated(msg.sender, record.acceptedToken, basePricePerCall, metadataURI);
    }

    /// @notice Fetch provider metadata
    function getProvider(address provider) external view returns (Provider memory) {
        return providers[provider];
    }

    /// @notice Check if a provider is active
    function isProvider(address provider) external view returns (bool) {
        return providers[provider].exists;
    }
}
