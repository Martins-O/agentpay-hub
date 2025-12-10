# AgentPay Hub Architecture

## Components

- **Smart contracts** – ProviderRegistry (provider metadata), AgentPayRouter (handles ERC-20 payments + protocol fees), SubscriptionManager (optional credit plans).
- **Spring Boot backend** – Provider gateway, 402 enforcement, Web3 verification, and lightweight event indexer.
- **TypeScript SDK** – Automates 402 → pay → retry loops for agents.
- **Next.js dApp** – Provider dashboard to sync metadata and Agent console that calls the backend through the SDK.

## Component diagram

```mermaid
graph TD
    Agent((AI Agent)) -->|SDK fetchWithAgentPay| Backend[Spring Boot Gateway]
    Backend -->|402 payload| Agent
    Agent -->|payForResource| Router[AgentPayRouter]
    Router --> Provider
    Router -->|fee| Protocol
    Router --> Registry
    Registry -.-> Backend
    Backend --> DB[(H2 / Postgres)]
    Backend -->|REST| DApp
```

## Sequence for demo sentiment API

```mermaid
sequenceDiagram
    participant Agent
    participant SDK
    participant Backend
    participant Router
    participant Cronos

    Agent->>SDK: fetchWithAgentPay()
    SDK->>Backend: GET /api/demo/sentiment
    Backend-->>SDK: 402 JSON (provider, resourceId, amount, token)
    SDK->>Router: payForResource(provider, resourceId, amount, token)
    Router->>Cronos: Emits PaymentExecuted
    SDK->>Backend: Retry with X-AgentPay-PaymentProof
    Backend->>Cronos: Validate tx receipt + event
    Backend-->>SDK: Sentiment response
    SDK-->>Agent: JSON payload
```

## Backend responsibilities

1. Mirror on-chain provider metadata so UI can fetch quickly.
2. Reply with structured 402 payloads when calls lack valid proof.
3. Verify proofs with Web3j, decoding `PaymentExecuted` logs.
4. Cache provider metadata + proof hashes with Caffeine and guard verification with Resilience4j circuit breakers/retries.
5. Index payments/subscriptions for dashboards and push updates through SSE/polling feeds.
6. Expose Prometheus metrics (latency, rate limits, cache hit ratios) and readiness probes for observability.

## Performance & reliability layers

- **Caching:** Provider metadata and verified proof hashes live in Caffeine caches (default TTL 60s and 180s respectively) to reduce database and RPC load.
- **Async workers:** Proof verification runs in a dedicated executor so APIs respond quickly while Web3 receipts resolve off-thread.
- **Circuit breakers:** Resilience4j retries + circuit breakers wrap RPC fetches to isolate Cronos outages; failures open for 5 seconds before re-tests.
- **Rate limiting:** Global sliding window limit and provider-specific RPM limit prevent abuse of the sentiment endpoint.
- **Telemetry:** Micrometer timers/counters emit `agentpay.payment.*` metrics and actuator `/prometheus` surfaces them for dashboards.

## Failure-mode drill-down

```mermaid
sequenceDiagram
    participant Agent
    participant Backend
    participant Cache
    participant Cronos

    Agent->>Backend: GET /api/demo/sentiment
    Backend->>Cache: lookup proof header
    alt proof cached
        Cache-->>Backend: hit
        Backend-->>Agent: 200 sentiment
    else proof missing
        Backend->>RateLimiter: guardSentiment
        Backend->>Cronos: async receipt lookup (retry + breaker)
        Cronos-->>Backend: receipt/logs
        Backend->>Cache: store proof hash
        Backend-->>Agent: 200 sentiment
        Note over Backend: if RPC fails 3x breaker opens for 5s and returns 402
    end
```

## SLO targets

| SLI | Target |
| --- | --- |
| Availability | 99% |
| Backend API P99 latency | < 300 ms |
| Payment verification P99 latency | < 800 ms |
| Cache hit rate | > 85% |
| SDK payment success rate | > 98% |

SLOs are enforced operationally via dashboards (Prometheus + Grafana) and load testing (k6 script). Breaches trigger circuit breakers and tighten rate limits.

## Load testing toolkit

- Script: `loadtests/k6-scenarios.js`
- Scenarios:
  - `sentiment_burst`: 100 VUs hammering `/api/demo/sentiment` for 1 minute (checks 100 TPS capability).
  - `payment_burst`: Arrival-rate ramp forcing repeated 402 → payment loops.
  - `sustained_payments`: 1,000 payments spread over 5 minutes to validate steady-state throughput.
- Metrics to capture: P99 latency, verification success rate, cache hit rate, and rate-limiter activation counts.
