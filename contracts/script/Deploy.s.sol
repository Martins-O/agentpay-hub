// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {Script} from "forge-std/Script.sol";
import {ProviderRegistry} from "../src/ProviderRegistry.sol";
import {AgentPayRouter} from "../src/AgentPayRouter.sol";
import {SubscriptionManager} from "../src/SubscriptionManager.sol";

/// @notice Example deploy script executed with forge script --broadcast
contract Deploy is Script {
    function run() external {
        vm.startBroadcast();
        new ProviderRegistry();
        vm.stopBroadcast();
    }
}

/// @notice Deploy all contracts with a single broadcast
contract DeployAll is Script {
    function run() external {
        vm.startBroadcast();
        ProviderRegistry registry = new ProviderRegistry();
        new AgentPayRouter(address(registry), msg.sender, 500);
        new SubscriptionManager(address(registry));
        vm.stopBroadcast();
    }
}
