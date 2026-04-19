'use client';

import React, { useState, useEffect } from 'react';
import { useStore } from '@/lib/store';
import { LiveChart } from './';
import { BalanceDisplay } from '@/components/balance';
import { startPriceFeed } from '@/lib/store/gameSlice';
import { getBNBConfig } from '@/lib/bnb/config';
import { ethers } from 'ethers';
import { useToast } from '@/lib/hooks/useToast';
import { motion, AnimatePresence } from 'framer-motion';
import { Key, ShieldCheck, Loader2, Wallet } from 'lucide-react';
import posthog from 'posthog-js';
import { useSomniaReactivity } from '@/lib/hooks/useSomniaReactivity';

/**
 * Pruned GameBoard component.
 * Legacy multi-chain support (Solana, Sui, Aptos, Initia, Stellar, etc.) removed to fix build.
 * Primarily supporting BNB, Somnia, and other EVM-compatible chains.
 */
export const GameBoard: React.FC = () => {
  const {
    address,
    isConnected,
    network,
    walletBalance,
    houseBalance,
    bets,
    gameMode,
    setGameMode,
    setTimeframeSeconds,
    selectedAsset,
    updatePrice,
    placeBetFromHouseBalance,
    isPlacingBet,
    isBlitzActive,
    blitzEndTime,
    nextBlitzTime,
    hasBlitzAccess,
    updateBlitzTimer,
    enableBlitzAccess,
    error,
    clearError,
    isLoading: isLoadingBalance,
    activeTab,
    setActiveTab,
    userTier,
    refreshWalletBalance,
    accessCode,
    fetchProfile,
    selectedCurrency,
    setSelectedCurrency
  } = useStore();

  // Real-time house balance updates for Somnia via Somnia Reactivity
  useSomniaReactivity();

  const [betAmount, setBetAmount] = useState<string>('0.1');
  const [selectedDuration, setSelectedDuration] = useState<number>(5);
  const [isPanelOpen, setIsPanelOpen] = useState(true);

  const [blitzCountdown, setBlitzCountdown] = useState<string>('');
  const [blitzTimeRemaining, setBlitzTimeRemaining] = useState<string>('');
  const [isActivatingBlitz, setIsActivatingBlitz] = useState(false);

  const toast = useToast();
  const [accessInput, setAccessInput] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [addressCopied, setAddressCopied] = useState(false);

  // Simplified currency mapping
  const currencySymbol = network === 'PUSH' ? 'PC' : network === 'SOMNIA' ? 'STT' : network === 'ZG' ? '0G' : 'BNB';
  const blitzEntryCurrencySymbol = currencySymbol;

  const BLITZ_FEES: Record<string, number> = {
    BNB:    0.1,
    PUSH:   0.01,
    SOMNIA: 0.01,
    ZG:     0.01,
  };
  const blitzEntryFee = (network ? BLITZ_FEES[network] : undefined) ?? 0.01;

  const isWalletConnected = !!address;
  const isUnauthorized = false; // Access codes disabled

  const handleEnterBlitz = async () => {
    if (!isWalletConnected || !address) {
      toast.error("Please connect your wallet first");
      return;
    }

    if (!isBlitzActive) {
      toast.error("Blitz Round is not currently active");
      return;
    }

    try {
      setIsActivatingBlitz(true);
      
      posthog.capture('blitz_entry_started', {
        network,
        entryFee: blitzEntryFee
      });

      if (typeof window !== 'undefined' && (window as any).ethereum) {
        const provider = new ethers.BrowserProvider((window as any).ethereum);
        const signer = await provider.getSigner();
        
        const feeWallet = process.env.NEXT_PUBLIC_PLATFORM_FEE_WALLET_EVM;
        if (!feeWallet) throw new Error('EVM fee collector wallet not configured');

        toast.info(`Confirming ${blitzEntryFee} ${currencySymbol} Blitz Entry...`);
        const txResponse = await signer.sendTransaction({
          to: feeWallet,
          value: ethers.parseEther(blitzEntryFee.toString()),
        });
        await txResponse.wait();
      } else {
        throw new Error('EVM wallet not detected');
      }

      toast.success("Payment successful! Blitz Mode enabled.");
      enableBlitzAccess();
      refreshWalletBalance();
      
      posthog.capture('blitz_entry_success', {
        network,
        entryFee: blitzEntryFee
      });
    } catch (err: any) {
      console.error("Blitz entry failed:", err.message || err);
      const errorMessage = err.message || "";
      
      posthog.capture('blitz_entry_failed', {
        network,
        error: errorMessage
      });
      
      if (errorMessage.includes('rejected') || errorMessage.includes('denied')) {
        toast.error("User rejected");
      } else {
        toast.error(errorMessage || "Failed to enter Blitz Round");
      }
    } finally {
      setIsActivatingBlitz(false);
    }
  };

  const handleValidateAccess = async () => {
    if (!accessInput || isValidating || !address) return;
    setIsValidating(true);
    setAccessError(null);

    try {
      const res = await fetch('/api/validate-access-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: accessInput.trim().toUpperCase(),
          walletAddress: address
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        await fetchProfile(address);
        toast.success("Access authorized!");
      } else {
        setAccessError(data.error || 'Invalid code');
      }
    } catch (err) {
      setAccessError('Neural connection failed');
    } finally {
      setIsValidating(false);
    }
  };

  useEffect(() => {
    const interval = setInterval(() => {
      updateBlitzTimer();
      const now = Date.now();
      if (isBlitzActive && blitzEndTime) {
        const remaining = Math.max(0, blitzEndTime - now);
        setBlitzTimeRemaining(`${Math.floor(remaining / 1000)}s`);
        setBlitzCountdown('');
      } else {
        const timeToNext = Math.max(0, nextBlitzTime - now);
        const mins = Math.floor(timeToNext / 60000);
        const secs = Math.floor((timeToNext % 60000) / 1000);
        setBlitzCountdown(`${mins}:${secs.toString().padStart(2, '0')}`);
        setBlitzTimeRemaining('');
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [isBlitzActive, blitzEndTime, nextBlitzTime, updateBlitzTimer]);

  useEffect(() => {
    if (address) {
      const simpleHash = address
        .split('')
        .reduce((acc, c) => ((acc << 5) - acc + c.charCodeAt(0)) | 0, 0);
      const anonymousId = `u_${Math.abs(simpleHash).toString(36)}_${address.slice(-6)}`;
      posthog.identify(anonymousId, {
        network,
        hasBlitzAccess,
        userTier,
        hasAccessCode: !!accessCode
      });
    }
  }, [address, network, hasBlitzAccess, userTier, accessCode]);

  useEffect(() => {
    if (gameMode === 'binomo') {
      setTimeframeSeconds(selectedDuration);
      return;
    }
    if (gameMode === 'draw') {
      setTimeframeSeconds(5);
      return;
    }
    setTimeframeSeconds(selectedDuration);
  }, [selectedDuration, setTimeframeSeconds, gameMode]);

  const getMultiplier = (duration: number) => {
    switch (duration) {
      case 5: return 1.75;
      case 10: return 1.80;
      case 15: return 1.85;
      case 30: return 1.90;
      case 60: return 1.95;
      default: return 1.90;
    }
  };

  const handleBynomoBet = async (direction: 'UP' | 'DOWN') => {
    if (!address || !isWalletConnected || gameMode !== 'binomo' || isUnauthorized) return;

    try {
      const multiplier = getMultiplier(selectedDuration);
      posthog.capture('bet_placed', {
        direction,
        multiplier,
        duration: selectedDuration,
        asset: selectedAsset,
        network,
        currency: currencySymbol
      });

      await placeBetFromHouseBalance(
        betAmount,
        `${direction}-${multiplier}-${selectedDuration}`,
        address,
        undefined,
      );
    } catch (err) {
      console.error("Failed to place bet:", err instanceof Error ? err.message : err);
      posthog.capture('bet_failed', {
        direction,
        error: err instanceof Error ? err.message : 'Unknown error',
        network
      });
    }
  };

  const activeWalletBalance = walletBalance;

  const formatAddress = (addr: string) => {
    if (!addr || addr.length <= 10) return addr || '---';
    return `${addr.slice(0, 5)}...${addr.slice(-4)}`;
  };

  const formatBalance = (bal: number) => {
    return isNaN(bal) ? '0.0000' : bal.toFixed(4);
  };

  return (
    <div className="relative w-full h-full flex overflow-hidden">
      <div className="absolute inset-0">
        <LiveChart
          betAmount={betAmount}
          setBetAmount={setBetAmount}
        />
      </div>

      <div className="absolute top-4 sm:top-6 right-3 sm:right-6 z-30 pointer-events-auto">
        <div className={`rounded-xl backdrop-blur-xl border shadow-lg overflow-hidden transition-all duration-500 ${isBlitzActive ? 'bg-gradient-to-br from-orange-500/20 via-red-500/20 to-yellow-500/20 border-orange-500/50 shadow-orange-500/30 animate-pulse' : 'bg-black/80 border-gray-700/50'}`}>
          <div className="px-3 py-2">
            {isBlitzActive ? (
              <div className="flex items-center gap-2">
                <span className="text-xl">🔥</span>
                <div>
                  <p className="text-orange-400 text-[9px] font-bold uppercase tracking-wider">BLITZ ACTIVE</p>
                  <p className="text-white text-sm font-bold font-mono">{blitzTimeRemaining} left</p>
                </div>
                {hasBlitzAccess && (
                  <div className="ml-2 px-1.5 py-0.5 bg-green-500/20 border border-green-500/50 rounded text-[8px] text-green-400 font-bold">2x</div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-lg opacity-50">⏰</span>
                <div>
                  <p className="text-gray-500 text-[9px] font-medium uppercase tracking-wider">Next Blitz</p>
                  <p className="text-gray-300 text-sm font-mono">{blitzCountdown}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {!isPanelOpen && (
        <div className="sm:hidden fixed bottom-24 left-4 z-40 animate-in slide-in-from-left duration-300">
          <div className="flex flex-col items-start gap-1">
            {bets.length > 0 && bets[0].won && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="ml-8 text-[11px] font-black text-blue-400 drop-shadow-[0_0_8px_rgba(59,130,246,0.5)] flex items-center gap-1"
              >
                <span>+{parseFloat(bets[0].payout).toFixed(2)} {currencySymbol}</span>
              </motion.div>
            )}
            <button
              onClick={() => setIsPanelOpen(true)}
              className="bg-black/80 backdrop-blur-xl border border-white/10 rounded-2xl p-2 px-4 flex items-center gap-3 shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all active:scale-95 border-blue-500/20"
            >
              <div className="w-9 h-9 rounded-xl bg-blue-500/20 flex items-center justify-center text-blue-400 shadow-inner">
                <Wallet className="w-5 h-5" />
              </div>
              <div className="flex flex-col items-start">
                <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] leading-none mb-1">House Balance</span>
                <span className="text-base font-black text-white leading-none font-mono">
                  {houseBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currencySymbol}
                </span>
              </div>
            </button>
          </div>
        </div>
      )}

      <div className="absolute top-2 bottom-6 left-4 right-4 sm:top-4 sm:bottom-12 sm:left-8 sm:right-auto z-[110] pointer-events-none flex min-h-0 flex-col justify-end">
        <div className={`max-h-full min-h-0 bg-gradient-to-br from-black/95 via-blue-950/30 to-black/95 backdrop-blur-xl border border-blue-500/20 rounded-2xl shadow-2xl overflow-hidden w-full sm:w-[300px] transition-all duration-300 ease-out pointer-events-auto flex flex-col ${isPanelOpen
          ? 'translate-y-0 opacity-100 scale-100'
          : 'translate-y-full opacity-0 scale-95 !pointer-events-none sm:translate-y-0 sm:opacity-100 sm:scale-100 sm:!pointer-events-auto'
          }`}>

          <button
            onClick={() => setIsPanelOpen(false)}
            className="sm:hidden absolute top-2 right-2 w-6 h-6 bg-white/10 rounded-full flex items-center justify-center text-gray-400 hover:text-white text-xs z-20"
          >
            ✕
          </button>

          <div className="flex shrink-0 gap-1 p-1 bg-black/60 border-b border-white/5">
            <button onClick={() => setGameMode('binomo')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-tighter transition-all duration-200 ${gameMode === 'binomo' ? 'bg-blue-600/20 text-blue-400 border border-blue-500/40' : 'text-gray-500 hover:text-gray-300'}`}>Classic</button>
            <button onClick={() => setGameMode('box')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-tighter transition-all duration-200 ${gameMode === 'box' ? 'bg-purple-600/20 text-purple-400 border border-purple-500/40' : 'text-gray-500 hover:text-gray-300'}`}>Box</button>
            <button onClick={() => setGameMode('draw')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-tighter transition-all duration-200 ${gameMode === 'draw' ? 'bg-purple-600/20 text-purple-400 border border-purple-500/40' : 'text-gray-500 hover:text-gray-300'}`}>Draw</button>
          </div>

          <div className="flex shrink-0 gap-1 p-2 bg-black/40">
            <button onClick={() => setActiveTab('bet')} className={`flex-1 flex items-center justify-center px-4 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 ${activeTab === 'bet' ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-500/30' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>Bet</button>
            <button onClick={() => setActiveTab('wallet')} className={`flex-1 flex items-center justify-center px-4 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 ${activeTab === 'wallet' ? 'bg-gradient-to-r from-purple-600 to-purple-500 text-white shadow-lg shadow-purple-500/30' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>Wallet</button>
            <button onClick={() => setActiveTab('blitz')} className={`flex-1 flex items-center justify-center px-4 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 ${activeTab === 'blitz' ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-lg shadow-orange-500/30' : 'text-orange-400/70 hover:text-orange-400 hover:bg-orange-400/5'}`}>Blitz</button>
          </div>

          <div className="relative flex flex-1 min-h-0 flex-col overflow-y-auto p-4">
            <div className={`flex min-h-0 flex-col transition-all duration-700 ${isUnauthorized ? 'blur-xl grayscale opacity-20 pointer-events-none select-none' : ''}`}>
              {activeTab === 'bet' ? (
                <div className="space-y-4">
                  <div>
                    <label className="text-gray-500 text-[10px] font-medium uppercase tracking-widest mb-2 block">Quick Amount</label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {[0.1, 0.5, 1, 5, 10].map(amt => (
                        <button key={amt} onClick={() => setBetAmount(amt.toString())} className={`py-2.5 rounded-lg font-bold text-sm transition-all duration-200 ${betAmount === amt.toString() ? 'bg-gradient-to-b from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/30 scale-105' : 'bg-white/5 text-gray-300 hover:bg-white/10 hover:scale-102'}`}>{amt}</button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-gray-500 text-[10px] font-medium uppercase tracking-widest mb-2 block">Expiration Time</label>
                    <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                      {[5, 10, 15, 30, 60].map(duration => (
                        <button key={duration} onClick={() => gameMode !== 'draw' && setSelectedDuration(duration)} disabled={gameMode === 'draw'} className={`py-3 sm:py-2.5 rounded-xl font-black text-[10px] sm:text-xs transition-all duration-300 border ${selectedDuration === duration ? 'bg-blue-600/20 border-blue-500/50 text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.3)] scale-105 z-10' : 'bg-black/40 border-white/5 text-gray-500 hover:text-gray-300 hover:border-white/10'} disabled:opacity-50`}>
                          <div className="flex flex-col items-center gap-0.5"><span className="tracking-tighter">{duration < 60 ? `${duration}s` : '1m'}</span>{gameMode === 'binomo' && <span className="text-[7px] sm:text-[8px] opacity-70 font-mono tracking-tighter">x{getMultiplier(duration)}</span>}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-gray-500 text-[10px] font-medium uppercase tracking-widest mb-2 block">Investment Amount</label>
                    <div className="flex items-center bg-black/40 rounded-xl p-1 border border-white/5">
                      <input type="number" value={betAmount} onChange={(e) => setBetAmount(e.target.value)} className="flex-1 bg-transparent px-2 py-2 text-white font-mono text-base focus:outline-none min-w-0" placeholder="0.00" />
                      <span className="px-2 py-1.5 bg-blue-500/20 rounded-lg text-blue-400 text-[10px] font-bold shrink-0">{currencySymbol}</span>
                    </div>
                  </div>

                  {gameMode === 'binomo' ? (
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <button onClick={() => handleBynomoBet('UP')} disabled={!isWalletConnected || isPlacingBet} className="group flex flex-col items-center justify-center gap-1 py-4 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 rounded-2xl transition-all active:scale-95 disabled:opacity-50">
                        <div className="text-blue-500 text-2xl font-bold group-hover:scale-110 transition-transform">▲</div>
                        <span className="text-blue-400 text-xs font-black tracking-tighter uppercase">Higher</span>
                      </button>
                      <button onClick={() => handleBynomoBet('DOWN')} disabled={!isWalletConnected || isPlacingBet} className="group flex flex-col items-center justify-center gap-1 py-4 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-2xl transition-all active:scale-95 disabled:opacity-50">
                        <div className="text-rose-500 text-2xl font-bold group-hover:scale-110 transition-transform">▼</div>
                        <span className="text-rose-400 text-xs font-black tracking-tighter uppercase">Lower</span>
                      </button>
                    </div>
                  ) : (
                    <div className="pt-2">
                      <div className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-4 text-center">
                        <p className="text-blue-300 text-xs font-bold uppercase tracking-widest mb-1">{gameMode === 'box' ? 'Box' : 'Draw'} Mode Active</p>
                        <p className="text-gray-400 text-[10px] leading-relaxed">{gameMode === 'box' ? 'Click any cell on the grid chart to place your bet.' : 'Draw a box on chart → then confirm to place your bet.'}</p>
                      </div>
                    </div>
                  )}

                  {error && (
                    <div className="mt-2 p-3 bg-red-500/10 border border-red-500/30 rounded-xl relative group">
                      <button onClick={clearError} className="absolute top-2 right-2 text-red-500/50 hover:text-red-500 p-1">✕</button>
                      <p className="text-red-400 text-[10px] font-bold uppercase tracking-wider">Error</p>
                      <p className="text-red-300 text-[11px] leading-tight mt-0.5">{error}</p>
                    </div>
                  )}
                </div>
              ) : activeTab === 'wallet' ? (
                <div className="space-y-4">
                  {isWalletConnected && address ? (
                    <>
                      <BalanceDisplay />
                      <div className="bg-black/30 rounded-xl p-3 border border-white/5">
                        <p className="text-gray-500 text-[10px] uppercase tracking-widest mb-1">Wallet Address</p>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-white font-mono text-sm truncate">{formatAddress(address)}</p>
                        </div>
                      </div>
                      <div className="bg-gradient-to-br from-blue-500/10 to-transparent rounded-xl p-4 border border-blue-500/20">
                        <p className="text-gray-400 text-[10px] uppercase tracking-widest mb-1">Wallet Balance</p>
                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl font-bold text-white">{isLoadingBalance ? 'Loading...' : formatBalance(activeWalletBalance)}</span>
                          <span className="text-blue-400 text-sm font-medium">{currencySymbol}</span>
                        </div>
                      </div>
                      <button onClick={() => useStore.getState().disconnect()} className="w-full py-2.5 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl text-xs font-semibold hover:bg-red-500/20 transition-all">Disconnect Wallet</button>
                    </>
                  ) : (
                    <div className="text-center py-4"><p className="text-gray-500 text-sm">No wallet connected</p></div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className={`rounded-xl p-4 relative border-2 transition-all ${isBlitzActive ? 'bg-orange-500/10 border-orange-500/40' : 'bg-black/40 border-gray-800/50'}`}>
                    <div className="flex items-center gap-4 mb-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl border ${isBlitzActive ? 'bg-orange-500/20 border-orange-500/50 animate-pulse' : 'bg-gray-900 border-gray-800'}`}>{isBlitzActive ? '🔥' : '⏰'}</div>
                      <div>
                        <p className={`text-[10px] uppercase font-black mb-1 ${isBlitzActive ? 'text-orange-400' : 'text-gray-500'}`}>{isBlitzActive ? 'Blitz Round Active' : 'Next Blitz Sequence'}</p>
                        <p className="text-2xl font-black font-mono tracking-tighter text-white">{isBlitzActive ? blitzTimeRemaining : blitzCountdown}</p>
                      </div>
                    </div>
                    <button onClick={handleEnterBlitz} disabled={!isWalletConnected || hasBlitzAccess || isActivatingBlitz} className={`w-full py-3.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${hasBlitzAccess ? 'bg-blue-500/20 border-2 border-blue-500/40 text-blue-400' : 'bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-lg shadow-orange-500/20 active:scale-95'}`}>
                      {isActivatingBlitz ? 'Processing...' : hasBlitzAccess ? 'System Enabled' : `Enter Blitz Round (${blitzEntryFee} ${blitzEntryCurrencySymbol})`}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="shrink-0 border-t border-white/5 bg-black/20 p-4">
            {!isWalletConnected ? (
              <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest text-center">Connect wallet to start trading</p>
            ) : (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 bg-[#00ff88] rounded-full shadow-[0_0_8px_#00ff88]" /><span className="text-[10px] text-white/40 font-black uppercase tracking-widest">Connected</span></div>
                <span className="text-[10px] text-white/20 font-mono">{formatAddress(address)}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
