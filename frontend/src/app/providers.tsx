"use client";

import { ReactNode, useState } from "react";
import { WagmiConfig, createConfig } from "wagmi";
import { InjectedConnector } from "wagmi/connectors/injected";
import { cronosTestnet } from "wagmi/chains";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { http } from "viem";

const config = createConfig({
  chains: [cronosTestnet],
  transports: {
    [cronosTestnet.id]: http()
  },
  connectors: [new InjectedConnector({ chains: [cronosTestnet] })]
});

export default function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <WagmiConfig config={config}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiConfig>
  );
}
