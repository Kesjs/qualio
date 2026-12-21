/**
 * API Route: GET/POST /api/wallets/payouts
 * Gérer les demandes de retrait (payouts)
 */

import { getSupabaseServerClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

/**
 * GET - Récupérer les payouts de l'utilisateur
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: payouts, error } = await supabase
      .from('payouts')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ payouts })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST - Créer une demande de retrait
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { amount_cents, payout_method, bank_details, paypal_email } = body

    // Validation
    if (!amount_cents || amount_cents < 1000) {
      return NextResponse.json(
        { error: 'Minimum payout is €10' },
        { status: 400 }
      )
    }

    if (!payout_method) {
      return NextResponse.json(
        { error: 'Payout method is required' },
        { status: 400 }
      )
    }

    // Validate payout method
    const validMethods = ['bank_transfer', 'paypal', 'wise']
    if (!validMethods.includes(payout_method)) {
      return NextResponse.json(
        { error: 'Invalid payout method' },
        { status: 400 }
      )
    }

    // Validate method-specific requirements
    if (payout_method === 'bank_transfer' && !bank_details?.iban) {
      return NextResponse.json(
        { error: 'IBAN is required for bank transfers' },
        { status: 400 }
      )
    }

    if (payout_method === 'paypal' && !paypal_email) {
      return NextResponse.json(
        { error: 'PayPal email is required' },
        { status: 400 }
      )
    }

    // Get user's wallet
    const { data: wallet } = await supabase
      .from('wallets')
      .select('balance_cents')
      .eq('user_id', user.id)
      .single()

    if (!wallet || wallet.balance_cents < amount_cents) {
      return NextResponse.json(
        { error: 'Insufficient balance' },
        { status: 400 }
      )
    }

    // Check for duplicate recent payouts (prevent double submission)
    const { data: recentPayouts } = await supabase
      .from('payouts')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'pending')
      .gt('created_at', new Date(Date.now() - 60000).toISOString())

    if (recentPayouts && recentPayouts.length > 0) {
      return NextResponse.json(
        { error: 'You already have a pending payout request' },
        { status: 429 }
      )
    }

    // Create payout record
    const { data: payout, error: payoutError } = await supabase
      .from('payouts')
      .insert({
        user_id: user.id,
        amount_cents,
        payout_method,
        status: 'pending',
        bank_details: payout_method === 'bank_transfer' ? bank_details : null,
        paypal_email: payout_method === 'paypal' ? paypal_email : null,
      })
      .select()
      .single()

    if (payoutError) {
      return NextResponse.json({ error: payoutError.message }, { status: 400 })
    }

    // Update wallet balance (deduct from available, add to pending)
    const { error: walletError } = await supabase
      .from('wallets')
      .update({
        balance_cents: wallet.balance_cents - amount_cents,
        pending_cents: (wallet.pending_cents || 0) + amount_cents,
      })
      .eq('user_id', user.id)

    if (walletError) {
      // Rollback payout if wallet update fails
      await supabase.from('payouts').delete().eq('id', payout.id)
      return NextResponse.json(
        { error: 'Failed to process payout' },
        { status: 400 }
      )
    }

    // Create transaction record
    await supabase.from('wallet_transactions').insert({
      user_id: user.id,
      type: 'debit',
      amount_cents,
      description: `Payout via ${payout_method}`,
      metadata: {
        payout_id: payout.id,
        method: payout_method,
      },
    })

    // TODO: Send confirmation email to user
    // TODO: Queue payout processing job

    return NextResponse.json(payout, { status: 201 })
  } catch (error) {
    console.error('Payout error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
