"use client";

import { FormEvent, useEffect, useState } from "react";
import { useAccount, useConnect, useDisconnect } from "wagmi";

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

export default function ProviderDashboard() {
  const { address, status } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const [form, setForm] = useState({ tokenAddress: "", basePricePerCall: "0", metadataUri: "" });
  const [message, setMessage] = useState<string | null>(null);
  const [provider, setProvider] = useState<ProviderRecord | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);

  useEffect(() => {
    if (address) {
      fetch(`${backendUrl}/api/providers/${address}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => data && setProvider(data));
      fetch(`${backendUrl}/api/payments?provider=${address}`)
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => setPayments(data));
    }
  }, [address]);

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
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (resp.ok) {
      setMessage("Provider saved");
      setProvider(await resp.json());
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
        {provider && (
          <div>
            <p>Token: {provider.tokenAddress}</p>
            <p>Price: {provider.basePricePerCall}</p>
            <p>Metadata: {provider.metadataUri}</p>
          </div>
        )}
      </section>
      <section>
        <h3>Recent Payments</h3>
        {payments.length === 0 && <p>No payments yet.</p>}
        {payments.map((pay) => (
          <div key={pay.txHash} style={{ marginBottom: "1rem" }}>
            <p>Tx: {pay.txHash}</p>
            <p>Payer: {pay.payerAddress}</p>
            <p>Resource: {pay.resourceId}</p>
            <p>Amount: {pay.amount}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
