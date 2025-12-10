import { ContractRunner } from "ethers";

export interface AgentPayClientConfig {
  rpcUrl: string;
  routerAddress: string;
  chainId: number;
  signer: ContractRunner;
  fetchFn?: typeof fetch;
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
