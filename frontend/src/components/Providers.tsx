'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';

const WalletProviders = dynamic(
    () => import('./WalletProviders').then((mod) => mod.WalletProviders),
    {
        ssr: false,
        loading: () => (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="animate-pulse text-muted-foreground">Loading...</div>
            </div>
        ),
    }
);

export function Providers({ children }: { children: React.ReactNode }) {
    return <WalletProviders>{children}</WalletProviders>;
}
