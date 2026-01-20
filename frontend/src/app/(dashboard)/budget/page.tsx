'use client';

import { useState, useEffect } from 'react';
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther, formatEther } from 'viem';

const BUDGET_MANAGER_ADDRESS = '0xc34B270B0A19760bDd9865214EBbcE4aBfA5CD8d' as const;

const BUDGET_MANAGER_ABI = [
    {
        type: 'function',
        name: 'setBudget',
        inputs: [
            { name: 'limit', type: 'uint256' },
            { name: 'windowSeconds', type: 'uint32' },
            { name: 'enforceHard', type: 'bool' }
        ],
        outputs: [],
        stateMutability: 'nonpayable'
    },
    {
        type: 'function',
        name: 'getBudgetStatus',
        inputs: [
            { name: 'agent', type: 'address' }
        ],
        outputs: [
            {
                name: 'budget',
                type: 'tuple',
                components: [
                    { name: 'limit', type: 'uint256' },
                    { name: 'spent', type: 'uint256' },
                    { name: 'resetTimestamp', type: 'uint256' },
                    { name: 'windowSeconds', type: 'uint32' },
                    { name: 'enforceHard', type: 'bool' },
                    { name: 'active', type: 'bool' }
                ]
            }
        ],
        stateMutability: 'view'
    }
] as const;

interface Budget {
    limit: bigint;
    spent: bigint;
    resetTimestamp: bigint;
    windowSeconds: number;
    enforceHard: boolean;
    active: boolean;
}

export default function BudgetPage() {
    const { address } = useAccount();
    const [limit, setLimit] = useState('');

    const { data: budget, isLoading: isBudgetLoading, refetch } = useReadContract({
        address: BUDGET_MANAGER_ADDRESS,
        abi: BUDGET_MANAGER_ABI,
        functionName: 'getBudgetStatus',
        args: address ? [address] : undefined,
        query: {
            enabled: !!address,
        }
    });

    const { writeContract, isPending, data: txHash } = useWriteContract();

    const { isSuccess: txConfirmed } = useWaitForTransactionReceipt({
        hash: txHash,
    });

    // Refetch budget after transaction confirms
    useEffect(() => {
        if (txConfirmed) {
            refetch();
            setLimit('');
        }
    }, [txConfirmed, refetch]);

    const handleSetBudget = () => {
        if (!limit) return;
        writeContract({
            address: BUDGET_MANAGER_ADDRESS,
            abi: BUDGET_MANAGER_ABI,
            functionName: 'setBudget',
            args: [parseEther(limit), 86400, false], // Daily soft limit
        });
    };

    const budgetData = budget as Budget | undefined;

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold tracking-tight">Budget Management</h1>
            <p className="text-muted-foreground">Control your agent&apos;s spending limits.</p>

            <div className="grid gap-6 md:grid-cols-2">
                {/* Current Budget Card */}
                <div className="rounded-xl border border-border bg-card text-card-foreground shadow p-6">
                    <h3 className="font-semibold mb-4">Current Status</h3>
                    {isBudgetLoading ? (
                        <div>Loading...</div>
                    ) : (
                        <div className="space-y-2">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Limit:</span>
                                <span className="font-mono">{budgetData ? formatEther(budgetData.limit) : '0'} Tokens</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Spent:</span>
                                <span className="font-mono">{budgetData ? formatEther(budgetData.spent) : '0'} Tokens</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Remaining:</span>
                                <span className="font-mono text-green-500">
                                    {budgetData ? formatEther(budgetData.limit - budgetData.spent) : '0'} Tokens
                                </span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Set Budget Form */}
                <div className="rounded-xl border border-border bg-card text-card-foreground shadow p-6">
                    <h3 className="font-semibold mb-4">Update Limits</h3>
                    <div className="space-y-4">
                        <div>
                            <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                Daily Limit (Tokens)
                            </label>
                            <input
                                type="number"
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 mt-2"
                                placeholder="100.0"
                                value={limit}
                                onChange={(e) => setLimit(e.target.value)}
                            />
                        </div>
                        <button
                            className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 w-full"
                            onClick={handleSetBudget}
                            disabled={isPending || !limit}
                        >
                            {isPending ? 'Confirming...' : 'Set Daily Budget'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
