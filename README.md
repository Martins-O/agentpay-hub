# AgentPay Hub (x402 Edition)

AgentPay Hub is an AI-friendly payment orchestration layer that lets Cronos-native APIs meter access using an x402-style "Payment Required" handshake. AI agents or SDKs call an API, receive a structured 402 payload, pay on-chain through the AgentPayRouter smart contract, and retry the call with proof of settlement to unlock premium data.

## Monorepo layout

```
agentpay-hub-x402/
├── contracts/            # Solidity contracts + Foundry tests
├── backend/              # Spring Boot gateway + indexer
├── sdk/                  # TypeScript AgentPay client
├── frontend/             # Next.js dApp for providers & agents
└── docs/                 # Architecture and flow docs
```

## Quickstart

1. **Contracts**
   ```bash
   cd contracts
   forge test
   forge script script/DeployAll.s.sol:DeployAll --rpc-url $CRONOS_RPC_URL --broadcast
   ```
   Capture the `ProviderRegistry`, `AgentPayRouter`, and `SubscriptionManager` addresses.

2. **Backend**
   ```bash
   cd backend
   # copy .env.example -> .env or export vars manually
   export AGENTPAY_ROUTER_ADDRESS=0x...
   export AGENTPAY_REGISTRY_ADDRESS=0x...
   export AGENTPAY_SUBSCRIPTION_ADDRESS=0x...
   export AGENTPAY_TOKEN_ADDRESS=0x...
   export AGENTPAY_PROVIDER_USERNAME=provider
   export AGENTPAY_PROVIDER_PASSWORD=change-me
   mvn spring-boot:run
   ```
   The REST API exposes provider CRUD (HTTP basic auth), `/api/demo/sentiment`, SSE/polling feeds, and Prometheus metrics.

3. **SDK**
   ```bash
   cd sdk
   npm install
   npm run build
   # import { AgentPayClient } from '@agentpay-hub/sdk';
   ```
   - Telemetry callbacks, retries, circuit breaker protections, and automatic token pre-approval are available via the client configuration.

4. **Frontend**
   ```bash
   cd frontend
   npm install
   export NEXT_PUBLIC_BACKEND_URL=http://localhost:8080
   export NEXT_PUBLIC_ROUTER_ADDRESS=0x...
   export NEXT_PUBLIC_PROVIDER_ADDRESS=0x...
   export NEXT_PUBLIC_TOKEN_ADDRESS=0x...
    # Optional: base64("provider:password") for authenticated provider calls
    export NEXT_PUBLIC_PROVIDER_BASIC_AUTH=bXktcHJvdmlkZXI6dXBkYXRlLW1l
   npm run dev
   ```
   Navigate to `/provider` to sync metadata and `/agent` to drive the SDK-enabled flow.

## Demo flow

1. Deploy contracts and fund provider wallet with the accepted ERC-20 token.
2. Run Spring Boot backend configured with contract addresses.
3. Provider signs in on the dApp, fills token/pricing metadata, and optionally hits the backend API to persist.
4. Agent visits `/agent`, enters a sentiment prompt, and clicks **Run via AgentPay**.
5. SDK calls `/api/demo/sentiment` → receives an x402 response detailing provider, resourceId, amount, token, router, chainId.
6. SDK invokes `AgentPayRouter.payForResource`, waits for confirmation, and retries the API with `X-AgentPay-PaymentProof: <txHash>` to receive the sentiment payload.
7. Backend verifies the tx via Web3j, checks router target/function, enforces confirmation depth, caches proofs, and returns the sentiment result while indexer persists the payment for dashboards.
8. Providers observe incoming payments via the React Query dashboard and the SSE/polling feed embedded on `/provider` (requires `NEXT_PUBLIC_PROVIDER_BASIC_AUTH`).

See `docs/architecture.md` and `docs/x402-flow.md` for detailed diagrams and payload descriptions.

## Observability & load testing

- Micrometer metrics and Spring Boot Actuator endpoints are exposed at `http://localhost:8080/actuator/prometheus`.
- Rate limiting, Caffeine caches, and Resilience4j circuit breakers protect RPC requests and sentiment endpoints.
- Run the k6 scenarios to measure throughput and validate SLOs:
  ```bash
  cd loadtests
  BACKEND_URL=http://localhost:8080 k6 run k6-scenarios.js
  ```
  Scenarios emulate 100 concurrent agents, sustained bursts of x402 flows, and 1,000 payments across five minutes.
