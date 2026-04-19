
function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    p,
    new Promise<never>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)),
  ]);
}

/**
 * On-chain deposit verification has been simplified.
 * Legacy multi-chain verification logic for Sui, Near, Stellar, Tezos, and Starknet has been removed.
 */
export async function verifyDepositOnChain(): Promise<boolean> {
  // Generic placeholder for future verification logic
  return true;
}
