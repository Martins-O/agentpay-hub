package com.agentpayhub.controller;

import com.agentpayhub.model.ProviderEntity;
import com.agentpayhub.model.ProviderRequest;
import com.agentpayhub.model.ProviderResponse;
import com.agentpayhub.service.ProviderService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/providers")
public class ProviderController {

    private final ProviderService providerService;

    public ProviderController(ProviderService providerService) {
        this.providerService = providerService;
    }

    @PostMapping
    public ResponseEntity<ProviderResponse> create(@Valid @RequestBody ProviderRequest request) {
        ProviderEntity entity = providerService.createOrUpdate(request);
        return ResponseEntity.ok(toResponse(entity));
    }

    @PutMapping("/{providerAddress}")
    public ResponseEntity<ProviderResponse> update(
            @PathVariable String providerAddress, @Valid @RequestBody ProviderRequest request) {
        request.setProviderAddress(providerAddress);
        ProviderEntity entity = providerService.createOrUpdate(request);
        return ResponseEntity.ok(toResponse(entity));
    }

    @GetMapping
    public List<ProviderResponse> list() {
        return providerService.findAll().stream().map(this::toResponse).collect(Collectors.toList());
    }

    @GetMapping("/{providerAddress}")
    public ResponseEntity<ProviderResponse> find(@PathVariable String providerAddress) {
        return providerService
                .findByAddress(providerAddress)
                .map(entity -> ResponseEntity.ok(toResponse(entity)))
                .orElse(ResponseEntity.notFound().build());
    }

    private ProviderResponse toResponse(ProviderEntity entity) {
        ProviderResponse response = new ProviderResponse();
        response.setId(entity.getId());
        response.setProviderAddress(entity.getProviderAddress());
        response.setTokenAddress(entity.getTokenAddress());
        response.setBasePricePerCall(entity.getBasePricePerCall());
        response.setMetadataUri(entity.getMetadataUri());
        response.setCreatedAt(entity.getCreatedAt());
        return response;
    }
}
