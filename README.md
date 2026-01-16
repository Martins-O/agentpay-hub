# AgentPay Hub

> **Autonomous Payment Infrastructure for AI Agents on Cronos**

AgentPay Hub enables AI agents to discover, pay for, and access premium APIs autonomously using an HTTP 402-inspired payment protocol. No API keys, no credit cards, no human intervention required.

---

## The Problem

AI agents are transforming how we interact with software, but they hit a wall when they need to pay for services:

- **API keys require manual setup** - humans must provision credentials
- **Credit cards need human approval** - agents can't autonomously subscribe
- **No spending controls** - once an agent has access, there's no budget enforcement
- **Settlement is slow** - traditional payments take days, not milliseconds

## The Solution

AgentPay implements the **x402 Payment Protocol** - a standardized handshake for autonomous payments:

```
1. Agent calls protected API
2. API returns 402 "Payment Required" with pricing metadata
3. SDK automatically pays on-chain via smart contract
4. Agent retries with proof → API returns data
```

**Zero human intervention. Instant settlement. Full spending control.**

---

## Key Features

### Core Payment Infrastructure
- **x402 Protocol** - Standardized payment handshake for AI agents
- **Instant Settlement** - On-chain payments with ~46k gas per transaction
- **Batch Processing** - Gas-optimized multi-payment transactions
- **Meta-Transactions** - EIP-712 signed settlements via relayers

### Agent Budget Management
- **Time-Windowed Limits** - Hourly, daily, weekly, or monthly budgets
- **Hard/Soft Enforcement** - Revert transactions or emit warnings
- **Provider Whitelists** - Control which services agents can access
- **Multi-Token Portfolios** - Track spending across multiple tokens

### Subscription & Escrow
- **Recurring Plans** - Time-based subscriptions with included credits
- **Overage Pricing** - Pay-as-you-go when credits run out
- **Multi-Party Escrow** - Conditional payments with dispute resolution
- **Transferable Subscriptions** - Move plans between agents

### Production-Ready Backend
- **Payment Verification** - Web3j-based proof validation
- **Real-Time Feeds** - SSE streams for payment notifications
- **Circuit Breakers** - Resilience4j protection for RPC calls
- **Observability** - Prometheus metrics, distributed tracing

---

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│    AI Agent     │────▶│  Protected API   │────▶│    Response     │
│  (with SDK)     │     │   (Spring Boot)  │     │   (or x402)     │
└────────┬────────┘     └────────┬─────────┘     └─────────────────┘
         │                       │
         │ Payment               │ Verify
         ▼                       ▼
┌─────────────────┐     ┌──────────────────┐
│  AgentPay       │────▶│   Event          │
│  Router         │     │   Indexer        │
│  (Cronos)       │     │                  │
└─────────────────┘     └──────────────────┘
```

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Smart Contracts** | Solidity 0.8.21, Foundry |
| **Backend** | Spring Boot 3.2, Web3j, Resilience4j |
| **Frontend** | Next.js 14, Wagmi, RainbowKit |
| **SDK** | TypeScript, Ethers.js 6 |
| **Chain** | Cronos Testnet (Chain ID: 338) |

---

## Project Structure

```
agentpay-hub-x402/
├── contracts/          # Solidity smart contracts (7 core contracts)
│   ├── src/
│   │   ├── AgentPayRouter.sol        # Main payment settlement
│   │   ├── ProviderRegistry.sol      # Provider metadata registry
│   │   ├── SubscriptionManager.sol   # Recurring subscriptions
│   │   ├── AgentBudgetManager.sol    # Spending limits & controls
│   │   ├── EscrowSettlement.sol      # Conditional payments
│   │   ├── SettlementBatcher.sol     # Meta-transaction batching
│   │   └── ConditionalPaymentValidator.sol
│   └── test/           # 47 passing tests
├── backend/            # Spring Boot API gateway
│   └── src/main/java/com/agentpayhub/
│       ├── controller/ # REST endpoints
│       ├── service/    # Payment verification
│       └── scheduler/  # Event indexing
├── sdk/                # TypeScript client library
│   └── src/
│       └── AgentPayClient.ts
├── frontend/           # Next.js dashboard
│   └── src/app/
│       ├── agent/      # Agent testing console
│       ├── provider/   # Provider dashboard
│       ├── budget/     # Budget management
│       ├── escrow/     # Escrow interface
│       └── subscriptions/
└── docs/               # Architecture documentation
```

---

## Quick Start

### Prerequisites
- Node.js 18+
- Java 17+
- Foundry
- Cronos Testnet CRO (from faucet)

### 1. Deploy Contracts
```bash
cd contracts
forge install
forge test  # 47 tests should pass
forge script script/Deploy.s.sol --rpc-url $CRONOS_TESTNET_RPC --broadcast
```

### 2. Start Backend
```bash
cd backend
export AGENTPAY_ROUTER_ADDRESS=0x...
export AGENTPAY_REGISTRY_ADDRESS=0x...
export CRONOS_RPC_URL=https://evm-t3.cronos.org
mvn spring-boot:run
```

### 3. Run Frontend
```bash
cd frontend
pnpm install
pnpm dev
```

### 4. Test the Flow
1. Connect wallet on the dashboard
2. Navigate to `/agent`
3. Enter a prompt and click "Run via AgentPay"
4. Watch the payment flow execute automatically

---

## x402 Protocol Flow

```json
// 1. Agent calls protected endpoint
GET /api/demo/sentiment?text=hello

// 2. API returns 402 with payment metadata
HTTP 402 Payment Required
{
  "provider": "0x1234...",
  "resourceId": "0xabcd...",
  "amount": "1000000000000000000",
  "token": "0x5678...",
  "router": "0x9abc...",
  "chainId": 338
}

// 3. SDK pays on-chain, retries with proof
GET /api/demo/sentiment?text=hello
X-AgentPay-PaymentProof: 0xtxhash...

// 4. API verifies and returns data
HTTP 200 OK
{ "sentiment": "positive", "confidence": 0.95 }
```

---

## Smart Contract Highlights

### Gas Efficiency
- **Single Payment**: ~46,000 gas
- **Batch Payment**: ~38,000 gas per payment (with hints)
- **Provider Cache**: Fast-path lookups reduce SLOAD costs

### Security
- Reentrancy guards on all payment functions
- Owner-only administrative functions
- Maximum fee caps (10%) to prevent abuse
- Nonce-based replay protection for meta-transactions

---

## SDK Usage

```typescript
import { AgentPayClient } from 'agentpay-hub-sdk';

const client = new AgentPayClient({
  routerAddress: '0x...',
  signer: wallet,
  autoApproveTokens: true,
  telemetry: {
    beforePayment: (details) => console.log('Paying...', details),
    afterPayment: (receipt) => console.log('Paid!', receipt),
  }
});

// Automatically handles 402 → pay → retry flow
const response = await client.fetchWithAgentPay(
  'https://api.example.com/premium-endpoint',
  { provider: '0x...', resourceId: keccak256('/api/endpoint') }
);
```

---

## Testing

```bash
# Smart Contracts (Foundry)
cd contracts && forge test -vv

# Backend (Maven)
cd backend && mvn test

# Load Testing (k6)
cd loadtests && k6 run k6-scenarios.js
```

**Test Coverage**: 47/47 contract tests passing

---

## Metrics & Observability

- **Prometheus**: `http://localhost:8080/actuator/prometheus`
- **Health Check**: `http://localhost:8080/actuator/health`
- **Payment Latency**: P99 < 200ms verification time
- **Throughput**: Tested at 100+ TPS

---

## Roadmap

- [ ] Mainnet deployment on Cronos
- [ ] Multi-chain support (Ethereum, Polygon)
- [ ] AI agent marketplace
- [ ] Automated price discovery
- [ ] Reputation system for providers

---

## Built For

**Cronos x402 Hackathon 2025** - Track 2: Agentic Finance/Payment

This project demonstrates advanced programmatic settlement and workflows for AI agents, including:
- Automated settlement pipelines
- Multi-leg transactions and batching
- Risk-managed agentic portfolios
- Institutional-grade workflow automation
- Recurring and conditional instruction sets

---

## Deployed Contracts (Cronos Testnet)

| Contract | Address |
|----------|---------|
| **AgentPayRouter** | [`0xb0409d29a206D9F14bdf7311e66Bc8D0353E3b91`](https://explorer.cronos.org/testnet/address/0xb0409d29a206D9F14bdf7311e66Bc8D0353E3b91) |
| **ProviderRegistry** | [`0x90BEac9E6Ee1EE12B5fd3aF55E35b0e7E9963b46`](https://explorer.cronos.org/testnet/address/0x90BEac9E6Ee1EE12B5fd3aF55E35b0e7E9963b46) |
| **AgentBudgetManager** | [`0xc34B270B0A19760bDd9865214EBbcE4aBfA5CD8d`](https://explorer.cronos.org/testnet/address/0xc34B270B0A19760bDd9865214EBbcE4aBfA5CD8d) |
| **SubscriptionManager** | [`0x13c33356f7b76dDEAA25F567ff87e53E5a2000a6`](https://explorer.cronos.org/testnet/address/0x13c33356f7b76dDEAA25F567ff87e53E5a2000a6) |
| **EscrowSettlement** | [`0x08c9471961DDB5dAb0Fb408c78a6bB0f9d4216cE`](https://explorer.cronos.org/testnet/address/0x08c9471961DDB5dAb0Fb408c78a6bB0f9d4216cE) |
| **SettlementBatcher** | [`0xDC9a53720B28Fb9dFb38ef934B0eD781a38a200A`](https://explorer.cronos.org/testnet/address/0xDC9a53720B28Fb9dFb38ef934B0eD781a38a200A) |
| **Test Token (TCRO)** | [`0x6f395Af8fAa3ce8EC56dF71a36edDe31eb8EF50c`](https://explorer.cronos.org/testnet/address/0x6f395Af8fAa3ce8EC56dF71a36edDe31eb8EF50c) |

**Network**: Cronos Testnet (Chain ID: 338)

---

## Links

- **GitHub**: [github.com/Martins-O/agentpay-hub](https://github.com/Martins-O/agentpay-hub)
- **Video Demo**: [Coming Soon]

---

## License

MIT
