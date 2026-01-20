'use client';

import Link from 'next/link';
import { ConnectButton } from '@rainbow-me/rainbowkit';

export default function AboutPage() {
    const contracts = [
        { name: 'MockERC20', address: '0x6f395Af8fAa3ce8EC56dF71a36edDe31eb8EF50c' },
        { name: 'ProviderRegistry', address: '0x90BEac9E6Ee1EE12B5fd3aF55E35b0e7E9963b46' },
        { name: 'AgentPayRouter', address: '0xb0409d29a206D9F14bdf7311e66Bc8D0353E3b91' },
        { name: 'AgentBudgetManager', address: '0xc34B270B0A19760bDd9865214EBbcE4aBfA5CD8d' },
        { name: 'EscrowSettlement', address: '0x08c9471961DDB5dAb0Fb408c78a6bB0f9d4216cE' },
        { name: 'SubscriptionManager', address: '0x13c33356f7b76dDEAA25F567ff87e53E5a2000a6' },
        { name: 'SettlementBatcher', address: '0xDC9a53720B28Fb9dFb38ef934B0eD781a38a200A' },
    ];

    return (
        <div className="flex flex-col">
            {/* Hero */}
            <section className="py-16 lg:py-24">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <h1 className="text-4xl lg:text-5xl font-bold mb-6">
                        About AgentPay Hub
                    </h1>
                    <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
                        Built for the Cronos x402 Hackathon - enabling autonomous AI agents to make
                        secure, programmatic payments using blockchain technology.
                    </p>
                </div>
            </section>

            {/* Mission */}
            <section className="py-16 bg-card/50">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <h2 className="text-3xl font-bold mb-8 text-center">Our Mission</h2>
                    <div className="prose prose-invert max-w-none">
                        <p className="text-muted-foreground text-lg leading-relaxed mb-6">
                            As AI agents become more capable and autonomous, they need a native way to interact
                            with economic systems. Traditional payment methods - credit cards, bank transfers,
                            even conventional crypto wallets - require human intervention and lack the
                            programmability that agents need.
                        </p>
                        <p className="text-muted-foreground text-lg leading-relaxed mb-6">
                            AgentPay Hub solves this by implementing the <strong className="text-foreground">x402 protocol</strong> -
                            a standard for machine-to-machine payments using the long-reserved HTTP 402
                            &quot;Payment Required&quot; status code. Combined with smart contracts on Cronos,
                            we enable instant, verifiable, and programmable payments.
                        </p>
                        <p className="text-muted-foreground text-lg leading-relaxed">
                            Our vision is a future where AI agents can autonomously discover, negotiate,
                            and pay for services - all with built-in budget controls, escrow protection,
                            and transparent on-chain settlement.
                        </p>
                    </div>
                </div>
            </section>

            {/* Tech Stack */}
            <section className="py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <h2 className="text-3xl font-bold mb-8 text-center">Technology Stack</h2>
                    <div className="grid md:grid-cols-3 gap-6">
                        <div className="p-6 rounded-xl border border-border bg-card">
                            <h3 className="font-semibold text-lg mb-4 text-blue-500">Smart Contracts</h3>
                            <ul className="space-y-2 text-sm text-muted-foreground">
                                <li className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                                    Solidity 0.8.21
                                </li>
                                <li className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                                    Foundry/Forge
                                </li>
                                <li className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                                    Cronos Testnet (Chain ID: 338)
                                </li>
                                <li className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                                    47 Unit Tests
                                </li>
                            </ul>
                        </div>

                        <div className="p-6 rounded-xl border border-border bg-card">
                            <h3 className="font-semibold text-lg mb-4 text-green-500">Backend</h3>
                            <ul className="space-y-2 text-sm text-muted-foreground">
                                <li className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-green-500" />
                                    Spring Boot 3.x
                                </li>
                                <li className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-green-500" />
                                    Web3j for Ethereum
                                </li>
                                <li className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-green-500" />
                                    x402 Protocol Handler
                                </li>
                                <li className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-green-500" />
                                    Event Indexer
                                </li>
                            </ul>
                        </div>

                        <div className="p-6 rounded-xl border border-border bg-card">
                            <h3 className="font-semibold text-lg mb-4 text-purple-500">Frontend</h3>
                            <ul className="space-y-2 text-sm text-muted-foreground">
                                <li className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-purple-500" />
                                    Next.js 14
                                </li>
                                <li className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-purple-500" />
                                    Wagmi + Viem
                                </li>
                                <li className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-purple-500" />
                                    RainbowKit
                                </li>
                                <li className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-purple-500" />
                                    Tailwind CSS
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {/* Deployed Contracts */}
            <section className="py-16 bg-card/50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <h2 className="text-3xl font-bold mb-8 text-center">Deployed Contracts</h2>
                    <p className="text-center text-muted-foreground mb-8">
                        All contracts are deployed on Cronos Testnet (Chain ID: 338)
                    </p>
                    <div className="max-w-3xl mx-auto space-y-3">
                        {contracts.map((contract) => (
                            <div
                                key={contract.name}
                                className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-lg border border-border bg-card gap-2"
                            >
                                <span className="font-medium">{contract.name}</span>
                                <a
                                    href={`https://explorer.cronos.org/testnet/address/${contract.address}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-mono text-sm text-primary hover:underline break-all"
                                >
                                    {contract.address}
                                </a>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Hackathon */}
            <section className="py-16">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <h2 className="text-3xl font-bold mb-8 text-center">Cronos x402 Hackathon</h2>
                    <div className="p-6 rounded-xl border border-primary/30 bg-primary/5">
                        <p className="text-muted-foreground mb-6">
                            AgentPay Hub was built for the Cronos x402 Hackathon, focusing on the
                            intersection of AI agents and blockchain payments. Our submission addresses:
                        </p>
                        <ul className="space-y-3 text-muted-foreground">
                            <li className="flex items-start gap-3">
                                <span className="text-primary">✓</span>
                                <span><strong className="text-foreground">Innovation:</strong> First implementation of x402 protocol with full budget management on Cronos</span>
                            </li>
                            <li className="flex items-start gap-3">
                                <span className="text-primary">✓</span>
                                <span><strong className="text-foreground">Technical Execution:</strong> Complete smart contract suite with 47 passing tests</span>
                            </li>
                            <li className="flex items-start gap-3">
                                <span className="text-primary">✓</span>
                                <span><strong className="text-foreground">User Experience:</strong> Full-stack application with intuitive dashboard</span>
                            </li>
                            <li className="flex items-start gap-3">
                                <span className="text-primary">✓</span>
                                <span><strong className="text-foreground">Real-World Impact:</strong> Solving actual problems for AI agent developers</span>
                            </li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* Links */}
            <section className="py-16 bg-card/50">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <h2 className="text-3xl font-bold mb-8 text-center">Resources</h2>
                    <div className="grid sm:grid-cols-2 gap-4">
                        <a
                            href="https://github.com/Martins-O/agentpay-hub"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-4 rounded-lg border border-border bg-card hover:border-primary/50 transition-colors"
                        >
                            <h3 className="font-semibold mb-1">GitHub Repository</h3>
                            <p className="text-sm text-muted-foreground">
                                View source code, smart contracts, and documentation
                            </p>
                        </a>
                        <a
                            href="https://explorer.cronos.org/testnet"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-4 rounded-lg border border-border bg-card hover:border-primary/50 transition-colors"
                        >
                            <h3 className="font-semibold mb-1">Cronos Explorer</h3>
                            <p className="text-sm text-muted-foreground">
                                View deployed contracts and transactions
                            </p>
                        </a>
                        <a
                            href="https://docs.cronos.org/for-developers/cronos-testnet"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-4 rounded-lg border border-border bg-card hover:border-primary/50 transition-colors"
                        >
                            <h3 className="font-semibold mb-1">Cronos Docs</h3>
                            <p className="text-sm text-muted-foreground">
                                Learn about Cronos testnet and development
                            </p>
                        </a>
                        <Link
                            href="/how-it-works"
                            className="p-4 rounded-lg border border-border bg-card hover:border-primary/50 transition-colors"
                        >
                            <h3 className="font-semibold mb-1">How It Works</h3>
                            <p className="text-sm text-muted-foreground">
                                Deep dive into the x402 protocol and architecture
                            </p>
                        </Link>
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="py-16">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <h2 className="text-3xl font-bold mb-4">Try It Now</h2>
                    <p className="text-muted-foreground mb-8">
                        Connect your wallet to explore the dashboard and interact with deployed contracts.
                    </p>
                    <ConnectButton label="Connect Wallet" />
                </div>
            </section>
        </div>
    );
}
