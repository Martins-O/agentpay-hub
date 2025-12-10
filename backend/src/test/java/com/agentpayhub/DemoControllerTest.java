package com.agentpayhub;

import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;

import com.agentpayhub.config.AgentPayProperties;
import com.agentpayhub.controller.DemoController;
import com.agentpayhub.model.PaymentRequirementResponse;
import com.agentpayhub.model.ProviderEntity;
import com.agentpayhub.service.PaymentRequirementFactory;
import com.agentpayhub.service.PaymentVerificationService;
import com.agentpayhub.service.PaymentVerificationService.PaymentValidationException;
import com.agentpayhub.service.ProviderService;
import com.agentpayhub.service.RateLimitService;
import com.agentpayhub.service.SentimentService;
import org.assertj.core.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class DemoControllerTest {

    @Mock
    private SentimentService sentimentService;

    @Mock
    private PaymentVerificationService paymentVerificationService;

    @Mock
    private PaymentRequirementFactory requirementFactory;

    @Mock
    private RateLimitService rateLimitService;

    @Mock
    private ProviderService providerService;

    private MockMvc mockMvc;
    private AgentPayProperties properties;

    @BeforeEach
    void setup() {
        MockitoAnnotations.openMocks(this);
        properties = new AgentPayProperties();
        DemoController controller = new DemoController(
                sentimentService,
                paymentVerificationService,
                requirementFactory,
                rateLimitService,
                providerService,
                properties);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(controller)
                .build();
    }

    @Test
    void returns402WhenMissingProof() throws Exception {
        ProviderEntity providerEntity = new ProviderEntity();
        providerEntity.setProviderAddress("0xprovider");
        providerEntity.setTokenAddress("0xtoken");
        providerEntity.setBasePricePerCall(100L);
        when(providerService.findByAddress("0xprovider")).thenReturn(java.util.Optional.of(providerEntity));

        when(requirementFactory.getDemoProviderAddress()).thenReturn("0xprovider");
        when(requirementFactory.getSentimentResourceId()).thenReturn("0xresource");
        PaymentRequirementResponse requirement = new PaymentRequirementResponse();
        requirement.setTokenAddress("0xtoken");
        when(requirementFactory.buildRequirementForProvider(providerEntity, "0xresource")).thenReturn(requirement);
        when(requirementFactory.resolveRequiredAmount(providerEntity)).thenReturn(java.math.BigInteger.valueOf(100L));
        doThrow(new PaymentValidationException(PaymentVerificationService.ErrorCode.INVALID_PROOF, "pay"))
                .when(paymentVerificationService)
                .validateOrThrow(org.mockito.ArgumentMatchers.any(PaymentVerificationService.PaymentValidationContext.class));
        PaymentRequirementResponse errorResponse = new PaymentRequirementResponse();
        errorResponse.setMessage("pay");
        errorResponse.setTokenAddress("0xtoken");
        when(paymentVerificationService.buildErrorResponse(
                        org.mockito.ArgumentMatchers.any(PaymentValidationException.class),
                        org.mockito.ArgumentMatchers.anyString(),
                        org.mockito.ArgumentMatchers.anyString(),
                        org.mockito.ArgumentMatchers.anyString(),
                        org.mockito.ArgumentMatchers.any()))
                .thenReturn(errorResponse);

        mockMvc.perform(MockMvcRequestBuilders.get("/api/demo/sentiment")
                        .param("text", "hello")
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(result -> Assertions.assertThat(result.getResponse().getStatus()).isEqualTo(402));
    }
}
