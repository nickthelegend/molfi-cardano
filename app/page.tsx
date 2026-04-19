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
            <section id="hero-top" className="min-h-screen flex flex-col justify-center relative overflow-hidden px-4 sm:px-6 lg:px-20">
                <div className="w-full max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-2 items-center gap-10 sm:gap-12 lg:gap-24 relative isolate">
                    {/* LEFT SIDE: Big brand (decorative) */}
                    <div className="relative z-0 flex flex-col justify-center select-none mix-blend-difference">
                        <motion.div
                            initial="hidden"
                            animate="visible"
                            variants={{
                                hidden: { opacity: 0 },
                                visible: {
                                    opacity: 1,
                                    transition: {
                                        staggerChildren: 0.1,
                                        delayChildren: 0.2
                                    }
                                }
                            }}
                            className="flex flex-wrap lg:flex-nowrap justify-center lg:justify-start"
                        >
                            {Array.from("MOLFI.FUN").map((letter, index) => (
                                <motion.h1
                                    key={index}
                                    variants={{
                                        hidden: { opacity: 0, x: -50, filter: "blur(20px)" },
                                        visible: {
                                            opacity: 1,
                                            x: 0,
                                            filter: "blur(0px)",
                                            transition: {
                                                type: "spring",
                                                damping: 25,
                                                stiffness: 120
                                            }
                                        }
                                    }}
                                    className="text-[14vw] sm:text-[10vw] lg:text-[8rem] font-black leading-[0.8] tracking-tighter text-white"
                                    style={{ fontFamily: 'var(--font-orbitron)' }}
                                >
                                    {letter}
                                </motion.h1>
                            ))}
                        </motion.div>
                    </div>

                    {/* RIGHT SIDE: Tagline & live CTA */}
                    <motion.div
                        initial={{ x: 100, opacity: 0, filter: "blur(10px)" }}
                        animate={{ x: 0, opacity: 1, filter: "blur(0px)" }}
                        transition={{ duration: 1.2, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="relative z-20 flex flex-col justify-center items-center lg:items-start lg:pl-4 -mt-8 lg:mt-0 gap-6 lg:gap-8 text-center lg:text-left"
                    >
                        <Link
                            href="/litepaper"
                            className="group inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-400/10 px-4 py-2 text-[10px] sm:text-xs font-black uppercase tracking-[0.18em] text-blue-100/80 shadow-[0_0_35px_-12px_rgba(37,99,235,0.4)] hover:bg-blue-400/20 transition-colors"
                        >
                            <span className="inline-block h-2 w-2 rounded-full bg-blue-300 animate-pulse" />
                            Molfi.fun Litepaper is now LIVE
                            <span className="group-hover:translate-x-0.5 transition-transform">↗</span>
                        </Link>

                        <motion.h2
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
                            className="text-2xl lg:text-5xl font-bold text-white tracking-tight leading-tight"
                        >
                            De-Fi Predictions, <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">Molfi Powered.</span>
                        </motion.h2>
                        <p className="text-sm lg:text-base text-white/45 font-medium max-w-md leading-relaxed mx-auto lg:mx-0">
                            The future of binary options on Cardano. Connect, predict, and settle with millisecond precision and decentralized security.
                        </p>
                        
                        <Link
                            href="/trade"
                            className="inline-flex items-center justify-center gap-2 px-10 py-4 bg-white text-black rounded-full font-black uppercase tracking-widest text-xs sm:text-sm hover:bg-gray-200 transition-all hover:scale-105 active:scale-95 shadow-[0_20px_50px_-15px_rgba(255,255,255,0.2)]"
                        >
                            Launch App
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M5 12h14M12 5l7 7-7 7" />
                            </svg>
                        </Link>
                    </motion.div>
                </div>
            </section>

            <section id="how-it-works" className="relative py-24 sm:py-32 lg:py-40 border-y border-white/[0.05]">
                <div className="section-content relative z-10 max-w-[1400px] mx-auto px-4 sm:px-6">
                    <div className="text-center mb-16 sm:mb-20 lg:mb-24">
                        <div className="text-blue-400/60 font-mono text-[10px] mb-4 uppercase tracking-[0.35em] flex items-center justify-center gap-3">
                            <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse shadow-[0_0_10px_rgba(96,165,250,0.5)]" />
                            Infrastructure
                        </div>
                        <h2 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tighter text-white mb-6 uppercase" style={{ fontFamily: 'var(--font-orbitron)' }}>
                            Core Flow
                        </h2>
                        <p className="text-white/35 max-w-2xl mx-auto text-xs sm:text-sm font-bold uppercase tracking-widest leading-relaxed">
                            A seamless hybrid architecture designed for speed and verifiability.
                        </p>
                    </div>

                    <div className="relative z-10">
                        <HowItWorksSteps />
                    </div>
                </div>
            </section>

            {/* CHAINS + DEX LOGOS SECTION */}
            <LogosMarqueeSection />

            {/* FAQ SECTION */}
            <section className="py-24 sm:py-32 bg-white/[0.02]">
                <div className="section-content max-w-[1400px] mx-auto px-6">
                    <div className="faq-grid grid grid-cols-1 lg:grid-cols-[1fr_1.5fr] gap-16 lg:gap-24">
                        <div className="faq-title-area">
                            <div className="text-blue-500 font-black uppercase tracking-[0.4em] text-xs mb-8">FAQ</div>
                            <h2 className="text-5xl sm:text-6xl font-black tracking-tighter mb-8 leading-[0.9]">Common<br />Questions</h2>
                            <p className="text-white/30 text-lg font-medium max-w-sm">
                                Find answers to common technical and operational questions.
                            </p>
                        </div>

                        <div className="faq-accordion-list space-y-4">
                            {faqs.map((faq, i) => (
                                <div
                                    key={i}
                                    className={`faq-item group border border-white/[0.05] rounded-2xl overflow-hidden transition-all ${activeFaq === i ? 'bg-white/[0.03] border-white/10' : 'hover:border-white/10'}`}
                                    onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                                >
                                    <div className="faq-question-wrap p-6 cursor-pointer flex justify-between items-center">
                                        <h4 className="faq-question text-lg font-bold text-white/80">{faq.question}</h4>
                                        <div className={`faq-icon text-2xl transition-transform duration-300 ${activeFaq === i ? 'rotate-45 text-blue-400' : 'text-white/20'}`}>+</div>
                                    </div>
                                    {activeFaq === i && (
                                        <div className="faq-answer px-6 pb-6 animate-in slide-in-from-top-2 duration-300">
                                            <p className="faq-answer-text text-white/40 leading-relaxed">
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
            <section className="py-24 sm:py-40">
                <div className="max-w-[1400px] mx-auto px-6">
                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="bg-gradient-to-br from-blue-600/20 to-purple-600/20 border border-white/10 rounded-[2rem] p-12 sm:p-20 text-center relative overflow-hidden group"
                    >
                        <div className="absolute inset-0 bg-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity blur-3xl" />
                        <h2 className="text-3xl sm:text-5xl font-black tracking-tight mb-10 max-w-2xl mx-auto leading-tight">Ready to trade with millisecond precision?</h2>
                        <Link href="/trade" className="inline-flex items-center gap-3 px-10 py-4 bg-white text-black rounded-full font-black uppercase tracking-widest text-sm hover:scale-105 active:scale-95 transition-all">
                            Start Trading
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                <path d="m9 18 6-6-6-6" />
                            </svg>
                        </Link>
                    </motion.div>
                </div>
            </section>

            {/* FOOTER SECTION */}
            <footer className="py-12 px-6 border-t border-white/[0.05] bg-black/40 backdrop-blur-md">
                <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row justify-between items-center gap-6">
                    <div className="font-black tracking-tighter text-xl" style={{ fontFamily: 'var(--font-orbitron)' }}>
                        MOLFI.FUN
                    </div>
                    
                    <div className="flex items-center gap-8 text-[10px] font-bold uppercase tracking-widest text-white/20">
                        <a href="https://x.com/molfifun" className="hover:text-white transition-colors">X / Twitter</a>
                        <a href="#" className="hover:text-white transition-colors">Docs</a>
                        <a href="#" className="hover:text-white transition-colors">GitHub</a>
                    </div>

                    <div className="text-[10px] font-medium text-white/10">
                        © 2026 Molfi Protocol. All rights reserved.
                    </div>
                </div>
            </footer>
        </div>
    );
}
