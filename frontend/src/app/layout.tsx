import "../styles/globals.css";
import type { Metadata } from "next";
import { ReactNode } from "react";
import Providers from "./providers";

export const metadata: Metadata = {
  title: "AgentPay Hub x402",
  description: "AI-driven payments for APIs via Cronos"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <div className="app-shell">
            <header>
              <h1>AgentPay Hub (x402 Edition)</h1>
              <nav>
                <a href="/">Home</a>
                <a href="/provider">Provider</a>
                <a href="/agent">Agent</a>
              </nav>
            </header>
            <main>{children}</main>
            <footer>Built for Cronos PayTech Hackathon</footer>
          </div>
        </Providers>
      </body>
    </html>
  );
}
