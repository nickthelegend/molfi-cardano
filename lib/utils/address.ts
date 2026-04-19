import { ethers } from 'ethers';

/**
 * Validates wallet addresses for supported networks.
 * Pruned version focused on EVM-compatible chains (BNB, Push, Somnia, 0G).
 * @param address Address to validate
 * @returns boolean
 */
export const isValidAddress = async (address: string): Promise<boolean> => {
    if (!address) return false;

    // BNB and other EVM-compatible chains
    if (ethers.isAddress(address)) return true;

    // Note: Legacy multi-chain validation (Solana, Sui, Aptos, Near, etc.) has been removed
    // to resolve build errors and prune the dependency tree.

    return false;
};
