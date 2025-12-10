# x402 Flow Specification

AgentPay Hub follows an HTTP 402-inspired handshake tailored for autonomous agents.

## 402 JSON payload

```json
{
  "message": "x402 payment required",
  "providerAddress": "0x...",
  "resourceId": "0x...",
  "requiredAmount": "1000000000000000",
  "tokenAddress": "0x...",
  "routerAddress": "0x...",
  "chainId": 338
}
```

- `providerAddress` – On-chain identity registered in `ProviderRegistry`.
- `resourceId` – `keccak256` hash of the protected endpoint path (e.g. `/api/demo/sentiment`).
- `requiredAmount` – Amount (in wei) to pay through `AgentPayRouter`.
- `tokenAddress` – ERC-20 contract that the provider accepts.
- `routerAddress` + `chainId` – Where to route the payment.

## SDK interpretation

1. Initial fetch is attempted without proof (provider/resource hints are added to headers for backend logging).
2. On `402` status, the SDK caches the JSON payload (configurable TTL) so subsequent invocations can prepay without waiting for another 402.
3. Automatic token allowance checks/approvals run when `autoApproveTokens` is enabled.
4. Payments execute through retries + exponential backoff and a lightweight circuit breaker that opens after 3 failures within 5 seconds.
5. Telemetry hooks (`beforePayment`, `afterPayment`, `paymentFailure`, `beforeRetry`, `afterRetry`) can send signals to Observability stacks.
6. After the transaction confirms, it retries the request with header `X-AgentPay-PaymentProof: <txHash>` plus optional `X-AgentPay-Resource` and `X-AgentPay-Provider` metadata.

## Backend verification

1. Inspect the proof header and retrieve the transaction via Web3j.
2. Ensure the receipt contains a `PaymentExecuted` event emitted by the configured router address.
3. Validate `providerAddress`, `resourceId`, and minimum `amount`.
4. Cache the verified tx hash for a short TTL to avoid repeated RPC calls and track metrics for hit ratio.
5. Rate limit and circuit breaker checks run before calling Cronos RPCs; correlation IDs are logged for cross-service tracing.
6. If valid, return the protected resource (sentiment analysis result). Otherwise, throw another 402 response.
