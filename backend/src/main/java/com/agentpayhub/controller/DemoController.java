package com.agentpayhub.controller;

import com.agentpayhub.config.AgentPayProperties;
import com.agentpayhub.model.PaymentRequirementResponse;
import com.agentpayhub.model.ProviderEntity;
import com.agentpayhub.model.SentimentResponse;
import com.agentpayhub.service.PaymentRequirementFactory;
import com.agentpayhub.service.PaymentVerificationService;
import com.agentpayhub.service.PaymentVerificationService.PaymentValidationContext;
import com.agentpayhub.service.PaymentVerificationService.PaymentValidationException;
import com.agentpayhub.service.ProviderService;
import com.agentpayhub.service.RateLimitService;
import com.agentpayhub.service.SentimentService;
import io.micrometer.core.annotation.Timed;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.Size;
import java.math.BigInteger;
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
    private final RateLimitService rateLimitService;
    private final ProviderService providerService;
    private final AgentPayProperties properties;

    public DemoController(
            SentimentService sentimentService,
            PaymentVerificationService paymentVerificationService,
            PaymentRequirementFactory requirementFactory,
            RateLimitService rateLimitService,
            ProviderService providerService,
            AgentPayProperties properties) {
        this.sentimentService = sentimentService;
        this.paymentVerificationService = paymentVerificationService;
        this.requirementFactory = requirementFactory;
        this.rateLimitService = rateLimitService;
        this.providerService = providerService;
        this.properties = properties;
    }

    @Timed(value = "agentpay.demo.sentiment", histogram = true)
    @GetMapping("/api/demo/sentiment")
    public SentimentResponse analyze(@RequestParam("text") @Size(max = 400) String text, HttpServletRequest request) {
        String proof = request.getHeader("X-AgentPay-PaymentProof");
        String providerAddress = requirementFactory.getDemoProviderAddress();
        String resourceId = requirementFactory.getSentimentResourceId();
        ProviderEntity provider = providerService.findByAddress(providerAddress).orElse(null);
        var requirement = requirementFactory.buildRequirementForProvider(provider, resourceId);
        rateLimitService.guardSentimentEndpoint(providerAddress);
        String expectedPayer = request.getHeader("X-AgentPay-Payer");
        try {
            paymentVerificationService.validateOrThrow(new PaymentValidationContext(
                    proof,
                    providerAddress,
                    resourceId,
                    requirement.getTokenAddress(),
                    requirementFactory.resolveRequiredAmount(provider),
                    expectedPayer));
        } catch (PaymentValidationException ex) {
            PaymentRequirementResponse error = paymentVerificationService.buildErrorResponse(
                    ex,
                    providerAddress,
                    resourceId,
                    requirement.getTokenAddress(),
                    requirementFactory.resolveRequiredAmount(provider));
            throw new PaymentHttpException(error);
        }
        return sentimentService.analyze(text);
    }

    @ExceptionHandler(PaymentHttpException.class)
    public ResponseEntity<PaymentRequirementResponse> handlePaymentHttp(PaymentHttpException exception) {
        return ResponseEntity.status(HttpStatus.PAYMENT_REQUIRED).body(exception.getResponse());
    }

    @ExceptionHandler(RateLimitService.RateLimitExceededException.class)
    public ResponseEntity<PaymentRequirementResponse> handleRateLimit(RateLimitService.RateLimitExceededException exception) {
        PaymentRequirementResponse response = new PaymentRequirementResponse();
        response.setMessage("rate limit exceeded: " + exception.getMessage());
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(response);
    }

    static class PaymentHttpException extends RuntimeException {
        private final PaymentRequirementResponse response;

        PaymentHttpException(PaymentRequirementResponse response) {
            super(response.getMessage());
            this.response = response;
        }

        public PaymentRequirementResponse getResponse() {
            return response;
        }
    }
}
