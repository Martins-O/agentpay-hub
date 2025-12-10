// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

/// @title Minimal ReentrancyGuard
/// @notice Protects functions from reentrant calls.
abstract contract ReentrancyGuard {
    uint256 private constant NOT_ENTERED = 1;
    uint256 private constant ENTERED = 2;
    uint256 private _status = NOT_ENTERED;

    modifier nonReentrant() {
        require(_status == NOT_ENTERED, "REENTRANCY_GUARD");
        _status = ENTERED;
        _;
        _status = NOT_ENTERED;
    }
}
