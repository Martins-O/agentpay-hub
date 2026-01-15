import type { Metadata } from 'next';
import './globals.css';
import '@rainbow-me/rainbowkit/styles.css';
import { Providers } from '../components/Providers';
import { AppShell } from '../components/layout/AppShell';

export const metadata: Metadata = {
  title: 'AgentPay Hub',
  description: 'Agentic Payment Orchestration on Cronos',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body>
        <Providers>
          <AppShell>
            {children}
          </AppShell>
        </Providers>
      </body>
    </html>
  );
}
