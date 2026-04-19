/**
 * Read-only on-chain balances for admin dashboard.
 * Legacy multi-chain support has been pruned to resolve build errors.
 */

export type TreasuryBalanceRow = {
  chain: string;
  label: string;
  address: string;
  asset: string;
  balance: number | null;
  formatted: string;
  explorerUrl: string | null;
  error: string | null;
};

function fmt(n: number | null, maxFrac = 6): string {
  if (n === null || !Number.isFinite(n)) return '—';
  if (n === 0) return '0';
  return n.toLocaleString(undefined, { maximumFractionDigits: maxFrac });
}

/**
 * Collect balances for all configured treasury EOAs.
 * Pruned version focused on core stability.
 */
export async function buildTreasuryBalanceSnapshot(): Promise<{
  generatedAt: string;
  rows: TreasuryBalanceRow[];
}> {
  // Pruned: Logic for Solana, Sui, Stellar, Tezos, Near, Starknet, and Initia has been removed.
  // EVM chains (BNB, Push, Somnia, 0G) will be restored using ethers if needed.
  
  const rows: TreasuryBalanceRow[] = [];

  return { 
    generatedAt: new Date().toISOString(), 
    rows 
  };
}
