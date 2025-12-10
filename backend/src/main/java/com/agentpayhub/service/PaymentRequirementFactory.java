package com.agentpayhub.service;

import com.agentpayhub.config.AgentPayProperties;
import com.agentpayhub.model.PaymentRequirementResponse;
import com.agentpayhub.model.ProviderEntity;
import com.agentpayhub.repository.ProviderRepository;
import java.math.BigInteger;
import org.springframework.stereotype.Component;
import org.web3j.crypto.Hash;

@Component
public class PaymentRequirementFactory {

    private final AgentPayProperties properties;
    private final ProviderRepository providerRepository;

    public PaymentRequirementFactory(AgentPayProperties properties, ProviderRepository providerRepository) {
        this.properties = properties;
        this.providerRepository = providerRepository;
    }

    public PaymentRequirementResponse buildRequirement(
            String providerAddress, String resourceId, BigInteger amount, String overrideToken) {
        PaymentRequirementResponse response = new PaymentRequirementResponse();
        response.setMessage("x402 payment required");
        response.setProviderAddress(providerAddress);
        response.setResourceId(resourceId);
        response.setRequiredAmount(amount.toString());
        response.setTokenAddress(overrideToken != null ? overrideToken : properties.getDefaultTokenAddress());
        response.setRouterAddress(properties.getRouterAddress());
        response.setChainId(properties.getChainId());
        return response;
    }

    public PaymentRequirementResponse buildRequirementForProvider(ProviderEntity provider, String resourceId) {
        if (provider == null) {
            return buildRequirement(
                    "0x0000000000000000000000000000000000000000",
                    resourceId,
                    BigInteger.valueOf(properties.getDefaultMinimumPaymentWei()),
                    properties.getDefaultTokenAddress());
        }
        BigInteger amount = resolveRequiredAmount(provider);
        return buildRequirement(provider.getProviderAddress(), resourceId, amount, provider.getTokenAddress());
    }

    public BigInteger resolveRequiredAmount(ProviderEntity provider) {
        Long base = provider != null ? provider.getBasePricePerCall() : null;
        if (base == null || base <= 0) {
            return BigInteger.valueOf(properties.getDefaultMinimumPaymentWei());
        }
        return BigInteger.valueOf(base);
    }

    public String getDemoProviderAddress() {
        return providerRepository.findAll().stream()
                .findFirst()
                .map(ProviderEntity::getProviderAddress)
                .orElse("0x0000000000000000000000000000000000000000");
    }

    public String getSentimentResourceId() {
        return Hash.sha3String("/api/demo/sentiment");
    }
}
