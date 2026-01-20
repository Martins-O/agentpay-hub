'use client';

import Link from 'next/link';
import { ConnectButton } from '@rainbow-me/rainbowkit';

export default function HowItWorksPage() {
    return (
        <div className="flex flex-col">
            {/* Hero */}
            <section className="py-16 lg:py-24">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <h1 className="text-4xl lg:text-5xl font-bold mb-6">
                        How AgentPay Works
                    </h1>
                    <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
                        A deep dive into the x402 protocol and how AI agents can make autonomous payments on Cronos.
                    </p>
                </div>
            </section>

            {/* The x402 Protocol */}
            <section className="py-16 bg-card/50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <h2 className="text-3xl font-bold mb-8 text-center">The x402 Payment Protocol</h2>
                    <div className="max-w-4xl mx-auto">
                        <p className="text-muted-foreground mb-8 text-center">
                            HTTP 402 &quot;Payment Required&quot; was reserved in 1999 for future use. We&apos;re bringing it to life
                            with blockchain-based micropayments for the AI era.
                        </p>

                        {/* Flow Diagram */}
                        <div className="space-y-6">
                            {/* Step 1 */}
                            <div className="flex items-start gap-6 p-6 rounded-xl border border-border bg-card">
                                <div className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold flex-shrink-0">
                                    1
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold mb-2">Agent Requests Resource</h3>
                                    <p className="text-muted-foreground mb-3">
                                        An AI agent calls a protected API endpoint (e.g., sentiment analysis, image generation).
                                    </p>
                                    <code className="block bg-muted p-3 rounded text-sm overflow-x-auto">
                                        GET /api/sentiment?text=hello HTTP/1.1
                                    </code>
                                </div>
                            </div>

                            {/* Step 2 */}
                            <div className="flex items-start gap-6 p-6 rounded-xl border border-border bg-card">
                                <div className="w-12 h-12 rounded-full bg-purple-500 flex items-center justify-center text-white font-bold flex-shrink-0">
                                    2
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold mb-2">Server Returns 402 Payment Required</h3>
                                    <p className="text-muted-foreground mb-3">
                                        The server responds with payment details: price, token address, provider wallet.
                                    </p>
                                    <code className="block bg-muted p-3 rounded text-sm overflow-x-auto whitespace-pre">
{`HTTP/1.1 402 Payment Required
X-Payment-Amount: 1000000000000000
X-Payment-Token: 0x6f395Af8...
X-Payment-Provider: 0x650cc24b...
X-Payment-Router: 0xb0409d29...`}
                                    </code>
                                </div>
                            </div>

                            {/* Step 3 */}
                            <div className="flex items-start gap-6 p-6 rounded-xl border border-border bg-card">
                                <div className="w-12 h-12 rounded-full bg-green-500 flex items-center justify-center text-white font-bold flex-shrink-0">
                                    3
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold mb-2">Agent Pays On-Chain</h3>
                                    <p className="text-muted-foreground mb-3">
                                        The AgentPay SDK automatically sends payment to the AgentPayRouter contract on Cronos.
                                    </p>
                                    <code className="block bg-muted p-3 rounded text-sm overflow-x-auto whitespace-pre">
{`// Smart contract call
router.payForResource(
  provider,    // 0x650cc24b...
  resourceId,  // keccak256("sentiment")
  amount,      // 0.001 tokens
  token        // 0x6f395Af8...
)`}
                                    </code>
                                </div>
                            </div>

                            {/* Step 4 */}
                            <div className="flex items-start gap-6 p-6 rounded-xl border border-border bg-card">
                                <div className="w-12 h-12 rounded-full bg-pink-500 flex items-center justify-center text-white font-bold flex-shrink-0">
                                    4
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold mb-2">Agent Retries with Proof</h3>
                                    <p className="text-muted-foreground mb-3">
                                        The SDK retries the original request with the transaction hash as payment proof.
                                    </p>
                                    <code className="block bg-muted p-3 rounded text-sm overflow-x-auto whitespace-pre">
{`GET /api/sentiment?text=hello HTTP/1.1
X-Payment-Proof: 0x4dc2acdd6cde...`}
                                    </code>
                                </div>
                            </div>

                            {/* Step 5 */}
                            <div className="flex items-start gap-6 p-6 rounded-xl border border-border bg-card">
                                <div className="w-12 h-12 rounded-full bg-orange-500 flex items-center justify-center text-white font-bold flex-shrink-0">
                                    5
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold mb-2">Server Verifies & Responds</h3>
                                    <p className="text-muted-foreground mb-3">
                                        The backend verifies the payment on-chain and returns the requested data.
                                    </p>
                                    <code className="block bg-muted p-3 rounded text-sm overflow-x-auto whitespace-pre">
{`HTTP/1.1 200 OK
Content-Type: application/json

{"sentiment": "positive", "confidence": 0.95}`}
                                    </code>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Smart Contract Architecture */}
            <section className="py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <h2 className="text-3xl font-bold mb-8 text-center">Smart Contract Architecture</h2>
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <div className="p-6 rounded-xl border border-border bg-card">
                            <h3 className="font-semibold text-lg mb-3 text-blue-500">ProviderRegistry</h3>
                            <p className="text-muted-foreground text-sm mb-4">
                                Manages provider registration, payout addresses, and metadata URIs.
                            </p>
                            <ul className="text-sm space-y-1 text-muted-foreground">
                                <li>• Register as provider</li>
                                <li>• Set payout address</li>
                                <li>• Update metadata</li>
                            </ul>
                        </div>

                        <div className="p-6 rounded-xl border border-border bg-card">
                            <h3 className="font-semibold text-lg mb-3 text-green-500">AgentPayRouter</h3>
                            <p className="text-muted-foreground text-sm mb-4">
                                Central payment router that handles all settlements between agents and providers.
                            </p>
                            <ul className="text-sm space-y-1 text-muted-foreground">
                                <li>• Pay for resource</li>
                                <li>• Batch settlements</li>
                                <li>• Event emission</li>
                            </ul>
                        </div>

                        <div className="p-6 rounded-xl border border-border bg-card">
                            <h3 className="font-semibold text-lg mb-3 text-purple-500">AgentBudgetManager</h3>
                            <p className="text-muted-foreground text-sm mb-4">
                                Manages spending budgets with time windows and enforcement modes.
                            </p>
                            <ul className="text-sm space-y-1 text-muted-foreground">
                                <li>• Daily/weekly limits</li>
                                <li>• Hard/soft caps</li>
                                <li>• Budget warnings</li>
                            </ul>
                        </div>

                        <div className="p-6 rounded-xl border border-border bg-card">
                            <h3 className="font-semibold text-lg mb-3 text-pink-500">EscrowSettlement</h3>
                            <p className="text-muted-foreground text-sm mb-4">
                                Conditional payments with multi-party escrow and dispute resolution.
                            </p>
                            <ul className="text-sm space-y-1 text-muted-foreground">
                                <li>• Create escrow</li>
                                <li>• Release/refund</li>
                                <li>• Arbiter disputes</li>
                            </ul>
                        </div>

                        <div className="p-6 rounded-xl border border-border bg-card">
                            <h3 className="font-semibold text-lg mb-3 text-orange-500">SubscriptionManager</h3>
                            <p className="text-muted-foreground text-sm mb-4">
                                Recurring payment plans with included calls and overage pricing.
                            </p>
                            <ul className="text-sm space-y-1 text-muted-foreground">
                                <li>• Create plans</li>
                                <li>• Subscribe users</li>
                                <li>• Track usage</li>
                            </ul>
                        </div>

                        <div className="p-6 rounded-xl border border-border bg-card">
                            <h3 className="font-semibold text-lg mb-3 text-cyan-500">SettlementBatcher</h3>
                            <p className="text-muted-foreground text-sm mb-4">
                                Gas-efficient batch processing for multiple payments in one transaction.
                            </p>
                            <ul className="text-sm space-y-1 text-muted-foreground">
                                <li>• Batch payments</li>
                                <li>• Payment hints</li>
                                <li>• Gas optimization</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {/* Use Cases */}
            <section className="py-16 bg-card/50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <h2 className="text-3xl font-bold mb-8 text-center">Use Cases</h2>
                    <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                        <div className="p-6 rounded-xl border border-border bg-card">
                            <h3 className="font-semibold text-lg mb-3">AI Agent APIs</h3>
                            <p className="text-muted-foreground text-sm">
                                Agents pay per API call for services like sentiment analysis, translation,
                                image generation, or code completion. No API keys needed.
                            </p>
                        </div>
                        <div className="p-6 rounded-xl border border-border bg-card">
                            <h3 className="font-semibold text-lg mb-3">Data Marketplace</h3>
                            <p className="text-muted-foreground text-sm">
                                Agents purchase data feeds, research reports, or market data with
                                instant settlement and verifiable access.
                            </p>
                        </div>
                        <div className="p-6 rounded-xl border border-border bg-card">
                            <h3 className="font-semibold text-lg mb-3">Compute Resources</h3>
                            <p className="text-muted-foreground text-sm">
                                Pay-per-use GPU compute, model inference, or cloud resources
                                with real-time billing and budget controls.
                            </p>
                        </div>
                        <div className="p-6 rounded-xl border border-border bg-card">
                            <h3 className="font-semibold text-lg mb-3">Multi-Agent Systems</h3>
                            <p className="text-muted-foreground text-sm">
                                Agents transacting with each other - paying for sub-tasks,
                                collaborating on jobs, or bidding for work.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="py-16">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <h2 className="text-3xl font-bold mb-4">Start Building</h2>
                    <p className="text-muted-foreground mb-8">
                        Connect your wallet to try the dashboard, or check out our documentation and smart contracts.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                        <ConnectButton label="Launch Dashboard" />
                        <Link
                            href="/about"
                            className="px-6 py-3 rounded-lg border border-border text-foreground hover:bg-muted transition-colors"
                        >
                            About the Project
                        </Link>
                    </div>
                </div>
            </section>
        </div>
    );
}
