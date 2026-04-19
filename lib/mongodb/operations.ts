import { ObjectId } from 'mongodb';
import { getDb, connectToMongo } from './client';
import { Room, CreateRoomInput, UpdateRoomInput, createRoomDocument } from './schemas/room';
import { Bet, CreateBetInput, createBetDocument } from './schemas/bet';
import { User, CreateUserInput, createUserDocument, getOrCreateUser } from './schemas/user';
import { Settlement, CreateSettlementInput, createSettlementDocument } from './schemas/settlement';
import { Jackpot, JackpotTransaction, getOrCreateJackpot, createJackpotTransaction } from './schemas/jackpot';

// ============= ROOM OPERATIONS =============

export async function getOrCreateActiveRoom(duration?: number): Promise<Room> {
  const db = await connectToMongo();
  const rooms = db.collection<Room>('rooms');

  // Find active or waiting room
  let room = await rooms.findOne({
    $or: [{ status: 'waiting' }, { status: 'active' }]
  });

  if (!room) {
    // Create new room
    const roundId = await getNextRoundId();
    const newRoom = createRoomDocument({ roundId, duration });
    await rooms.insertOne(newRoom);
    return newRoom;
  }

  // Check if room has expired
  if (room.status === 'active' && Date.now() >= room.endTime) {
    // Room expired, return it for settlement
    return room;
  }

  return room;
}

export async function getRoomById(roomId: ObjectId): Promise<Room | null> {
  const db = await connectToMongo();
  return db.collection<Room>('rooms').findOne({ _id: roomId });
}

export async function updateRoom(roomId: ObjectId, updates: UpdateRoomInput): Promise<Room | null> {
  const db = await connectToMongo();
  const result = await db.collection<Room>('rooms').findOneAndUpdate(
    { _id: roomId },
    { $set: { ...updates, updatedAt: Date.now() } },
    { returnDocument: 'after' }
  );
  return result;
}

export async function addBetToRoom(roomId: ObjectId, amount: number, direction: 'HIGHER' | 'LOWER'): Promise<void> {
  const db = await connectToMongo();
  const updateField = direction === 'HIGHER' ? 'higherTotal' : 'lowerTotal';

  await db.collection<Room>('rooms').updateOne(
    { _id: roomId },
    {
      $inc: {
        totalPot: amount,
        [updateField]: amount,
        playerCount: 1
      },
      $set: { updatedAt: Date.now(), status: 'active' }
    }
  );
}

export async function getActiveRooms(): Promise<Room[]> {
  const db = await connectToMongo();
  return db.collection<Room>('rooms')
    .find({ status: { $in: ['waiting', 'active'] } })
    .sort({ startTime: -1 })
    .limit(10)
    .toArray();
}

export async function getRecentSettledRooms(limit: number = 10): Promise<Room[]> {
  const db = await connectToMongo();
  return db.collection<Room>('rooms')
    .find({ status: 'settled' })
    .sort({ endTime: -1 })
    .limit(limit)
    .toArray();
}

async function getNextRoundId(): Promise<number> {
  const db = await connectToMongo();
  const lastRoom = await db.collection<Room>('rooms')
    .find()
    .sort({ roundId: -1 })
    .limit(1)
    .toArray();

  return lastRoom.length > 0 ? lastRoom[0].roundId + 1 : 1;
}

// ============= BET OPERATIONS =============

export async function createBet(input: CreateBetInput): Promise<Bet> {
  const db = await connectToMongo();
  const bet = createBetDocument(input);
  await db.collection<Bet>('bets').insertOne(bet);

  // Update room totals
  await addBetToRoom(input.roomId, input.amount, input.direction);

  return bet;
}

export async function getBetsByRoom(roomId: ObjectId): Promise<Bet[]> {
  const db = await connectToMongo();
  return db.collection<Bet>('bets')
    .find({ roomId })
    .toArray();
}

export async function getBetsByWallet(walletAddress: string, limit: number = 20): Promise<Bet[]> {
  const db = await connectToMongo();
  return db.collection<Bet>('bets')
    .find({ walletAddress })
    .sort({ timestamp: -1 })
    .limit(limit)
    .toArray();
}

export async function updateBetStatus(
  betId: ObjectId,
  status: Bet['status'],
  won?: boolean,
  payout?: number
): Promise<void> {
  const db = await connectToMongo();
  await db.collection<Bet>('bets').updateOne(
    { _id: betId },
    {
      $set: {
        status,
        won: won ?? null,
        payout: payout ?? 0,
        updatedAt: Date.now()
      }
    }
  );
}

export async function settleRoomBets(
  roomId: ObjectId,
  winnerDirection: 'HIGHER' | 'LOWER' | 'DRAW'
): Promise<{ winners: Bet[]; losers: Bet[] }> {
  const db = await connectToMongo();
  const bets = await getBetsByRoom(roomId);

  const winners: Bet[] = [];
  const losers: Bet[] = [];

  for (const bet of bets) {
    const won = bet.direction === winnerDirection;
    const status = won ? 'won' : 'lost';
    const payout = won ? bet.amount * 1.8 : 0; // 1.8x payout for winners

    await updateBetStatus(bet._id, status, won, payout);

    if (won) {
      winners.push({ ...bet, won: true, payout, status: 'won' });
    } else {
      losers.push({ ...bet, won: false, payout: 0, status: 'lost' });
    }
  }

  return { winners, losers };
}

// ============= USER OPERATIONS =============

export async function getOrCreateUserByWallet(walletAddress: string): Promise<User> {
  const db = await connectToMongo();
  const users = db.collection<User>('users');

  let user = await users.findOne({ walletAddress });

  if (!user) {
    user = createUserDocument({ walletAddress });
    await users.insertOne(user);
  } else {
    // Update last active
    await users.updateOne(
      { _id: user._id },
      { $set: { lastActiveAt: Date.now(), updatedAt: Date.now() } }
    );
  }

  return user;
}

export async function updateUserStats(
  walletAddress: string,
  won: boolean,
  payout: number
): Promise<void> {
  const db = await connectToMongo();
  const users = db.collection<User>('users');

  const update = won
    ? {
        $inc: { totalWins: 1, totalEarnings: payout },
        $set: { updatedAt: Date.now() }
      }
    : {
        $inc: { totalLosses: 1 },
        $set: { updatedAt: Date.now() }
      };

  await users.updateOne({ walletAddress }, update);
}

// ============= SETTLEMENT OPERATIONS =============

export async function createSettlement(input: CreateSettlementInput): Promise<Settlement> {
  const db = await connectToMongo();
  const settlement = createSettlementDocument(input);
  await db.collection<Settlement>('settlements').insertOne(settlement);
  return settlement;
}

export async function getSettlementsByRoom(roomId: ObjectId): Promise<Settlement | null> {
  const db = await connectToMongo();
  return db.collection<Settlement>('settlements').findOne({ roomId });
}

// ============= JACKPOT OPERATIONS =============

export async function getJackpot(): Promise<Jackpot> {
  const db = await connectToMongo();
  const jackpot = await db.collection<Jackpot>('jackpot').findOne();

  if (!jackpot) {
    const newJackpot = getOrCreateJackpot();
    await db.collection<Jackpot>('jackpot').insertOne(newJackpot);
    return newJackpot;
  }

  return jackpot;
}

export async function accumulateToJackpot(amount: number, sourceRoomId?: ObjectId): Promise<void> {
  const db = await connectToMongo();

  await db.collection<Jackpot>('jackpot').updateOne(
    {},
    {
      $inc: { amount },
      $set: { updatedAt: Date.now() }
    }
  );

  const tx = createJackpotTransaction('accumulate', amount, sourceRoomId);
  await db.collection<JackpotTransaction>('jackpot_transactions').insertOne(tx);
}

export async function distributeJackpotToWinners(winners: Bet[]): Promise<void> {
  const db = await connectToMongo();
  const jackpot = await getJackpot();

  if (jackpot.amount <= 0 || winners.length === 0) return;

  const bonusPerWinner = jackpot.amount / winners.length;

  for (const winner of winners) {
    await db.collection<User>('users').updateOne(
      { walletAddress: winner.walletAddress },
      { $inc: { totalEarnings: bonusPerWinner } }
    );

    const tx = createJackpotTransaction(
      'distribute',
      bonusPerWinner,
      undefined,
      winner.walletAddress
    );
    await db.collection<JackpotTransaction>('jackpot_transactions').insertOne(tx);
  }

  await db.collection<Jackpot>('jackpot').updateOne(
    {},
    {
      $set: { amount: 0, lastDistributionAt: Date.now(), updatedAt: Date.now() },
      $inc: { periodCount: 1 }
    }
  );
}

// ============= GAME STATS =============

export interface GameStats {
  totalRooms: number;
  activeRooms: number;
  totalPot: number;
  totalJackpot: number;
  recentSettlements: Settlement[];
}

export async function getGameStats(): Promise<GameStats> {
  const db = await connectToMongo();

  const [totalRooms, activeRooms, totalPot, jackpot, recentSettlements] = await Promise.all([
    db.collection<Room>('rooms').countDocuments(),
    db.collection<Room>('rooms').countDocuments({ status: { $in: ['waiting', 'active'] } }),
    db.collection<Room>('rooms').aggregate([
      { $group: { _id: null, total: { $sum: '$totalPot' } } }
    ]).toArray(),
    getJackpot(),
    db.collection<Settlement>('settlements')
      .find()
      .sort({ settledAt: -1 })
      .limit(10)
      .toArray()
  ]);

  return {
    totalRooms,
    activeRooms,
    totalPot: totalPot[0]?.total || 0,
    totalJackpot: jackpot.amount,
    recentSettlements
  };
}