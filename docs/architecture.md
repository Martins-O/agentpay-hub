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
4. Index payments/subscriptions for dashboards.
5. Expose read-only insights for providers.
