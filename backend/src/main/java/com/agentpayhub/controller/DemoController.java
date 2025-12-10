package com.agentpayhub.controller;

import com.agentpayhub.model.PaymentRequirementResponse;
import com.agentpayhub.model.SentimentResponse;
import com.agentpayhub.service.PaymentRequirementFactory;
import com.agentpayhub.service.PaymentVerificationService;
import com.agentpayhub.service.SentimentService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class DemoController {

    private final SentimentService sentimentService;
    private final PaymentVerificationService paymentVerificationService;
    private final PaymentRequirementFactory requirementFactory;

    public DemoController(
            SentimentService sentimentService,
            PaymentVerificationService paymentVerificationService,
            PaymentRequirementFactory requirementFactory) {
        this.sentimentService = sentimentService;
        this.paymentVerificationService = paymentVerificationService;
        this.requirementFactory = requirementFactory;
    }

    @GetMapping("/api/demo/sentiment")
    public SentimentResponse analyze(@RequestParam String text, HttpServletRequest request) {
        String proof = request.getHeader("X-AgentPay-PaymentProof");
        String providerAddress = requirementFactory.getDemoProviderAddress();
        String resourceId = requirementFactory.getSentimentResourceId();
        paymentVerificationService.validateOrThrow(proof, providerAddress, resourceId);
        return sentimentService.analyze(text);
    }

    @ExceptionHandler(PaymentVerificationService.PaymentRequiredException.class)
    public ResponseEntity<PaymentRequirementResponse> handlePaymentRequired(
            PaymentVerificationService.PaymentRequiredException exception) {
        return ResponseEntity.status(HttpStatus.PAYMENT_REQUIRED).body(exception.getRequirement());
    }
}
