import { ObjectId } from 'mongodb';

export interface Settlement {
  _id: ObjectId;
  roomId: ObjectId;
  roundId: number;
  exitPrice: number;
  winnerDirection: 'HIGHER' | 'LOWER' | 'DRAW';
  totalPot: number;
  winnerPayout: number;
  jackpotAmount: number;
  winnerCount: number;
  loserCount: number;
  settledAt: number;
  createdAt: number;
}

export interface CreateSettlementInput {
  roomId: ObjectId;
  roundId: number;
  exitPrice: number;
  winnerDirection: 'HIGHER' | 'LOWER' | 'DRAW';
  totalPot: number;
  winnerPayout: number;
  jackpotAmount: number;
  winnerCount: number;
  loserCount: number;
}

export function createSettlementDocument(input: CreateSettlementInput): Settlement {
  const now = Date.now();
  return {
    _id: new ObjectId(),
    roomId: input.roomId,
    roundId: input.roundId,
    exitPrice: input.exitPrice,
    winnerDirection: input.winnerDirection,
    totalPot: input.totalPot,
    winnerPayout: input.winnerPayout,
    jackpotAmount: input.jackpotAmount,
    winnerCount: input.winnerCount,
    loserCount: input.loserCount,
    settledAt: now,
    createdAt: now,
  };
}