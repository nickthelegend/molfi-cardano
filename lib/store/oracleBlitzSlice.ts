import { StateCreator } from 'zustand';

export interface OracleRoom {
  id: string;
  roundId: number;
  status: 'waiting' | 'active' | 'settled';
  startTime: number;
  endTime: number;
  entryPrice: number;
  exitPrice: number | null;
  totalPot: number;
  higherTotal: number;
  lowerTotal: number;
  playerCount: number;
  winnerDirection: 'HIGHER' | 'LOWER' | 'DRAW' | null;
}

export interface OracleBet {
  id: string;
  roomId: string;
  direction: 'HIGHER' | 'LOWER';
  amount: number;
  entryPrice: number;
  timestamp: number;
  status: 'pending' | 'confirmed' | 'won' | 'lost';
  payout: number;
  won: boolean | null;
}

export interface OracleBlitzState {
  // Room State
  currentRoom: OracleRoom | null;
  activeRooms: OracleRoom[];
  recentRooms: OracleRoom[];
  timeRemaining: number;
  roundEndTime: number;

  // Betting State
  pendingBet: OracleBet | null;
  betHistory: OracleBet[];
  isPlacingBet: boolean;

  // Oracle State
  currentOraclePrice: number | null;
  entryPrice: number | null;
  isOracleLoading: boolean;
  oracleError: string | null;
  lastOracleUpdate: number | null;

  // Jackpot
  jackpotAmount: number;

  // Game State
  isConnected: boolean;
  network: 'CARDANO' | null;
  selectedAsset: 'ADA';

  // Actions
  setCurrentRoom: (room: OracleRoom | null) => void;
  setTimeRemaining: (time: number) => void;
  setOraclePrice: (price: number | null) => void;
  setEntryPrice: (price: number | null) => void;
  setOracleLoading: (loading: boolean) => void;
  setOracleError: (error: string | null) => void;
  setJackpotAmount: (amount: number) => void;
  
  addPendingBet: (bet: OracleBet) => void;
  clearPendingBet: () => void;
  addBetToHistory: (bet: OracleBet) => void;
  updateBetStatus: (betId: string, status: OracleBet['status'], won?: boolean, payout?: number) => void;
  
  setNetwork: (network: 'CARDANO' | null) => void;
  setConnected: (connected: boolean) => void;
  
  // Async Actions
  fetchCurrentRoom: () => Promise<void>;
  placeBet: (direction: 'HIGHER' | 'LOWER', amount: number) => Promise<{ success: boolean; error?: string }>;
  fetchOraclePrice: () => Promise<void>;
  settleRound: () => Promise<{ success: boolean; error?: string }>;
  refreshJackpot: () => Promise<void>;
}

const ROUND_DURATION = 10 * 60 * 1000; // 10 minutes

// API helper
async function apiCall(action: string, data?: Record<string, unknown>): Promise<any> {
  const response = await fetch(`/api/oracle-blitz?action=${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, data })
  });
  const result = await response.json();
  if (!result.success) {
    throw new Error(result.error || 'API call failed');
  }
  return result;
}

export const createOracleBlitzSlice: StateCreator<OracleBlitzState> = (set, get) => ({
  // Initial State
  currentRoom: null,
  activeRooms: [],
  recentRooms: [],
  timeRemaining: 0,
  roundEndTime: 0,

  pendingBet: null,
  betHistory: [],
  isPlacingBet: false,

  currentOraclePrice: null,
  entryPrice: null,
  isOracleLoading: false,
  oracleError: null,
  lastOracleUpdate: null,

  jackpotAmount: 0,

  isConnected: false,
  network: null,
  selectedAsset: 'ADA',

  // Synchronous Actions
  setCurrentRoom: (room) => set({ currentRoom: room }),
  setTimeRemaining: (time) => set({ timeRemaining: time }),
  setOraclePrice: (price) => set({ 
    currentOraclePrice: price, 
    lastOracleUpdate: price ? Date.now() : null 
  }),
  setEntryPrice: (price) => set({ entryPrice: price }),
  setOracleLoading: (loading) => set({ isOracleLoading: loading }),
  setOracleError: (error) => set({ oracleError: error }),
  setJackpotAmount: (amount) => set({ jackpotAmount: amount }),

  addPendingBet: (bet) => set({ pendingBet: bet }),
  clearPendingBet: () => set({ pendingBet: null }),
  addBetToHistory: (bet) => set((state) => ({
    betHistory: [bet, ...state.betHistory].slice(0, 50)
  })),
  updateBetStatus: (betId, status, won, payout) => set((state) => ({
    betHistory: state.betHistory.map(bet => 
      bet.id === betId ? { ...bet, status, won: won ?? bet.won, payout: payout ?? bet.payout } : bet
    )
  })),

  setNetwork: (network) => set({ network }),
  setConnected: (connected) => set({ isConnected: connected }),

  // Async Actions
  fetchCurrentRoom: async () => {
    try {
      const response = await fetch('/api/oracle-blitz?action=room');
      const result = await response.json();
      
      if (result.success && result.room) {
        const room = result.room;
        const now = Date.now();
        const timeRemaining = Math.max(0, room.endTime - now);
        
        set({
          currentRoom: {
            id: room._id?.toString() || '',
            roundId: room.roundId,
            status: room.status,
            startTime: room.startTime,
            endTime: room.endTime,
            entryPrice: room.entryPrice || 0,
            exitPrice: room.exitPrice,
            totalPot: room.totalPot || 0,
            higherTotal: room.higherTotal || 0,
            lowerTotal: room.lowerTotal || 0,
            playerCount: room.playerCount || 0,
            winnerDirection: room.winnerDirection
          },
          timeRemaining,
          roundEndTime: room.endTime
        });
      }
    } catch (error) {
      console.error('Error fetching current room:', error);
    }
  },

  placeBet: async (direction, amount) => {
    const state = get();
    
    if (!state.isConnected) {
      return { success: false, error: 'Wallet not connected' };
    }

    if (!state.currentOraclePrice) {
      return { success: false, error: 'Oracle price not available' };
    }

    if (!state.currentRoom || state.timeRemaining <= 0) {
      return { success: false, error: 'No active round available' };
    }

    set({ isPlacingBet: true, oracleError: null });

    try {
      // Get address from the global store (walletSlice)
      const { useOverflowStore } = await import('@/lib/store');
      const address = useOverflowStore.getState().address;
      
      if (!address) {
        throw new Error('Wallet address not found');
      }

      const result = await apiCall('placeBet', {
        walletAddress: address,
        direction,
        amount,
        entryPrice: state.currentOraclePrice
      });

      if (result.success && result.bet) {
        const bet: OracleBet = {
          id: result.bet._id?.toString() || '',
          roomId: result.bet.roomId?.toString() || '',
          direction: result.bet.direction,
          amount: result.bet.amount,
          entryPrice: result.bet.entryPrice,
          timestamp: result.bet.timestamp,
          status: 'confirmed',
          payout: 0,
          won: null
        };

        state.addBetToHistory(bet);
        state.clearPendingBet();

        set({ isPlacingBet: false });
        return { success: true };
      } else {
        set({ isPlacingBet: false });
        return { success: false, error: result.error };
      }
    } catch (error) {
      set({ isPlacingBet: false });
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to place bet' 
      };
    }
  },

  fetchOraclePrice: async () => {
    set({ isOracleLoading: true, oracleError: null });

    try {
      const { getCurrentAdaPrice } = await import('@/lib/charli3/oracle-client');
      const price = await getCurrentAdaPrice();
      
      set({ 
        currentOraclePrice: price, 
        isOracleLoading: false,
        lastOracleUpdate: Date.now()
      });
    } catch (error) {
      console.error('Error fetching oracle price:', error);
      set({ 
        isOracleLoading: false,
        oracleError: error instanceof Error ? error.message : 'Failed to fetch price'
      });
    }
  },

  settleRound: async () => {
    const state = get();
    
    if (!state.currentOraclePrice) {
      return { success: false, error: 'No exit price available' };
    }

    try {
      const result = await apiCall('settle', {
        exitPrice: state.currentOraclePrice
      });

      if (result.success) {
        // Fetch new room
        await state.fetchCurrentRoom();
        
        return { success: true };
      } else {
        return { success: false, error: result.error };
      }
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to settle round' 
      };
    }
  },

  refreshJackpot: async () => {
    try {
      const response = await fetch('/api/oracle-blitz?action=jackpot');
      const result = await response.json();
      
      if (result.success) {
        set({ jackpotAmount: result.jackpot });
      }
    } catch (error) {
      console.error('Error refreshing jackpot:', error);
    }
  }
});