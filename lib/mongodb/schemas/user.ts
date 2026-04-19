import { ObjectId } from 'mongodb';

export interface User {
  _id: ObjectId;
  walletAddress: string;
  totalWins: number;
  totalLosses: number;
  totalEarnings: number;
  totalDeposited: number;
  totalWithdrawn: number;
  lastActiveAt: number;
  createdAt: number;
  updatedAt: number;
}

export interface CreateUserInput {
  walletAddress: string;
}

export function createUserDocument(input: CreateUserInput): User {
  const now = Date.now();
  return {
    _id: new ObjectId(),
    walletAddress: input.walletAddress,
    totalWins: 0,
    totalLosses: 0,
    totalEarnings: 0,
    totalDeposited: 0,
    totalWithdrawn: 0,
    lastActiveAt: now,
    createdAt: now,
    updatedAt: now,
  };
}

export function getOrCreateUser(walletAddress: string): CreateUserInput {
  return { walletAddress };
}