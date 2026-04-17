# Charli3Option

> **The First Charli3-Powered Prediction Market on Cardano.**  
> Fast binary rounds · Charli3 Oracle pricing · Cardano Native · Transparent settlement

---

## Overview

**Charli3Option** is a high-speed binary options platform built natively for the Cardano ecosystem. By leveraging the **Charli3 Oracle network**, we provide millisecond-resolution price feeds for secure, transparent, and decentralized prediction markets.

### Key Features

- **Charli3 Powered**: Sub-second price feeds from the leading Cardano-native oracle.
- **Cardano Wallet Integration**: Seamless connectivity with **Lace**, **Eternl**, and other CIP-30 wallets.
- **Fast Settlements**: 5s / 10s / 30s prediction rounds with instant results.
- **Transparent & Verifiable**: Every target, price tick, and payout is verifiable against on-chain oracle data.

---

## Why Charli3?

In the world of fast-paced prediction markets, latency is the enemy of fairness. Traditional oracles are too slow for sub-60-second binary options. **Charli3** solves this for Cardano by delivering the high-frequency data required for professional-grade trading products.

---

## Game Modes

### 1. Box Mode
Select price-time "tiles" on the chart. If the price hits your target box at the right moment, you win. Multipliers scale with risk.

### 2. Draw Mode (The "Doodle" Bet)
Draw your own custom price band directly on the live chart. If the price stays within your drawn box for its duration, you win.

### 3. Classic High/Low
Predict whether the price will be higher or lower than the entry point after a set duration (5s - 1m).

---

## Tech Stack

| Component | Technology |
|-----------|------------|
| **Frontend** | Next.js 16 + React 19 + Tailwind v4 |
| **State** | Zustand 5 |
| **Oracle** | Charli3 (Cardano Native) |
| **Wallets** | Mesh SDK (Lace, Eternl, Vespr) |
| **Persistence** | Supabase (Audit Logs & Sessions) |

---

## Getting Started

### 1. Install Dependencies
```bash
yarn install
```

### 2. Configure Environment
```bash
cp .env.example .env
# Set NEXT_PUBLIC_NETWORK to 'preview' or 'mainnet'
```

### 3. Run Development Server
```bash
yarn dev
```

---

## Hackathon Submission

This project was developed for the **Cardano Charli3 Oracle Hackathon**. It demonstrates the power of high-frequency oracle data in creating new classes of DeFi products on Cardano.

---

## License
MIT
