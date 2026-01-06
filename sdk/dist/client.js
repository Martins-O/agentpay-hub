"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildResourceId = exports.AgentPayClient = void 0;
const utils_1 = require("./utils");
const defaultTelemetry = {
    beforePayment: () => undefined,
    afterPayment: () => undefined,
    paymentFailure: () => undefined,
    beforeRetry: () => undefined,
    afterRetry: () => undefined
};
class AgentPayClient {
    constructor(config) {
        this.config = config;
        this.metadataCache = new Map();
        this.breakerFailures = 0;
        this.breakerOpenUntil = 0;
        if (!config.signer) {
            throw new Error("Signer is required");
        }
        this.router = (0, utils_1.getRouterContract)(config.routerAddress, config.signer);
        this.fetchImpl = config.fetchFn ?? resolveFetch();
        this.metadataTtl = config.metadataCacheTtlMs ?? 60000;
        this.maxPaymentRetries = config.maxPaymentRetries ?? 3;
        this.telemetry = { ...defaultTelemetry, ...config.telemetry };
    }
    async fetchWithAgentPay(input, init) {
        const baseHeaders = new Headers(init?.headers ?? {});
        baseHeaders.set("X-AgentPay-Resource", init.resourceId);
        baseHeaders.set("X-AgentPay-Provider", init.provider);
        const response = await this.fetchImpl(input, { ...init, headers: baseHeaders });
        if (response.status !== 402) {
            return response;
        }
        const payload = await response.json();
        this.cacheRequirement(payload);
        const telemetryEvent = {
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
    async ensureAllowance(token, amount) {
        const contract = (0, utils_1.getErc20Contract)(token, this.config.signer);
        const owner = await this.config.signer.getAddress?.();
        if (!owner) {
            return;
        }
        const allowance = await contract.allowance(owner, this.config.routerAddress);
        const required = BigInt(amount);
        if (allowance >= required) {
            return;
        }
        const tx = await contract.approve(this.config.routerAddress, required);
        await tx.wait();
    }
    getCachedRequirement(provider, resourceId) {
        const cacheKey = this.buildCacheKey(provider, resourceId);
        const cached = this.metadataCache.get(cacheKey);
        if (cached && cached.expiresAt > Date.now()) {
            return cached.payload;
        }
        return undefined;
    }
    async executePayment(payload) {
        const result = await this.guardBreaker(async () => {
            const router = this.router.connect(this.config.signer);
            const tx = await router.payForResource(payload.providerAddress, payload.resourceId, BigInt(payload.requiredAmount), payload.tokenAddress);
            const receipt = await tx.wait();
            return receipt.hash ?? receipt.transactionHash;
        });
        return result;
    }
    async retryPayment(fn, telemetryEvent) {
        const max = Math.max(1, this.maxPaymentRetries);
        let attempt = 0;
        let lastError;
        while (attempt < max) {
            try {
                this.telemetry.beforePayment(telemetryEvent);
                const txHash = await fn();
                this.telemetry.afterPayment({ ...telemetryEvent, txHash });
                return txHash;
            }
            catch (err) {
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
    async guardBreaker(operation) {
        const now = Date.now();
        if (this.breakerOpenUntil > now) {
            throw new Error("router circuit breaker open");
        }
        try {
            const result = await operation();
            this.breakerFailures = 0;
            this.breakerOpenUntil = 0;
            return result;
        }
        catch (err) {
            this.breakerFailures += 1;
            if (this.breakerFailures >= 3) {
                this.breakerOpenUntil = Date.now() + 5000;
                this.breakerFailures = 0;
            }
            throw err;
        }
    }
    cacheRequirement(payload) {
        const key = this.buildCacheKey(payload.providerAddress, payload.resourceId);
        this.metadataCache.set(key, {
            payload,
            expiresAt: Date.now() + this.metadataTtl
        });
    }
    buildCacheKey(provider, resourceId) {
        return `${provider.toLowerCase()}:${resourceId}`;
    }
    delay(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
}
exports.AgentPayClient = AgentPayClient;
var utils_2 = require("./utils");
Object.defineProperty(exports, "buildResourceId", { enumerable: true, get: function () { return utils_2.buildResourceId; } });
function resolveFetch() {
    if (typeof fetch !== "undefined") {
        return fetch.bind(globalThis);
    }
    throw new Error("Global fetch is undefined. Pass fetchFn to AgentPayClient config.");
}
