package com.agentpayhub.model;

import java.time.Instant;

public class ProviderResponse {
    private Long id;
    private String providerAddress;
    private String tokenAddress;
    private Long basePricePerCall;
    private String metadataUri;
    private Instant createdAt;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getProviderAddress() {
        return providerAddress;
    }

    public void setProviderAddress(String providerAddress) {
        this.providerAddress = providerAddress;
    }

    public String getTokenAddress() {
        return tokenAddress;
    }

    public void setTokenAddress(String tokenAddress) {
        this.tokenAddress = tokenAddress;
    }

    public Long getBasePricePerCall() {
        return basePricePerCall;
    }

    public void setBasePricePerCall(Long basePricePerCall) {
        this.basePricePerCall = basePricePerCall;
    }

    public String getMetadataUri() {
        return metadataUri;
    }

    public void setMetadataUri(String metadataUri) {
        this.metadataUri = metadataUri;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
