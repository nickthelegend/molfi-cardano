import { ObjectId } from 'mongodb';
import {
  getOrCreateActiveRoom,
  getRoomById,
  updateRoom,
  createBet,
  getBetsByRoom,
  settleRoomBets,
  getActiveRooms,
  getRecentSettledRooms,
  createSettlement,
  accumulateToJackpot,
  distributeJackpotToWinners,
  getJackpot
} from '../mongodb/operations';
import { Room, Bet, BetDirection, Settlement } from '../mongodb/types';
import { ROOM_DURATION_MS } from '../mongodb/schemas/room';

export interface RoomState {
  room: Room;
  timeRemaining: number;
  isActive: boolean;
  canJoin: boolean;
}

export interface BetPlacementResult {
  success: boolean;
  bet?: Bet;
  error?: string;
}

export interface SettlementResult {
  success: boolean;
  settlement?: Settlement;
  winners: Bet[];
  losers: Bet[];
  error?: string;
}

// ============= ROOM MANAGEMENT =============

export async function getCurrentRoom(): Promise<RoomState | null> {
  const room = await getOrCreateActiveRoom();

  if (!room) return null;

  const now = Date.now();
  const timeRemaining = Math.max(0, room.endTime - now);
  const isActive = room.status === 'active' && timeRemaining > 0;
  const canJoin = room.status === 'active' || room.status === 'waiting';

  return {
    room,
    timeRemaining,
    isActive,
    canJoin
  };
}

export async function getRoomState(roomId: ObjectId): Promise<RoomState | null> {
  const room = await getRoomById(roomId);

  if (!room) return null;

  const now = Date.now();
  const timeRemaining = Math.max(0, room.endTime - now);
  const isActive = room.status === 'active' && timeRemaining > 0;
  const canJoin = room.status === 'active' || room.status === 'waiting';

  return {
    room,
    timeRemaining,
    isActive,
    canJoin
  };
}

export async function activateRoom(entryPrice: number): Promise<Room | null> {
  const room = await getOrCreateActiveRoom();

  if (room.status === 'waiting') {
    return updateRoom(room._id, {
      status: 'active',
      entryPrice
    });
  }

  return room;
}

export async function getAllActiveRooms(): Promise<Room[]> {
  return getActiveRooms();
}

export async function getRecentRooms(limit: number = 10): Promise<Room[]> {
  return getRecentSettledRooms(limit);
}

// ============= BET PLACEMENT =============

export async function placeBetInRoom(
  walletAddress: string,
  direction: BetDirection,
  amount: number,
  entryPrice: number,
  txHash?: string
): Promise<BetPlacementResult> {
  try {
    // Get current active room
    const roomState = await getCurrentRoom();

    if (!roomState || !roomState.canJoin) {
      return {
        success: false,
        error: 'No active room available. Please wait for the next round.'
      };
    }

    if (!roomState.isActive) {
      return {
        success: false,
        error: 'Room has expired. Please wait for the next round.'
      };
    }

    // Validate amount
    const minBet = 1; // 1 ADA minimum
    const maxBet = 100; // 100 ADA maximum

    if (amount < minBet) {
      return {
        success: false,
        error: `Minimum bet is ${minBet} ADA`
      };
    }

    if (amount > maxBet) {
      return {
        success: false,
        error: `Maximum bet is ${maxBet} ADA`
      };
    }

    // Create the bet
    const bet = await createBet({
      roomId: roomState.room._id,
      roundId: roomState.room.roundId,
      walletAddress,
      direction,
      amount,
      entryPrice,
      txHash
    });

    return {
      success: true,
      bet
    };
  } catch (error) {
    console.error('Error placing bet:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to place bet'
    };
  }
}

export async function getRoomBets(roomId: ObjectId): Promise<Bet[]> {
  return getBetsByRoom(roomId);
}

// ============= SETTLEMENT =============

export async function settleCurrentRound(exitPrice: number): Promise<SettlementResult> {
  try {
    const roomState = await getCurrentRoom();

    if (!roomState || roomState.room.status !== 'active') {
      return {
        success: false,
        error: 'No active room to settle',
        winners: [],
        losers: []
      };
    }

    const { room } = roomState;
    const entryPrice = room.entryPrice;

    // Determine winner
    let winnerDirection: 'HIGHER' | 'LOWER' | 'DRAW';
    
    if (exitPrice > entryPrice) {
      winnerDirection = 'HIGHER';
    } else if (exitPrice < entryPrice) {
      winnerDirection = 'LOWER';
    } else {
      winnerDirection = 'DRAW';
    }

    // Settle all bets
    const { winners, losers } = await settleRoomBets(room._id, winnerDirection);

    // Calculate payouts
    const winnerTotal = winners.reduce((sum, b) => sum + b.amount, 0);
    const loserTotal = losers.reduce((sum, b) => sum + b.amount, 0);
    const totalPot = room.totalPot;

    // 80% to winners, 20% to jackpot
    const winnerPayout = winnerTotal > 0 ? (winnerTotal * 1.8) : 0;
    const jackpotAmount = totalPot - winnerPayout;

    // Update room status
    await updateRoom(room._id, {
      status: 'settled',
      exitPrice,
      winnerDirection
    });

    // Create settlement record
    const settlement = await createSettlement({
      roomId: room._id,
      roundId: room.roundId,
      exitPrice,
      winnerDirection,
      totalPot,
      winnerPayout,
      jackpotAmount,
      winnerCount: winners.length,
      loserCount: losers.length
    });

    // Accumulate to jackpot
    if (jackpotAmount > 0) {
      await accumulateToJackpot(jackpotAmount, room._id);
    }

    // Distribute jackpot if enough accumulated
    const jackpot = await getJackpot();
    if (jackpot.amount >= 10 && winners.length > 0) { // 10 ADA threshold
      await distributeJackpotToWinners(winners);
    }

    return {
      success: true,
      settlement,
      winners,
      losers
    };
  } catch (error) {
    console.error('Error settling round:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to settle round',
      winners: [],
      losers: []
    };
  }
}

// ============= TIMER HELPERS =============

export function formatTimeRemaining(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export function calculateRoundEndTime(startTime: number): number {
  return startTime + ROOM_DURATION_MS;
}

export function isRoundEndingSoon(msRemaining: number): boolean {
  return msRemaining <= 60000; // Less than 1 minute
}

// ============= GAME STATUS =============

export async function getGameStatus() {
  const currentRoom = await getCurrentRoom();
  const jackpot = await getJackpot();
  const recentRooms = await getRecentRooms(5);

  return {
    currentRoom,
    jackpot: jackpot.amount,
    recentRooms,
    roundDurationMs: ROOM_DURATION_MS
  };
}