/**
 * Somnia Reactivity (read-side) helpers
 * Pruned version to resolve build errors.
 */

export type ConfirmedTreasuryEvent = {
  type: 'deposit_confirmed' | 'withdraw_confirmed';
  user: string;
  amount: bigint;
  reactedAt: number;
  txHash?: string;
};

/**
 * Subscription placeholder.
 * Legacy viem/wagmi implementation has been removed.
 */
export async function subscribeToReactorEvents(
  reactorAddress: string,
  onEvent: (event: ConfirmedTreasuryEvent) => void,
  onError?: (err: Error) => void
): Promise<() => void> {
    console.log('[Somnia Reactivity] Subscriptions are currently disabled in this pruned build.');
    return () => {};
}
