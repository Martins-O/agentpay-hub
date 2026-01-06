import { http, createConfig } from 'wagmi';
import { cronosTestnet } from 'wagmi/chains';
import { getDefaultConfig } from '@rainbow-me/rainbowkit';

// Use a public projectId or env variable. For now, using a placeholder.
// In production, this should be in .env
const projectId = process.env.NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID || '3a8170812b534d0ff9d794f19a901d64';

export const config = getDefaultConfig({
    appName: 'AgentPay Hub',
    projectId,
    chains: [cronosTestnet],
    transports: {
        [cronosTestnet.id]: http(),
    },
    ssr: true, // If using Next.js
});
