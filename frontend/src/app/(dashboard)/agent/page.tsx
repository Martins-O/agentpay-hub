"use client";

import { useAccount, useConnect } from "wagmi";
import { BrowserProvider } from "ethers";
import { useMemo, useState } from "react";
import { AgentPayClient, buildResourceId } from "../../../../../sdk/src";
import { useQuery } from "@tanstack/react-query";

const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8080";
const defaultRouter = process.env.NEXT_PUBLIC_ROUTER_ADDRESS ?? "0x0000000000000000000000000000000000000000";
const defaultProvider = process.env.NEXT_PUBLIC_PROVIDER_ADDRESS ?? "0x0000000000000000000000000000000000000000";
const defaultToken = process.env.NEXT_PUBLIC_TOKEN_ADDRESS ?? "0x0000000000000000000000000000000000000000";
const defaultRpcUrl = process.env.NEXT_PUBLIC_RPC_URL ?? "https://evm-t3.cronos.org";
const defaultChainId = Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? "338");
const sentimentResourceId = buildResourceId("/api/demo/sentiment");

export default function AgentDashboard() {
  const { address } = useAccount();
  const { connect, connectors } = useConnect();
  const [text, setText] = useState("Cronos is awesome!");
  const [status, setStatus] = useState("idle");
  const [result, setResult] = useState<any>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [config, setConfig] = useState({
    router: defaultRouter,
    provider: defaultProvider,
    token: defaultToken,
    rpcUrl: defaultRpcUrl,
    amount: "1000000000000000"
  });

  const telemetry = useMemo(() => ({
    beforePayment: (event: any) => setLogs((prev) => [`Paying for ${event.resourceId}`, ...prev].slice(0, 6)),
    afterPayment: (event: any) => setLogs((prev) => [`Confirmed tx ${event.txHash}`, ...prev].slice(0, 6)),
    paymentFailure: (event: any) => setLogs((prev) => [`Payment failed: ${event.error}`, ...prev].slice(0, 6)),
    beforeRetry: (attempt: number) => setLogs((prev) => [`Retrying payment attempt ${attempt}`, ...prev].slice(0, 6)),
    afterRetry: (attempt: number, success: boolean) =>
      setLogs((prev) => [`Retry ${attempt} ${success ? "succeeded" : "scheduled"}`, ...prev].slice(0, 6))
  }), []);

  const providerInfo = useQuery({
    queryKey: ["agent-provider", config.provider],
    queryFn: async () => {
      if (!config.provider) return null;
      const res = await fetch(`${backendUrl}/api/providers/${config.provider}`);
      if (!res.ok) return null;
      return res.json();
    },
    staleTime: 30_000
  });

  const runSentiment = async () => {
    if (!(window as any).ethereum) {
      alert("Wallet required");
      return;
    }
    setStatus("paying");
    setResult(null);
    setTxHash(null);
    setLogs([]);
    const browserProvider = new BrowserProvider((window as any).ethereum);
    const signer = await browserProvider.getSigner();
    const client = new AgentPayClient({
      rpcUrl: config.rpcUrl,
      routerAddress: config.router,
      chainId: defaultChainId,
      signer,
      telemetry,
      autoApproveTokens: true
    });
    const url = `${backendUrl}/api/demo/sentiment?text=${encodeURIComponent(text)}`;
    const response = await client.fetchWithAgentPay(url, {
      method: "GET",
      resourceId: sentimentResourceId,
      provider: config.provider,
      amount: config.amount,
      token: config.token
    });
    if (!response.ok) {
      setStatus("idle");
      try {
        setResult(await response.json());
      } catch (err) {
        setResult({ error: "unexpected response" });
      }
      return;
    }
    setTxHash(client.lastPaymentHash ?? null);
    const json = await response.json();
    setResult(json);
    setStatus("done");
  };

  const connector = connectors[0];

  return (
    <div>
      <section>
        <h2>Agent Runner</h2>
        {address ? (
          <p>Connected: {address}</p>
        ) : (
          <button disabled={!connector} onClick={() => connector && connect({ connector })}>
            Connect Wallet
          </button>
        )}
        <p className={`status ${status}`}>Status: {status}</p>
        {txHash && (
          <p>
            Tx: <a href={`https://cronos.org/explorer/tx/${txHash}`}>{txHash}</a>
          </p>
        )}
      </section>
      <section>
        <h3>Configuration</h3>
        {providerInfo.data && (
          <p className="status idle">On-chain price: {providerInfo.data.basePricePerCall} wei</p>
        )}
        <label>Router</label>
        <input value={config.router} onChange={(e) => setConfig({ ...config, router: e.target.value })} />
        <label>Provider</label>
        <input value={config.provider} onChange={(e) => setConfig({ ...config, provider: e.target.value })} />
        <label>Token</label>
        <input value={config.token} onChange={(e) => setConfig({ ...config, token: e.target.value })} />
        <label>RPC URL</label>
        <input value={config.rpcUrl} onChange={(e) => setConfig({ ...config, rpcUrl: e.target.value })} />
        <label>Amount (wei)</label>
        <input value={config.amount} onChange={(e) => setConfig({ ...config, amount: e.target.value })} />
      </section>
      <section>
        <h3>Sentiment Prompt</h3>
        <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} />
        <button onClick={runSentiment}>Run via AgentPay</button>
        {result && (
          <div style={{ marginTop: "1rem" }}>
            <pre>{JSON.stringify(result, null, 2)}</pre>
          </div>
        )}
        {logs.length > 0 && (
          <div style={{ marginTop: "1rem" }}>
            <h4>Telemetry</h4>
            <ul>
              {logs.map((line, idx) => (
                <li key={`${line}-${idx}`}>{line}</li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
