package com.agentpayhub.model;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class ProviderRequest {
    @NotBlank
    private String providerAddress;

    @NotBlank
    private String tokenAddress;

    @NotNull
    private Long basePricePerCall;

    private String metadataUri;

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
}
