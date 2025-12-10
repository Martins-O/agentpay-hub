# Security Threat Model – AgentPay Hub

## Key Assets

| Asset | Description |
| --- | --- |
| User funds | ERC-20 balances held by AI agents/users paying for access |
| Provider funds | ERC-20 balances received by providers + subscription revenue |
| Router contract funds | Tokens temporarily held during settlement; protocol fee reserves |
| Subscription state | Credits, expiries, plans stored in `SubscriptionManager` |
| Payment proofs | Cronos tx hashes proving payment |
| Provider metadata | Accepted tokens, pricing, metadata URIs |
| Backend API | Protected sentiment/data endpoints |
| Credentials | Provider basic-auth credentials, RPC URLs/keys, DB secrets |

## Adversaries

- Malicious providers (overcharge, change metadata, attempt reentrancy)
- Malicious agents/users (underpay, replay proofs, spam APIs, submit malformed data)
- Man-in-the-middle / network attackers (tamper with HTTP traffic)
- RPC-level attackers (serve invalid data, drop transactions)
- Contract exploiters (seek reentrancy, storage corruption, fee exploits)
- Replay attackers (reuse tx hashes to bypass payment)

## Threat Categories & Mitigations

| Threat | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Reentrancy on router/subscriptions | Medium | Drain provider/protocol funds | `ReentrancyGuard`, SafeERC20, CEI pattern, adversarial tests with malicious token |
| Replay of payment proofs | Medium | Free API access | `PaymentVerificationService` caches tx hashes, persists records, enforces provider/resource/token/payer matches |
| Underpayment / wrong token | Medium | Provider loses funds | Registry caches accepted token & price; backend verifies amount ≥ required and token address match |
| Payment spoofing / fake tx | Medium | Free data | Backend fetches receipt + tx, checks router target + selector, verifies event args, confirms block depth |
| Subscription data corruption | Low | Incorrect credits | Validations on plan creation, range bounds with packed structs, tests covering error paths |
| Privilege escalation on admin endpoints | Medium | Provider metadata hijack | Spring Security w/ basic auth on `/api/providers/**`, bcrypt secrets |
| API abuse / DoS | Medium | Backend overload | RateLimitService (global + per-provider), circuit breakers, caching, SSE fallback |
| Web-level attacks (XSS/CSRF) | Medium | Token/credential theft | Sentiment input length limits, React escapes, strict CSP headers, CSRF disabled only for public endpoints |
| Secrets leakage | Medium | Compromise infrastructure | All sensitive parameters pulled from env vars, `.env.example` provided, logging excludes secrets |
| MITM on HTTP | Medium | Replay/tamper | Encourage HTTPS, signed tx proofs, content-security headers |
| RPC tampering | Medium | False verification | Resilience4j retry + circuit breaker, confirmation depth checks |
| Malicious providers (toxic metadata) | Low | Trick agents | Metadata hashed on-chain, dApp displays addresses/network to user, docs warn to pre-verify providers |

## Residual Risks

- Fee-on-transfer or deflationary tokens could still cause underpayment; documented in `contracts/SECURITY.md`.
- Provider SSE feeds are unauthenticated; providers should use secured deployments or fall back to authenticated polling.
- The SDK assumes the router address is trustworthy; operators should verify config before shipping agents.
- Advanced threats (e.g., Cronos reorgs > configured confirmations) may still bypass proof verification temporarily.
- Frontend basic-auth credentials are baked into the bundle if provided; production deployments should serve the UI from a trusted domain over HTTPS.
