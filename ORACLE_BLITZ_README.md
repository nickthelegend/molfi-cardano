# Oracle Blitz - Implementation Summary

## What Was Built

### 1. MongoDB Integration
- **Connection**: `lib/mongodb/client.ts` - Connects to your MongoDB Atlas cluster
- **Collections**: rooms, bets, users, settlements, jackpot
- **Operations**: Full CRUD for all game entities

### 2. Cardano Wallet (MeshJS)
- **Wallet**: `lib/cardano/wallet.ts` - Connect Nami/Lace/Flint/Exodus
- **Features**: Connect, disconnect, get balance, send ADA, sign data
- **Network**: Preprod (testnet) ready

### 3. Charli3 Oracle Integration
- **Client**: `lib/charli3/oracle-client.ts` - Fetch ADA/USD price
- **Uses**: Blockfrost + Koios provider
- **Features**: Price fetching, signature verification, freshness checks

### 4. Game Logic
- **Room Manager**: `lib/game/room-manager.ts` - 10-minute round management
- **Betting**: Place HIGHER/LOWER bets, automatic settlement
- **Jackpot**: 20% of pot accumulates, distributed to winners

### 5. Smart Contract (Aiken)
- **Location**: `smart-contracts/oracle-blitz/`
- **Validators**: PlaceBet, Settle, Cancel
- **Datum**: GameDatum with owner, round, bet amount, direction, entry price

### 6. UI Components
- **OracleBlitzPanel**: `components/game/OracleBlitzPanel.tsx` - Full betting UI
- **Trade Page**: Updated with Oracle Blitz header and connect button

### 7. State Management
- **Zustand Slice**: `lib/store/oracleBlitzSlice.ts` - Complete game state

---

## Setup Steps

### 1. Environment Variables

Create `.env.local` with:

```env
# Blockfrost (required)
NEXT_PUBLIC_BLOCKFROST_PROJECT_ID=your_project_id

# Get free project ID at: https://blockfrost.io/

# MongoDB (already configured)
MONGODB_URI=mongodb+srv://nickthelegend6969_db_user:zJGcZlvdlZm0dI51@cluster0.cp8qjmt.mongodb.net/?appName=Cluster0
MONGODB_DB=oracle_blitz
```

### 2. Get Blockfrost Project ID

1. Go to https://blockfrost.io/
2. Create free account
3. Create new project for Preprod
4. Copy Project ID to `.env.local`

### 3. Install Dependencies

```bash
cd Molfi
npm install
```

### 4. Run the App

```bash
npm run dev
```

Then open http://localhost:3000/trade

---

## How It Works

### 1. User Connects Wallet
- Clicks "Connect Wallet" 
- MeshJS popup for Nami/Lace/Flint
- Wallet address saved to store

### 2. User Places Bet
- Enters amount (1-100 ADA)
- Clicks HIGHER or LOWER
- Bet recorded in MongoDB
- Entry price captured from Charli3

### 3. Round Plays Out
- 10-minute timer runs
- All players see same countdown
- New bets can join during active round

### 4. Round Ends
- Trigger settlement (auto or manual)
- Fetch exit price from Charli3
- Compare entry vs exit
- Winners get 1.8x payout (80% of pot)
- Losers' funds → Jackpot (20%)

### 5. Jackpot Distribution
- When jackpot ≥ 10 ADA
- Distributed to all winners of that round

---

## File Structure Created

```
Molfi/
├── lib/
│   ├── mongodb/
│   │   ├── client.ts
│   │   ├── operations.ts
│   │   ├── types.ts
│   │   └── schemas/
│   │       ├── room.ts
│   │       ├── bet.ts
│   │       ├── user.ts
│   │       ├── settlement.ts
│   │       └── jackpot.ts
│   ├── cardano/
│   │   ├── wallet.ts
│   │   └── contract-client.ts
│   ├── charli3/
│   │   └── oracle-client.ts
│   ├── game/
│   │   └── room-manager.ts
│   └── store/
│       └── oracleBlitzSlice.ts
├── smart-contracts/
│   └── oracle-blitz/
│       ├── aiken.toml
│       ├── validators/
│       │   └── revalidator.ak
│       └── lib/
│           └── datum.ak
├── components/
│   └── game/
│       └── OracleBlitzPanel.tsx
├── app/
│   └── trade/
│       └── page.tsx (updated)
├── .env.example
└── package.json (updated)
```

---

## Next Steps (Optional)

### Deploy Smart Contract to Preprod
```bash
cd smart-contracts/oracle-blitz
aiken build
aiken deploy --network preprod
```

### Get Charli3 Oracle Address
Follow instructions at: https://github.com/Charli3-Official/datum-demo-v3

```bash
python network-feed/main.py preprod --configuration
```

### Update Contract Config
Add to `.env.local`:
```env
NEXT_PUBLIC_ORACLE_BLITZ_SCRIPT_ADDRESS=addr_test1...
NEXT_PUBLIC_ORACLE_BLITZ_VALIDATOR_HASH=abc123...
CHARLI3_ORACLE_ADDRESS=addr_test1...
```

---

## Troubleshooting

**Wallet not connecting?**
- Ensure you're on Preprod network in wallet
- Check Blockfrost project ID is correct

**Oracle price not loading?**
- Check Blockfrost connectivity
- Verify oracle address is set

**MongoDB errors?**
- Verify connection string
- Check network access in Atlas

---

## Notes

- This implementation uses **hybrid architecture**:
  - On-chain: Cardano wallet + ADA transfers
  - Off-chain: Charli3 price fetching + MongoDB game logic
  
- The smart contract files are ready but not deployed yet (MVP uses MongoDB for game state)

- All game logic runs server-side in MongoDB, wallet only for ADA transfers