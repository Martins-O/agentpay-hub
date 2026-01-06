export const AGENT_PAY_ROUTER_ADDRESS = "0x0000000000000000000000000000000000000000";
export const AGENT_BUDGET_MANAGER_ADDRESS = "0x0000000000000000000000000000000000000000";
export const SUBSCRIPTION_MANAGER_ADDRESS = "0x0000000000000000000000000000000000000000";
export const SETTLEMENT_BATCHER_ADDRESS = "0x0000000000000000000000000000000000000000";
export const MOCK_TOKEN_ADDRESS = "0x0000000000000000000000000000000000000000";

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
            { "name": "token", "type": "address", "internalType": "address" },
            { "name": "limit", "type": "uint256", "internalType": "uint256" },
            { "name": "windowSeconds", "type": "uint32", "internalType": "uint32" },
            { "name": "enforceHard", "type": "bool", "internalType": "bool" }
        ],
        "outputs": [],
        "stateMutability": "nonpayable"
    },
    {
        "type": "function",
        "name": "getBudget",
        "inputs": [
            { "name": "agent", "type": "address", "internalType": "address" },
            { "name": "token", "type": "address", "internalType": "address" }
        ],
        "outputs": [
            {
                "name": "",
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
