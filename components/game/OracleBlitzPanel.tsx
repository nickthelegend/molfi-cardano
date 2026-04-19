'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useOverflowStore } from '@/lib/store';
import { useToast } from '@/lib/hooks/useToast';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, Clock, Users, TrendingUp, TrendingDown, Trophy, Loader2 } from 'lucide-react';

interface OracleBlitzPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OracleBlitzPanel: React.FC<OracleBlitzPanelProps> = ({ isOpen, onClose }) => {
  const toast = useToast();
  
  const {
    currentRoom,
    timeRemaining,
    currentOraclePrice,
    entryPrice,
    isOracleLoading,
    oracleError,
    jackpotAmount,
    betHistory,
    isPlacingBet,
    isConnected,
    network,
    setNetwork,
    setConnected,
    fetchCurrentRoom,
    fetchOraclePrice,
    placeBet,
    refreshJackpot
  } = useOverflowStore();

  const [betAmount, setBetAmount] = useState<string>('5');
  const [isConnecting, setIsConnecting] = useState(false);

  // Quick amount buttons
  const quickAmounts = [1, 5, 10, 25, 50];

  // Timer update
  useEffect(() => {
    const interval = setInterval(() => {
      if (currentRoom && timeRemaining > 0) {
        useOverflowStore.getState().setTimeRemaining(timeRemaining - 1000);
      } else if (currentRoom && timeRemaining <= 0) {
        // Round ended - settle and get new room
        handleRoundEnd();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [currentRoom, timeRemaining]);

  // Fetch initial data
  useEffect(() => {
    if (isOpen) {
      fetchCurrentRoom();
      fetchOraclePrice();
      refreshJackpot();
    }
  }, [isOpen]);

  // Auto-refresh oracle price
  useEffect(() => {
    const interval = setInterval(() => {
      fetchOraclePrice();
    }, 30000); // Every 30 seconds

    return () => clearInterval(interval);
  }, []);

  const handleRoundEnd = async () => {
    const result = await useOverflowStore.getState().settleRound();
    if (result.success) {
      toast.success('Round settled!');
      await fetchCurrentRoom();
    }
  };

  const formatTime = (ms: number): string => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const formatPrice = (price: number | null): string => {
    if (price === null) return '---';
    return `$${price.toFixed(4)}`;
  };

  const handlePlaceBet = async (direction: 'HIGHER' | 'LOWER') => {
    if (!isConnected) {
      toast.error('Please connect your Cardano wallet first');
      return;
    }

    if (!currentOraclePrice) {
      toast.error('Waiting for oracle price...');
      return;
    }

    const amount = parseFloat(betAmount);
    if (isNaN(amount) || amount < 1) {
      toast.error('Minimum bet is 1 ADA');
      return;
    }

    const result = await placeBet(direction, amount);
    
    if (result.success) {
      toast.success(`Bet placed! Direction: ${direction}`);
    } else {
      toast.error(result.error || 'Failed to place bet');
    }
  };

  const isRoundActive = currentRoom?.status === 'active' && timeRemaining > 0;
  const isRoundEnding = timeRemaining > 0 && timeRemaining <= 60000;

  return (
    <div className="h-full flex flex-col bg-gradient-to-b from-black to-[#0a0a1a]">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <div>
          <h2 className="text-lg font-black text-white uppercase tracking-wider">
            Oracle Blitz
          </h2>
          <p className="text-[10px] text-gray-400">10 Minute ADA Prediction</p>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-white">
          ✕
        </button>
      </div>

      {/* Oracle Price Display */}
      <div className="p-4 border-b border-white/5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest">ADA/USD Price</p>
            <div className="flex items-center gap-2">
              {isOracleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
              ) : (
                <span className="text-2xl font-bold text-white font-mono">
                  {formatPrice(currentOraclePrice)}
                </span>
              )}
              {entryPrice && currentOraclePrice && (
                <span className={`text-xs font-mono ${currentOraclePrice >= entryPrice ? 'text-green-400' : 'text-red-400'}`}>
                  {currentOraclePrice >= entryPrice ? '▲' : '▼'} 
                  {Math.abs(((currentOraclePrice - entryPrice) / entryPrice) * 100).toFixed(2)}%
                </span>
              )}
            </div>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-gray-500 uppercase tracking-widest">Jackpot</p>
            <p className="text-xl font-bold text-yellow-400 font-mono">{jackpotAmount.toFixed(2)} ADA</p>
          </div>
        </div>
        {oracleError && (
          <p className="text-[10px] text-red-400 mt-2">{oracleError}</p>
        )}
      </div>

      {/* Round Timer */}
      <div className={`p-4 text-center ${isRoundEnding ? 'bg-red-500/10' : 'bg-white/5'}`}>
        <div className="flex items-center justify-center gap-2 mb-2">
          <Clock className={`w-4 h-4 ${isRoundEnding ? 'text-red-400' : 'text-gray-400'}`} />
          <span className="text-[10px] text-gray-400 uppercase tracking-widest">
            {isRoundActive ? 'Round ends in' : 'Next round in'}
          </span>
        </div>
        <p className={`text-3xl font-black font-mono ${isRoundEnding ? 'text-red-400 animate-pulse' : 'text-white'}`}>
          {formatTime(isRoundActive ? timeRemaining : 600000)}
        </p>
        {currentRoom && (
          <div className="flex items-center justify-center gap-4 mt-2 text-[10px] text-gray-500">
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3" /> {currentRoom.playerCount} players
            </span>
            <span className="flex items-center gap-1">
              <Trophy className="w-3 h-3" /> {currentRoom.totalPot.toFixed(2)} ADA pot
            </span>
          </div>
        )}
      </div>

      {/* Bet Controls */}
      {isRoundActive && (
        <div className="p-4 space-y-4">
          {/* Quick Amount */}
          <div>
            <label className="text-[10px] text-gray-500 uppercase tracking-widest mb-2 block">Quick Amount</label>
            <div className="grid grid-cols-5 gap-1.5">
              {quickAmounts.map(amt => (
                <button
                  key={amt}
                  onClick={() => setBetAmount(amt.toString())}
                  className={`py-2 rounded-lg font-bold text-xs transition-all ${
                    betAmount === amt.toString()
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                      : 'bg-white/5 text-gray-300 hover:bg-white/10'
                  }`}
                >
                  {amt}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Amount */}
          <div>
            <label className="text-[10px] text-gray-500 uppercase tracking-widest mb-2 block">Custom Amount</label>
            <div className="flex items-center bg-black/40 rounded-xl p-1 border border-white/5">
              <input
                type="number"
                value={betAmount}
                onChange={(e) => setBetAmount(e.target.value)}
                className="flex-1 bg-transparent px-3 py-2 text-white font-mono text-base focus:outline-none"
                placeholder="0.00"
                min="1"
                max="100"
              />
              <span className="px-3 py-1.5 bg-blue-500/20 rounded-lg text-blue-400 text-xs font-bold">ADA</span>
            </div>
          </div>

          {/* Bet Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => handlePlaceBet('HIGHER')}
              disabled={!isConnected || isPlacingBet || !currentOraclePrice}
              className="group flex flex-col items-center justify-center gap-1 py-4 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 rounded-2xl transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="text-blue-500 text-2xl font-bold group-hover:scale-110 transition-transform">▲</div>
              <span className="text-blue-400 text-xs font-black tracking-tighter uppercase">Higher</span>
              {entryPrice && currentOraclePrice && (
                <span className="text-[9px] text-gray-500">
                  Entry: ${entryPrice.toFixed(4)}
                </span>
              )}
            </button>
            <button
              onClick={() => handlePlaceBet('LOWER')}
              disabled={!isConnected || isPlacingBet || !currentOraclePrice}
              className="group flex flex-col items-center justify-center gap-1 py-4 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-2xl transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="text-rose-500 text-2xl font-bold group-hover:scale-110 transition-transform">▼</div>
              <span className="text-rose-400 text-xs font-black tracking-tighter uppercase">Lower</span>
              {entryPrice && currentOraclePrice && (
                <span className="text-[9px] text-gray-500">
                  Entry: ${entryPrice.toFixed(4)}
                </span>
              )}
            </button>
          </div>

          {isPlacingBet && (
            <div className="flex items-center justify-center gap-2 py-2 bg-blue-500/10 rounded-lg">
              <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
              <span className="text-[10px] text-blue-400">Placing bet...</span>
            </div>
          )}
        </div>
      )}

      {/* Not Active Message */}
      {!isRoundActive && (
        <div className="p-4 text-center">
          <p className="text-gray-400 text-sm">Waiting for next round...</p>
          <p className="text-gray-500 text-xs mt-1">Place your bets when the round starts</p>
        </div>
      )}

      {/* Recent Bets */}
      {betHistory.length > 0 && (
        <div className="flex-1 overflow-auto p-4 border-t border-white/5">
          <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-2">Recent Bets</p>
          <div className="space-y-2">
            {betHistory.slice(0, 5).map(bet => (
              <div key={bet.id} className="flex items-center justify-between bg-white/5 rounded-lg p-2">
                <div className="flex items-center gap-2">
                  {bet.direction === 'HIGHER' ? (
                    <TrendingUp className="w-4 h-4 text-blue-400" />
                  ) : (
                    <TrendingDown className="w-4 h-4 text-rose-400" />
                  )}
                  <span className="text-white text-xs font-bold">{bet.direction}</span>
                </div>
                <div className="text-right">
                  <span className="text-gray-400 text-xs">{bet.amount} ADA</span>
                  <span className={`ml-2 text-xs font-bold ${
                    bet.status === 'won' ? 'text-green-400' : 
                    bet.status === 'lost' ? 'text-rose-400' : 'text-gray-500'
                  }`}>
                    {bet.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};