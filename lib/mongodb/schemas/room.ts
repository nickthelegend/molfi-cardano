import { ObjectId } from 'mongodb';

export interface Room {
  _id: ObjectId;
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
  createdAt: number;
  updatedAt: number;
}

export interface CreateRoomInput {
  roundId: number;
  duration?: number;
}

export interface UpdateRoomInput {
  status?: 'waiting' | 'active' | 'settled';
  entryPrice?: number;
  exitPrice?: number;
  totalPot?: number;
  higherTotal?: number;
  lowerTotal?: number;
  playerCount?: number;
  winnerDirection?: 'HIGHER' | 'LOWER' | 'DRAW' | null;
}

export const ROOM_DURATION_MS = 10 * 60 * 1000; // 10 minutes

export function createRoomDocument(input: CreateRoomInput): Room {
  const now = Date.now();
  return {
    _id: new ObjectId(),
    roundId: input.roundId,
    status: 'waiting',
    startTime: now,
    endTime: now + (input.duration || ROOM_DURATION_MS),
    entryPrice: 0,
    exitPrice: null,
    totalPot: 0,
    higherTotal: 0,
    lowerTotal: 0,
    playerCount: 0,
    winnerDirection: null,
    createdAt: now,
    updatedAt: now,
  };
}