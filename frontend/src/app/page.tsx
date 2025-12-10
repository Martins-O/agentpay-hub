import Link from "next/link";

export default function HomePage() {
  return (
    <div>
      <section>
        <h2>Autonomous payments for APIs</h2>
        <p>
          AgentPay Hub brings the x402 Payment Required pattern to Cronos. AI agents can negotiate access,
          settle with ERC-20s, and retry calls with verifiable proofs of payment.
        </p>
        <div style={{ display: "flex", gap: "1rem" }}>
          <Link className="cta" href="/provider">
            I&apos;m a Provider
          </Link>
          <Link className="cta" href="/agent">
            I&apos;m an Agent / User
          </Link>
        </div>
      </section>
      <section>
        <h3>How it works</h3>
        <ol>
          <li>Agent calls an API and receives a 402 x402 payload.</li>
          <li>SDK settles on-chain via AgentPayRouter.</li>
          <li>Agent retries with the tx hash proof and gains access.</li>
        </ol>
      </section>
    </div>
  );
}
