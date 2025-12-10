# Security Review Checklist

## Contracts
- [ ] Verify deployment addresses of `ProviderRegistry`, `AgentPayRouter`, `SubscriptionManager`.
- [ ] Confirm `protocolFeeBps` ≤ 1000 and `feeRecipient` is trusted/multisig.
- [ ] Ensure provider metadata is registered only by legitimate EOAs.
- [ ] Inspect event logs to confirm no unexpected payments remain in router.
- [ ] Run `forge test` & coverage to validate adversarial scenarios.

## Backend
- [ ] Set `AGENTPAY_*` env vars (router, registry, provider credentials, RPC URL, min confirmations).
- [ ] Configure HTTPS termination + trusted RPC endpoint.
- [ ] Rotate provider basic-auth credentials and store outside repo.
- [ ] Enable Actuator endpoints behind auth or firewall as needed.
- [ ] Ensure database backups and access controls are in place.
- [ ] Monitor Prometheus metrics (latencies, cache hit ratio, rate-limit activations).

## SDK / Frontend
- [ ] Agents verify router/provider addresses before execution.
- [ ] `NEXT_PUBLIC_PROVIDER_BASIC_AUTH` set only for secured staging; avoid embedding secrets in production bundles.
- [ ] Frontend served via HTTPS with CSP headers.
- [ ] Wallet network + address displayed to users for confirmation.

## Operations
- [ ] Run k6 load tests (`loadtests/k6-scenarios.js`) to validate SLOs.
- [ ] Set alerts for high error rates, circuit breaker trips, and cache misses.
- [ ] Document incident response plan for replay attacks or RPC outages.
- [ ] Review `docs/security-threat-model.md` with stakeholders each release.
