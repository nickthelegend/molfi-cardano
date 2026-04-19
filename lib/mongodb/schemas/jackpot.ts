import { ObjectId } from 'mongodb';

export interface Jackpot {
  _id: ObjectId;
  amount: number;
  periodCount: number;
  lastDistributionAt: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface JackpotTransaction {
  _id: ObjectId;
  type: 'accumulate' | 'distribute' | 'bonus';
  amount: number;
  sourceRoomId: ObjectId | null;
  recipientWalletAddress: string | null;
  distributedAt: number;
}

export function getOrCreateJackpot(): Jackpot {
  const now = Date.now();
  return {
    _id: new ObjectId(),
    amount: 0,
    periodCount: 0,
    lastDistributionAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

export function createJackpotTransaction(
  type: JackpotTransaction['type'],
  amount: number,
  sourceRoomId?: ObjectId,
  recipientWalletAddress?: string
): JackpotTransaction {
  return {
    _id: new ObjectId(),
    type,
    amount,
    sourceRoomId: sourceRoomId || null,
    recipientWalletAddress: recipientWalletAddress || null,
    distributedAt: Date.now(),
  };
}