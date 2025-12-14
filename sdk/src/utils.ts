import { Interface, ContractRunner, Contract, keccak256, encodeBytes32String } from "ethers";

const routerAbi = [
  "function payForResource(address provider, bytes32 resourceId, uint256 amount, address token)"
];

const erc20Abi = [
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 value) returns (bool)"
];

export const routerInterface = new Interface(routerAbi);

export const getRouterContract = (address: string, runner: ContractRunner) => {
  return new Contract(address, routerInterface, runner);
};

export const getErc20Contract = (address: string, runner: ContractRunner) => {
  return new Contract(address, erc20Abi, runner);
};

export const buildResourceId = (input: string): string => {
  return keccak256(encodeBytes32String(input));
};
