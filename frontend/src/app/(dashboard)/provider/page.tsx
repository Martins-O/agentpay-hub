"use client";

import { FormEvent, useState } from "react";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import PaymentFeed from "../../../components/PaymentFeed";

interface ProviderRecord {
  providerAddress: string;
  tokenAddress: string;
  basePricePerCall: number;
  metadataUri?: string;
}

interface PaymentRecord {
  txHash: string;
  amount: string;
  resourceId: string;
  payerAddress: string;
}

const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8080";
const providerAuth = process.env.NEXT_PUBLIC_PROVIDER_BASIC_AUTH;
const baseAuthHeaders: HeadersInit | undefined = providerAuth
  ? { Authorization: `Basic ${providerAuth}` }
  : undefined;

export default function ProviderDashboard() {
  const { address, status } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const [form, setForm] = useState({ tokenAddress: "", basePricePerCall: "0", metadataUri: "" });
  const [message, setMessage] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const providerQuery = useQuery<ProviderRecord | null>({
    queryKey: ["provider", address],
    queryFn: async () => {
      if (!address) return null;
      const res = await fetch(`${backendUrl}/api/providers/${address}`, {
        headers: baseAuthHeaders
      });
      if (!res.ok) return null;
      return res.json();
    },
    enabled: Boolean(address),
    staleTime: 30_000
  });

  const paymentsQuery = useQuery<PaymentRecord[]>({
    queryKey: ["payments", address],
    queryFn: async () => {
      if (!address) return [];
      const res = await fetch(`${backendUrl}/api/payments?provider=${address}`, {
        headers: baseAuthHeaders
      });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: Boolean(address),
    refetchInterval: 15_000
  });

  const onSubmit = async (evt: FormEvent) => {
    evt.preventDefault();
    if (!address) {
      setMessage("Connect wallet first");
      return;
    }
    const payload = {
      providerAddress: address,
      tokenAddress: form.tokenAddress,
      basePricePerCall: Number(form.basePricePerCall),
      metadataUri: form.metadataUri
    };
    const resp = await fetch(`${backendUrl}/api/providers`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...baseAuthHeaders },
      body: JSON.stringify(payload)
    });
    if (resp.ok) {
      setMessage("Provider saved");
      await queryClient.invalidateQueries({ queryKey: ["provider", address] });
    } else {
      setMessage("Failed to sync provider");
    }
  };

  const connector = connectors[0];

  return (
    <div>
      <section>
        <h2>Provider Console</h2>
        {status === "connected" ? (
          <div>
            <p>Connected: {address}</p>
            <button onClick={() => disconnect()}>Disconnect</button>
          </div>
        ) : (
          <button disabled={!connector} onClick={() => connector && connect({ connector })}>
            Connect Wallet
          </button>
        )}
      </section>
      <section>
        <h3>Register metadata</h3>
        <form onSubmit={onSubmit}>
          <label>Token Address</label>
          <input
            value={form.tokenAddress}
            onChange={(e) => setForm({ ...form, tokenAddress: e.target.value })}
            placeholder="0x..."
          />
          <label>Base Price Per Call (wei)</label>
          <input
            value={form.basePricePerCall}
            onChange={(e) => setForm({ ...form, basePricePerCall: e.target.value })}
            placeholder="1000000000000000"
          />
          <label>Metadata URI</label>
          <input
            value={form.metadataUri}
            onChange={(e) => setForm({ ...form, metadataUri: e.target.value })}
            placeholder="ipfs://..."
          />
          <button type="submit">Sync with Gateway</button>
        </form>
        {message && <p>{message}</p>}
        {providerQuery.data && (
          <div>
            <p>Token: {providerQuery.data.tokenAddress}</p>
            <p>Price: {providerQuery.data.basePricePerCall}</p>
            <p>Metadata: {providerQuery.data.metadataUri}</p>
          </div>
        )}
        {providerQuery.isFetching && <p>Loading provider metadata...</p>}
      </section>
      <section>
        <h3>Recent Payments</h3>
        {paymentsQuery.isLoading && <p>Loading payments...</p>}
        {paymentsQuery.data && paymentsQuery.data.length === 0 && <p>No payments yet.</p>}
        {paymentsQuery.data?.map((pay) => (
          <div key={pay.txHash} style={{ marginBottom: "1rem" }}>
            <p>Tx: {pay.txHash}</p>
            <p>Payer: {pay.payerAddress}</p>
            <p>Resource: {pay.resourceId}</p>
            <p>Amount: {pay.amount}</p>
          </div>
        ))}
        {address && (
          <PaymentFeed
            backendUrl={backendUrl}
            provider={address}
            authHeaders={baseAuthHeaders}
            onEvent={() => queryClient.invalidateQueries({ queryKey: ["payments", address] })}
          />
        )}
      </section>
    </div>
  );
}
