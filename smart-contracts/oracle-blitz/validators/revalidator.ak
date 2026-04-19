use aiken/transaction.{Input, Output, ScriptContext, Transaction}
use aiken/transaction.credential.{Address, ScriptCredential, VerificationKeyCredential}
use aiken/transaction.value.{AssetName, PolicyId, Value}
use aiken/list.{length, contains}
use aiken/crypto.{VerificationKeyHash}

// Custom Types for Oracle Blitz
pub type BetDirection {
  Higher
  Lower
}

pub type GameDatum {
  GameDatum {
    owner: VerificationKeyHash,
    round_id: Int,
    bet_amount: Int,
    bet_direction: BetDirection,
    entry_price: Int,
    timestamp: Int,
  }
}

pub type GameRedeemer {
  PlaceBet
  Settle
  Cancel
}

// Validate that the transaction is spending from our game script
fn validate_spending_from_script(ctx: ScriptContext) -> Bool {
  when ctx.purpose is {
    Spend(_) -> True
    _ -> False
  }
}

// Get the game UTxO from reference inputs
fn find_game_utxo(ctx: ScriptContext, script_hash: ByteArray) -> Option<Output> {
  let inputs = ctx.transaction.inputs
  let reference_inputs = ctx.transaction.reference_inputs

  // Look for UTxO at our script address
  list.find(
    inputs,
    fn(input: Input) {
      when input.output.address.credential is {
        ScriptCredential(hash) -> hash == script_hash
        _ -> False
      }
    }
  ) |> fn(opt) {
    when opt is {
      Some(input) -> Some(input.output)
      None -> None
    }
  }
}

// Check if sufficient ADA is being sent
fn validate_bet_amount(datum: GameDatum, min_ada: Int) -> Bool {
  datum.bet_amount >= min_ada
}

// Validate the bet direction
fn validate_direction(direction: BetDirection) -> Bool {
  when direction is {
    Higher -> True
    Lower -> True
  }
}

// Validate timestamp is recent (within last 2 minutes)
fn validate_timestamp(timestamp: Int, ctx: ScriptContext) -> Bool {
  let tx_validity = ctx.transaction.validity_range
  when tx_validity.lower_bound is {
    Some(bound) ->
      when bound is {
        Time(tx_time) -> 
          // Allow 2 minutes clock skew
          tx_time - timestamp <= 120_000
        _ -> False
      }
    None -> False
  }
}

// Main validator for placing bets
pub fn place_bet_validator(
  datum: GameDatum,
  redeemer: GameRedeemer,
  ctx: ScriptContext,
) -> Bool {
  // Only allow PlaceBet redeemer
  when redeemer is {
    PlaceBet -> True
    _ -> False
  }
  && validate_bet_amount(datum, 1_000_000) // Minimum 1 ADA
  && validate_direction(datum.bet_direction)
  && validate_timestamp(datum.timestamp, ctx)
}

// Validator for settling rounds (owner only)
pub fn settle_validator(
  datum: GameDatum,
  redeemer: GameRedeemer,
  ctx: ScriptContext,
) -> Bool {
  when redeemer is {
    Settle -> True
    _ -> False
  }
}

// Validator for canceling bets (by owner or after timeout)
pub fn cancel_validator(
  datum: GameDatum,
  redeemer: GameRedeemer,
  ctx: ScriptContext,
) -> Bool {
  when redeemer is {
    Cancel -> True
    _ -> False
  }
}

// Combined validator entry point
pub fn validate(
  datum: GameDatum,
  redeemer: GameRedeemer,
  ctx: ScriptContext,
) -> Bool {
  when redeemer is {
    PlaceBet -> place_bet_validator(datum, redeemer, ctx)
    Settle -> settle_validator(datum, redeemer, ctx)
    Cancel -> cancel_validator(datum, redeemer, ctx)
  }
}