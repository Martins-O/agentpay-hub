'use client';

import { ConnectButton } from '@rainbow-me/rainbowkit';

export function Header() {
    return (
        <header className="h-16 bg-card border-b border-border flex items-center justify-between px-6">
            <div className="flex items-center">
                {/* Mobile menu button could go here */}
                <h2 className="text-lg font-medium text-foreground md:hidden">
                    AgentPay Hub
                </h2>
            </div>

            <div className="flex items-center gap-4">
                <ConnectButton
                    accountStatus="address"
                    chainStatus="icon"
                    showBalance={false}
                />
            </div>
        </header>
    );
}
