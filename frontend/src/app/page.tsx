import Link from "next/link";

const heroStats = [
  { label: "Protected API calls", value: "4,500+" },
  { label: "Proof validation P99", value: "< 800 ms" },
  { label: "Contracts deployed", value: "3" },
  { label: "SDK installs", value: "120+" }
];

const features = [
  {
    title: "AgentPayRouter",
    desc: "Non-reentrant ERC-20 router with batch settlement, protocol fees, and provider hints.",
    action: "View contract",
    href: "https://github.com/agentpayhub/agentpay-hub-x402/tree/master/contracts/src"
  },
  {
    title: "Spring Boot Gateway",
    desc: "Issues 402 payloads, verifies receipts, enforces rate limits, exposes SSE feeds.",
    action: "Browse backend",
    href: "https://github.com/agentpayhub/agentpay-hub-x402/tree/master/backend"
  },
  {
    title: "TypeScript SDK",
    desc: "`fetchWithAgentPay` handles retries, breaker logic, telemetry hooks, and token approvals.",
    action: "Read SDK docs",
    href: "https://github.com/agentpayhub/agentpay-hub-x402/tree/master/sdk"
  },
  {
    title: "Next.js Dashboards",
    desc: "Provider and agent consoles with React Query caching, SSE fallback, and telemetry feed.",
    action: "Launch dashboards",
    href: "/provider"
  }
];

const howItWorks = [
  {
    step: "01",
    title: "Call the API",
    body: "Agents hit `/api/demo/sentiment?text=hello` (or your protected endpoint)."
  },
  {
    step: "02",
    title: "Receive x402 challenge",
    body: "Backend returns provider address, resourceId, token, amount, router, chainId in JSON."
  },
  {
    step: "03",
    title: "Pay via AgentPayRouter",
    body: "SDK approves token if needed and executes `payForResource` on Cronos."
  },
  {
    step: "04",
    title: "Retry with proof",
    body: "`X-AgentPay-PaymentProof: <txHash>` proves payment; backend verifies receipt + event log."
  },
  {
    step: "05",
    title: "Access granted",
    body: "Gateway returns premium data; provider dashboard ingests the new payment in real time."
  }
];

const guides = [
  {
    title: "Deploy contracts",
    lines: [
      "cd contracts",
      "forge install && forge test",
      "forge script script/DeployAll.s.sol:DeployAll --rpc-url $CRONOS_RPC --broadcast"
    ]
  },
  {
    title: "Start backend",
    lines: [
      "cd backend",
      "cp ../.env.example .env",
      "mvn spring-boot:run"
    ]
  },
  {
    title: "Install + build SDK",
    lines: ["cd sdk", "npm install", "npm run build"]
  },
  {
    title: "Launch dashboards",
    lines: [
      "cd frontend",
      "npm install",
      "NEXT_PUBLIC_BACKEND_URL=http://localhost:8080 npm run dev"
    ]
  }
];

const faqs = [
  {
    q: "What does an x402 payload look like?",
    a: `{
  "resourceId": "0xabc...",
  "providerAddress": "0x123...",
  "requiredAmount": "1000000000000000",
  "tokenAddress": "0xToken...",
  "routerAddress": "0xRouter...",
  "chainId": 338
}`
  },
  {
    q: "How do providers authenticate?",
    a: "Provider CRUD endpoints use Spring Security basic auth. Set AGENTPAY_PROVIDER_USERNAME/PASSWORD in backend env."
  },
  {
    q: "Can I bring my own frontend?",
    a: "Yes. Reuse the SDK and call the backend directly, or fork the Next.js console."
  }
];

export default function HomePage() {
  return (
    <main className="bg-slate-950 text-slate-50">
      <section className="relative overflow-hidden px-6 py-20 lg:px-24">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-600/20 via-slate-900 to-slate-900" aria-hidden />
        <div className="relative max-w-6xl">
          <p className="uppercase tracking-widest text-emerald-300">AgentPay Protocol · Cronos x402</p>
          <h1 className="mt-6 text-4xl font-black text-white sm:text-5xl lg:text-6xl">
            Build autonomous paywalls for AI APIs.
          </h1>
          <p className="mt-5 max-w-3xl text-lg text-slate-200">
            AgentPay Protocol is the full-stack x402 reference for Cronos. Contracts, gateway, SDK, and dashboards work together so your APIs can challenge agents, settle ERC-20 payments, and verify proofs before returning data.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/agent" className="rounded bg-emerald-400 px-6 py-3 font-semibold text-slate-950 shadow-lg shadow-emerald-500/30">
              Try Agent Demo
            </Link>
            <Link href="/provider" className="rounded border border-emerald-400 px-6 py-3 font-semibold text-emerald-200">
              Open Provider Console
            </Link>
            <a href="https://github.com/agentpayhub/agentpay-hub-x402" className="rounded border border-slate-600 px-6 py-3 font-semibold text-slate-200">
              View GitHub
            </a>
          </div>
          <div className="mt-12 grid gap-6 rounded-3xl border border-emerald-500/40 bg-slate-950/70 p-6 sm:grid-cols-2 lg:grid-cols-4">
            {heroStats.map((stat) => (
              <div key={stat.label}>
                <p className="text-3xl font-bold text-emerald-300">{stat.value}</p>
                <p className="text-sm text-slate-400">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-16 lg:px-24" id="features">
        <p className="text-sm font-semibold text-emerald-400">Modules</p>
        <h2 className="mt-2 text-3xl font-bold">Everything shipped out-of-the-box</h2>
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {features.map((feat) => (
            <div key={feat.title} className="rounded-3xl border border-slate-800 bg-slate-950/80 p-6">
              <h3 className="text-2xl font-semibold text-white">{feat.title}</h3>
              <p className="mt-3 text-slate-300">{feat.desc}</p>
              <a href={feat.href} className="mt-5 inline-flex items-center text-emerald-300">
                {feat.action} →
              </a>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-900 px-6 py-16 lg:px-24">
        <p className="text-sm font-semibold text-emerald-400">How it works</p>
        <h2 className="mt-2 text-3xl font-bold">Step-by-step flow</h2>
        <div className="mt-8 grid gap-6 lg:grid-cols-5">
          {howItWorks.map((step) => (
            <div key={step.step} className="rounded-3xl border border-slate-800 bg-slate-950/60 p-5">
              <span className="text-sm font-semibold text-emerald-300">{step.step}</span>
              <h3 className="mt-3 text-xl font-semibold text-white">{step.title}</h3>
              <p className="mt-2 text-sm text-slate-300">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-6 py-16 lg:px-24" id="guides">
        <p className="text-sm font-semibold text-emerald-400">Get started</p>
        <h2 className="mt-2 text-3xl font-bold">Setup every service in minutes</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {guides.map((guide) => (
            <div key={guide.title} className="rounded-3xl border border-slate-800 bg-slate-950/80 p-6">
              <h3 className="text-xl font-semibold text-white">{guide.title}</h3>
              <pre className="mt-4 rounded-xl bg-slate-900/80 p-4 text-xs text-emerald-200">{guide.lines.join("\n")}</pre>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-gradient-to-br from-emerald-500/15 via-slate-950 to-slate-950 px-6 py-16 lg:px-24">
        <p className="text-sm font-semibold text-emerald-300">Demo</p>
        <h2 className="mt-2 text-3xl font-bold">See it in action</h2>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-emerald-500/20 bg-slate-950/80 p-6">
            <h3 className="text-xl font-semibold text-white">Agent Dashboard</h3>
            <p className="mt-2 text-slate-300">Enter a prompt, watch telemetry progress from unpaid → paying → confirmed → success.</p>
            <Link href="/agent" className="mt-4 inline-flex items-center font-semibold text-emerald-300">
              Launch agent console →
            </Link>
          </div>
          <div className="rounded-3xl border border-emerald-500/20 bg-slate-950/80 p-6">
            <h3 className="text-xl font-semibold text-white">Provider Dashboard</h3>
            <p className="mt-2 text-slate-300">Secure login via basic auth, update metadata, and stream payments via SSE with React Query caching.</p>
            <Link href="/provider" className="mt-4 inline-flex items-center font-semibold text-emerald-300">
              Open provider console →
            </Link>
          </div>
        </div>
      </section>

      <section className="px-6 py-16 lg:px-24">
        <p className="text-sm font-semibold text-emerald-400">FAQ</p>
        <h2 className="mt-2 text-3xl font-bold">Questions we hear</h2>
        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {faqs.map((faq) => (
            <div key={faq.q} className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6">
              <h3 className="text-lg font-semibold text-white">{faq.q}</h3>
              <pre className="mt-3 whitespace-pre-wrap text-sm text-slate-200">{faq.a}</pre>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-slate-800 bg-slate-950 px-6 py-12 text-center text-sm text-slate-400 lg:px-24">
        <p>© {new Date().getFullYear()} AgentPay Protocol · Autonomous Paywalls for AI APIs on Cronos.</p>
        <p className="mt-2">Need help? <a className="text-emerald-300" href="mailto:support@agentpay.xyz">support@agentpay.xyz</a></p>
      </section>
    </main>
  );
}
