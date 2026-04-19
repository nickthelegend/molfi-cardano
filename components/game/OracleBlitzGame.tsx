'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useOverflowStore } from '@/lib/store';
import { connectCardanoWallet, formatAda } from '@/lib/cardano/wallet';
import { getCurrentAdaPrice } from '@/lib/charli3/oracle-client';
import { useToast } from '@/lib/hooks/useToast';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Wallet, 
  Clock, 
  Users, 
  TrendingUp, 
  TrendingDown, 
  Trophy, 
  Loader2,
  Zap,
  Target,
  DollarSign,
  RefreshCw
} from 'lucide-react';

interface OracleBlitzGameProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OracleBlitzGame: React.FC<OracleBlitzGameProps> = ({ isOpen, onClose }) => {
  const toast = useToast();
  
  // Store state
  const {
    address,
    isConnected,
    network,
    walletBalance,
    setAddress,
    setIsConnected,
    setNetwork,
    setWalletBalance,
    currentOraclePrice,
    setOraclePrice,
    isOracleLoading,
    setOracleLoading,
    oracleError,
    setOracleError
  } = useOverflowStore();

  // Local state
  const [betAmount, setBetAmount] = useState<string>('5');
  const [isConnecting, setIsConnecting] = useState(false);
  const [isPlacingBet, setIsPlacingBet] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(600000); // 10 minutes
  const [currentRoom, setCurrentRoom] = useState<any>(null);
  const [jackpot, setJackpot] = useState(0);
  const [recentBets, setRecentBets] = useState<any[]>([]);

  const quickAmounts = [1, 5, 10, 25, 50];

  // Fetch oracle price
  const fetchPrice = useCallback(async () => {
    setOracleLoading(true);
    try {
      const price = await getCurrentAdaPrice();
      setOraclePrice(price);
      setOracleError(null);
    } catch (error) {
      console.error('Error fetching price:', error);
      setOracleError('Failed to fetch price');
      // Set fallback price
      setOraclePrice(0.52 + Math.random() * 0.1);
    } finally {
      setOracleLoading(false);
    }
  }, [setOraclePrice, setOracleLoading, setOracleError]);

  // Fetch game data from API
  const fetchGameData = useCallback(async () => {
    try {
      const response = await fetch('/api/oracle-blitz?action=room');
      const result = await response.json();
      
      if (result.success && result.room) {
        setCurrentRoom(result.room);
        if (result.room.timeRemaining) {
          setTimeRemaining(result.room.timeRemaining);
        }
      }

      const jackpotResponse = await fetch('/api/oracle-blitz?action=jackpot');
      const jackpotResult = await jackpotResponse.json();
      
      if (jackpotResult.success) {
        setJackpot(jackpotResult.jackpot || 0);
      }
    } catch (error) {
      console.error('Error fetching game data:', error);
    }
  }, []);

  // Initialize on open
  useEffect(() => {
    if (isOpen) {
      fetchPrice();
      fetchGameData();
    }
  }, [isOpen, fetchPrice, fetchGameData]);

  // Timer countdown
  useEffect(() => {
    if (!isOpen) return;
    
    const interval = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 0) {
          // Round ended - fetch new room
          fetchGameData();
          return 600000; // Reset to 10 minutes
        }
        return prev - 1000;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen, fetchGameData]);

  // Auto-refresh price every 30 seconds
  useEffect(() => {
    if (!isOpen) return;
    
    const interval = setInterval(() => {
      fetchPrice();
    }, 30000);

    return () => clearInterval(interval);
  }, [isOpen, fetchPrice]);

  // Connect wallet
  const handleConnect = async () => {
    try {
      setIsConnecting(true);
      const connection = await connectCardanoWallet();

      if (connection.networkId === 0) {
        setNetwork('CARDANO');
      }

      setAddress(connection.address);
      setWalletBalance(connection.balance);
      setIsConnected(true);

      toast.success(`Connected to ${connection.walletName}!`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to connect');
    } finally {
      setIsConnecting(false);
    }
  };

  // Place bet
  const handlePlaceBet = async (direction: 'HIGHER' | 'LOWER') => {
    if (!isConnected || !address) {
      toast.error('Please connect wallet first');
      return;
    }

    const amount = parseFloat(betAmount);
    if (isNaN(amount) || amount < 1) {
      toast.error('Minimum bet is 1 ADA');
      return;
    }

    if (amount > 100) {
      toast.error('Maximum bet is 100 ADA');
      return;
    }

    setIsPlacingBet(true);
    try {
      const response = await fetch('/api/oracle-blitz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'placeBet',
          data: {
            walletAddress: address,
            direction,
            amount,
            entryPrice: currentOraclePrice || 0.52
          }
        })
      });

      const result = await response.json();

      if (result.success) {
        toast.success(`Bet placed! Direction: ${direction}`);
        // Add to recent bets
        setRecentBets(prev => [{
          id: Date.now(),
          direction,
          amount,
          entryPrice: currentOraclePrice,
          timestamp: Date.now(),
          status: 'pending'
        }, ...prev].slice(0, 10));
        fetchGameData();
      } else {
        toast.error(result.error || 'Failed to place bet');
      }
    } catch (error) {
      toast.error('Failed to place bet');
    } finally {
      setIsPlacingBet(false);
    }
  };

  const formatTime = (ms: number): string => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const isRoundActive = currentRoom?.isActive && timeRemaining > 0;
  const isRoundEnding = timeRemaining > 0 && timeRemaining <= 60000;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md bg-gradient-to-b from-gray-900 to-black border border-blue-500/30 rounded-2xl overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900/40 via-purple-900/30 to-blue-900/40 p-4 border-b border-blue-500/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center">
                <Zap className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <h2 className="text-lg font-black text-white uppercase tracking-wider flex items-center gap-2">
                  Oracle Blitz
                  <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full">PREPROD</span>
                </h2>
                <p className="text-[10px] text-gray-400">10 Minute ADA Prediction</p>
              </div>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-white p-2">
              ✕
            </button>
          </div>
        </div>

        {/* Connection Status */}
        {!isConnected && (
          <div className="p-4 bg-yellow-500/10 border-b border-yellow-500/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wallet className="w-4 h-4 text-yellow-400" />
                <span className="text-yellow-400 text-sm font-medium">Wallet Required</span>
              </div>
              <button
                onClick={handleConnect}
                disabled={isConnecting}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-bold text-white transition-all flex items-center gap-2"
              >
                {isConnecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wallet className="w-4 h-4" />}
                Connect Wallet
              </button>
            </div>
          </div>
        )}

        {/* Price Display */}
        <div className="p-4 border-b border-white/5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-1">ADA/USD Price</p>
              <div className="flex items-center gap-2">
                {isOracleLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin text-blue-400" />
                ) : (
                  <span className="text-3xl font-bold text-white font-mono">
                    ${currentOraclePrice?.toFixed(4) || '0.5200'}
                  </span>
                )}
                {currentRoom?.entryPrice && currentOraclePrice && (
                  <span className={`text-xs font-mono px-2 py-1 rounded ${
                    currentOraclePrice >= currentRoom.entryPrice 
                      ? 'bg-green-500/20 text-green-400' 
                      : 'bg-red-500/20 text-red-400'
                  }`}>
                    {currentOraclePrice >= currentRoom.entryPrice ? '▲' : '▼'}
                    {Math.abs(((currentOraclePrice - currentRoom.entryPrice) / currentRoom.entryPrice) * 100).toFixed(2)}%
                  </span>
                )}
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-1">Jackpot</p>
              <p className="text-2xl font-bold text-yellow-400 font-mono flex items-center gap-1">
                <Trophy className="w-4 h-4" />
                {jackpot.toFixed(2)}
                <span className="text-xs text-yellow-400/60">ADA</span>
              </p>
            </div>
          </div>
          {oracleError && (
            <p className="text-[10px] text-red-400 mt-2 flex items-center gap-1">
              <RefreshCw className="w-3 h-3" /> {oracleError}
            </p>
          )}
        </div>

        {/* Timer */}
        <div className={`p-4 text-center ${isRoundEnding ? 'bg-red-500/10' : 'bg-white/5'}`}>
          <div className="flex items-center justify-center gap-2 mb-2">
            <Clock className={`w-4 h-4 ${isRoundEnding ? 'text-red-400 animate-pulse' : 'text-gray-400'}`} />
            <span className="text-[10px] text-gray-400 uppercase tracking-widest">
              {isRoundActive ? 'Round ends in' : 'Next round in'}
            </span>
          </div>
          <p className={`text-4xl font-black font-mono ${isRoundEnding ? 'text-red-400 animate-pulse' : 'text-white'}`}>
            {formatTime(isRoundActive ? timeRemaining : 600000)}
          </p>
          {currentRoom && (
            <div className="flex items-center justify-center gap-4 mt-2 text-[10px] text-gray-500">
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3" /> {currentRoom.playerCount || 0} players
              </span>
              <span className="flex items-center gap-1">
                <DollarSign className="w-3 h-3" /> {(currentRoom.totalPot || 0).toFixed(2)} ADA pot
              </span>
            </div>
          )}
        </div>

        {/* Bet Controls */}
        {isConnected && isRoundActive && (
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
              <label className="text-[10px] text-gray-500 uppercase tracking-widest mb-2 block">Custom Amount (ADA)</label>
              <div className="flex items-center bg-black/40 rounded-xl p-1 border border-white/5">
                <input
                  type="number"
                  value={betAmount}
                  onChange={(e) => setBetAmount(e.target.value)}
                  className="flex-1 bg-transparent px-3 py-2 text-white font-mono text-base focus:outline-none"
                  placeholder="5.00"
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
                disabled={isPlacingBet || isOracleLoading || !currentOraclePrice}
                className="group flex flex-col items-center justify-center gap-1 py-4 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 rounded-2xl transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isPlacingBet ? (
                  <Loader2 className="w-6 h-6 animate-spin text-blue-400" />
                ) : (
                  <TrendingUp className="w-8 h-8 text-blue-500 group-hover:scale-110 transition-transform" />
                )}
                <span className="text-blue-400 text-sm font-black tracking-tighter uppercase">Higher</span>
                {currentRoom?.entryPrice && (
                  <span className="text-[9px] text-gray-500">
                    Entry: ${currentRoom.entryPrice.toFixed(4)}
                  </span>
                )}
              </button>
              <button
                onClick={() => handlePlaceBet('LOWER')}
                disabled={isPlacingBet || isOracleLoading || !currentOraclePrice}
                className="group flex flex-col items-center justify-center gap-1 py-4 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-2xl transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isPlacingBet ? (
                  <Loader2 className="w-6 h-6 animate-spin text-rose-400" />
                ) : (
                  <TrendingDown className="w-8 h-8 text-rose-500 group-hover:scale-110 transition-transform" />
                )}
                <span className="text-rose-400 text-sm font-black tracking-tighter uppercase">Lower</span>
                {currentRoom?.entryPrice && (
                  <span className="text-[9px] text-gray-500">
                    Entry: ${currentRoom.entryPrice.toFixed(4)}
                  </span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Not Connected / Not Active Message */}
        {!isConnected && (
          <div className="p-8 text-center">
            <Wallet className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400 text-sm">Connect your wallet to start trading</p>
            <p className="text-gray-500 text-xs mt-1">Supports Nami, Lace, Flint on Preprod</p>
          </div>
        )}

        {isConnected && !isRoundActive && (
          <div className="p-8 text-center">
            <Clock className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400 text-sm">Waiting for next round...</p>
            <p className="text-gray-500 text-xs mt-1">New round starts every 10 minutes</p>
          </div>
        )}

        {/* Recent Bets */}
        {recentBets.length > 0 && (
          <div className="p-4 border-t border-white/5">
            <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-2">Your Recent Bets</p>
            <div className="space-y-2">
              {recentBets.slice(0, 5).map(bet => (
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
                    <span className="ml-2 text-[10px] text-gray-500">{bet.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="p-3 bg-black/40 border-t border-white/5">
          <div className="flex items-center justify-between text-[10px] text-gray-500">
            <span>Network: Preprod</span>
            <span>Powered by Charli3 Oracle</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
};