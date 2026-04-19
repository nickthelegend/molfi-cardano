'use client';

import React, { useEffect, useState } from 'react';
import { useWallet, useWalletList } from '@meshsdk/react';
import { ChevronDown, LogOut, Wallet } from 'lucide-react';
import { useOverflowStore } from '@/lib/store';

export const WalletConnect: React.FC = () => {
  const { connected, connecting, wallet, connect, disconnect, name } = useWallet();
  const wallets = useWalletList();
  
  const [balance, setBalance] = useState<string>('0.00');
  const [address, setAddress] = useState<string>('');
  const [isOpen, setIsOpen] = useState(false);

  const { setAddress: setStoreAddress, setIsConnected, setNetwork, setWalletBalance } = useOverflowStore();

  useEffect(() => {
    async function loadWalletData() {
      if (connected && wallet) {
        try {
          const changeAddress = await wallet.getChangeAddress();
          setAddress(changeAddress);
          setStoreAddress(changeAddress);
          setIsConnected(true);
          setNetwork('CARDANO');

          const lovelace = await wallet.getLovelace();
          const adaBalance = Number(lovelace) / 1_000_000;
          setBalance(adaBalance.toFixed(2));
          setWalletBalance(adaBalance);
        } catch (error) {
          console.error('Error fetching wallet data:', error);
        }
      } else {
        setAddress('');
        setStoreAddress(null);
        setIsConnected(false);
        setNetwork(null);
        setWalletBalance(0);
      }
    }

    loadWalletData();
  }, [connected, wallet, setStoreAddress, setIsConnected, setNetwork, setWalletBalance]);

  const truncateAddress = (addr: string) => {
    if (!addr) return '';
    return `${addr.slice(0, 10)}...${addr.slice(-4)}`;
  };

  if (connected) {
    return (
      <div className="relative inline-block text-left">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 px-4 py-2 bg-[#1a1a1a] hover:bg-[#252525] border border-[#333] rounded-xl text-white transition-all shadow-sm"
        >
          <div className="w-6 h-6 rounded-full bg-purple-500/20 flex items-center justify-center border border-purple-500/50">
            <Wallet className="w-3.5 h-3.5 text-purple-400" />
          </div>
          <div className="hidden sm:flex flex-col items-start px-1">
            <span className="text-[10px] font-semibold text-purple-400 leading-none">{name}</span>
            <span className="text-[11px] text-gray-400 leading-none mt-0.5">{truncateAddress(address)}</span>
          </div>
          <div className="ml-2 font-mono text-sm font-bold tracking-tight">
            {balance} <span className="text-purple-400 text-xs">ADA</span>
          </div>
          <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {isOpen && (
          <div className="absolute right-0 mt-2 w-full min-w-[200px] bg-[#1a1a1a] border border-[#333] rounded-xl shadow-lg z-50 overflow-hidden">
            <button
              onClick={() => {
                disconnect();
                setIsOpen(false);
              }}
              className="w-full flex items-center gap-2 px-4 py-3 text-red-400 hover:bg-white/5 transition-colors text-sm font-medium"
            >
              <LogOut className="w-4 h-4" />
              Disconnect
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative inline-block text-left">
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={connecting}
        className="flex items-center gap-2 px-4 sm:px-6 py-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white rounded-xl font-bold uppercase tracking-widest text-[10px] sm:text-xs transition-colors shadow-lg shadow-purple-500/20 disabled:opacity-50"
      >
        <Wallet className="w-4 h-4" />
        {connecting ? 'Connecting...' : 'Connect Wallet'}
      </button>

      {isOpen && !connecting && (
        <div className="absolute right-0 mt-2 w-56 bg-[#1a1a1a] border border-[#333] rounded-xl shadow-lg z-50 p-2 flex flex-col gap-1">
          {wallets.length > 0 ? (
            wallets.map((w, index) => (
              <button
                key={index}
                onClick={() => {
                  connect(w.name);
                  setIsOpen(false);
                }}
                className="flex items-center gap-3 px-3 py-2 text-white hover:bg-white/10 rounded-lg transition-colors text-sm font-medium"
              >
                <img src={w.icon} className="w-6 h-6 rounded-sm bg-white/10 p-0.5" alt={`${w.name} icon`} />
                {w.name}
              </button>
            ))
          ) : (
            <div className="p-3 text-xs text-gray-400 text-center">
              No Cardano wallets detected.<br />
              Install <a href="https://eternl.io" target="_blank" rel="noopener noreferrer" className="text-purple-400 underline">Eternl</a> or <a href="https://namiwallet.io" target="_blank" rel="noopener noreferrer" className="text-purple-400 underline">Nami</a>.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
