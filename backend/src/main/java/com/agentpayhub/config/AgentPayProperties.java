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
    private Integer verificationPoolSize = 8;
    private CacheProperties cache = new CacheProperties();
    private RateLimitProperties rateLimit = new RateLimitProperties();
    private RpcRetryProperties rpcRetry = new RpcRetryProperties();
    private SecurityProperties security = new SecurityProperties();
    private Long defaultMinimumPaymentWei = 1_000_000_000_000_000L;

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

    public Integer getVerificationPoolSize() {
        return verificationPoolSize;
    }

    public void setVerificationPoolSize(Integer verificationPoolSize) {
        this.verificationPoolSize = verificationPoolSize;
    }

    public CacheProperties getCache() {
        return cache;
    }

    public void setCache(CacheProperties cache) {
        this.cache = cache;
    }

    public RateLimitProperties getRateLimit() {
        return rateLimit;
    }

    public void setRateLimit(RateLimitProperties rateLimit) {
        this.rateLimit = rateLimit;
    }

    public RpcRetryProperties getRpcRetry() {
        return rpcRetry;
    }

    public void setRpcRetry(RpcRetryProperties rpcRetry) {
        this.rpcRetry = rpcRetry;
    }

    public SecurityProperties getSecurity() {
        return security;
    }

    public void setSecurity(SecurityProperties security) {
        this.security = security;
    }

    public Long getDefaultMinimumPaymentWei() {
        return defaultMinimumPaymentWei;
    }

    public void setDefaultMinimumPaymentWei(Long defaultMinimumPaymentWei) {
        this.defaultMinimumPaymentWei = defaultMinimumPaymentWei;
    }

    public static class CacheProperties {
        private long providerTtlSeconds = 60;
        private long proofTtlSeconds = 180;
        private long providerCacheSize = 1000;
        private long proofCacheSize = 5000;

        public long getProviderTtlSeconds() {
            return providerTtlSeconds;
        }

        public void setProviderTtlSeconds(long providerTtlSeconds) {
            this.providerTtlSeconds = providerTtlSeconds;
        }

        public long getProofTtlSeconds() {
            return proofTtlSeconds;
        }

        public void setProofTtlSeconds(long proofTtlSeconds) {
            this.proofTtlSeconds = proofTtlSeconds;
        }

        public long getProviderCacheSize() {
            return providerCacheSize;
        }

        public void setProviderCacheSize(long providerCacheSize) {
            this.providerCacheSize = providerCacheSize;
        }

        public long getProofCacheSize() {
            return proofCacheSize;
        }

        public void setProofCacheSize(long proofCacheSize) {
            this.proofCacheSize = proofCacheSize;
        }
    }

    public static class RateLimitProperties {
        private int sentimentPerSecond = 5;
        private int providerPerMinute = 60;

        public int getSentimentPerSecond() {
            return sentimentPerSecond;
        }

        public void setSentimentPerSecond(int sentimentPerSecond) {
            this.sentimentPerSecond = sentimentPerSecond;
        }

        public int getProviderPerMinute() {
            return providerPerMinute;
        }

        public void setProviderPerMinute(int providerPerMinute) {
            this.providerPerMinute = providerPerMinute;
        }
    }

    public static class RpcRetryProperties {
        private int maxAttempts = 3;
        private long backoffMs = 200;

        public int getMaxAttempts() {
            return maxAttempts;
        }

        public void setMaxAttempts(int maxAttempts) {
            this.maxAttempts = maxAttempts;
        }

        public long getBackoffMs() {
            return backoffMs;
        }

        public void setBackoffMs(long backoffMs) {
            this.backoffMs = backoffMs;
        }
    }

    public static class SecurityProperties {
        private String providerUsername = "provider";
        private String providerPassword = "change-me";
        private java.util.List<String> allowedOrigins = java.util.List.of("http://localhost:3000");
        private int minConfirmations = 1;

        public String getProviderUsername() {
            return providerUsername;
        }

        public void setProviderUsername(String providerUsername) {
            this.providerUsername = providerUsername;
        }

        public String getProviderPassword() {
            return providerPassword;
        }

        public void setProviderPassword(String providerPassword) {
            this.providerPassword = providerPassword;
        }

        public java.util.List<String> getAllowedOrigins() {
            return allowedOrigins;
        }

        public void setAllowedOrigins(java.util.List<String> allowedOrigins) {
            this.allowedOrigins = allowedOrigins;
        }

        public int getMinConfirmations() {
            return minConfirmations;
        }

        public void setMinConfirmations(int minConfirmations) {
            this.minConfirmations = minConfirmations;
        }
    }
}
