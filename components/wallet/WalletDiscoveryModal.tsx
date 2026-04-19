'use client';

import React from 'react';
import { Modal } from '@/components/ui/Modal';
import { useOverflowStore } from '@/lib/store';

/**
 * Pruned WalletDiscoveryModal.
 * Removed Solana and ConnectKit/Wagmi dependencies.
 * Now simply guides user to the main EVM connection.
 */
interface WalletDiscoveryModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const WalletDiscoveryModal: React.FC<WalletDiscoveryModalProps> = ({ isOpen, onClose }) => {
    const setConnectModalOpen = useOverflowStore(state => state.setConnectModalOpen);

    const handleOpenMainConnect = () => {
        onClose();
        setTimeout(() => {
            setConnectModalOpen(true);
        }, 100);
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Connect Wallet"
        >
            <div className="relative space-y-4">
                <p className="text-[9px] text-white/30 font-bold uppercase tracking-[0.25em] mb-2 px-1">
                    Available Networks
                </p>

                <div className="grid grid-cols-1 gap-3">
                    <button
                        onClick={handleOpenMainConnect}
                        className="group relative w-full flex items-center gap-4 p-4 bg-gradient-to-r from-white/5 to-transparent border border-white/5 rounded-2xl hover:border-blue-500/30 transition-all duration-300 text-left overflow-hidden"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                        <div className="relative w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-blue-600/5 flex items-center justify-center border border-blue-500/20 group-hover:scale-110 transition-all duration-500">
                            <img src="/logos/bnb-bnb-logo.png" alt="BNB" className="w-7 h-7 object-contain" />
                        </div>

                        <div className="relative flex-1">
                            <div className="flex items-center gap-2">
                                <h3 className="text-white font-bold text-base tracking-tight">EVM Networks</h3>
                                <span className="text-[8px] bg-blue-500/10 text-blue-400 px-1.5 py-0.5 rounded border border-blue-500/20 font-bold uppercase">Mainnet/Testnet</span>
                            </div>
                            <p className="text-gray-500 text-[11px] mt-0.5 font-medium">BNB, Somnia, Push, 0G</p>
                        </div>
                    </button>
                </div>
            </div>
        </Modal>
    );
};
