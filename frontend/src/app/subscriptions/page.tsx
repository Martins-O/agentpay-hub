'use client';

import { useState, useEffect } from 'react';
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther } from 'viem';

const SUBSCRIPTION_MANAGER_ADDRESS = '0x13c33356f7b76dDEAA25F567ff87e53E5a2000a6' as const;
const PROVIDER_REGISTRY_ADDRESS = '0x90BEac9E6Ee1EE12B5fd3aF55E35b0e7E9963b46' as const;
const MOCK_TOKEN_ADDRESS = '0x6f395Af8fAa3ce8EC56dF71a36edDe31eb8EF50c' as const;
const PROVIDER_ADDRESS = '0x650cc24bDd96ca71e0390f8b0F3CC5c9e83341bC' as const;

const SUBSCRIPTION_ABI = [
    {
        type: 'function',
        name: 'subscribe',
        inputs: [
            { name: 'provider', type: 'address' },
            { name: 'planId', type: 'uint256' }
        ],
        outputs: [],
        stateMutability: 'nonpayable'
    },
    {
        type: 'function',
        name: 'getSubscription',
        inputs: [
            { name: 'provider', type: 'address' },
            { name: 'user', type: 'address' }
        ],
        outputs: [
            {
                name: '',
                type: 'tuple',
                components: [
                    { name: 'expiry', type: 'uint64' },
                    { name: 'remainingCalls', type: 'uint32' },
                    { name: 'planId', type: 'uint64' },
                    { name: 'totalUsage', type: 'uint256' }
                ]
            }
        ],
        stateMutability: 'view'
    },
    {
        type: 'function',
        name: 'providerPlanCount',
        inputs: [{ name: 'provider', type: 'address' }],
        outputs: [{ name: '', type: 'uint64' }],
        stateMutability: 'view'
    },
    {
        type: 'function',
        name: 'createPlan',
        inputs: [
            { name: 'pricePerPeriod', type: 'uint256' },
            { name: 'overagePrice', type: 'uint256' },
            { name: 'periodSeconds', type: 'uint256' },
            { name: 'includedCalls', type: 'uint256' },
            { name: 'token', type: 'address' },
            { name: 'isTransferable', type: 'bool' },
            { name: 'pricingHook', type: 'address' }
        ],
        outputs: [{ name: 'planId', type: 'uint256' }],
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

const REGISTRY_ABI = [
    {
        type: 'function',
        name: 'isProvider',
        inputs: [{ name: 'provider', type: 'address' }],
        outputs: [{ name: '', type: 'bool' }],
        stateMutability: 'view'
    },
    {
        type: 'function',
        name: 'register',
        inputs: [
            { name: 'payoutAddress', type: 'address' },
            { name: 'metadataURI', type: 'string' }
        ],
        outputs: [],
        stateMutability: 'nonpayable'
    }
] as const;

interface Subscription {
    expiry: bigint;
    remainingCalls: number;
    planId: bigint;
    totalUsage: bigint;
}

const DEMO_PLANS = [
    { id: 1, name: 'Basic Agent', price: '10', calls: 100, period: 'month' },
    { id: 2, name: 'Pro Agent', price: '50', calls: 1000, period: 'month' },
    { id: 3, name: 'Enterprise', price: '200', calls: 10000, period: 'month' },
];

export default function SubscriptionsPage() {
    const { address } = useAccount();
    const [step, setStep] = useState<'approve' | 'subscribe'>('approve');
    const [selectedPlan, setSelectedPlan] = useState<number | null>(null);

    const { data: subscription, refetch: refetchSub } = useReadContract({
        address: SUBSCRIPTION_MANAGER_ADDRESS,
        abi: SUBSCRIPTION_ABI,
        functionName: 'getSubscription',
        args: address ? [PROVIDER_ADDRESS, address] : undefined,
        query: { enabled: !!address }
    });

    const { data: planCount, refetch: refetchPlanCount } = useReadContract({
        address: SUBSCRIPTION_MANAGER_ADDRESS,
        abi: SUBSCRIPTION_ABI,
        functionName: 'providerPlanCount',
        args: [PROVIDER_ADDRESS]
    });

    const { data: isProviderRegistered, refetch: refetchProvider } = useReadContract({
        address: PROVIDER_REGISTRY_ADDRESS,
        abi: REGISTRY_ABI,
        functionName: 'isProvider',
        args: [PROVIDER_ADDRESS]
    });

    const { writeContract, isPending, data: txHash } = useWriteContract();
    const { isSuccess: txConfirmed } = useWaitForTransactionReceipt({ hash: txHash });

    useEffect(() => {
        if (txConfirmed) {
            if (step === 'approve') {
                setStep('subscribe');
            } else {
                refetchSub();
                refetchPlanCount();
                refetchProvider();
                setSelectedPlan(null);
                setStep('approve');
            }
        }
    }, [txConfirmed, step, refetchSub, refetchPlanCount, refetchProvider]);

    const subData = subscription as Subscription | undefined;
    const hasActiveSub = subData && subData.expiry > BigInt(Math.floor(Date.now() / 1000));

    const handleApprove = (planId: number) => {
        const plan = DEMO_PLANS.find(p => p.id === planId);
        if (!plan) return;
        setSelectedPlan(planId);
        writeContract({
            address: MOCK_TOKEN_ADDRESS,
            abi: TOKEN_ABI,
            functionName: 'approve',
            args: [SUBSCRIPTION_MANAGER_ADDRESS, parseEther(plan.price)]
        });
    };

    const handleSubscribe = () => {
        if (!selectedPlan) return;
        writeContract({
            address: SUBSCRIPTION_MANAGER_ADDRESS,
            abi: SUBSCRIPTION_ABI,
            functionName: 'subscribe',
            args: [PROVIDER_ADDRESS, BigInt(selectedPlan)]
        });
    };

    const handleRegisterProvider = () => {
        writeContract({
            address: PROVIDER_REGISTRY_ADDRESS,
            abi: REGISTRY_ABI,
            functionName: 'register',
            args: [PROVIDER_ADDRESS, 'https://agentpay.example.com/provider']
        });
    };

    const handleCreatePlan = (planIndex: number) => {
        const plan = DEMO_PLANS[planIndex];
        writeContract({
            address: SUBSCRIPTION_MANAGER_ADDRESS,
            abi: SUBSCRIPTION_ABI,
            functionName: 'createPlan',
            args: [
                parseEther(plan.price),
                parseEther('0.1'),
                BigInt(30 * 24 * 60 * 60),
                BigInt(plan.calls),
                MOCK_TOKEN_ADDRESS,
                true,
                '0x0000000000000000000000000000000000000000' as `0x${string}`
            ]
        });
    };

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold tracking-tight">Subscriptions</h1>
            <p className="text-muted-foreground">Manage your recurring payment plans.</p>

            {hasActiveSub && (
                <div className="rounded-xl border border-green-500/50 bg-green-500/10 p-4">
                    <h3 className="font-semibold text-green-500">Active Subscription</h3>
                    <div className="mt-2 text-sm space-y-1">
                        <p>Plan: {DEMO_PLANS.find(p => p.id === Number(subData.planId))?.name || `Plan #${subData.planId}`}</p>
                        <p>Remaining Calls: <span className="font-mono">{subData.remainingCalls}</span></p>
                        <p>Total Usage: <span className="font-mono">{subData.totalUsage.toString()}</span></p>
                        <p>Expires: {new Date(Number(subData.expiry) * 1000).toLocaleDateString()}</p>
                    </div>
                </div>
            )}

            {!isProviderRegistered && address?.toLowerCase() === PROVIDER_ADDRESS.toLowerCase() && (
                <div className="rounded-xl border border-yellow-500/50 bg-yellow-500/10 p-4">
                    <h3 className="font-semibold text-yellow-500">Provider Setup Required</h3>
                    <p className="text-sm text-muted-foreground mt-1">Register as a provider to create subscription plans.</p>
                    <button
                        onClick={handleRegisterProvider}
                        disabled={isPending}
                        className="mt-2 bg-yellow-600 text-white hover:bg-yellow-700 rounded-md text-sm font-medium h-8 px-3"
                    >
                        {isPending ? 'Registering...' : 'Register as Provider'}
                    </button>
                </div>
            )}

            {isProviderRegistered && address?.toLowerCase() === PROVIDER_ADDRESS.toLowerCase() && planCount !== undefined && Number(planCount) < 3 && (
                <div className="rounded-xl border border-blue-500/50 bg-blue-500/10 p-4">
                    <h3 className="font-semibold text-blue-500">Create Subscription Plans</h3>
                    <p className="text-sm text-muted-foreground mt-1">Plans created: {Number(planCount)} / 3</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                        {DEMO_PLANS.map((plan, idx) => (
                            idx >= Number(planCount) && (
                                <button
                                    key={plan.id}
                                    onClick={() => handleCreatePlan(idx)}
                                    disabled={isPending}
                                    className="bg-blue-600 text-white hover:bg-blue-700 rounded-md text-sm font-medium h-8 px-3 disabled:opacity-50"
                                >
                                    {isPending ? '...' : `Create ${plan.name}`}
                                </button>
                            )
                        ))}
                    </div>
                </div>
            )}

            <div className="grid gap-6 md:grid-cols-3">
                {DEMO_PLANS.map((plan, idx) => {
                    const isCurrentPlan = hasActiveSub && Number(subData?.planId) === plan.id;
                    const planExists = planCount !== undefined && Number(planCount) >= plan.id;

                    return (
                        <div
                            key={plan.id}
                            className={`rounded-xl border bg-card text-card-foreground shadow p-6 ${
                                isCurrentPlan ? 'border-green-500/50 bg-green-500/5' :
                                idx === 1 ? 'border-primary/50 bg-primary/5' : 'border-border'
                            }`}
                        >
                            <h3 className="font-semibold text-lg">{plan.name}</h3>
                            <div className="text-3xl font-bold mt-2">
                                {plan.price} <span className="text-sm font-normal text-muted-foreground">Tokens/{plan.period}</span>
                            </div>
                            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                                <li>• {plan.calls.toLocaleString()} API Calls</li>
                                <li>• {idx === 0 ? 'Basic' : idx === 1 ? 'Priority' : 'Dedicated'} Support</li>
                                <li>• {idx === 0 ? 'Standard' : idx === 1 ? 'Higher' : 'Unlimited'} Rate Limits</li>
                            </ul>

                            {isCurrentPlan ? (
                                <button
                                    disabled
                                    className="mt-6 w-full bg-green-600 text-white rounded-md text-sm font-medium h-10 px-4 py-2 opacity-75"
                                >
                                    Current Plan
                                </button>
                            ) : !planExists ? (
                                <button
                                    disabled
                                    className="mt-6 w-full bg-gray-600 text-white rounded-md text-sm font-medium h-10 px-4 py-2 opacity-50"
                                >
                                    Plan Not Available
                                </button>
                            ) : selectedPlan === plan.id && step === 'subscribe' ? (
                                <button
                                    onClick={handleSubscribe}
                                    disabled={isPending}
                                    className="mt-6 w-full bg-green-600 text-white hover:bg-green-700 rounded-md text-sm font-medium h-10 px-4 py-2"
                                >
                                    {isPending ? 'Subscribing...' : 'Confirm Subscribe'}
                                </button>
                            ) : (
                                <button
                                    onClick={() => handleApprove(plan.id)}
                                    disabled={isPending || hasActiveSub}
                                    className="mt-6 w-full bg-primary text-primary-foreground hover:bg-primary/90 rounded-md text-sm font-medium h-10 px-4 py-2 disabled:opacity-50"
                                >
                                    {isPending && selectedPlan === plan.id ? 'Approving...' : 'Subscribe'}
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>

            {selectedPlan && step === 'approve' && (
                <p className="text-center text-sm text-muted-foreground">
                    After approval, click Subscribe again to confirm.
                    <button onClick={() => setStep('subscribe')} className="ml-2 text-primary hover:underline">
                        Already approved? Skip →
                    </button>
                </p>
            )}
        </div>
    );
}
