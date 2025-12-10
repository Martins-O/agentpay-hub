package com.agentpayhub.controller;

import com.agentpayhub.model.PaymentRecord;
import com.agentpayhub.model.SubscriptionRecord;
import com.agentpayhub.repository.PaymentRecordRepository;
import com.agentpayhub.repository.SubscriptionRecordRepository;
import java.time.Duration;
import java.util.List;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;

@RestController
@RequestMapping("/api")
public class InsightController {

    private final PaymentRecordRepository paymentRepository;
    private final SubscriptionRecordRepository subscriptionRepository;

    public InsightController(
            PaymentRecordRepository paymentRepository, SubscriptionRecordRepository subscriptionRepository) {
        this.paymentRepository = paymentRepository;
        this.subscriptionRepository = subscriptionRepository;
    }

    @GetMapping("/payments")
    public List<PaymentRecord> findPayments(@RequestParam(required = false) String provider) {
        if (provider == null || provider.isBlank()) {
            return paymentRepository.findAll();
        }
        return paymentRepository.findByProviderAddressIgnoreCase(provider);
    }

    @GetMapping(value = "/payments/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<PaymentRecord> streamPayments(@RequestParam(required = false) String provider) {
        return Flux.interval(Duration.ofSeconds(5))
                .onBackpressureDrop()
                .flatMapIterable(tick -> findPayments(provider))
                .limitRate(20);
    }

    @GetMapping("/subscriptions")
    public List<SubscriptionRecord> findSubscriptions(@RequestParam(required = false) String user) {
        if (user == null || user.isBlank()) {
            return subscriptionRepository.findAll();
        }
        return subscriptionRepository.findByUserAddressIgnoreCase(user);
    }
}
