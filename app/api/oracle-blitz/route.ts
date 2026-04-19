import { NextRequest, NextResponse } from 'next/server';
import { connectToMongo, closeMongo } from '@/lib/mongodb/client';
import {
  getOrCreateActiveRoom,
  getRoomById,
  updateRoom,
  createBet,
  getBetsByRoom,
  settleRoomBets,
  getJackpot,
  getOrCreateUserByWallet,
  updateUserStats,
  createSettlement,
  accumulateToJackpot,
  distributeJackpotToWinners,
  getGameStats
} from '@/lib/mongodb/operations';
import { ObjectId } from 'mongodb';

// ============= GET /api/oracle-blitz =============
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    await connectToMongo();

    switch (action) {
      case 'room': {
        const room = await getOrCreateActiveRoom();
        const now = Date.now();
        const timeRemaining = Math.max(0, room.endTime - now);
        
        return NextResponse.json({ 
          success: true, 
          room: {
            ...room,
            timeRemaining,
            isActive: room.status === 'active' && timeRemaining > 0
          }
        });
      }

      case 'jackpot': {
        const jackpot = await getJackpot();
        return NextResponse.json({ success: true, jackpot: jackpot.amount });
      }

      case 'stats': {
        const stats = await getGameStats();
        return NextResponse.json({ success: true, stats });
      }

      case 'bets': {
        const roomId = searchParams.get('roomId');
        if (!roomId) {
          return NextResponse.json({ success: false, error: 'roomId required' }, { status: 400 });
        }
        const bets = await getBetsByRoom(new ObjectId(roomId));
        return NextResponse.json({ success: true, bets });
      }

      default:
        return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
    }
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 });
  }
}

// ============= POST /api/oracle-blitz =============
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, data } = body;

    await connectToMongo();

    switch (action) {
      case 'placeBet': {
        const { walletAddress, direction, amount, entryPrice, txHash } = data;

        // Get current room
        const room = await getOrCreateActiveRoom();
        const now = Date.now();
        
        if (!room || room.status !== 'active' || room.endTime <= now) {
          return NextResponse.json({ 
            success: false, 
            error: 'No active room available' 
          }, { status: 400 });
        }

        // Create bet
        const bet = await createBet({
          roomId: room._id,
          roundId: room.roundId,
          walletAddress,
          direction,
          amount,
          entryPrice,
          txHash
        });

        // Ensure user exists
        await getOrCreateUserByWallet(walletAddress);

        return NextResponse.json({ success: true, bet });
      }

      case 'settle': {
        const { exitPrice } = data;

        // Get current room
        const room = await getOrCreateActiveRoom();
        const now = Date.now();
        
        if (!room || room.status !== 'active' || room.endTime <= now) {
          return NextResponse.json({ 
            success: false, 
            error: 'No active room to settle' 
          }, { status: 400 });
        }
        
        // Determine winner
        let winnerDirection: 'HIGHER' | 'LOWER' | 'DRAW';
        if (exitPrice > room.entryPrice) {
          winnerDirection = 'HIGHER';
        } else if (exitPrice < room.entryPrice) {
          winnerDirection = 'LOWER';
        } else {
          winnerDirection = 'DRAW';
        }

        // Settle bets
        const { winners, losers } = await settleRoomBets(room._id, winnerDirection);

        // Calculate payouts
        const winnerTotal = winners.reduce((sum, b) => sum + b.amount, 0);
        const loserTotal = losers.reduce((sum, b) => sum + b.amount, 0);
        const totalPot = room.totalPot;
        const winnerPayout = winnerTotal > 0 ? (winnerTotal * 1.8) : 0;
        const jackpotAmount = totalPot - winnerPayout;

        // Update room
        await updateRoom(room._id, {
          status: 'settled',
          exitPrice,
          winnerDirection
        });

        // Create settlement
        await createSettlement({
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

        // Update user stats
        for (const winner of winners) {
          await updateUserStats(winner.walletAddress, true, winner.payout);
          // Distribute winner their payout (would need on-chain for real)
        }
        for (const loser of losers) {
          await updateUserStats(loser.walletAddress, false, 0);
        }

        // Accumulate to jackpot
        if (jackpotAmount > 0) {
          await accumulateToJackpot(jackpotAmount, room._id);
          
          // Check for distribution
          const jackpot = await getJackpot();
          if (jackpot.amount >= 10 && winners.length > 0) {
            await distributeJackpotToWinners(winners);
          }
        }

        // Get new room for next round
        const newRoom = await getOrCreateActiveRoom();

        return NextResponse.json({ 
          success: true, 
          settlement: { winnerDirection, winners: winners.length, losers: losers.length },
          newRoom
        });
      }

      case 'ensureUser': {
        const { walletAddress } = data;
        const user = await getOrCreateUserByWallet(walletAddress);
        return NextResponse.json({ success: true, user });
      }

      default:
        return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
    }
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 });
  }
}