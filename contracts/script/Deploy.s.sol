// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {Script, console2} from "forge-std/Script.sol";
import {ProviderRegistry} from "../src/ProviderRegistry.sol";
import {AgentPayRouter} from "../src/AgentPayRouter.sol";
import {AgentBudgetManager} from "../src/AgentBudgetManager.sol";
import {EscrowSettlement} from "../src/EscrowSettlement.sol";
import {SubscriptionManager} from "../src/SubscriptionManager.sol";
import {SettlementBatcher} from "../src/SettlementBatcher.sol";

// Mock Token for Testnet
import {MockERC20} from "../test/mocks/MockERC20.sol";

contract DeployScript is Script {
    function setUp() public {}

    function run() public {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        console2.log("Deploying contracts with account:", deployer);

        vm.startBroadcast(deployerPrivateKey);

        // 1. Deploy Mock Token (if needed for testnet)
        MockERC20 token = new MockERC20("Cronos Test Token", "TCRO");
        console2.log("MockERC20 deployed at:", address(token));

        // Mint some tokens to deployer for testing
        token.mint(deployer, 1000000 ether);

        // 2. Deploy ProviderRegistry
        ProviderRegistry registry = new ProviderRegistry();
        console2.log("ProviderRegistry deployed at:", address(registry));

        // 3. Deploy AgentPayRouter
        // Fee recipient is initially the deployer
        AgentPayRouter router = new AgentPayRouter(
            address(registry),
            deployer,
            100 // 1% Protocol Fee
        );
        console2.log("AgentPayRouter deployed at:", address(router));

        // 4. Deploy AgentBudgetManager
        AgentBudgetManager budgetManager = new AgentBudgetManager(
            address(router)
        );
        console2.log("AgentBudgetManager deployed at:", address(budgetManager));

        // 5. Deploy EscrowSettlement
        EscrowSettlement escrow = new EscrowSettlement(address(router));
        console2.log("EscrowSettlement deployed at:", address(escrow));

        // 6. Deploy SubscriptionManager
        SubscriptionManager subManager = new SubscriptionManager(
            address(router)
        );
        console2.log("SubscriptionManager deployed at:", address(subManager));

        // 7. Deploy SettlementBatcher
        SettlementBatcher batcher = new SettlementBatcher(address(router));
        console2.log("SettlementBatcher deployed at:", address(batcher));

        // --- Configuration & Wiring ---

        // Connect Budget Manager to Router
        router.setBudgetManager(address(budgetManager));
        console2.log("Router: BudgetManager set");

        // Authorize Router in Budget Manager (should be done by constructor but checking logic)
        // Check constructor of AgentBudgetManager: it sets router in constructor.
        // But does it restrict callers? Yes, 'onlyAuthorizedRouter'.

        // Authorize Batcher in Router
        router.setBatcher(address(batcher), true);
        console2.log("Router: SettlementBatcher authorized");

        // Register default provider (optional, for demo)
        registry.registerProvider(
            address(token),
            1 ether,
            "ipfs://default-provider"
        );
        console2.log("Default Provider Registered");

        vm.stopBroadcast();
    }
}
