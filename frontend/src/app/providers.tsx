"use client";

import { ReactNode, useState } from "react";
import { WagmiConfig, createConfig, http } from "wagmi";
import { injected } from "wagmi/connectors";
import { cronosTestnet } from "wagmi/chains";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const config = createConfig({
  chains: [cronosTestnet],
  transports: {
    [cronosTestnet.id]: http()
  },
  connectors: [injected({ target: "metaMask" })]
});

export default function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <WagmiConfig config={config}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </WagmiConfig>
  );
}
