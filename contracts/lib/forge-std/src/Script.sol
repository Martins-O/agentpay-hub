// SPDX-License-Identifier: MIT
pragma solidity >=0.6.2;

/// @dev Minimal subset of forge-std Script required for this repo
abstract contract Script {
    Vm constant vm = Vm(address(uint160(uint256(keccak256('hevm cheat code')))));
}

interface Vm {
    function startBroadcast() external;

    function stopBroadcast() external;
}
