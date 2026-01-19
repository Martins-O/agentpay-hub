// Deployed on Cronos Testnet (Chain ID: 338)
export const AGENT_PAY_ROUTER_ADDRESS = "0xb0409d29a206D9F14bdf7311e66Bc8D0353E3b91" as `0x${string}`;
export const AGENT_BUDGET_MANAGER_ADDRESS = "0xc34B270B0A19760bDd9865214EBbcE4aBfA5CD8d" as `0x${string}`;
export const SUBSCRIPTION_MANAGER_ADDRESS = "0x13c33356f7b76dDEAA25F567ff87e53E5a2000a6" as `0x${string}`;
export const SETTLEMENT_BATCHER_ADDRESS = "0xDC9a53720B28Fb9dFb38ef934B0eD781a38a200A" as `0x${string}`;
export const MOCK_TOKEN_ADDRESS = "0x6f395Af8fAa3ce8EC56dF71a36edDe31eb8EF50c" as `0x${string}`;

export const AGENT_PAY_ROUTER_ABI = [
    {
        "type": "function",
        "name": "payForResource",
        "inputs": [
            { "name": "provider", "type": "address", "internalType": "address" },
            { "name": "resourceId", "type": "bytes32", "internalType": "bytes32" },
            { "name": "amount", "type": "uint256", "internalType": "uint256" },
            { "name": "token", "type": "address", "internalType": "address" }
        ],
        "outputs": [],
        "stateMutability": "nonpayable"
    }
] as const;

export const AGENT_BUDGET_MANAGER_ABI = [
    {
        "type": "function",
        "name": "setBudget",
        "inputs": [
            { "name": "limit", "type": "uint256", "internalType": "uint256" },
            { "name": "windowSeconds", "type": "uint32", "internalType": "uint32" },
            { "name": "enforceHard", "type": "bool", "internalType": "bool" }
        ],
        "outputs": [],
        "stateMutability": "nonpayable"
    },
    {
        "type": "function",
        "name": "getBudgetStatus",
        "inputs": [
            { "name": "agent", "type": "address", "internalType": "address" }
        ],
        "outputs": [
            {
                "name": "budget",
                "type": "tuple",
                "internalType": "struct AgentBudgetManager.Budget",
                "components": [
                    { "name": "limit", "type": "uint256", "internalType": "uint256" },
                    { "name": "spent", "type": "uint256", "internalType": "uint256" },
                    { "name": "resetTimestamp", "type": "uint256", "internalType": "uint256" },
                    { "name": "windowSeconds", "type": "uint32", "internalType": "uint32" },
                    { "name": "enforceHard", "type": "bool", "internalType": "bool" },
                    { "name": "active", "type": "bool", "internalType": "bool" }
                ]
            }
        ],
        "stateMutability": "view"
    }
] as const;

export const SUBSCRIPTION_MANAGER_ABI = [
    {
        "type": "function",
        "name": "subscribe",
        "inputs": [
            { "name": "manager", "type": "address", "internalType": "address" },
            { "name": "provider", "type": "address", "internalType": "address" },
            { "name": "planId", "type": "uint256", "internalType": "uint256" }
        ],
        "outputs": [],
        "stateMutability": "nonpayable"
    }
] as const;

export const SETTLEMENT_BATCHER_ABI = [
    {
        "type": "function",
        "name": "nonces",
        "inputs": [{ "name": "", "type": "address", "internalType": "address" }],
        "outputs": [{ "name": "", "type": "uint256", "internalType": "uint256" }],
        "stateMutability": "view"
    }
] as const;
