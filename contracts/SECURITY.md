# AgentPay Contracts Security Notes

## Contracts
- `ProviderRegistry`: stores provider metadata including accepted token and price per call, plus cached fast-path info.
- `AgentPayRouter`: routes ERC-20 payments from agents to providers with optional protocol fee; supports batch payments.
- `SubscriptionManager`: records prepaid subscription plans and call credits.

## Known Assumptions & Limitations
- Tokens: All ERC-20 tokens passed to the router and subscription manager are assumed to behave like standard ERC-20s (no transfer fees, no reentrancy in token contracts). Fee-on-transfer tokens could result in underpayment to providers.
- Pricing: Providers set flat per-call prices; protocols should ensure pricing metadata is accurate off-chain before honoring requests.
- Batch hints: Off-chain hints provided to `batchPayForResources` must correspond to the provider; they do not override actual registry data.
- Subscriptions: Calls to `consumeCall` do not verify whether the user actually invokes a backend resource; providers should enforce this off-chain.

## Deployment & Ownership Guidance
- Deploy contracts with verified source and immutable addresses.
- `AgentPayRouter` owner should be a multisig; only owner can set protocol fee and fee recipient.
- Assign `feeRecipient` to a trusted address (EOA or treasury).
- Keep `protocolFeeBps` below 10% (hard-coded cap at 1000 BPS).
- Ensure `ProviderRegistry` ownership is transferred to a governance system if upgrades/pause capabilities are needed.

## Upgrade Considerations
These contracts are immutable; future upgrades require deploying new instances and migrating provider metadata.

## Monitoring & Alerting
- Track `PaymentExecuted` events to monitor throughput.
- Monitor router balances ensuring no unexpected funds accumulate.
- Observe provider metadata updates (`ProviderUpdated`) for suspicious changes.

## Recommended Hardening
- Only allow known tokens in registry by whitelisting (optional extension).
- Integrate pausability or rate limiting if needed.
- Add multi-factor admin controls for registry ownership transfers.
