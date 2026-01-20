'use client';

import { useAccount, useBalance } from 'wagmi';

export default function DashboardPage() {
    const { address, isConnected } = useAccount();
    const { data: balance } = useBalance({
        address,
    });

    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Dashboard Overview</h1>
                    <p className="text-muted-foreground mt-2">
                        Manage your agentic payment flows, budgets, and subscriptions.
                    </p>
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card title="Total Spent" value="$0.00" change="+0% from last month" />
                <Card title="Active Subscriptions" value="0" change="No active plans" />
                <Card title="Pending Settlements" value="0" change="Everything settled" />
                <Card title="Wallet Balance" value={`${balance?.formatted ? parseFloat(balance.formatted).toFixed(4) : '0'} ${balance?.symbol || 'CRO'}`} change="Live" />
            </div>

            <div className="rounded-xl border border-border bg-card text-card-foreground shadow">
                <div className="p-6 flex flex-col space-y-1.5">
                    <h3 className="font-semibold leading-none tracking-tight">Recent Activity</h3>
                    <p className="text-sm text-muted-foreground">Your latest on-chain transactions.</p>
                </div>
                <div className="p-6 pt-0">
                    <div className="text-sm text-muted-foreground">
                        {isConnected ? 'No recent transactions found.' : 'Connect wallet to view activity.'}
                    </div>
                </div>
            </div>
        </div>
    );
}

function Card({ title, value, change }: { title: string; value: string; change: string }) {
    return (
        <div className="rounded-xl border border-border bg-card text-card-foreground shadow">
            <div className="p-6 flex flex-col space-y-1.5 pb-2">
                <h3 className="tracking-tight text-sm font-medium text-muted-foreground">{title}</h3>
            </div>
            <div className="p-6 pt-0">
                <div className="text-2xl font-bold">{value}</div>
                <p className="text-xs text-muted-foreground mt-1">{change}</p>
            </div>
        </div>
    );
}
