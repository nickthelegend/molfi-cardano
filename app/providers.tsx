'use client';

import React, { useEffect, useState } from 'react';
import { useOverflowStore } from '@/lib/store';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WalletProvider } from '@/components/WalletProvider';

// Custom Components
import { ReferralSync } from './ReferralSync';

export function Providers({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [queryClient] = useState(() => new QueryClient());

  useEffect(() => {
    let cancelled = false;

    const initializeApp = async () => {
      try {
        const { loadTargetCells } = useOverflowStore.getState();
        await loadTargetCells().catch(console.error);

        if (cancelled) return;
        setIsReady(true);
      } catch (error) {
        console.error('Error initializing app:', error);
        if (!cancelled) setIsReady(true);
      }
    };

    void initializeApp();

    return () => {
      cancelled = true;
    };
  }, []);

  if (!isReady) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <WalletProvider>
        <ReferralSync />
        {children}
        <ToastProvider />
      </WalletProvider>
    </QueryClientProvider>
  );
}
