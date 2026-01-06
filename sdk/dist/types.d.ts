import { ContractRunner } from "ethers";
export interface AgentPayClientConfig {
    rpcUrl: string;
    routerAddress: string;
    chainId: number;
    signer: ContractRunner;
    fetchFn?: typeof fetch;
    telemetry?: Partial<TelemetryCallbacks>;
    metadataCacheTtlMs?: number;
    maxPaymentRetries?: number;
    autoApproveTokens?: boolean;
}
export interface PaymentChallengePayload {
    message: string;
    providerAddress: string;
    resourceId: string;
    requiredAmount: string;
    tokenAddress: string;
    routerAddress: string;
    chainId: number;
}
export interface FetchOptions extends RequestInit {
    resourceId: string;
    provider: string;
    amount: string;
    token: string;
}
export interface TelemetryCallbacks {
    beforePayment: (data: TelemetryEvent) => void;
    afterPayment: (data: TelemetryEvent & {
        txHash: string;
    }) => void;
    paymentFailure: (data: TelemetryEvent & {
        error: unknown;
    }) => void;
    beforeRetry: (attempt: number, error: unknown) => void;
    afterRetry: (attempt: number, success: boolean) => void;
}
export interface TelemetryEvent {
    provider: string;
    resourceId: string;
    amount: string;
    token: string;
}
