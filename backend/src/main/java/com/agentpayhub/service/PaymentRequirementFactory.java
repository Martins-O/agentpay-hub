package com.agentpayhub.service;

import com.agentpayhub.config.AgentPayProperties;
import com.agentpayhub.model.PaymentRequirementResponse;
import com.agentpayhub.repository.ProviderRepository;
import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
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

    public PaymentRequirementResponse buildRequirement(String providerAddress, String resourceId, BigInteger amount) {
        PaymentRequirementResponse response = new PaymentRequirementResponse();
        response.setMessage("x402 payment required");
        response.setProviderAddress(providerAddress);
        response.setResourceId(resourceId);
        response.setRequiredAmount(amount.toString());
        response.setTokenAddress(properties.getDefaultTokenAddress());
        response.setRouterAddress(properties.getRouterAddress());
        response.setChainId(properties.getChainId());
        return response;
    }

    public String getDemoProviderAddress() {
        return providerRepository.findAll().stream()
                .findFirst()
                .map(provider -> provider.getProviderAddress())
                .orElse("0x0000000000000000000000000000000000000000");
    }

    public String getSentimentResourceId() {
        return Hash.sha3String("/api/demo/sentiment");
    }
}
