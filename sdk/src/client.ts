import {
  AgentPayClientConfig,
  FetchOptions,
  PaymentChallengePayload,
  TelemetryCallbacks,
  TelemetryEvent
} from "./types";
import { getRouterContract, getErc20Contract } from "./utils";

interface CachedRequirement {
  payload: PaymentChallengePayload;
  expiresAt: number;
}

const defaultTelemetry: TelemetryCallbacks = {
  beforePayment: () => undefined,
  afterPayment: () => undefined,
  paymentFailure: () => undefined,
  beforeRetry: () => undefined,
  afterRetry: () => undefined
};

export class AgentPayClient {
  private readonly router;
  private readonly fetchImpl;
  private readonly telemetry: TelemetryCallbacks;
  private readonly metadataCache = new Map<string, CachedRequirement>();
  private readonly metadataTtl: number;
  private readonly maxPaymentRetries: number;
  private breakerFailures = 0;
  private breakerOpenUntil = 0;
  public lastPaymentHash?: string;

  constructor(private readonly config: AgentPayClientConfig) {
    if (!config.signer) {
      throw new Error("Signer is required");
    }
    this.router = getRouterContract(config.routerAddress, config.signer);
    this.fetchImpl = config.fetchFn ?? resolveFetch();
    this.metadataTtl = config.metadataCacheTtlMs ?? 60_000;
    this.maxPaymentRetries = config.maxPaymentRetries ?? 3;
    this.telemetry = { ...defaultTelemetry, ...config.telemetry };
  }

  async fetchWithAgentPay(input: RequestInfo, init: FetchOptions): Promise<Response> {
    const baseHeaders = new Headers(init?.headers ?? {});
    baseHeaders.set("X-AgentPay-Resource", init.resourceId);
    baseHeaders.set("X-AgentPay-Provider", init.provider);
    const response = await this.fetchImpl(input, { ...init, headers: baseHeaders });
    if (response.status !== 402) {
      return response;
    }
    const payload: PaymentChallengePayload = await response.json();
    this.cacheRequirement(payload);
    const telemetryEvent: TelemetryEvent = {
      provider: payload.providerAddress,
      resourceId: payload.resourceId,
      amount: payload.requiredAmount,
      token: payload.tokenAddress
    };
    const txHash = await this.retryPayment(async () => {
      if (this.config.autoApproveTokens) {
            await this.ensureAllowance(payload.tokenAddress, payload.requiredAmount);
      }
      return this.executePayment(payload);
    }, telemetryEvent);
    this.lastPaymentHash = txHash;
    const headers = new Headers(init?.headers ?? {});
    headers.set("X-AgentPay-PaymentProof", txHash);
    headers.set("X-AgentPay-Resource", init.resourceId);
    headers.set("X-AgentPay-Provider", init.provider);
    return this.fetchImpl(input, { ...init, headers });
  }

  async ensureAllowance(token: string, amount: string): Promise<void> {
    const contract = getErc20Contract(token, this.config.signer);
    const owner = await (this.config.signer as any).getAddress?.();
    if (!owner) {
      return;
    }
    const allowance: bigint = await contract.allowance(owner, this.config.routerAddress);
    const required = BigInt(amount);
    if (allowance >= required) {
      return;
    }
    const tx = await contract.approve(this.config.routerAddress, required);
    await tx.wait();
  }

  public getCachedRequirement(provider: string, resourceId: string): PaymentChallengePayload | undefined {
    const cacheKey = this.buildCacheKey(provider, resourceId);
    const cached = this.metadataCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.payload;
    }
    return undefined;
  }

  private async executePayment(payload: PaymentChallengePayload): Promise<string> {
    const result = await this.guardBreaker(async () => {
      const router = this.router.connect(this.config.signer) as unknown as {
        payForResource: (provider: string, resourceId: string, amount: bigint, token: string) => Promise<any>;
      };
      const tx = await router.payForResource(
        payload.providerAddress,
        payload.resourceId,
        BigInt(payload.requiredAmount),
        payload.tokenAddress
      );
      const receipt = await tx.wait();
      return receipt.hash ?? receipt.transactionHash;
    });
    return result;
  }

  private async retryPayment(fn: () => Promise<string>, telemetryEvent: TelemetryEvent): Promise<string> {
    const max = Math.max(1, this.maxPaymentRetries);
    let attempt = 0;
    let lastError: unknown;
    while (attempt < max) {
      try {
        this.telemetry.beforePayment(telemetryEvent);
        const txHash = await fn();
        this.telemetry.afterPayment({ ...telemetryEvent, txHash });
        return txHash;
      } catch (err) {
        lastError = err;
        this.telemetry.paymentFailure({ ...telemetryEvent, error: err });
        attempt++;
        if (attempt >= max) {
          throw err;
        }
        this.telemetry.beforeRetry(attempt, err);
        await this.delay(2 ** attempt * 200);
        this.telemetry.afterRetry(attempt, false);
      }
    }
    throw lastError ?? new Error("payment failed");
  }

  private async guardBreaker<T>(operation: () => Promise<T>): Promise<T> {
    const now = Date.now();
    if (this.breakerOpenUntil > now) {
      throw new Error("router circuit breaker open");
    }
    try {
      const result = await operation();
      this.breakerFailures = 0;
      this.breakerOpenUntil = 0;
      return result;
    } catch (err) {
      this.breakerFailures += 1;
      if (this.breakerFailures >= 3) {
        this.breakerOpenUntil = Date.now() + 5_000;
        this.breakerFailures = 0;
      }
      throw err;
    }
  }

  private cacheRequirement(payload: PaymentChallengePayload) {
    const key = this.buildCacheKey(payload.providerAddress, payload.resourceId);
    this.metadataCache.set(key, {
      payload,
      expiresAt: Date.now() + this.metadataTtl
    });
  }

  private buildCacheKey(provider: string, resourceId: string) {
    return `${provider.toLowerCase()}:${resourceId}`;
  }

  private delay(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export { buildResourceId } from "./utils";

function resolveFetch(): typeof fetch {
  if (typeof fetch !== "undefined") {
    return fetch.bind(globalThis);
  }
  throw new Error("Global fetch is undefined. Pass fetchFn to AgentPayClient config.");
}
