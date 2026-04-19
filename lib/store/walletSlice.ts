/**
 * Wallet state slice for Zustand store
 * Manages wallet connection status and address
 * 
 * Note: This slice is now primarily used for storing wallet state.
 */

import { StateCreator } from "zustand";

export type SupportedNetwork = 'BNB' | 'PUSH' | 'SOMNIA' | 'ZG' | 'CARDANO';

export interface WalletState {
  // State
  address: string | null;
  walletBalance: number;
  isConnected: boolean;
  isConnecting: boolean;
  network: SupportedNetwork | null;
  preferredNetwork: SupportedNetwork | null;
  selectedCurrency: string | null;
  error: string | null;
  isConnectModalOpen: boolean;

  // Actions
  connect: () => Promise<void>;
  disconnect: () => void;
  refreshWalletBalance: () => Promise<void>;
  clearError: () => void;
  setConnectModalOpen: (open: boolean) => void;

  // Setters for wallet integration
  setAddress: (address: string | null) => void;
  setIsConnected: (connected: boolean) => void;
  setNetwork: (network: SupportedNetwork | null) => void;
  setPreferredNetwork: (network: SupportedNetwork | null) => void;
  setSelectedCurrency: (currency: string | null) => void;
  setWalletBalance: (balance: number) => void;
}

/**
 * Create wallet slice for Zustand store
 * Handles wallet state management for multi-chain integration
 */
export const createWalletSlice: StateCreator<WalletState> = (set, get) => ({
  // Initial state
  address: null,
  walletBalance: 0,
  isConnected: false,
  isConnecting: false,
  network: null,
  preferredNetwork: (typeof window !== 'undefined' &&
    (localStorage.getItem('solnomo_preferred_network') as WalletState['preferredNetwork'])) || 'SOMNIA',
  selectedCurrency: null,
  error: null,
  isConnectModalOpen: false,

  connect: async () => {
    set({ isConnectModalOpen: true });
  },

  disconnect: () => {
    const state = get() as any;
    
    set({
      address: null,
      walletBalance: 0,
      isConnected: false,
      isConnecting: false,
      network: null,
      selectedCurrency: null,
      error: null
    } as any);

    if (state.accountType !== 'demo' && !state.accessCode) {
      set({
        username: null,
        accessCode: null
      } as any);
    }
  },

  refreshWalletBalance: async () => {
    const { address, isConnected, network } = get();

    if (!isConnected || !address || !network) {
      return;
    }

    try {
      if (network === 'BNB') {
        const { getBNBBalance } = await import('@/lib/bnb/client');
        const bal = await getBNBBalance(address);
        set({ walletBalance: bal });
      } else if (network === 'PUSH') {
        const { getPUSHBalance } = await import('@/lib/push/client');
        const bal = await getPUSHBalance(address);
        set({ walletBalance: bal });
      } else if (network === 'SOMNIA') {
        const { getSOMNIABalance } = await import('@/lib/somnia/client');
        const bal = await getSOMNIABalance(address);
        set({ walletBalance: bal });
      } else if (network === 'ZG') {
        const { getZGBalance } = await import('@/lib/zg/client');
        const bal = await getZGBalance(address);
        set({ walletBalance: bal });
      }
      // CARDANO: balance is managed directly by WalletConnect via wallet.getLovelace()
      // and set via setWalletBalance — no separate fetch needed here.
    } catch (error) {
      console.error("Error refreshing wallet balance:", error);
    }
  },

  clearError: () => {
    set({ error: null });
  },

  setConnectModalOpen: (open: boolean) => {
    set({ isConnectModalOpen: open });
  },

  setAddress: (address: string | null) => {
    set({ address });
  },

  setIsConnected: (connected: boolean) => {
    set({ isConnected: connected });
  },

  setNetwork: (network: SupportedNetwork | null) => {
    set({ network });
  },

  setPreferredNetwork: (network: SupportedNetwork | null) => {
    set({ preferredNetwork: network });
    if (typeof window !== 'undefined') {
      if (network) {
        localStorage.setItem('solnomo_preferred_network', network);
      } else {
        localStorage.removeItem('solnomo_preferred_network');
      }
    }
  },

  setSelectedCurrency: (currency: string | null) => {
    set({ selectedCurrency: currency });
    const { isConnected, address } = get();
    if (isConnected && address) {
      get().refreshWalletBalance();
    }
  },

  setWalletBalance: (balance: number) => {
    set({ walletBalance: balance });
  },
});
