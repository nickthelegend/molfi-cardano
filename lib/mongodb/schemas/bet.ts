import { ObjectId } from 'mongodb';

export type BetDirection = 'HIGHER' | 'LOWER';
export type BetStatus = 'pending' | 'confirmed' | 'won' | 'lost' | 'settled';

export interface Bet {
  _id: ObjectId;
  roomId: ObjectId;
  roundId: number;
  walletAddress: string;
  direction: BetDirection;
  amount: number;
  entryPrice: number;
  timestamp: number;
  txHash: string | null;
  status: BetStatus;
  payout: number;
  won: boolean | null;
  createdAt: number;
  updatedAt: number;
}

export interface CreateBetInput {
  roomId: ObjectId;
  roundId: number;
  walletAddress: string;
  direction: BetDirection;
  amount: number;
  entryPrice: number;
  txHash?: string;
}

export function createBetDocument(input: CreateBetInput): Bet {
  const now = Date.now();
  return {
    _id: new ObjectId(),
    roomId: input.roomId,
    roundId: input.roundId,
    walletAddress: input.walletAddress,
    direction: input.direction,
    amount: input.amount,
    entryPrice: input.entryPrice,
    timestamp: now,
    txHash: input.txHash || null,
    status: 'pending',
    payout: 0,
    won: null,
    createdAt: now,
    updatedAt: now,
  };
}