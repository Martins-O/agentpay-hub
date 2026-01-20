'use client';

import Link from 'next/link';
import { useAccount } from 'wagmi';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { ConnectButton } from '@rainbow-me/rainbowkit';

export default function HomePage() {
    const { isConnected } = useAccount();
    const router = useRouter();

    useEffect(() => {
        if (isConnected) {
            router.push('/dashboard');
        }
    }, [isConnected, router]);

    return (
        <div className="flex flex-col">
            {/* Hero Section */}
            <section className="relative py-20 lg:py-32 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-pink-500/10" />
                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center">
                        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight">
                            <span className="bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">
                                Agentic Payments
                            </span>
                            <br />
                            <span className="text-foreground">for the AI Economy</span>
                        </h1>
                        <p className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-3xl mx-auto">
                            AgentPay Hub enables autonomous AI agents to make secure, programmatic payments
                            using the HTTP 402 protocol on Cronos blockchain. Budget controls, escrow services,
                            and subscription management - all on-chain.
                        </p>
                        <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center items-center">
                            <ConnectButton label="Connect Wallet to Start" />
                            <Link
                                href="/how-it-works"
                                className="px-6 py-3 rounded-lg border border-border text-foreground hover:bg-muted transition-colors"
                            >
                                Learn How It Works
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Problem Section */}
            <section className="py-20 bg-card/50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl font-bold">The Problem We Solve</h2>
                        <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">
                            As AI agents become more autonomous, they need a way to pay for services without human intervention.
                        </p>
                    </div>
                    <div className="grid md:grid-cols-3 gap-8">
                        <div className="p-6 rounded-xl border border-border bg-card">
                            <div className="w-12 h-12 rounded-lg bg-red-500/10 flex items-center justify-center mb-4">
                                <span className="text-2xl">🔐</span>
                            </div>
                            <h3 className="text-lg font-semibold mb-2">API Key Exposure</h3>
                            <p className="text-muted-foreground text-sm">
                                Traditional API keys shared with agents risk credential theft and unlimited spending.
                            </p>
                        </div>
                        <div className="p-6 rounded-xl border border-border bg-card">
                            <div className="w-12 h-12 rounded-lg bg-yellow-500/10 flex items-center justify-center mb-4">
                                <span className="text-2xl">💸</span>
                            </div>
                            <h3 className="text-lg font-semibold mb-2">No Spending Controls</h3>
                            <p className="text-muted-foreground text-sm">
                                Agents with credit card access can rack up unlimited bills without oversight.
                            </p>
                        </div>
                        <div className="p-6 rounded-xl border border-border bg-card">
                            <div className="w-12 h-12 rounded-lg bg-orange-500/10 flex items-center justify-center mb-4">
                                <span className="text-2xl">⏱️</span>
                            </div>
                            <h3 className="text-lg font-semibold mb-2">Payment Delays</h3>
                            <p className="text-muted-foreground text-sm">
                                Traditional payment rails are slow - agents need instant, programmatic settlements.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Solution Section */}
            <section className="py-20">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl font-bold">Our Solution: HTTP 402 + Blockchain</h2>
                        <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">
                            AgentPay Hub implements the x402 protocol - enabling seamless pay-per-request API access.
                        </p>
                    </div>
                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <div className="p-6 rounded-xl border border-primary/30 bg-primary/5">
                            <div className="text-3xl font-bold text-primary mb-2">402</div>
                            <h3 className="font-semibold mb-2">Payment Required</h3>
                            <p className="text-muted-foreground text-sm">
                                Standard HTTP status code for monetized API endpoints.
                            </p>
                        </div>
                        <div className="p-6 rounded-xl border border-green-500/30 bg-green-500/5">
                            <div className="text-3xl font-bold text-green-500 mb-2">Budget</div>
                            <h3 className="font-semibold mb-2">Spending Limits</h3>
                            <p className="text-muted-foreground text-sm">
                                Set daily/weekly budgets with hard or soft caps for your agents.
                            </p>
                        </div>
                        <div className="p-6 rounded-xl border border-blue-500/30 bg-blue-500/5">
                            <div className="text-3xl font-bold text-blue-500 mb-2">Escrow</div>
                            <h3 className="font-semibold mb-2">Conditional Payments</h3>
                            <p className="text-muted-foreground text-sm">
                                Lock funds until service delivery with dispute resolution.
                            </p>
                        </div>
                        <div className="p-6 rounded-xl border border-purple-500/30 bg-purple-500/5">
                            <div className="text-3xl font-bold text-purple-500 mb-2">Subscribe</div>
                            <h3 className="font-semibold mb-2">Recurring Plans</h3>
                            <p className="text-muted-foreground text-sm">
                                Manage subscriptions with included calls and overage pricing.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className="py-20 bg-card/50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl font-bold">Built for Cronos</h2>
                        <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">
                            Deployed and tested on Cronos Testnet with full smart contract suite.
                        </p>
                    </div>
                    <div className="grid md:grid-cols-2 gap-8">
                        <div className="flex gap-4">
                            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center flex-shrink-0">
                                <span className="text-blue-500">✓</span>
                            </div>
                            <div>
                                <h3 className="font-semibold mb-1">AgentPayRouter</h3>
                                <p className="text-muted-foreground text-sm">
                                    Central router for all payment settlements with provider registry integration.
                                </p>
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center flex-shrink-0">
                                <span className="text-green-500">✓</span>
                            </div>
                            <div>
                                <h3 className="font-semibold mb-1">AgentBudgetManager</h3>
                                <p className="text-muted-foreground text-sm">
                                    Time-windowed spending limits with hard/soft cap enforcement.
                                </p>
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center flex-shrink-0">
                                <span className="text-purple-500">✓</span>
                            </div>
                            <div>
                                <h3 className="font-semibold mb-1">EscrowSettlement</h3>
                                <p className="text-muted-foreground text-sm">
                                    Multi-party escrow with arbiter support for dispute resolution.
                                </p>
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <div className="w-10 h-10 rounded-lg bg-pink-500/10 flex items-center justify-center flex-shrink-0">
                                <span className="text-pink-500">✓</span>
                            </div>
                            <div>
                                <h3 className="font-semibold mb-1">SubscriptionManager</h3>
                                <p className="text-muted-foreground text-sm">
                                    Flexible subscription plans with included calls and overage billing.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="py-20">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <h2 className="text-3xl font-bold mb-4">Ready to Get Started?</h2>
                    <p className="text-muted-foreground mb-8">
                        Connect your wallet to access the AgentPay dashboard and start managing your agentic payments.
                    </p>
                    <ConnectButton label="Launch App" />
                </div>
            </section>
        </div>
    );
}
