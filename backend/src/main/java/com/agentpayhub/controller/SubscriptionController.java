package com.agentpayhub.controller;

import com.agentpayhub.service.SubscriptionService;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/subscription")
public class SubscriptionController {

    private final SubscriptionService subscriptionService;

    public SubscriptionController(SubscriptionService subscriptionService) {
        this.subscriptionService = subscriptionService;
    }

    @GetMapping("/{provider}/{user}")
    public ResponseEntity<SubscriptionService.SubscriptionState> getSubscription(
            @PathVariable String provider,
            @PathVariable String user) {
        SubscriptionService.SubscriptionState state = subscriptionService.getSubscription(provider, user);
        if (state == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(state);
    }

    @GetMapping("/user/{user}")
    public ResponseEntity<Map<String, SubscriptionService.SubscriptionState>> getUserSubscriptions(
            @PathVariable String user) {
        return ResponseEntity.ok(subscriptionService.getUserSubscriptions(user));
    }
}
