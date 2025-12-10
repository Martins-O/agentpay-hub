package com.agentpayhub.config;

import com.agentpayhub.model.ProviderEntity;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import java.time.Duration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class CacheConfig {

    @Bean
    public Cache<String, Boolean> paymentProofCache(AgentPayProperties properties) {
        AgentPayProperties.CacheProperties cacheProps = properties.getCache();
        return Caffeine.newBuilder()
                .expireAfterWrite(Duration.ofSeconds(cacheProps.getProofTtlSeconds()))
                .maximumSize(cacheProps.getProofCacheSize())
                .recordStats()
                .build();
    }

    @Bean
    public Cache<String, ProviderEntity> providerMetadataCache(AgentPayProperties properties) {
        AgentPayProperties.CacheProperties cacheProps = properties.getCache();
        return Caffeine.newBuilder()
                .expireAfterWrite(Duration.ofSeconds(cacheProps.getProviderTtlSeconds()))
                .maximumSize(cacheProps.getProviderCacheSize())
                .recordStats()
                .build();
    }
}
