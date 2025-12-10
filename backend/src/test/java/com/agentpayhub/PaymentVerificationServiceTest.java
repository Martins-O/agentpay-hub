package com.agentpayhub;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;

import com.agentpayhub.config.AgentPayProperties;
import com.agentpayhub.repository.PaymentRecordRepository;
import com.agentpayhub.service.PaymentRequirementFactory;
import com.agentpayhub.service.PaymentVerificationService;
import org.junit.jupiter.api.Test;
import org.web3j.protocol.Web3j;

class PaymentVerificationServiceTest {
    @Test
    void missingProofThrows402() {
        Web3j web3j = mock(Web3j.class);
        AgentPayProperties properties = new AgentPayProperties();
        PaymentRecordRepository paymentRecordRepository = mock(PaymentRecordRepository.class);
        PaymentRequirementFactory factory = mock(PaymentRequirementFactory.class);
        PaymentVerificationService service =
                new PaymentVerificationService(web3j, properties, paymentRecordRepository, factory);

        assertThatThrownBy(() -> service.validateOrThrow(null, "0xprovider", "0xresource"))
                .isInstanceOf(PaymentVerificationService.PaymentRequiredException.class);
    }
}
