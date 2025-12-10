package com.agentpayhub.service;

import com.agentpayhub.config.AgentPayProperties;
import io.github.resilience4j.ratelimiter.RateLimiter;
import io.github.resilience4j.ratelimiter.RateLimiterConfig;
import java.time.Duration;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;

@Service
public class RateLimitService {

    private final RateLimiter globalSentimentLimiter;
    private final ConcurrentHashMap<String, RateLimiter> providerLimiters = new ConcurrentHashMap<>();
    private final AgentPayProperties properties;

    public RateLimitService(AgentPayProperties properties) {
        this.properties = properties;
        this.globalSentimentLimiter = RateLimiter.of(
                "sentiment-global",
                RateLimiterConfig.custom()
                        .limitForPeriod(properties.getRateLimit().getSentimentPerSecond())
                        .limitRefreshPeriod(Duration.ofSeconds(1))
                        .timeoutDuration(Duration.ZERO)
                        .build());
    }

    public void guardSentimentEndpoint(String providerAddress) {
        if (!globalSentimentLimiter.acquirePermission()) {
            throw new RateLimitExceededException("global-sentiment");
        }
        String key = providerAddress == null ? "unknown" : providerAddress.toLowerCase();
        RateLimiter limiter = providerLimiters.computeIfAbsent(key, this::buildProviderLimiter);
        if (!limiter.acquirePermission()) {
            throw new RateLimitExceededException("provider-" + key);
        }
    }

    private RateLimiter buildProviderLimiter(String providerKey) {
        return RateLimiter.of(
                "provider-" + providerKey,
                RateLimiterConfig.custom()
                        .limitForPeriod(properties.getRateLimit().getProviderPerMinute())
                        .limitRefreshPeriod(Duration.ofMinutes(1))
                        .timeoutDuration(Duration.ZERO)
                        .build());
    }

    public static class RateLimitExceededException extends RuntimeException {
        public RateLimitExceededException(String scope) {
            super(scope);
        }
    }
}
