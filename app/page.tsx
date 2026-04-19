'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import HowItWorksSteps from '@/components/landing/HowItWorksSteps';
import LogosMarqueeSection from '@/components/landing/LogosMarqueeSection';
import './waitlist/waitlist.css';

const faqs = [
    {
        question: "How does the House Balance work?",
        answer: "To ensure millisecond execution, MOLFI.FUN uses a hybrid house balance system. You deposit to the treasury for your selected chain, and it is then reflected in your game balance for instant off-chain betting."
    },
    {
        question: "What assets can I trade?",
        answer: "MOLFI.FUN supports a wide range of assets including major cryptos (BTC, ETH, SOL), precious metals (Gold, Silver), and top-tier stocks (AAPL, NVDA, TSLA) through decentralized price feeds."
    },
    {
        question: "What are Blitz Rounds?",
        answer: "Blitz Rounds are premium high-frequency trading sessions. They offer significantly higher multipliers (up to 10x) and ultra-fast 30-second round intervals for advanced traders."
    },
    {
        question: "How do I upgrade to VIP tier?",
        answer: "Tiers (Standard, Gold, VIP) are determined by your trading volume and early participation. VIPs enjoy exclusive technical indicators, reduced withdrawal fees, and priority treasury access."
    },
    {
        question: "Are my funds safe?",
        answer: "Yes. All deposits are held in a secure treasury wallet verified on-chain. Withdrawals are processed through the MOLFI.FUN protocol, ensuring you maintain ultimate control over your assets."
    }
];

export default function WaitlistPage() {
    const [activeFaq, setActiveFaq] = useState<number | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    return (
        <div ref={containerRef} className="landing-layout h-full overflow-y-auto overflow-x-hidden scroll-smooth selection:bg-blue-500/30">

            {/* Background Texture & Glows */}
            <div className="fixed inset-0 pointer-events-none z-0">
                <div className="absolute inset-0 bg-[#02040a]" />
                <div 
                    className="absolute inset-0 opacity-[0.03]" 
                    style={{ 
                        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
                    }} 
                />
                <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-600/10 rounded-full blur-[120px]" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-600/10 rounded-full blur-[120px]" />
                <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-blue-400/5 rounded-full blur-[100px]" />
            </div>

            {/* HERO SECTION */}
            <section id="hero-top" className="min-h-screen flex flex-col justify-center relative overflow-hidden px-6 lg:px-20 pt-20">
                
                {/* DECORATIVE BACKDROP LETTERS */}
                <div className="absolute inset-0 z-0 flex items-center justify-center pointer-events-none select-none overflow-hidden opacity-[0.03] lg:opacity-[0.07] mix-blend-plus-lighter">
                    <motion.div
                        initial="hidden"
                        animate="visible"
                        variants={{
                            hidden: { opacity: 0 },
                            visible: {
                                opacity: 1,
                                transition: { staggerChildren: 0.05 }
                            }
                        }}
                        className="flex gap-4 sm:gap-8 lg:gap-12"
                    >
                        {Array.from("MOLFI").map((letter, index) => (
                            <motion.span
                                key={index}
                                variants={{
                                    hidden: { opacity: 0, scale: 0.5, filter: "blur(20px)" },
                                    visible: { 
                                        opacity: 1, 
                                        scale: 1, 
                                        filter: "blur(0px)",
                                        transition: { type: "spring", damping: 30, stiffness: 50 }
                                    }
                                }}
                                className="text-[25vw] lg:text-[20rem] font-black leading-none text-white select-none"
                                style={{ fontFamily: 'var(--font-orbitron)' }}
                            >
                                {letter}
                            </motion.span>
                        ))}
                    </motion.div>
                </div>

                <div className="relative z-10 w-full max-w-5xl mx-auto flex flex-col items-center text-center gap-10 sm:gap-14">
                    {/* Top Kicker */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                        className="inline-flex items-center gap-3 px-4 py-2 rounded-full border border-blue-400/20 bg-blue-400/5 backdrop-blur-md"
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-300/80">
                            The Evolution of binary options
                        </span>
                    </motion.div>

                    {/* Main Headline */}
                    <div className="space-y-6 sm:space-y-8">
                        <motion.h1
                            initial={{ opacity: 0, y: 30, filter: "blur(10px)" }}
                            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                            transition={{ duration: 1, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                            className="text-4xl sm:text-6xl lg:text-8xl font-black tracking-tight text-white leading-[1.05]"
                            style={{ fontFamily: 'var(--font-orbitron)' }}
                        >
                            DE-FI PREDICTIONS, <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-blue-400 bg-[length:200%_auto] animate-gradient-x">
                                MOLFI POWERED.
                            </span>
                        </motion.h1>

                        <motion.p
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, delay: 0.5 }}
                            className="text-sm sm:text-lg text-white/40 font-medium max-w-2xl mx-auto leading-relaxed px-4"
                        >
                            The premier high-frequency binary options protocol on Cardano. Experience sub-second execution, multi-asset markets, and decentralized settlements.
                        </motion.p>
                    </div>

                    {/* Buttons */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.8, delay: 0.7 }}
                        className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6"
                    >
                        <Link
                            href="/trade"
                            className="w-full sm:w-auto px-12 py-4 bg-white text-black rounded-full font-black uppercase tracking-widest text-xs sm:text-sm hover:scale-105 transition-all shadow-[0_20px_50px_-15px_rgba(255,255,255,0.3)]"
                        >
                            Launch Application
                        </Link>
                        <button
                            onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
                            className="text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] text-white/40 hover:text-white transition-colors py-2"
                        >
                            Explore Protocol <span className="ml-1 opacity-50">↓</span>
                        </button>
                    </motion.div>
                </div>
            </section>

            {/* CHAINS + DEX LOGOS SECTION — Immediate proof below hero */}
            <section className="relative z-10 -mt-10 mb-20 lg:mb-32">
                <LogosMarqueeSection />
            </section>

            {/* HOW IT WORKS SECTION */}
            <section id="how-it-works" className="relative py-32 sm:py-48 border-y border-white/[0.05] bg-black/20">
                <div className="section-content relative z-10 max-w-[1400px] mx-auto px-4 sm:px-6">
                    <div className="text-center mb-20 sm:mb-28">
                        <div className="text-blue-500/60 font-mono text-[10px] mb-4 uppercase tracking-[0.35em] flex items-center justify-center gap-3">
                            <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
                            Technical Architecture
                        </div>
                        <h2 className="text-4xl sm:text-7xl font-black tracking-tighter text-white mb-6 uppercase" style={{ fontFamily: 'var(--font-orbitron)' }}>
                            Core Loop
                        </h2>
                        <p className="text-white/35 max-w-2xl mx-auto text-xs sm:text-sm font-bold uppercase tracking-widest leading-relaxed">
                            How Molfi achieves professional-grade speed with full on-chain verifiability.
                        </p>
                    </div>

                    <div className="relative z-10">
                        <HowItWorksSteps />
                    </div>
                </div>
            </section>

            {/* FAQ SECTION */}
            <section className="py-32 sm:py-48">
                <div className="section-content max-w-[1400px] mx-auto px-6">
                    <div className="faq-grid grid grid-cols-1 lg:grid-cols-[1fr_1.5fr] gap-20 lg:gap-32">
                        <div className="faq-title-area">
                            <div className="text-blue-500 font-black uppercase tracking-[0.4em] text-xs mb-8">FAQ</div>
                            <h2 className="text-5xl sm:text-6xl font-black tracking-tighter mb-8 leading-[0.9]">Common<br />Questions</h2>
                            <p className="text-white/30 text-lg font-medium max-w-sm">
                                Comprehensive answers to help you navigate the Molfi ecosystem.
                            </p>
                        </div>

                        <div className="faq-accordion-list space-y-6">
                            {faqs.map((faq, i) => (
                                <div
                                    key={i}
                                    className={`faq-item group border border-white/[0.05] rounded-3xl overflow-hidden transition-all ${activeFaq === i ? 'bg-white/[0.02] border-white/10' : 'hover:border-white/10'}`}
                                    onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                                >
                                    <div className="faq-question-wrap p-8 cursor-pointer flex justify-between items-center">
                                        <h4 className="faq-question text-xl font-bold text-white/80">{faq.question}</h4>
                                        <div className={`faq-icon text-2xl transition-transform duration-500 ${activeFaq === i ? 'rotate-180 text-blue-400' : 'text-white/10'}`}>
                                            {activeFaq === i ? '−' : '+'}
                                        </div>
                                    </div>
                                    {activeFaq === i && (
                                        <div className="faq-answer px-8 pb-8 animate-in fade-in slide-in-from-top-2 duration-500">
                                            <p className="faq-answer-text text-white/40 text-lg leading-relaxed">
                                                {faq.answer}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA SECTION */}
            <section className="py-32 sm:py-56">
                <div className="max-w-[1400px] mx-auto px-6">
                    <motion.div
                        initial={{ opacity: 0, y: 60 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: "-100px" }}
                        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
                        className="bg-gradient-to-tr from-white/5 to-blue-500/5 border border-white/10 rounded-[3rem] p-16 sm:p-28 text-center relative overflow-hidden group"
                    >
                        <div className="absolute inset-0 bg-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity blur-[100px]" />
                        <h2 className="text-3xl sm:text-6xl font-black tracking-tighter mb-12 max-w-3xl mx-auto leading-tight" style={{ fontFamily: 'var(--font-orbitron)' }}>
                            Join the next generation of Cardano traders
                        </h2>
                        <Link href="/trade" className="inline-flex items-center gap-4 px-14 py-5 bg-white text-black rounded-full font-black uppercase tracking-widest text-sm hover:scale-105 active:scale-95 transition-all shadow-2xl">
                            Start Trading
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                                <path d="m9 18 6-6-6-6" />
                            </svg>
                        </Link>
                    </motion.div>
                </div>
            </section>

            {/* FOOTER SECTION */}
            <footer className="py-16 px-10 border-t border-white/[0.05] bg-black/60 backdrop-blur-2xl">
                <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row justify-between items-center gap-10">
                    <div className="flex flex-col items-center md:items-start gap-4">
                        <div className="font-black tracking-tighter text-2xl" style={{ fontFamily: 'var(--font-orbitron)' }}>
                            MOLFI.FUN
                        </div>
                        <p className="text-[10px] font-bold text-white/10 uppercase tracking-widest">
                            Built for high-performance DeFi
                        </p>
                    </div>
                    
                    <div className="flex items-center gap-10 text-[10px] font-black uppercase tracking-[0.25em] text-white/20">
                        <a href="https://x.com/molfifun" className="hover:text-white transition-colors">X / Twitter</a>
                        <a href="#" className="hover:text-white transition-colors">Documentation</a>
                        <a href="#" className="hover:text-white transition-colors">GitHub</a>
                    </div>

                    <div className="text-[10px] font-bold text-white/10 uppercase tracking-widest">
                        © 2026 Molfi Protocol
                    </div>
                </div>
            </footer>
        </div>
    );
}
