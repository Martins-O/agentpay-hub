import { Interface, ContractRunner, Contract } from "ethers";
export declare const routerInterface: Interface;
export declare const getRouterContract: (address: string, runner: ContractRunner) => Contract;
export declare const getErc20Contract: (address: string, runner: ContractRunner) => Contract;
export declare const buildResourceId: (input: string) => string;
