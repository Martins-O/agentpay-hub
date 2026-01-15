'use client';

import { useState } from 'react';
import { useAccount, useReadContract, useWriteContract } from 'wagmi';
import { AGENT_BUDGET_MANAGER_ADDRESS, AGENT_BUDGET_MANAGER_ABI, MOCK_TOKEN_ADDRESS } from '../../lib/contracts';
import { parseEther, formatEther } from 'viem';

export default function BudgetPage() {
    const { address } = useAccount();
    const [limit, setLimit] = useState('');

    const { data: budget, isLoading: isBudgetLoading } = useReadContract({
        address: AGENT_BUDGET_MANAGER_ADDRESS,
        abi: AGENT_BUDGET_MANAGER_ABI,
        functionName: 'getBudget',
        args: [address || '0x0000000000000000000000000000000000000000', MOCK_TOKEN_ADDRESS],
        query: {
            enabled: !!address,
        }
    });

    const { writeContract, isPending } = useWriteContract();

    const handleSetBudget = () => {
        if (!limit) return;
        writeContract({
            address: AGENT_BUDGET_MANAGER_ADDRESS,
            abi: AGENT_BUDGET_MANAGER_ABI,
            functionName: 'setBudget',
            args: [MOCK_TOKEN_ADDRESS, parseEther(limit), 86400, false], // Daily soft limit
        });
    };

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold tracking-tight">Budget Management</h1>
            <p className="text-muted-foreground">Control your agent's spending limits.</p>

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
                                <span className="font-mono">{budget ? formatEther(budget.limit) : '0'} Tokens</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Spent:</span>
                                <span className="font-mono">{budget ? formatEther(budget.spent) : '0'} Tokens</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Remaining:</span>
                                <span className="font-mono text-green-500">
                                    {budget ? formatEther(budget.limit - budget.spent) : '0'} Tokens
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
