import { BrowserWallet, Transaction, Asset, KoiosProvider } from '@meshsdk/core';
import { Wallet } from '@meshsdk/react';

export interface CardanoWalletState {
  address: string | null;
  balance: number; // in ADA
  wallet: BrowserWallet | null;
  connected: boolean;
  networkId: number | null;
  walletName: string | null;
}

const PREPROD_NETWORK_ID = 0;
const MAINNET_NETWORK_ID = 1;

// Blockfrost provider for preprod
export const createProvider = () => {
  const projectId = process.env.NEXT_PUBLIC_BLOCKFROST_PROJECT_ID || '';
  if (!projectId) {
    throw new Error('Blockfrost project ID not configured');
  }
  return new KoiosProvider('preprod', projectId);
};

export interface WalletConnection {
  address: string;
  balance: number;
  wallet: BrowserWallet;
  networkId: number;
  walletName: string;
}

export async function connectCardanoWallet(): Promise<WalletConnection> {
  try {
    const wallets = await BrowserWallet.getAvailableWallets();

    // Priority order: Nami, Lace, Flint, Exodus, others
    const preferredWallets = ['Nami', 'Lace', 'Flint', 'Exodus', 'CardWallet', 'Typhon'];
    
    let selectedWallet = wallets.find(w => preferredWallets.includes(w.name));
    
    if (!selectedWallet && wallets.length > 0) {
      selectedWallet = wallets[0];
    }

    if (!selectedWallet) {
      throw new Error('No Cardano wallet found. Please install Nami, Lace, or another CIP-30 compatible wallet.');
    }

    await selectedWallet.enable();

    const addresses = await selectedWallet.getAddresses();
    const address = addresses[0];

    const balanceValue = await selectedWallet.getLovelace();
    const balance = balanceValue / 1_000_000; // Convert lovelace to ADA

    const networkId = await selectedWallet.getNetworkId();

    // Verify we're on preprod
    if (networkId !== PREPROD_NETWORK_ID && networkId !== MAINNET_NETWORK_ID) {
      throw new Error('Unknown network. Please switch to Preprod or Mainnet.');
    }

    return {
      address,
      balance,
      wallet: selectedWallet,
      networkId,
      walletName: selectedWallet.name
    };
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Failed to connect wallet: ${error.message}`);
    }
    throw new Error('Failed to connect wallet: Unknown error');
  }
}

export async function disconnectCardanoWallet(wallet: BrowserWallet): Promise<void> {
  // CIP-30 doesn't have explicit disconnect, but we can clear local state
  // The wallet will remain connected in the extension
}

export async function getWalletBalance(wallet: BrowserWallet): Promise<number> {
  const balanceValue = await wallet.getLovelace();
  return balanceValue / 1_000_000;
}

export async function getWalletAddress(wallet: BrowserWallet): Promise<string> {
  const addresses = await wallet.getAddresses();
  return addresses[0];
}

export interface SendAdaParams {
  wallet: BrowserWallet;
  toAddress: string;
  amountAda: number;
  provider?: ReturnType<typeof createProvider>;
}

export async function sendAda({ wallet, toAddress, amountAda }: SendAdaParams): Promise<string> {
  const amountLovelace = BigInt(Math.floor(amountAda * 1_000_000));

  const tx = new Transaction({ initiator: wallet })
    .sendLovelace(
      {
        address: toAddress,
        datum: { inline: null }
      },
      amountLovelace.toString()
    );

  const unsignedTx = await tx.build();
  const signedTx = await wallet.signTx(unsignedTx);
  const txHash = await wallet.submitTx(signedTx);

  return txHash;
}

export interface SendAdaWithMetadataParams {
  wallet: BrowserWallet;
  toAddress: string;
  amountAda: number;
  metadata?: Record<number, unknown>;
}

export async function sendAdaWithMetadata({
  wallet,
  toAddress,
  amountAda,
  metadata
}: SendAdaWithMetadataParams): Promise<string> {
  const amountLovelace = BigInt(Math.floor(amountAda * 1_000_000));

  let tx = new Transaction({ initiator: wallet })
    .sendLovelace(
      {
        address: toAddress,
        datum: { inline: null }
      },
      amountLovelace.toString()
    );

  if (metadata) {
    for (const [key, value] of Object.entries(metadata)) {
      tx = tx.setMetadata(parseInt(key), value);
    }
  }

  const unsignedTx = await tx.build();
  const signedTx = await wallet.signTx(unsignedTx);
  const txHash = await wallet.submitTx(signedTx);

  return txHash;
}

export async function signData(wallet: BrowserWallet, message: string): Promise<string> {
  const address = await getWalletAddress(wallet);
  return wallet.signData(address, message);
}

export function isWalletAvailable(): Promise<boolean> {
  return BrowserWallet.getAvailableWallets().then(wallets => wallets.length > 0);
}

export async function getUtxos(wallet: BrowserWallet) {
  const address = await getWalletAddress(wallet);
  const provider = createProvider();
  return provider.fetchAddressUTxOs(address);
}

export function formatAda(amount: number | string): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num)) return '0.00';
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6
  });
}

export function formatLovelace(lovelace: string | number): string {
  const num = typeof lovelace === 'string' ? parseInt(lovelace) : lovelace;
  if (isNaN(num)) return '0.00';
  return (num / 1_000_000).toFixed(2);
}