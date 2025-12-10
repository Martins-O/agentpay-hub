package com.agentpayhub.service;

import com.agentpayhub.model.ProviderEntity;
import com.agentpayhub.model.ProviderRequest;
import com.agentpayhub.repository.ProviderRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Service;

@Service
public class ProviderService {

    private final ProviderRepository repository;

    public ProviderService(ProviderRepository repository) {
        this.repository = repository;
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
        return repository.save(entity);
    }

    public List<ProviderEntity> findAll() {
        return repository.findAll();
    }

    public Optional<ProviderEntity> findByAddress(String providerAddress) {
        return repository.findByProviderAddressIgnoreCase(providerAddress);
    }
}
