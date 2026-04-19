use aiken/crypto.{VerificationKeyHash}

// ============= Custom Types =============

// Direction of the bet
pub type BetDirection {
  Higher
  Lower
}

// Status of a bet
pub type BetStatus {
  Pending
  Confirmed
  Won
  Lost
  Settled
  Cancelled
}

// Game mode
pub type GameMode {
  OracleBlitz // 10-minute rounds with Charli3 oracle
}

// Round status
pub type RoundStatus {
  Waiting   // Waiting to start
  Active    // Round is active, accepting bets
  Settled   // Round ended and settled
}

// ============= Data Structures =============

// Main game datum stored on-chain
pub type GameDatum {
  GameDatum {
    // Owner of the bet (wallet address hash)
    owner: VerificationKeyHash,
    // Round identifier
    round_id: Int,
    // Amount in lovelace
    bet_amount: Int,
    // Direction of the bet
    bet_direction: BetDirection,
    // Entry price from oracle (multiplied for precision)
    entry_price: Int,
    // When the bet was placed (unix timestamp in milliseconds)
    timestamp: Int,
    // Optional: room identifier
    room_id: ByteArray,
  }
}

// Redeemer for spending from the script
pub type GameRedeemer {
  PlaceBet {
    // Round ID for the bet
    round_id: Int,
    // Direction
    direction: BetDirection,
  }
  Settle {
    // Exit price from oracle
    exit_price: Int,
    // Winning direction
    winner: BetDirection,
  }
  Cancel {
    // Reason for cancellation
    reason: ByteArray,
  }
}

// Room configuration (reference input)
pub type RoomConfig {
  RoomConfig {
    // Minimum bet amount in lovelace
    min_bet: Int,
    // Maximum bet amount in lovelace  
    max_bet: Int,
    // Round duration in milliseconds
    round_duration: Int,
    // Payout multiplier (e.g., 180 for 1.8x)
    payout_multiplier: Int,
  }
}

// ============= Helper Functions =============

// Convert BetDirection to/from Int for serialization
pub fn direction_to_int(direction: BetDirection) -> Int {
  when direction is {
    Higher -> 0
    Lower -> 1
  }
}

pub fn int_to_direction(n: Int) -> BetDirection {
  when n is {
    0 -> Higher
    _ -> Lower
  }
}

// Check if bet won
pub fn did_bet_win(entry_price: Int, exit_price: Int, direction: BetDirection) -> Bool {
  when direction is {
    Higher -> exit_price > entry_price
    Lower -> exit_price < entry_price
  }
}

// Calculate payout
pub fn calculate_payout(amount: Int, multiplier: Int) -> Int {
  (amount * multiplier) / 100
}

// Default room configuration
pub fn default_room_config() -> RoomConfig {
  RoomConfig {
    min_bet: 1_000_000,      // 1 ADA
    max_bet: 100_000_000,    // 100 ADA
    round_duration: 600_000, // 10 minutes
    payout_multiplier: 180,  // 1.8x
  }
}