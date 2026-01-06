package com.agentpayhub.controller;

import com.agentpayhub.service.EscrowService;
import java.math.BigInteger;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * REST controller for escrow management and analytics
 */
@RestController
@RequestMapping("/api/escrow")
public class EscrowController {

    private final EscrowService escrowService;

    public EscrowController(EscrowService escrowService) {
        this.escrowService = escrowService;
    }

    /**
     * Get escrow state by ID
     * GET /api/escrow/{escrowId}
     */
    @GetMapping("/{escrowId}")
    public ResponseEntity<EscrowService.EscrowState> getEscrowState(@PathVariable BigInteger escrowId) {
        EscrowService.EscrowState state = escrowService.getEscrowState(escrowId);
        if (state == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(state);
    }

    /**
     * Get all escrows for an agent
     * GET /api/escrow/agent/{agentAddress}
     */
    @GetMapping("/agent/{agentAddress}")
    public ResponseEntity<Map<BigInteger, EscrowService.EscrowState>> getAgentEscrows(
            @PathVariable String agentAddress) {
        Map<BigInteger, EscrowService.EscrowState> escrows = escrowService.getAgentEscrows(agentAddress);
        return ResponseEntity.ok(escrows);
    }

    /**
     * Get all escrows for a provider
     * GET /api/escrow/provider/{providerAddress}
     */
    @GetMapping("/provider/{providerAddress}")
    public ResponseEntity<Map<BigInteger, EscrowService.EscrowState>> getProviderEscrows(
            @PathVariable String providerAddress) {
        Map<BigInteger, EscrowService.EscrowState> escrows = escrowService.getProviderEscrows(providerAddress);
        return ResponseEntity.ok(escrows);
    }

    /**
     * Get all disputed escrows
     * GET /api/escrow/disputes
     */
    @GetMapping("/disputes")
    public ResponseEntity<Map<BigInteger, EscrowService.EscrowState>> getDisputedEscrows() {
        Map<BigInteger, EscrowService.EscrowState> escrows = escrowService.getDisputedEscrows();
        return ResponseEntity.ok(escrows);
    }
}
