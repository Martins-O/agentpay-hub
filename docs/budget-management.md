# Budget Management Feature

## Overview

The Budget Management system enables AI agents to set spending limits and track their payment portfolio across multiple tokens and providers.

## Smart Contract

### AgentBudgetManager.sol

**Location**: `contracts/src/AgentBudgetManager.sol`

**Key Features**:
- Time-windowed budgets (hourly to monthly)
- Hard enforcement (revert on exceed) or soft enforcement (warning only)
- Multi-token portfolio tracking
- Provider whitelist/blacklist
- Automatic budget reset at period boundaries

**Main Functions**:
```solidity
// Set budget for caller
function setBudget(uint256 limit, uint32 windowSeconds, bool enforceHard) external

// Check and record spend (called by router)
function checkAndRecordSpend(address agent, uint256 amount, address token) external returns (bool)

// Get portfolio summary
function getPortfolio(address agent) external view returns (TokenBalance[] memory)

// Provider access control
function setProviderBlacklist(address[] calldata providers, bool blacklisted) external
```

**Events**:
- `BudgetSet`: Budget configured
- `SpendRecorded`: Payment recorded
- `BudgetWarning`: 80%+ utilization
- `BudgetExceeded`: Limit exceeded
- `BudgetReset`: Period reset

## Integration with AgentPayRouter

The router optionally integrates with the budget manager:

```solidity
// In AgentPayRouter._processPayment()
if (address(budgetManager) != address(0)) {
    bool allowed = budgetManager.checkAndRecordSpend(payer, amount, token);
    require(allowed, "BUDGET_EXCEEDED");
}
```

**Setup**:
1. Deploy `AgentBudgetManager`
2. Call `budgetManager.setAuthorizedRouter(routerAddress, true)`
3. Call `router.setBudgetManager(budgetManagerAddress)` (admin only)

## Backend Services

### BudgetService.java

**Location**: `backend/src/main/java/com/agentpayhub/service/BudgetService.java`

**Responsibilities**:
- Monitor budget events from blockchain
- Track utilization in-memory cache
- Provide analytics and warnings
- Send alerts (TODO: implement notification system)

**Key Methods**:
```java
// Process events
void processSpendRecorded(Log eventLog)
void processBudgetWarning(Log eventLog)
void processBudgetExceeded(Log eventLog)

// Query utilization
BudgetUtilization getBudgetUtilization(String agentAddress)
Map<String, BudgetUtilization> getAgentsWithWarnings()
```

### BudgetController.java

**Location**: `backend/src/main/java/com/agentpayhub/controller/BudgetController.java`

**REST Endpoints**:

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/budget/{agentAddress}` | Get budget utilization for agent |
| GET | `/api/budget/warnings` | Get all agents with warnings |
| DELETE | `/api/budget/{agentAddress}/cache` | Clear cache (admin) |

**Example Response**:
```json
{
  "spent": "800000000000000000",
  "limit": "1000000000000000000",
  "remainingBudget": "200000000000000000",
  "percentUsed": 80,
  "warningTriggered": true,
  "exceeded": false,
  "tokenAddress": "0x..."
}
```

## Usage Examples

### Agent Sets Daily Budget

```typescript
// Agent sets 1 ETH daily budget with hard enforcement
const budgetManager = new ethers.Contract(BUDGET_MANAGER_ADDRESS, ABI, signer);
await budgetManager.setBudget(
  ethers.parseEther("1"),  // 1 ETH limit
  86400,                    // 24 hours
  true                      // Hard enforcement
);
```

### Payment with Budget Check

```typescript
// SDK automatically checks budget before payment
const client = new AgentPayClient({
  routerAddress: ROUTER_ADDRESS,
  signer: wallet
});

// If budget exceeded with hard enforcement, this will revert
const response = await client.fetchWithAgentPay(
  "https://api.example.com/data",
  {
    provider: providerAddress,
    resourceId: resourceId
  }
);
```

### Backend Monitors Utilization

```bash
# Get agent's budget status
curl http://localhost:8080/api/budget/0xAgentAddress

# Get all agents with warnings
curl http://localhost:8080/api/budget/warnings
```

## Testing

### Smart Contract Tests

```bash
cd contracts
forge test --match-contract AgentBudgetManagerTest -vv
```

**Test Coverage**:
- ✅ Budget setup and configuration
- ✅ Hard limit enforcement (reverts)
- ✅ Soft limit warnings (allows)
- ✅ Budget reset after period
- ✅ Multi-token portfolio tracking
- ✅ Provider blacklist
- ✅ Deactivation

**Results**: 9/9 tests passing

### Integration Test Scenario

1. Agent sets daily budget of 1 ETH
2. Agent makes payment of 0.8 ETH → allowed, no warning
3. Agent makes payment of 0.15 ETH → allowed, warning emitted (95% used)
4. Agent tries payment of 0.2 ETH:
   - Hard enforcement: reverts with "BUDGET_EXCEEDED"
   - Soft enforcement: allows but emits `BudgetExceeded` event
5. After 24 hours, budget resets automatically
6. Backend tracks all events and provides analytics

## Configuration

### Environment Variables

Add to `.env`:
```bash
# Budget Manager Contract Address
AGENTPAY_BUDGET_MANAGER_ADDRESS=0x...
```

### Application Properties

Add to `application.properties`:
```properties
# Budget monitoring
agentpay.budgetManagerAddress=${AGENTPAY_BUDGET_MANAGER_ADDRESS:}
agentpay.budgetAlertThreshold=80
```

## Future Enhancements

- [ ] Email/webhook notifications for budget warnings
- [ ] Budget analytics dashboard (frontend)
- [ ] Budget recommendations based on usage patterns
- [ ] Multi-currency budget limits (USD equivalent)
- [ ] Budget sharing/delegation between agents
- [ ] Scheduled budget adjustments

## Security Considerations

1. **Authorization**: Only authorized routers can record spends
2. **Admin Controls**: Only contract owner can set authorized routers
3. **Agent Privacy**: Budget data is on-chain but portfolio analytics are opt-in
4. **Reentrancy**: Budget manager doesn't handle tokens directly (router does)

## Gas Costs

| Operation | Gas Cost (approx) |
|-----------|------------------|
| setBudget | ~85k gas |
| checkAndRecordSpend (first token) | ~130k gas |
| checkAndRecordSpend (existing token) | ~50k gas |
| Budget reset (automatic) | ~25k gas |

## Troubleshooting

**Budget not enforcing**:
- Check router has budget manager set: `router.budgetManager()`
- Verify router is authorized: `budgetManager.authorizedRouters(routerAddress)`

**Events not showing in backend**:
- Ensure budget manager address is configured
- Check event indexer is running
- Verify contract ABI matches deployed version

**Unexpected reverts**:
- Check if budget is active: `budgetManager.getBudgetStatus(agentAddress)`
- Verify enforcement mode (hard vs soft)
- Check if budget period needs reset
