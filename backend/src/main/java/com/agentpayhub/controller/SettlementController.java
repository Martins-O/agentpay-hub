package com.agentpayhub.controller;

import com.agentpayhub.model.SettlementSubmission;
import com.agentpayhub.service.SettlementService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/settlement")
public class SettlementController {

    private final SettlementService settlementService;

    public SettlementController(SettlementService settlementService) {
        this.settlementService = settlementService;
    }

    @PostMapping("/submit")
    public ResponseEntity<String> submitSettlement(@RequestBody SettlementSubmission submission) {
        settlementService.submitSettlement(submission);
        return ResponseEntity.ok("Queued");
    }
}
