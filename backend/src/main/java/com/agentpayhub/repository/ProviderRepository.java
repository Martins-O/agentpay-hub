package com.agentpayhub.repository;

import com.agentpayhub.model.ProviderEntity;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProviderRepository extends JpaRepository<ProviderEntity, Long> {
    Optional<ProviderEntity> findByProviderAddressIgnoreCase(String providerAddress);
}
