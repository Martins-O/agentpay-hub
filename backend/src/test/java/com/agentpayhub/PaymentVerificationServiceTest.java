package com.agentpayhub;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;

import com.agentpayhub.config.AgentPayProperties;
import com.agentpayhub.repository.PaymentRecordRepository;
import com.agentpayhub.service.PaymentRequirementFactory;
import com.agentpayhub.service.PaymentVerificationService;
import com.agentpayhub.service.PaymentVerificationService.PaymentValidationContext;
import com.github.benmanes.caffeine.cache.Caffeine;
import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import java.math.BigInteger;
import java.util.concurrent.Executor;
import org.junit.jupiter.api.Test;
import org.web3j.protocol.Web3j;

class PaymentVerificationServiceTest {
    @Test
    void missingProofThrows402() {
        Web3j web3j = mock(Web3j.class);
        AgentPayProperties properties = new AgentPayProperties();
        PaymentRecordRepository paymentRecordRepository = mock(PaymentRecordRepository.class);
        PaymentRequirementFactory factory = mock(PaymentRequirementFactory.class);
        Executor executor = Runnable::run;
        PaymentVerificationService service = new PaymentVerificationService(
                web3j,
                properties,
                paymentRecordRepository,
                factory,
                Caffeine.newBuilder().build(),
                executor,
                new SimpleMeterRegistry());

        PaymentValidationContext ctx =
                new PaymentValidationContext(null, "0xprovider", "0xresource", "0xtoken", BigInteger.ONE, null);
        assertThatThrownBy(() -> service.validateOrThrow(ctx))
                .isInstanceOf(PaymentVerificationService.PaymentValidationException.class);
    }
}
