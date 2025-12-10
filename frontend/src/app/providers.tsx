"use client";

import { ReactNode, useState } from "react";
import { WagmiConfig, configureChains, createConfig } from "wagmi";
import { InjectedConnector } from "wagmi/connectors/injected";
import { cronosTestnet } from "wagmi/chains";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { jsonRpcProvider } from "wagmi/providers/jsonRpc";

const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL || "https://evm-t3.cronos.org";

const { chains, publicClient, webSocketPublicClient } = configureChains(
  [cronosTestnet],
  [
    jsonRpcProvider({
      rpc: () => ({ http: rpcUrl })
    })
  ]
);

const config = createConfig({
  autoConnect: true,
  connectors: [new InjectedConnector({ chains })],
  publicClient,
  webSocketPublicClient
});

export default function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <WagmiConfig config={config}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiConfig>
  );
}
