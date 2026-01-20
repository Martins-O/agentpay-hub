import { ReactNode } from 'react';
import { LandingHeader } from '../../components/layout/LandingHeader';
import { LandingFooter } from '../../components/layout/LandingFooter';

export default function LandingLayout({ children }: { children: ReactNode }) {
    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            <LandingHeader />
            <main className="flex-1">
                {children}
            </main>
            <LandingFooter />
        </div>
    );
}
