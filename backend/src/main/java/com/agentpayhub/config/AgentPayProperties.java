package com.agentpayhub.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "agentpay")
public class AgentPayProperties {
    private String rpcUrl = "https://evm.cronos.org";
    private String providerRegistryAddress;
    private String routerAddress;
    private String subscriptionManagerAddress;
    private String defaultTokenAddress;
    private Long chainId = 338L; // Cronos testnet default
    private Long indexerDelay = 15000L;

    public String getRpcUrl() {
        return rpcUrl;
    }

    public void setRpcUrl(String rpcUrl) {
        this.rpcUrl = rpcUrl;
    }

    public String getProviderRegistryAddress() {
        return providerRegistryAddress;
    }

    public void setProviderRegistryAddress(String providerRegistryAddress) {
        this.providerRegistryAddress = providerRegistryAddress;
    }

    public String getRouterAddress() {
        return routerAddress;
    }

    public void setRouterAddress(String routerAddress) {
        this.routerAddress = routerAddress;
    }

    public String getSubscriptionManagerAddress() {
        return subscriptionManagerAddress;
    }

    public void setSubscriptionManagerAddress(String subscriptionManagerAddress) {
        this.subscriptionManagerAddress = subscriptionManagerAddress;
    }

    public String getDefaultTokenAddress() {
        return defaultTokenAddress;
    }

    public void setDefaultTokenAddress(String defaultTokenAddress) {
        this.defaultTokenAddress = defaultTokenAddress;
    }

    public Long getChainId() {
        return chainId;
    }

    public void setChainId(Long chainId) {
        this.chainId = chainId;
    }

    public Long getIndexerDelay() {
        return indexerDelay;
    }

    public void setIndexerDelay(Long indexerDelay) {
        this.indexerDelay = indexerDelay;
    }
}
