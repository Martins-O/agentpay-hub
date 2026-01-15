'use client';

export default function EscrowPage() {
    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold tracking-tight">Escrow Services</h1>
            <p className="text-muted-foreground">Create and manage conditional payments.</p>

            <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-xl border border-border bg-card text-card-foreground shadow p-6">
                    <h3 className="font-semibold mb-4">Create Escrow</h3>
                    <p className="text-sm text-muted-foreground mb-4">Secure funds until conditions are met.</p>
                    <button className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-md text-sm font-medium h-10 px-4 py-2">
                        New Agreement
                    </button>
                </div>
            </div>

            <div className="rounded-xl border border-border bg-card text-card-foreground shadow">
                <div className="p-6">
                    <h3 className="font-semibold mb-4">Active Escrows</h3>
                    <div className="text-sm text-muted-foreground">No active escrow agreements found.</div>
                </div>
            </div>
        </div>
    );
}
