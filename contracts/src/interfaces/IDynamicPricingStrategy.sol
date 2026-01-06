// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

/// @title IDynamicPricingStrategy
/// @notice Interface for dynamic pricing strategies in subscriptions
interface IDynamicPricingStrategy {
    /// @notice Calculate the price for a subscription
    /// @param provider The provider offering the plan
    /// @param user The user subscribing
    /// @param planId The ID of the plan
    /// @param basePrice The base price configured in the plan
    /// @return finalPrice The actual price to charge
    function getPrice(
        address provider,
        address user,
        uint256 planId,
        uint256 basePrice
    ) external view returns (uint256 finalPrice);
}
