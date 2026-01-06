"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildResourceId = exports.getErc20Contract = exports.getRouterContract = exports.routerInterface = void 0;
const ethers_1 = require("ethers");
const routerAbi = [
    "function payForResource(address provider, bytes32 resourceId, uint256 amount, address token)"
];
const erc20Abi = [
    "function allowance(address owner, address spender) view returns (uint256)",
    "function approve(address spender, uint256 value) returns (bool)"
];
exports.routerInterface = new ethers_1.Interface(routerAbi);
const getRouterContract = (address, runner) => {
    return new ethers_1.Contract(address, exports.routerInterface, runner);
};
exports.getRouterContract = getRouterContract;
const getErc20Contract = (address, runner) => {
    return new ethers_1.Contract(address, erc20Abi, runner);
};
exports.getErc20Contract = getErc20Contract;
const buildResourceId = (input) => {
    return (0, ethers_1.keccak256)((0, ethers_1.encodeBytes32String)(input));
};
exports.buildResourceId = buildResourceId;
