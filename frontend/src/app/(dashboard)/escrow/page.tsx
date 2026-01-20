'use client';

import { useState, useEffect } from 'react';
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther, formatEther, zeroHash } from 'viem';

const ESCROW_ADDRESS = '0x08c9471961DDB5dAb0Fb408c78a6bB0f9d4216cE' as const;
const MOCK_TOKEN_ADDRESS = '0x6f395Af8fAa3ce8EC56dF71a36edDe31eb8EF50c' as const;

const ESCROW_ABI = [
    {
        type: 'function',
        name: 'createEscrow',
        inputs: [
            { name: 'provider', type: 'address' },
            { name: 'amount', type: 'uint256' },
            { name: 'token', type: 'address' },
            { name: 'conditionHash', type: 'bytes32' },
            { name: 'timeoutSeconds', type: 'uint256' },
            { name: 'arbiter', type: 'address' },
            { name: 'metadata', type: 'string' }
        ],
        outputs: [{ name: 'escrowId', type: 'uint256' }],
        stateMutability: 'nonpayable'
    },
    {
        type: 'function',
        name: 'getAgentEscrows',
        inputs: [{ name: 'agent', type: 'address' }],
        outputs: [{ name: 'escrowIds', type: 'uint256[]' }],
        stateMutability: 'view'
    },
    {
        type: 'function',
        name: 'getEscrow',
        inputs: [{ name: 'escrowId', type: 'uint256' }],
        outputs: [
            {
                name: 'escrow',
                type: 'tuple',
                components: [
                    { name: 'agent', type: 'address' },
                    { name: 'provider', type: 'address' },
                    { name: 'arbiter', type: 'address' },
                    { name: 'amount', type: 'uint256' },
                    { name: 'token', type: 'address' },
                    { name: 'conditionHash', type: 'bytes32' },
                    { name: 'expiryTimestamp', type: 'uint256' },
                    { name: 'status', type: 'uint8' },
                    { name: 'createdAt', type: 'uint256' },
                    { name: 'metadata', type: 'string' }
                ]
            }
        ],
        stateMutability: 'view'
    },
    {
        type: 'function',
        name: 'releaseEscrowDirect',
        inputs: [{ name: 'escrowId', type: 'uint256' }],
        outputs: [],
        stateMutability: 'nonpayable'
    }
] as const;

const TOKEN_ABI = [
    {
        type: 'function',
        name: 'approve',
        inputs: [
            { name: 'spender', type: 'address' },
            { name: 'amount', type: 'uint256' }
        ],
        outputs: [{ name: '', type: 'bool' }],
        stateMutability: 'nonpayable'
    }
] as const;

const STATUS_LABELS = ['Pending', 'Completed', 'Disputed', 'Refunded', 'Expired'];
const STATUS_COLORS = ['text-yellow-500', 'text-green-500', 'text-red-500', 'text-blue-500', 'text-gray-500'];

interface Escrow {
    agent: string;
    provider: string;
    arbiter: string;
    amount: bigint;
    token: string;
    conditionHash: string;
    expiryTimestamp: bigint;
    status: number;
    createdAt: bigint;
    metadata: string;
}

export default function EscrowPage() {
    const { address } = useAccount();
    const [showForm, setShowForm] = useState(false);
    const [provider, setProvider] = useState('');
    const [amount, setAmount] = useState('');
    const [timeout, setTimeout] = useState('86400'); // 24 hours default
    const [metadata, setMetadata] = useState('');
    const [step, setStep] = useState<'approve' | 'create'>('approve');

    // Get user's escrow IDs
    const { data: escrowIds, refetch: refetchIds } = useReadContract({
        address: ESCROW_ADDRESS,
        abi: ESCROW_ABI,
        functionName: 'getAgentEscrows',
        args: address ? [address] : undefined,
        query: { enabled: !!address }
    });

    const { writeContract, isPending, data: txHash } = useWriteContract();
    const { isSuccess: txConfirmed } = useWaitForTransactionReceipt({ hash: txHash });

    useEffect(() => {
        if (txConfirmed) {
            if (step === 'approve') {
                setStep('create');
            } else {
                refetchIds();
                setShowForm(false);
                setProvider('');
                setAmount('');
                setMetadata('');
                setStep('approve');
            }
        }
    }, [txConfirmed, step, refetchIds]);

    const handleApprove = () => {
        if (!amount) return;
        writeContract({
            address: MOCK_TOKEN_ADDRESS,
            abi: TOKEN_ABI,
            functionName: 'approve',
            args: [ESCROW_ADDRESS, parseEther(amount)]
        });
    };

    const handleCreateEscrow = () => {
        if (!provider || !amount) return;
        writeContract({
            address: ESCROW_ADDRESS,
            abi: ESCROW_ABI,
            functionName: 'createEscrow',
            args: [
                provider as `0x${string}`,
                parseEther(amount),
                MOCK_TOKEN_ADDRESS,
                zeroHash, // No condition hash for simplicity
                BigInt(timeout),
                '0x0000000000000000000000000000000000000000' as `0x${string}`, // No arbiter
                metadata
            ]
        });
    };

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold tracking-tight">Escrow Services</h1>
            <p className="text-muted-foreground">Create and manage conditional payments.</p>

            <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-xl border border-border bg-card text-card-foreground shadow p-6">
                    <h3 className="font-semibold mb-4">Create Escrow</h3>
                    <p className="text-sm text-muted-foreground mb-4">Secure funds until conditions are met.</p>

                    {!showForm ? (
                        <button
                            onClick={() => setShowForm(true)}
                            className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-md text-sm font-medium h-10 px-4 py-2"
                        >
                            New Agreement
                        </button>
                    ) : (
                        <div className="space-y-4">
                            <div>
                                <label className="text-sm font-medium">Provider Address</label>
                                <input
                                    type="text"
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
                                    placeholder="0x..."
                                    value={provider}
                                    onChange={(e) => setProvider(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium">Amount (Tokens)</label>
                                <input
                                    type="number"
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
                                    placeholder="10"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium">Timeout (seconds)</label>
                                <input
                                    type="number"
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
                                    placeholder="86400"
                                    value={timeout}
                                    onChange={(e) => setTimeout(e.target.value)}
                                />
                                <p className="text-xs text-muted-foreground mt-1">86400 = 24 hours</p>
                            </div>
                            <div>
                                <label className="text-sm font-medium">Description (optional)</label>
                                <input
                                    type="text"
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1"
                                    placeholder="Payment for API services"
                                    value={metadata}
                                    onChange={(e) => setMetadata(e.target.value)}
                                />
                            </div>
                            <div className="flex gap-2">
                                {step === 'approve' ? (
                                    <button
                                        onClick={handleApprove}
                                        disabled={isPending || !amount}
                                        className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90 rounded-md text-sm font-medium h-10 px-4 py-2 disabled:opacity-50"
                                    >
                                        {isPending ? 'Approving...' : 'Approve Tokens'}
                                    </button>
                                ) : (
                                    <button
                                        onClick={handleCreateEscrow}
                                        disabled={isPending || !provider || !amount}
                                        className="flex-1 bg-green-600 text-white hover:bg-green-700 rounded-md text-sm font-medium h-10 px-4 py-2 disabled:opacity-50"
                                    >
                                        {isPending ? 'Creating...' : 'Create Escrow'}
                                    </button>
                                )}
                                <button
                                    onClick={() => {
                                        setShowForm(false);
                                        setStep('approve');
                                    }}
                                    className="bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-md text-sm font-medium h-10 px-4 py-2"
                                >
                                    Cancel
                                </button>
                            </div>
                            {step === 'approve' && (
                                <div className="flex items-center justify-between">
                                    <p className="text-xs text-muted-foreground">Step 1: Approve token spending</p>
                                    <button
                                        onClick={() => setStep('create')}
                                        className="text-xs text-primary hover:underline"
                                    >
                                        Already approved? Skip →
                                    </button>
                                </div>
                            )}
                            {step === 'create' && (
                                <p className="text-xs text-green-500">Approved! Now create the escrow</p>
                            )}
                        </div>
                    )}
                </div>

                <div className="rounded-xl border border-border bg-card text-card-foreground shadow p-6">
                    <h3 className="font-semibold mb-4">Quick Stats</h3>
                    <div className="space-y-2">
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Total Escrows:</span>
                            <span className="font-mono">{escrowIds?.length || 0}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Token:</span>
                            <span className="font-mono text-xs">{MOCK_TOKEN_ADDRESS.slice(0, 10)}...</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="rounded-xl border border-border bg-card text-card-foreground shadow">
                <div className="p-6">
                    <h3 className="font-semibold mb-4">Your Escrows</h3>
                    {!escrowIds || escrowIds.length === 0 ? (
                        <div className="text-sm text-muted-foreground">No escrow agreements found.</div>
                    ) : (
                        <div className="space-y-3">
                            {escrowIds.map((id) => (
                                <EscrowItem key={id.toString()} escrowId={id} />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function EscrowItem({ escrowId }: { escrowId: bigint }) {
    const { data: escrow } = useReadContract({
        address: ESCROW_ADDRESS,
        abi: ESCROW_ABI,
        functionName: 'getEscrow',
        args: [escrowId]
    });

    const { writeContract, isPending } = useWriteContract();

    const escrowData = escrow as Escrow | undefined;

    const handleRelease = () => {
        writeContract({
            address: ESCROW_ADDRESS,
            abi: ESCROW_ABI,
            functionName: 'releaseEscrowDirect',
            args: [escrowId]
        });
    };

    if (!escrowData) return <div className="text-sm text-muted-foreground">Loading...</div>;

    return (
        <div className="border border-border rounded-lg p-4">
            <div className="flex justify-between items-start">
                <div>
                    <div className="font-mono text-sm">Escrow #{escrowId.toString()}</div>
                    <div className="text-sm text-muted-foreground mt-1">
                        Provider: {escrowData.provider.slice(0, 10)}...
                    </div>
                    <div className="text-sm mt-1">
                        Amount: <span className="font-mono">{formatEther(escrowData.amount)} Tokens</span>
                    </div>
                    {escrowData.metadata && (
                        <div className="text-xs text-muted-foreground mt-1">{escrowData.metadata}</div>
                    )}
                </div>
                <div className="text-right">
                    <span className={`text-sm font-medium ${STATUS_COLORS[escrowData.status]}`}>
                        {STATUS_LABELS[escrowData.status]}
                    </span>
                    {escrowData.status === 0 && (
                        <button
                            onClick={handleRelease}
                            disabled={isPending}
                            className="block mt-2 text-xs bg-green-600 hover:bg-green-700 text-white rounded px-2 py-1"
                        >
                            {isPending ? '...' : 'Release'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
