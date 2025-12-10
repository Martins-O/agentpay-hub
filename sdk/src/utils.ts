import { Interface, ContractRunner, Contract } from "ethers";

const routerAbi = [
  "function payForResource(address provider, bytes32 resourceId, uint256 amount, address token)"
];

export const routerInterface = new Interface(routerAbi);

export const getRouterContract = (address: string, runner: ContractRunner) => {
  return new Contract(address, routerInterface, runner);
};

export const buildResourceId = (input: string): string => {
  return Interface.keccak256(Interface.encodeBytes32String(input));
};
