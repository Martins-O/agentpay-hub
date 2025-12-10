package com.agentpayhub;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import com.agentpayhub.model.ProviderEntity;
import com.agentpayhub.model.ProviderRequest;
import com.agentpayhub.repository.ProviderRepository;
import com.agentpayhub.service.ProviderService;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

class ProviderServiceTest {

    @Mock
    private ProviderRepository repository;

    private ProviderService service;
    private Cache<String, ProviderEntity> cache;

    @BeforeEach
    void setup() {
        MockitoAnnotations.openMocks(this);
        cache = Caffeine.newBuilder().build();
        service = new ProviderService(repository, cache);
    }

    @Test
    void createOrUpdateCreatesRecord() {
        ProviderRequest request = new ProviderRequest();
        request.setProviderAddress("0xabc");
        request.setTokenAddress("0xtoken");
        request.setBasePricePerCall(100L);
        when(repository.findByProviderAddressIgnoreCase("0xabc")).thenReturn(Optional.empty());
        ProviderEntity saved = new ProviderEntity();
        saved.setProviderAddress("0xabc");
        when(repository.save(org.mockito.ArgumentMatchers.any(ProviderEntity.class))).thenReturn(saved);

        ProviderEntity entity = service.createOrUpdate(request);
        assertThat(entity.getProviderAddress()).isEqualTo("0xabc");
    }
}
