'use client';

import React, { useState, useEffect } from 'react';
import { GameBoard } from '@/components/game';
import { BetHistory, MiniHistory } from '@/components/history';
import { WalletConnect, WalletInfo } from '@/components/wallet';
import { QuickTour } from '@/components/tour/QuickTour';
import { PriceTicker } from '@/components/ui/PriceTicker';
import { OracleBlitzPanel } from '@/components/game/OracleBlitzPanel';
import { useStore, useUserTier } from '@/lib/store';
import { connectCardanoWallet } from '@/lib/cardano/wallet';
import { useToast } from '@/lib/hooks/useToast';
import { Loader2 } from 'lucide-react';

export default function Home() {
  const isTourOpen = useStore((state) => state.isTourOpen);
  const setIsTourOpen = useStore((state) => state.setIsTourOpen);
  const toast = useToast();

  // Oracle Blitz state
  const [isOracleBlitzOpen, setIsOracleBlitzOpen] = useState(false);
  const [isConnectingWallet, setIsConnectingWallet] = useState(false);

  const {
    address,
    isConnected,
    network,
    setAddress,
    setIsConnected,
    setNetwork,
    setWalletBalance,
    fetchCurrentRoom,
    fetchOraclePrice,
    refreshJackpot,
    setOracleLoading
  } = useStore();

  // Initialize Oracle Blitz data when opened
  useEffect(() => {
    if (isOracleBlitzOpen) {
      fetchCurrentRoom();
      fetchOraclePrice();
      refreshJackpot();
    }
  }, [isOracleBlitzOpen]);

  // Connect Cardano wallet
  const handleConnectCardano = async () => {
    try {
      setIsConnectingWallet(true);
      const connection = await connectCardanoWallet();

      // Verify network is preprod
      if (connection.networkId !== 0 && connection.networkId !== 1) {
        throw new Error('Please switch to Preprod or Mainnet');
      }

      if (connection.networkId === 0) {
        setNetwork('CARDANO');
      }

      setAddress(connection.address);
      setWalletBalance(connection.balance);
      setIsConnected(true);

      toast.success(`Connected to ${connection.walletName}!`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to connect wallet');
    } finally {
      setIsConnectingWallet(false);
    }
  };

  // Auto-connect if previously connected
  useEffect(() => {
    const savedAddress = localStorage.getItem('oracle_blitz_address');
    if (savedAddress && !isConnected) {
      handleConnectCardano();
    }
  }, []);

  // Save address when connected
  useEffect(() => {
    if (address) {
      localStorage.setItem('oracle_blitz_address', address);
    }
  }, [address]);

  return (
    <div className="h-full w-full bg-[#02040A] overflow-hidden relative flex flex-col">
      {/* Oracle Blitz Header Banner */}
      <div className="bg-gradient-to-r from-blue-900/30 via-purple-900/20 to-blue-900/30 border-b border-blue-500/20 px-4 py-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <span className="text-blue-400 text-sm">⚡</span>
            </div>
            <div>
              <h1 className="text-sm font-black text-white uppercase tracking-wider">
                Oracle Blitz
              </h1>
              <p className="text-[9px] text-gray-400">10 Minute ADA Prediction</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isConnected ? (
              <button
                onClick={() => setIsOracleBlitzOpen(true)}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 rounded-lg text-xs font-bold text-white transition-all"
              >
                Enter Market
              </button>
            ) : (
              <button
                onClick={handleConnectCardano}
                disabled={isConnectingWallet}
                className="px-4 py-1.5 bg-blue-600/50 hover:bg-blue-600 rounded-lg text-xs font-bold text-white transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {isConnectingWallet && <Loader2 className="w-3 h-3 animate-spin" />}
                Connect Wallet
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Live price ticker strip */}
      <PriceTicker />

      {/* Game board fills remaining height */}
      <div className="flex-1 relative overflow-hidden min-h-0">
        <GameBoard />
        <MiniHistory />
      </div>

      {/* Oracle Blitz Panel (Slide-out) */}
      {isOracleBlitzOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1" onClick={() => setIsOracleBlitzOpen(false)} />
          <div className="w-full max-w-sm bg-black border-l border-white/10">
            <OracleBlitzPanel
              isOpen={isOracleBlitzOpen}
              onClose={() => setIsOracleBlitzOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Tour Component */}
      <QuickTour isOpen={isTourOpen} onClose={() => setIsTourOpen(false)} />
    </div>
  );
}
