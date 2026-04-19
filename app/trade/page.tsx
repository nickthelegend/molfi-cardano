'use client';

import React, { useState, useEffect } from 'react';
import { GameBoard } from '@/components/game';
import { BetHistory, MiniHistory } from '@/components/history';
import { WalletConnect, WalletInfo } from '@/components/wallet';
import { QuickTour } from '@/components/tour/QuickTour';
import { PriceTicker } from '@/components/ui/PriceTicker';
import { OracleBlitzGame } from '@/components/game/OracleBlitzGame';
import { useStore } from '@/lib/store';
import { connectCardanoWallet } from '@/lib/cardano/wallet';
import { useToast } from '@/lib/hooks/useToast';
import { Loader2, Zap, Wallet } from 'lucide-react';

export default function TradePage() {
  const isTourOpen = useStore((state) => state.isTourOpen);
  const setIsTourOpen = useStore((state) => state.setIsTourOpen);
  const toast = useToast();

  const [isOracleBlitzOpen, setIsOracleBlitzOpen] = useState(false);
  const [isConnectingWallet, setIsConnectingWallet] = useState(false);

  const {
    address,
    isConnected,
    network,
    setAddress,
    setIsConnected,
    setNetwork,
    setWalletBalance
  } = useStore();

  const handleConnectCardano = async () => {
    try {
      setIsConnectingWallet(true);
      const connection = await connectCardanoWallet();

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

  // Auto-connect on load if previously connected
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
      <div className="bg-gradient-to-r from-blue-900/30 via-purple-900/20 to-blue-900/30 border-b border-blue-500/20 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2">
                Oracle Blitz
                <span className="text-[9px] bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/30">PREPROD</span>
              </h1>
              <p className="text-[10px] text-gray-400">10 Minute ADA Price Prediction Market</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isConnected ? (
              <button
                onClick={() => setIsOracleBlitzOpen(true)}
                className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 rounded-xl text-sm font-bold text-white transition-all shadow-lg shadow-blue-500/20 flex items-center gap-2"
              >
                <Zap className="w-4 h-4" />
                Enter Market
              </button>
            ) : (
              <button
                onClick={handleConnectCardano}
                disabled={isConnectingWallet}
                className="px-6 py-2 bg-blue-600/50 hover:bg-blue-600 rounded-xl text-sm font-bold text-white transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {isConnectingWallet ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Wallet className="w-4 h-4" />
                )}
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

      {/* Oracle Blitz Modal */}
      <OracleBlitzGame 
        isOpen={isOracleBlitzOpen} 
        onClose={() => setIsOracleBlitzOpen(false)} 
      />

      {/* Tour Component */}
      <QuickTour isOpen={isTourOpen} onClose={() => setIsTourOpen(false)} />
    </div>
  );
}