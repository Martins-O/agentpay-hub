package com.agentpayhub.controller;

import com.agentpayhub.service.BudgetService;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * REST controller for budget management and analytics
 */
@RestController
@RequestMapping("/api/budget")
public class BudgetController {

    private final BudgetService budgetService;

    public BudgetController(BudgetService budgetService) {
        this.budgetService = budgetService;
    }

    /**
     * Get budget utilization for a specific agent
     * GET /api/budget/{agentAddress}
     */
    @GetMapping("/{agentAddress}")
    public ResponseEntity<BudgetService.BudgetUtilization> getBudgetUtilization(
            @PathVariable String agentAddress) {
        BudgetService.BudgetUtilization utilization = budgetService.getBudgetUtilization(agentAddress);
        return ResponseEntity.ok(utilization);
    }

    /**
     * Get all agents with budget warnings or exceeded budgets
     * GET /api/budget/warnings
     */
    @GetMapping("/warnings")
    public ResponseEntity<Map<String, BudgetService.BudgetUtilization>> getWarnings() {
        Map<String, BudgetService.BudgetUtilization> warnings = budgetService.getAgentsWithWarnings();
        return ResponseEntity.ok(warnings);
    }

    /**
     * Clear budget cache for an agent (admin endpoint)
     * DELETE /api/budget/{agentAddress}/cache
     */
    @DeleteMapping("/{agentAddress}/cache")
    public ResponseEntity<Void> clearCache(@PathVariable String agentAddress) {
        budgetService.clearAgentCache(agentAddress);
        return ResponseEntity.noContent().build();
    }
}
