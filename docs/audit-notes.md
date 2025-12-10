# Audit Notes – AgentPay Hub

## System Overview
- Smart contracts: `ProviderRegistry`, `AgentPayRouter`, `SubscriptionManager`, deployed once per environment. No upgradeability.
- Backend: Spring Boot gateway validating x402 proofs, exposing provider CRUD and insights, with Caffeine caches + Resilience4j.
- SDK: Ethers-based client with retries, circuit breaker, telemetry, auto allowance.
- Frontend: Next.js dApp for providers/agents, consumes backend + SDK.

## Key Invariants
1. `AgentPayRouter` only transfers ERC-20 tokens approved by the provider; protocol fees capped at 10%.
2. `ProviderRegistry` addresses cannot be re-registered; metadata updates limited to owner.
3. `SubscriptionManager` credits never go negative; expiry stored as uint64.
4. Backend only returns protected data after verifying tx hash, router target, function selector, event args, and confirmation depth.
5. Proof hashes are idempotent – same tx cannot be applied to different resources.

## Assumptions
- Tokens follow ERC-20 standard without transfer taxes; otherwise providers may receive less than expected.
- Operators configure HTTPS and secure RPC endpoints.
- Providers maintain strong basic-auth credentials when using `/api/providers/**`.
- Agents trust the configured router address and chain ID.

## Areas for Auditor Focus
1. **Batch payment logic**: ensure hints cannot be abused to bypass registry checks.
2. **Fee calculation / rounding**: confirm no underflow/overflow and consistent provider payouts.
3. **Subscription plan packing**: validate no storage corruption when plan IDs exceed expected range.
4. **Payment proof verification**: review assumptions around confirmation depth, caching, and replay detection.
5. **Rate limiting & authentication**: evaluate whether public endpoints can be abused to infer provider data.
6. **SDK security**: confirm circuit breaker/retry logic can’t be abused to spam router or leak sensitive info.
7. **Frontend env usage**: ensure documentation warns about embedding basic-auth credentials client-side.

## Post-Hackathon Hardening Ideas
- Add token whitelist + pausability on router.
- Consider signature-based authentication for provider APIs instead of basic auth.
- Harden SSE feed with auth tokens or server-sent JWTs.
- Explore Merkle proofs / off-chain attestation for batched settlements.
