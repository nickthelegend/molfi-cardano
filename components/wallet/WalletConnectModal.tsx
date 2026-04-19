'use client';

import React from 'react';
import { useOverflowStore } from '@/lib/store';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Wallet, ShieldCheck } from 'lucide-react';
import { ethers } from 'ethers';

/**
 * Pruned WalletConnectModal.
 * Removed all third-party SDKs (Solana, Sui, Aptos, Initia, ConnectKit, etc.).
 * Supports simple EVM connection via window.ethereum.
 */
export const WalletConnectModal: React.FC = () => {
    const isOpen = useOverflowStore(state => state.isConnectModalOpen);
    const setOpen = useOverflowStore(state => state.setConnectModalOpen);
    const setPreferredNetwork = useOverflowStore(state => state.setPreferredNetwork);
    const setAddress = useOverflowStore(state => state.setAddress);
    const setIsConnected = useOverflowStore(state => state.setIsConnected);
    const refreshWalletBalance = useOverflowStore(state => state.refreshWalletBalance);

    const handleConnectEVM = async (networkName: 'BNB' | 'SOMNIA' | 'PUSH' | 'ZG') => {
        try {
            if (typeof window !== 'undefined' && (window as any).ethereum) {
                const provider = new ethers.BrowserProvider((window as any).ethereum);
                const accounts = await provider.send("eth_requestAccounts", []);
                
                if (accounts.length > 0) {
                    const address = accounts[0];
                    setAddress(address);
                    setIsConnected(true);
                    setPreferredNetwork(networkName);
                    useOverflowStore.getState().setNetwork(networkName);
                    
                    refreshWalletBalance();
                    setOpen(false);
                }
            } else {
                alert("Please install an EVM wallet like MetaMask.");
            }
        } catch (error) {
            console.error("Connection error:", error);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setOpen(false)}
                        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                    />

                    {/* Modal */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="relative w-full max-w-md bg-[#0f0f0f] border border-white/10 rounded-3xl overflow-hidden shadow-2xl flex flex-col"
                    >
                        {/* Header */}
                        <div className="p-6 border-b border-white/5 flex items-center justify-between bg-gradient-to-r from-blue-500/10 to-transparent">
                            <div>
                                <h2 className="text-xl font-bold text-white tracking-tight">Connect Wallet</h2>
                                <p className="text-sm text-gray-400 mt-1">Select your preferred EVM network</p>
                            </div>
                            <button
                                onClick={() => setOpen(false)}
                                className="p-2 hover:bg-white/5 rounded-full transition-colors group"
                            >
                                <X className="w-5 h-5 text-gray-500 group-hover:text-white" />
                            </button>
                        </div>

                        {/* Options */}
                        <div className="p-6 space-y-3">
                            <button
                                onClick={() => handleConnectEVM('BNB')}
                                className="w-full flex items-center gap-4 p-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all group"
                            >
                                <img src="/logos/bnb-bnb-logo.png" alt="BNB" className="w-12 h-12 object-contain" />
                                <div className="flex-1 text-left">
                                    <span className="font-bold text-white">BNB Chain</span>
                                    <p className="text-xs text-gray-400">Mainnet</p>
                                </div>
                                <ShieldCheck className="w-5 h-5 text-gray-600 group-hover:text-yellow-500 transition-colors" />
                            </button>

                            <button
                                onClick={() => handleConnectEVM('SOMNIA')}
                                className="w-full flex items-center gap-4 p-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all group"
                            >
                                <img src="/logos/somnia.jpg" alt="Somnia" className="w-12 h-12 object-contain rounded-lg" />
                                <div className="flex-1 text-left">
                                    <span className="font-bold text-white">Somnia Testnet</span>
                                    <p className="text-xs text-gray-400">High Speed EVM</p>
                                </div>
                                <ShieldCheck className="w-5 h-5 text-gray-600 group-hover:text-purple-500 transition-colors" />
                            </button>

                            <button
                                onClick={() => handleConnectEVM('PUSH')}
                                className="w-full flex items-center gap-4 p-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all group"
                            >
                                <img src="/logos/push-logo.png" alt="Push" className="w-12 h-12 object-contain" />
                                <div className="flex-1 text-left">
                                    <span className="font-bold text-white">Push Chain</span>
                                    <p className="text-xs text-gray-400">L1 Devnet</p>
                                </div>
                                <ShieldCheck className="w-5 h-5 text-gray-600 group-hover:text-pink-500 transition-colors" />
                            </button>

                            <button
                                onClick={() => handleConnectEVM('ZG')}
                                className="w-full flex items-center gap-4 p-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all group"
                            >
                                <img src="/logos/0g.png" alt="0G" className="w-12 h-12 object-contain" />
                                <div className="flex-1 text-left">
                                    <span className="font-bold text-white">0G Mainnet</span>
                                    <p className="text-xs text-gray-400">Modular AI Chain</p>
                                </div>
                                <ShieldCheck className="w-5 h-5 text-gray-600 group-hover:text-emerald-500 transition-colors" />
                            </button>
                        </div>

                        {/* Footer */}
                        <div className="p-4 bg-white/5 text-center">
                            <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">BYNOMO PROTOCOL · LEAN BUILD</p>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};
