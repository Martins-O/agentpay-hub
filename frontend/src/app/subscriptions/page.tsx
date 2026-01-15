'use client';

export default function SubscriptionsPage() {
    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold tracking-tight">Subscriptions</h1>
            <p className="text-muted-foreground">Manage your recurring payment plans.</p>

            <div className="grid gap-6 md:grid-cols-3">
                {/* Plan Tier 1 */}
                <div className="rounded-xl border border-border bg-card text-card-foreground shadow p-6">
                    <h3 className="font-semibold text-lg">Basic Agent</h3>
                    <div className="text-3xl font-bold mt-2">10 CRO<span className="text-sm font-normal text-muted-foreground">/mo</span></div>
                    <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                        <li>• 100 API Calls</li>
                        <li>• Basic Support</li>
                        <li>• Standard Rate Limits</li>
                    </ul>
                    <button className="mt-6 w-full bg-primary text-primary-foreground hover:bg-primary/90 rounded-md text-sm font-medium h-10 px-4 py-2">
                        Subscribe
                    </button>
                </div>
                {/* Plan Tier 2 */}
                <div className="rounded-xl border border-border bg-card text-card-foreground shadow p-6 border-primary/50 bg-primary/5">
                    <h3 className="font-semibold text-lg">Pro Agent</h3>
                    <div className="text-3xl font-bold mt-2">50 CRO<span className="text-sm font-normal text-muted-foreground">/mo</span></div>
                    <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                        <li>• 1,000 API Calls</li>
                        <li>• Priority Support</li>
                        <li>• Higher Rate Limits</li>
                    </ul>
                    <button className="mt-6 w-full bg-primary text-primary-foreground hover:bg-primary/90 rounded-md text-sm font-medium h-10 px-4 py-2">
                        Current Plan
                    </button>
                </div>
            </div>
        </div>
    );
}
