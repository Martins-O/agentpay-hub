// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import {ProviderRegistry} from "../src/ProviderRegistry.sol";

contract ProviderRegistryTest {
    ProviderRegistry internal registry;
    ProviderActor internal provider;

    constructor() {
        registry = new ProviderRegistry();
        provider = new ProviderActor();
    }

    function testRegisterAndCache() public {
        provider.register(registry, address(1), 1 ether, "ipfs://one");
        ProviderRegistry.Provider memory info = registry.getProvider(address(provider));
        require(info.exists, "provider missing");
        require(info.basePricePerCall == 1 ether, "price mismatch");

        ProviderRegistry.ProviderCache memory cache = registry.getProviderFastPath(address(provider));
        require(cache.acceptedToken == address(1), "cache token");
        require(cache.metadataHash == keccak256(bytes("ipfs://one")), "cache hash");
    }

    function testUpdateRefreshesCache() public {
        provider.register(registry, address(2), 1 ether, "ipfs://meta");
        provider.update(registry, address(3), 2 ether, "ipfs://meta2");
        ProviderRegistry.Provider memory info = registry.getProvider(address(provider));
        require(info.acceptedToken == address(3), "update token");
        require(info.basePricePerCall == 2 ether, "update price");

        ProviderRegistry.ProviderCache memory cache = registry.getProviderFastPath(address(provider));
        require(cache.acceptedToken == address(3), "cache token updated");
        require(cache.metadataHash == keccak256(bytes("ipfs://meta2")), "cache metadata updated");
    }

    function testCannotRegisterTwice() public {
        provider.register(registry, address(1), 1 ether, "first");
        bool reverted = false;
        try provider.register(registry, address(1), 1 ether, "second") {
            reverted = false;
        } catch {
            reverted = true;
        }
        require(reverted, "expected revert on duplicate register");
    }

    function testRejectsHighPrice() public {
        uint256 highPrice = uint256(type(uint96).max) + 1;
        bool reverted = false;
        try provider.register(registry, address(1), highPrice, "expensive") {
            reverted = false;
        } catch {
            reverted = true;
        }
        require(reverted, "expected price limit revert");
    }

    function testUpdateRejectsHighPrice() public {
        provider.register(registry, address(2), 1 ether, "meta");
        uint256 highPrice = uint256(type(uint96).max) + 1;
        bool reverted = false;
        try provider.update(registry, address(2), highPrice, "new") {
            reverted = false;
        } catch {
            reverted = true;
        }
        require(reverted, "expected update price limit");
    }
}

contract ProviderActor {
    function register(ProviderRegistry registry, address token, uint256 price, string calldata metadata) external {
        registry.registerProvider(token, price, metadata);
    }

    function update(ProviderRegistry registry, address token, uint256 price, string calldata metadata) external {
        registry.updateProvider(token, price, metadata);
    }
}
