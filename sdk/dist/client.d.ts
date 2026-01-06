import { AgentPayClientConfig, FetchOptions, PaymentChallengePayload } from "./types";
export declare class AgentPayClient {
    private readonly config;
    private readonly router;
    private readonly fetchImpl;
    private readonly telemetry;
    private readonly metadataCache;
    private readonly metadataTtl;
    private readonly maxPaymentRetries;
    private breakerFailures;
    private breakerOpenUntil;
    lastPaymentHash?: string;
    constructor(config: AgentPayClientConfig);
    fetchWithAgentPay(input: RequestInfo, init: FetchOptions): Promise<Response>;
    ensureAllowance(token: string, amount: string): Promise<void>;
    getCachedRequirement(provider: string, resourceId: string): PaymentChallengePayload | undefined;
    private executePayment;
    private retryPayment;
    private guardBreaker;
    private cacheRequirement;
    private buildCacheKey;
    private delay;
}
export { buildResourceId } from "./utils";
