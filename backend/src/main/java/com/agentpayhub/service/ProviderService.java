package com.agentpayhub.service;

import com.agentpayhub.model.ProviderEntity;
import com.agentpayhub.model.ProviderRequest;
import com.agentpayhub.repository.ProviderRepository;
import com.github.benmanes.caffeine.cache.Cache;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Service;

@Service
public class ProviderService {

    private final ProviderRepository repository;
    private final Cache<String, ProviderEntity> providerCache;

    public ProviderService(ProviderRepository repository, Cache<String, ProviderEntity> providerCache) {
        this.repository = repository;
        this.providerCache = providerCache;
    }

    public ProviderEntity createOrUpdate(ProviderRequest request) {
        ProviderEntity entity = repository
                .findByProviderAddressIgnoreCase(request.getProviderAddress())
                .orElseGet(ProviderEntity::new);
        entity.setProviderAddress(request.getProviderAddress());
        entity.setTokenAddress(request.getTokenAddress());
        entity.setBasePricePerCall(request.getBasePricePerCall());
        entity.setMetadataUri(request.getMetadataUri());
        entity.setUpdatedAt(Instant.now());
        if (entity.getCreatedAt() == null) {
            entity.setCreatedAt(Instant.now());
        }
        ProviderEntity saved = repository.save(entity);
        providerCache.put(request.getProviderAddress().toLowerCase(), saved);
        return saved;
    }

    public List<ProviderEntity> findAll() {
        return repository.findAll();
    }

    public Optional<ProviderEntity> findByAddress(String providerAddress) {
        String key = providerAddress.toLowerCase();
        ProviderEntity cached = providerCache.getIfPresent(key);
        if (cached != null) {
            return Optional.of(cached);
        }
        Optional<ProviderEntity> entity = repository.findByProviderAddressIgnoreCase(providerAddress);
        entity.ifPresent(value -> providerCache.put(key, value));
        return entity;
    }
}
