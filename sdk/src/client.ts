import fetch from "cross-fetch";
import { AgentPayClientConfig, FetchOptions, PaymentChallengePayload } from "./types";
import { getRouterContract } from "./utils";
import { Interface } from "ethers";

export class AgentPayClient {
  private readonly router;
  private readonly fetchImpl;
  public lastPaymentHash?: string;

  constructor(private readonly config: AgentPayClientConfig) {
    if (!config.signer) {
      throw new Error("Signer is required");
    }
    this.router = getRouterContract(config.routerAddress, config.signer);
    this.fetchImpl = config.fetchFn ?? fetch;
  }

  async payForResource(provider: string, resourceId: string, amount: string, token: string): Promise<string> {
    const tx = await this.router
      .connect(this.config.signer)
      .payForResource(provider, resourceId, BigInt(amount), token);
    const receipt = await tx.wait();
    return receipt.hash ?? receipt.transactionHash;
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
    const txHash = await this.payForResource(
      payload.providerAddress,
      payload.resourceId,
      payload.requiredAmount,
      payload.tokenAddress
    );
    this.lastPaymentHash = txHash;
    const headers = new Headers(init?.headers ?? {});
    headers.set("X-AgentPay-PaymentProof", txHash);
    headers.set("X-AgentPay-Resource", init.resourceId);
    headers.set("X-AgentPay-Provider", init.provider);
    return this.fetchImpl(input, { ...init, headers });
  }
}

export { buildResourceId } from "./utils";
