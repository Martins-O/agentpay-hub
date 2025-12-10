"use client";

import { useEffect, useState } from "react";

interface PaymentFeedProps {
  backendUrl: string;
  provider: string;
  onEvent?: () => void;
  authHeaders?: HeadersInit;
}

interface FeedItem {
  txHash: string;
  payerAddress: string;
  amount: string;
  resourceId: string;
  observedAt?: string;
}

export default function PaymentFeed({ backendUrl, provider, onEvent, authHeaders }: PaymentFeedProps) {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [status, setStatus] = useState("connecting");

  useEffect(() => {
    if (!provider) return;
    let eventSource: EventSource | null = null;
    let pollTimer: NodeJS.Timeout | null = null;

    const startPolling = () => {
      setStatus("polling");
      pollTimer = setInterval(async () => {
        const res = await fetch(`${backendUrl}/api/payments?provider=${provider}`, {
          headers: authHeaders
        });
        if (res.ok) {
          const data: FeedItem[] = await res.json();
          setItems(data.slice(0, 5));
          onEvent?.();
        }
      }, 8000);
    };

    try {
      const streamUrl = `${backendUrl}/api/payments/stream?provider=${provider}`;
      eventSource = new EventSource(streamUrl);
      eventSource.onopen = () => setStatus("live");
      eventSource.onmessage = (msg) => {
        try {
          const payload = JSON.parse(msg.data);
          setItems((prev) => [payload, ...prev].slice(0, 5));
          onEvent?.();
        } catch (err) {
          console.warn("Failed to parse SSE payload", err);
        }
      };
      eventSource.onerror = () => {
        setStatus("fallback");
        eventSource?.close();
        startPolling();
      };
    } catch (err) {
      console.warn("SSE not available", err);
      startPolling();
    }

    return () => {
      eventSource?.close();
      if (pollTimer) {
        clearInterval(pollTimer);
      }
    };
  }, [backendUrl, provider, onEvent]);

  return (
    <div>
      <p className="status idle">Real-time feed: {status}</p>
      {items.map((item) => (
        <div key={item.txHash} style={{ borderBottom: "1px solid #1e293b", padding: "0.5rem 0" }}>
          <p>Tx: {item.txHash}</p>
          <p>Payer: {item.payerAddress}</p>
          <p>Amount: {item.amount}</p>
        </div>
      ))}
    </div>
  );
}
