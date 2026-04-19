import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { useOverflowStore } from '@/lib/store';

export const WalletInfo: React.FC = () => {
  const { network, address, isConnected, walletBalance, refreshWalletBalance, selectedCurrency } = useOverflowStore();

  // Polling for balance updates
  useEffect(() => {
    if (isConnected && address) {
      refreshWalletBalance();
      const interval = setInterval(() => {
        refreshWalletBalance();
      }, 10000); // Poll every 10s
      return () => clearInterval(interval);
    }
  }, [isConnected, address, network, selectedCurrency]);

  if (!isConnected || !address) {
    return null;
  }

  // Format address
  const formatAddress = (addr: string) => {
    if (addr.length <= 10) return addr;
    return `${addr.slice(0, 5)}...${addr.slice(-4)}`;
  };

  const [copied, setCopied] = useState(false);

  const handleCopyAddress = () => {
    if (address) {
      navigator.clipboard.writeText(address).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  const suiWalletSymbol = selectedCurrency === 'USDC' ? 'USDC' : 'SUI';

  const currencySymbol =
    network === 'PUSH' ? 'PC' :
      network === 'SOMNIA' ? 'STT' :
        network === 'ZG' ? '0G' :
          network === 'CARDANO' ? 'ADA' :
            'BNB';

  const networkName =
    network === 'PUSH' ? 'Push Chain' :
      network === 'SOMNIA' ? 'Somnia Testnet' :
        network === 'ZG' ? '0G Mainnet' :
          network === 'CARDANO' ? 'Cardano' :
            'BNB Chain';

  const networkLogo =
    network === 'SOMNIA' ? '/logos/somnia.jpg' :
      network === 'PUSH' ? '/logos/push-logo.png' :
        network === 'ZG' ? '/logos/zg-logo.png' :
          network === 'CARDANO' ? '/logos/cardano-ada-logo.png' :
            '/logos/bnb-bnb-logo.png';

  const balance = walletBalance.toFixed(4);
  const isLoading = false; // Store doesn't have isLoading for wallet balance yet, but fetch is fast

  return (
    <Card className="min-w-[200px] border border-white/10 !bg-black/40 backdrop-blur-md">
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center p-1 border border-white/10 shrink-0">
            <img
              src={networkLogo}
              alt={networkName}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-gray-400 text-[10px] uppercase tracking-wider font-mono">{networkName} Address</p>
            <div className="flex items-center gap-1.5">
              <p className="text-white font-mono text-[11px] leading-tight truncate">{formatAddress(address)}</p>
              <button
                onClick={handleCopyAddress}
                className="shrink-0 text-gray-500 hover:text-white transition-colors"
                title="Copy address"
              >
                {copied ? (
                  <svg className="w-3 h-3 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-white/5">
          <p className="text-gray-400 text-[10px] uppercase tracking-wider font-mono">{currencySymbol} Balance</p>
          <div className="flex items-center gap-2">
            <p className="text-[#00f5ff] font-bold text-lg font-mono drop-shadow-[0_0_8px_rgba(0,245,255,0.5)]">
              {isLoading ? 'Loading...' : `${balance}`}
            </p>
            <span className="text-[10px] text-gray-500 font-bold uppercase mt-1">{currencySymbol}</span>
          </div>
        </div>
      </div>
    </Card>
  );
};
