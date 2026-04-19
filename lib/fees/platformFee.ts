/**
 * Platform / protocol fee collector helpers.
 *
 * Business rule:
 * - Charge tiered fee on every deposit and withdrawal (regardless of profit/loss):
 *   free=10%, standard=9%, vip=8%.
 * - Transfer the fee from the chain treasury to a dedicated collector wallet.
 */

export type UserTier = 'free' | 'standard' | 'vip';

export const FEE_PERCENT_BY_TIER: Record<UserTier, number> = {
  free: 0.10,
  standard: 0.09,
  vip: 0.08,
};

const DEFAULT_FEE_PERCENT = FEE_PERCENT_BY_TIER.free;

function normalizeTier(tier?: string | null): UserTier {
  if (tier === 'standard' || tier === 'vip' || tier === 'free') return tier;
  return 'free';
}

export function getFeePercent(tier?: string | null): number {
  return FEE_PERCENT_BY_TIER[normalizeTier(tier)];
}

export function getFeePercentLabel(tier?: string | null): string {
  return `${Math.round(getFeePercent(tier) * 100)}%`;
}

export function calculateFeeAmount(amount: number, tier?: string | null): number {
  const fee = amount * getFeePercent(tier);
  return Math.floor(fee * 1e8) / 1e8;
}

function getEnvOptional(key: string): string | null {
  const val = process.env[key];
  return val && val.trim() ? val.trim() : null;
}

export function getPlatformFeeWalletAddress(normalizedCurrency: string): string | null {
  if (
    normalizedCurrency === 'BNB' ||
    normalizedCurrency === 'PUSH' ||
    normalizedCurrency === 'PC' ||
    normalizedCurrency === 'SOMNIA' ||
    normalizedCurrency === 'STT' ||
    normalizedCurrency === '0G'
  ) {
    return getEnvOptional('NEXT_PUBLIC_PLATFORM_FEE_WALLET_EVM');
  }

  return null;
}

/**
 * Transfers `feeAmount` from the chain treasury to the platform fee collector.
 * Supports BNB, PUSH, SOMNIA, ZG.
 */
export async function collectPlatformFeeFromTreasury(
  normalizedCurrency: string,
  feeAmount: number,
): Promise<string | null> {
  if (!feeAmount || feeAmount <= 0) return null;

  const feeWallet = getPlatformFeeWalletAddress(normalizedCurrency);
  if (!feeWallet) {
    console.warn(`[platformFee] Fee wallet not configured for ${normalizedCurrency}. Skipping fee collection.`);
    return null;
  }

  if (normalizedCurrency === 'BNB') {
    const { transferBNBFromTreasury } = await import('@/lib/bnb/backend-client');
    return transferBNBFromTreasury(feeWallet, feeAmount);
  }

  if (normalizedCurrency === 'PUSH' || normalizedCurrency === 'PC') {
    const { transferPUSHFromTreasury } = await import('@/lib/push/backend-client');
    return transferPUSHFromTreasury(feeWallet, feeAmount);
  }

  if (normalizedCurrency === 'SOMNIA' || normalizedCurrency === 'STT') {
    const { transferSOMNIAFromTreasury } = await import('@/lib/somnia/backend-client');
    return transferSOMNIAFromTreasury(feeWallet, feeAmount);
  }

  if (normalizedCurrency === '0G') {
    const { transferZGFromTreasury } = await import('@/lib/zg/backend-client');
    return transferZGFromTreasury(feeWallet, feeAmount);
  }

  throw new Error(`Unsupported currency for fee transfer: ${normalizedCurrency}`);
}

export { DEFAULT_FEE_PERCENT };
