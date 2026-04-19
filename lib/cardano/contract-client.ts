import { Transaction, Data, Script, Address, BrowserWallet } from '@meshsdk/core';

export interface ContractConfig {
  scriptAddress: string;
  validatorHash: string;
  stakeCredential?: string;
}

export interface BetData {
  owner: string;
  roundId: number;
  betAmount: number;
  direction: 'Higher' | 'Lower';
  entryPrice: number;
  timestamp: number;
  roomId?: string;
}

export interface SettlementData {
  exitPrice: number;
  winner: 'Higher' | 'Lower' | 'Draw';
}

// Default preprod config - should be set via environment
const DEFAULT_CONFIG: ContractConfig = {
  scriptAddress: process.env.NEXT_PUBLIC_ORACLE_BLITZ_SCRIPT_ADDRESS || '',
  validatorHash: process.env.NEXT_PUBLIC_ORACLE_BLITZ_VALIDATOR_HASH || ''
};

let contractConfig: ContractConfig = DEFAULT_CONFIG;

export function setContractConfig(config: Partial<ContractConfig>): void {
  contractConfig = { ...contractConfig, ...config };
}

export function getContractConfig(): ContractConfig {
  return contractConfig;
}

// Encode bet data as CBOR for datum
function encodeBetDatum(bet: BetData): Data {
  return {
    alternative: 0,
    fields: [
      bet.owner, // VerificationKeyHash as bytes
      bet.roundId,
      bet.betAmount,
      bet.direction === 'Higher' ? 0 : 1,
      bet.entryPrice,
      bet.timestamp,
      bet.roomId || ''
    ]
  };
}

// Encode settlement redeemer
function encodeSettlementRedeemer(settlement: SettlementData): Data {
  const winnerInt = settlement.winner === 'Higher' ? 0 : settlement.winner === 'Lower' ? 1 : 2;
  return {
    alternative: 1,
    fields: [settlement.exitPrice, winnerInt]
  };
}

// Encode cancel redeemer
function encodeCancelRedeemer(reason: string): Data {
  return {
    alternative: 2,
    fields: [reason]
  };
}

// Place a bet by locking ADA at the script
export async function placeBetTx(
  wallet: BrowserWallet,
  bet: BetData
): Promise<string> {
  const config = getContractConfig();

  if (!config.scriptAddress) {
    throw new Error('Contract script address not configured');
  }

  // Create datum
  const datum = encodeBetDatum(bet);

  // Build transaction
  const tx = new Transaction({ initiator: wallet })
    .sendLovelace(
      {
        address: config.scriptAddress,
        datum: { inline: datum }
      },
      bet.betAmount.toString()
    );

  // Set metadata for tracking
  tx.setMetadata(674, {
    msg: ['oracle-blitz-bet'],
    roundId: bet.roundId,
    direction: bet.direction,
    entryPrice: bet.entryPrice
  });

  const unsignedTx = await tx.build();
  const signedTx = await wallet.signTx(unsignedTx);
  const txHash = await wallet.submitTx(signedTx);

  return txHash;
}

// Settle a round and distribute funds
export async function settleRoundTx(
  wallet: BrowserWallet,
  betUtxoHash: string,
  betUtxoIndex: number,
  settlement: SettlementData,
  recipientAddress: string,
  payoutAmount: string
): Promise<string> {
  const config = getContractConfig();

  if (!config.scriptAddress) {
    throw new Error('Contract script address not configured');
  }

  const redeemer = encodeSettlementRedeemer(settlement);

  // Build transaction to spend from script and send to recipient
  const tx = new Transaction({ initiator: wallet })
    .redeemValue({
      value: {
        txHash: betUtxoHash,
        outputIndex: betUtxoIndex
      },
      script: {
        code: config.validatorHash,
        version: 'v3'
      },
      datum: { inline: null },
      redeemer: redeemer
    })
    .sendLovelace(
      {
        address: recipientAddress,
        datum: { inline: null }
      },
      payoutAmount
    )
    .setMetadata(674, {
      msg: ['oracle-blitz-settle'],
      exitPrice: settlement.exitPrice,
      winner: settlement.winner
    });

  const unsignedTx = await tx.build();
  const signedTx = await wallet.signTx(unsignedTx);
  const txHash = await wallet.submitTx(signedTx);

  return txHash;
}

// Cancel a bet and get refund
export async function cancelBetTx(
  wallet: BrowserWallet,
  betUtxoHash: string,
  betUtxoIndex: number,
  reason: string
): Promise<string> {
  const config = getContractConfig();

  const redeemer = encodeCancelRedeemer(reason);

  const tx = new Transaction({ initiator: wallet })
    .redeemValue({
      value: {
        txHash: betUtxoHash,
        outputIndex: betUtxoIndex
      },
      script: {
        code: config.validatorHash,
        version: 'v3'
      },
      datum: { inline: null },
      redeemer: redeemer
    });

  const unsignedTx = await tx.build();
  const signedTx = await wallet.signTx(unsignedTx);
  const txHash = await wallet.submitTx(signedTx);

  return txHash;
}

// Query UTxOs at the script address
export async function getScriptUtxos() {
  const config = getContractConfig();
  
  if (!config.scriptAddress) {
    throw new Error('Contract script address not configured');
  }

  const { createProvider } = await import('./wallet');
  const provider = createProvider();
  
  return provider.fetchAddressUTxOs(config.scriptAddress);
}

// Get user's bets from script
export async function getUserBets(walletAddress: string) {
  const utxos = await getScriptUtxos();
  
  return utxos.filter(utxo => {
    // Filter UTxOs that belong to the user
    // This would need proper datum parsing in production
    return true;
  });
}