import Link from 'next/link';

export function LandingFooter() {
    return (
        <footer className="border-t border-border bg-card/50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                    {/* Brand */}
                    <div className="col-span-2 md:col-span-1">
                        <span className="text-lg font-bold bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">
                            AgentPay Hub
                        </span>
                        <p className="mt-2 text-sm text-muted-foreground">
                            Agentic payment orchestration for the AI economy on Cronos.
                        </p>
                    </div>

                    {/* Product */}
                    <div>
                        <h3 className="text-sm font-semibold mb-3">Product</h3>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                            <li>
                                <Link href="/dashboard" className="hover:text-foreground transition-colors">
                                    Dashboard
                                </Link>
                            </li>
                            <li>
                                <Link href="/how-it-works" className="hover:text-foreground transition-colors">
                                    How It Works
                                </Link>
                            </li>
                            <li>
                                <Link href="/about" className="hover:text-foreground transition-colors">
                                    About
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Resources */}
                    <div>
                        <h3 className="text-sm font-semibold mb-3">Resources</h3>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                            <li>
                                <a
                                    href="https://github.com/Martins-O/agentpay-hub"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:text-foreground transition-colors"
                                >
                                    GitHub
                                </a>
                            </li>
                            <li>
                                <a
                                    href="https://explorer.cronos.org/testnet"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:text-foreground transition-colors"
                                >
                                    Cronos Explorer
                                </a>
                            </li>
                            <li>
                                <a
                                    href="https://docs.cronos.org"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:text-foreground transition-colors"
                                >
                                    Cronos Docs
                                </a>
                            </li>
                        </ul>
                    </div>

                    {/* Network */}
                    <div>
                        <h3 className="text-sm font-semibold mb-3">Network</h3>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                            <li>Chain: Cronos Testnet</li>
                            <li>Chain ID: 338</li>
                            <li>
                                <a
                                    href="https://cronos.org/faucet"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:text-foreground transition-colors"
                                >
                                    Get Test CRO
                                </a>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="mt-8 pt-8 border-t border-border flex flex-col sm:flex-row justify-between items-center gap-4">
                    <p className="text-sm text-muted-foreground">
                        Built for the Cronos x402 Hackathon
                    </p>
                    <p className="text-sm text-muted-foreground">
                        Powered by x402 Protocol
                    </p>
                </div>
            </div>
        </footer>
    );
}
