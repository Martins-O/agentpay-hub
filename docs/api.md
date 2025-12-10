# AgentPay Hub API

## Provider endpoints

| Method | Path | Description |
| ------ | ---- | ----------- |
| POST | `/api/providers` | Create or update a provider metadata record (HTTP Basic auth required). |
| PUT | `/api/providers/{address}` | Update provider metadata (HTTP Basic auth required). |
| GET | `/api/providers` | List all providers stored off-chain (Basic auth required). |
| GET | `/api/providers/{address}` | Retrieve a single provider by address (Basic auth required). |

> Providers authenticate with the credentials configured via `AGENTPAY_PROVIDER_USERNAME` / `AGENTPAY_PROVIDER_PASSWORD`. Frontend apps should set `NEXT_PUBLIC_PROVIDER_BASIC_AUTH` (base64 encoded `user:pass`) to call these endpoints.

Request body example:

```json
{
  "providerAddress": "0x1234...",
  "tokenAddress": "0xabc...",
  "basePricePerCall": 1000000000000000,
  "metadataUri": "ipfs://cid"
}
```

## Demo sentiment endpoint

`GET /api/demo/sentiment?text=hello`

- Without proof → returns HTTP 402 and the x402 JSON payload.
- With valid proof header `X-AgentPay-PaymentProof` referencing a `PaymentExecuted` transaction → returns:

```json
{
  "sentiment": "positive",
  "score": 0.9
}
```

## Insight feeds

- `GET /api/payments?provider=0x...` – Returns indexed on-chain payments for dashboards.
- `GET /api/subscriptions?user=0x...` – Returns subscription metadata.
- `GET /api/payments/stream?provider=0x...` – (optional SSE) Streams JSON payment objects in real-time. The frontend falls back to polling if the stream is unavailable.

## Headers used

- `X-AgentPay-PaymentProof` – Cronos tx hash produced by the SDK.
- `X-AgentPay-Resource` – Optional hint with resourceId hash.
- `X-AgentPay-Provider` – Optional provider address (for backend metrics).
- `X-Correlation-Id` – Recommended client-generated id to correlate logs, propagated through structured logging.
