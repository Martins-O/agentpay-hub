'use client';

import { useSignTypedData } from 'wagmi';

export default function SettlementsPage() {
    const { signTypedDataAsync } = useSignTypedData();

    const handleSign = async () => {
        try {
            // Example EIP-712 signing logic placeholder
            // await signTypedDataAsync({ ... });
            alert("Signing functionality ready to be connected to backend!");
        } catch (e) {
            console.error(e);
        }
    };

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold tracking-tight">Settlements</h1>
            <p className="text-muted-foreground">Approve batched payments and view history.</p>

            <div className="rounded-xl border border-border bg-card text-card-foreground shadow p-6">
                <h3 className="font-semibold mb-4">Pending Approvals</h3>
                <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 border rounded-lg bg-background">
                        <div>
                            <div className="font-medium">Batch #1024</div>
                            <div className="text-sm text-muted-foreground">5 Transactions • 250 CRO Total</div>
                        </div>
                        <button
                            onClick={handleSign}
                            className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-md text-sm font-medium h-9 px-4 py-2"
                        >
                            Sign & Approve
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
