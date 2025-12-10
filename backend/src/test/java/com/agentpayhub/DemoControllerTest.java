package com.agentpayhub;

import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;

import com.agentpayhub.controller.DemoController;
import com.agentpayhub.model.PaymentRequirementResponse;
import com.agentpayhub.service.PaymentRequirementFactory;
import com.agentpayhub.service.PaymentVerificationService;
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

    private MockMvc mockMvc;

    @BeforeEach
    void setup() {
        MockitoAnnotations.openMocks(this);
        DemoController controller =
                new DemoController(sentimentService, paymentVerificationService, requirementFactory, rateLimitService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(controller)
                .build();
    }

    @Test
    void returns402WhenMissingProof() throws Exception {
        when(requirementFactory.getDemoProviderAddress()).thenReturn("0xprovider");
        when(requirementFactory.getSentimentResourceId()).thenReturn("0xresource");
        PaymentRequirementResponse response = new PaymentRequirementResponse();
        response.setMessage("pay");
        doThrow(new PaymentVerificationService.PaymentRequiredException(response))
                .when(paymentVerificationService)
                .validateOrThrow(null, "0xprovider", "0xresource");

        mockMvc.perform(MockMvcRequestBuilders.get("/api/demo/sentiment")
                        .param("text", "hello")
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(result -> Assertions.assertThat(result.getResponse().getStatus()).isEqualTo(402));
    }
}
