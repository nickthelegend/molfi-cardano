import { NextRequest, NextResponse } from 'next/server';
import { supabaseService as supabase } from '@/lib/supabase/serviceClient';
import { isValidAddress } from '@/lib/utils/address';
import { calculateFeeAmount, collectPlatformFeeFromTreasury, getFeePercentLabel } from '@/lib/fees/platformFee';
import { isWalletGloballyBanned } from '@/lib/bans/walletBan';
import { canonicalHouseUserAddress } from '@/lib/wallet/canonicalAddress';
import { assertBalanceApiAuthorized } from '@/lib/balance/balanceApiGuard';
import { verifyEvmDepositTx } from '@/lib/balance/verifyEvmDepositTx';

interface DepositRequest {
  userAddress: string;
  amount: number;
  txHash: string;
  currency: string;
  userTier?: 'free' | 'standard' | 'vip';
}

export async function POST(request: NextRequest) {
  try {
    const unauthorized = assertBalanceApiAuthorized(request);
    if (unauthorized) return unauthorized;

    const body: DepositRequest = await request.json();
    const { userAddress, amount, txHash, currency = 'BNB', userTier = 'free' } = body;

    if (!userAddress || amount === undefined || amount === null || !txHash) {
      return NextResponse.json(
        { error: 'Missing required fields: userAddress, amount, txHash' },
        { status: 400 }
      );
    }

    if (!Number.isFinite(Number(amount))) {
      return NextResponse.json(
        { error: 'Invalid deposit amount' },
        { status: 400 }
      );
    }

    if (!(await isValidAddress(userAddress))) {
      return NextResponse.json(
        { error: 'Invalid wallet address format' },
        { status: 400 }
      );
    }

    if (await isWalletGloballyBanned(userAddress)) {
      return NextResponse.json(
        { error: 'This wallet is banned from the platform.' },
        { status: 403 }
      );
    }

    if (amount <= 0) {
      return NextResponse.json(
        { error: 'Deposit amount must be greater than zero' },
        { status: 400 }
      );
    }

    const normalizedCurrency = currency.toUpperCase();
    const supportedCurrencies = new Set(['BNB', 'PUSH', 'PC', 'SOMNIA', 'STT', '0G']);
    
    if (!supportedCurrencies.has(normalizedCurrency)) {
      return NextResponse.json(
        { error: `Unsupported deposit currency: ${normalizedCurrency}` },
        { status: 400 }
      );
    }

    const { data: existingTxByHash } = await supabase
      .from('balance_audit_log')
      .select('id, transaction_hash')
      .eq('operation_type', 'deposit')
      .or(`transaction_hash.eq.${txHash},transaction_hash.like.${txHash}|feeTx:%`)
      .limit(1);
    if (existingTxByHash && existingTxByHash.length > 0) {
      return NextResponse.json(
        { error: 'This transaction has already been credited' },
        { status: 409 }
      );
    }

    const depositUserKey = canonicalHouseUserAddress(userAddress);
    let resolvedTier: 'free' | 'standard' | 'vip' = 'free';
    try {
      const { data: tierRow } = await supabase
        .from('user_balances')
        .select('tier')
        .eq('user_address', depositUserKey)
        .limit(1)
        .single();
      if (tierRow?.tier && ['free', 'standard', 'vip'].includes(tierRow.tier)) {
        resolvedTier = tierRow.tier as 'free' | 'standard' | 'vip';
      }
    } catch {
      // New user
    }

    const feeAmount = calculateFeeAmount(amount, resolvedTier);
    const netDepositAmount = amount - feeAmount;
    const feePercentLabel = getFeePercentLabel(resolvedTier);

    if (netDepositAmount <= 0) {
      return NextResponse.json(
        { error: `Deposit amount after ${feePercentLabel} fee must be greater than zero` },
        { status: 400 }
      );
    }

    const isValidTx = await verifyEvmDepositTx(txHash, userAddress, amount, normalizedCurrency);
    if (!isValidTx) {
      return NextResponse.json(
        { error: 'Deposit transaction could not be verified on-chain' },
        { status: 400 }
      );
    }

    let feeTxHash: string | null = null;
    try {
      feeTxHash = await collectPlatformFeeFromTreasury(normalizedCurrency, feeAmount);
    } catch (feeErr) {
      console.error('[deposit] Fee collection failed (non-blocking):', feeErr);
    }
    const combinedTxHash = feeTxHash ? `${txHash}|feeTx:${feeTxHash}` : txHash;

    const userKey = canonicalHouseUserAddress(userAddress);

    const { data, error } = await supabase.rpc('update_balance_for_deposit', {
      p_user_address: userKey,
      p_deposit_amount: netDepositAmount,
      p_currency: normalizedCurrency,
      p_transaction_hash: combinedTxHash,
    });

    if (error) {
      console.error('Database error in deposit:', error);
      return NextResponse.json(
        { error: 'Service temporarily unavailable. Please try again.' },
        { status: 503 }
      );
    }

    const result = data as { success: boolean; error: string | null; new_balance: number };

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Deposit failed' },
        { status: 400 }
      );
    }

    if (feeAmount > 0) {
      supabase.from('balance_audit_log').insert({
        user_address: userKey,
        currency: normalizedCurrency,
        operation_type: 'platform_fee',
        amount: feeAmount,
        transaction_hash: `fee:deposit:${combinedTxHash}`,
      }).then(({ error: feeErr }: any) => {
        if (feeErr) console.warn('[deposit] fee log failed:', feeErr.message);
      });
    }

    return NextResponse.json({
      success: true,
      newBalance: parseFloat(result.new_balance.toString()),
    });
  } catch (error) {
    console.error('Unexpected error in POST /api/balance/deposit:', error);
    return NextResponse.json(
      { error: 'An error occurred processing your request' },
      { status: 500 }
    );
  }
}
