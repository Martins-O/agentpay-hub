#!/bin/bash

# Cronos Testnet Configuration
RPC_URL="https://evm-t3.cronos.org"
CHAIN_ID=338

# Check for PRIVATE_KEY env var
if [ -z "$PRIVATE_KEY" ]; then
    echo "Error: PRIVATE_KEY environment variable is not set."
    echo "Usage: PRIVATE_KEY=0x... ./deploy_cronos.sh"
    exit 1
fi

echo "Deploying AgentPay Hub to Cronos Testnet..."
echo "RPC URL: $RPC_URL"
echo "Chain ID: $CHAIN_ID"

# Run Foundry Script
# --broadcast sends txs to the chain
# --verify attempts to verify contracts (optional, may require API key)
# --legacy needed for some EVM chains if EIP-1559 issues arise, typically safe to omit on modern chains but Cronos supports it.

forge script script/Deploy.s.sol:DeployScript \
    --rpc-url $RPC_URL \
    --chain-id $CHAIN_ID \
    --broadcast \
    --verbosity vvv

if [ $? -eq 0 ]; then
    echo "Deployment Successful!"
else
    echo "Deployment Failed!"
    exit 1
fi
