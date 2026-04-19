/**
 * Admin treasury balance table: omit testnet / dev networks by default.
 * Set ADMIN_TREASURY_SHOW_TESTNET=true to include them (local debugging).
 */

export function adminTreasuryShowTestnets(): boolean {
  return process.env.ADMIN_TREASURY_SHOW_TESTNET === 'true';
}

function mainnetOnly(): boolean {
  return !adminTreasuryShowTestnets();
}

export function shouldQueryBnbTreasury(bnbNetwork: string): boolean {
  if (!mainnetOnly()) return true;
  return bnbNetwork === 'mainnet';
}

/** Push integration in this repo is testnet-only. */
export function shouldQueryPushTreasury(): boolean {
  if (!mainnetOnly()) return true;
  return false;
}

export function shouldQuerySomniaTreasury(chainName: string): boolean {
  if (!mainnetOnly()) return true;
  return !/testnet|test net/i.test(chainName);
}

export function shouldQueryZgTreasury(rpcUrl: string): boolean {
  if (!mainnetOnly()) return true;
  return !rpcUrl.toLowerCase().includes('testnet');
}

/**
 * Note: Legacy multi-chain checks (Solana, Sui, Stellar, Tezos, etc.) have been removed
 * to resolve build errors and prune the dependency tree.
 */
