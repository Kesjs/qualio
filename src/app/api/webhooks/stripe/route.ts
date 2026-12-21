/**
 * API Route: POST /api/webhooks/stripe
 * Stripe webhook handler for payment events
 */

import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-11-20',
})

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
)

/**
 * POST - Handle Stripe webhook events
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.text()
    const sig = request.headers.get('stripe-signature')

    if (!sig) {
      return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
    }

    // Verify webhook signature
    let event: Stripe.Event
    try {
      event = stripe.webhooks.constructEvent(
        body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET || ''
      )
    } catch (err: any) {
      console.error('Webhook signature verification failed:', err.message)
      return NextResponse.json(
        { error: `Webhook Error: ${err.message}` },
        { status: 400 }
      )
    }

    // Handle different event types
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutSessionCompleted(event.data.object as Stripe.Checkout.Session)
        break

      case 'charge.failed':
        await handleChargeFailed(event.data.object as Stripe.Charge)
        break

      case 'charge.refunded':
        await handleChargeRefunded(event.data.object as Stripe.Charge)
        break

      default:
        console.log(`Unhandled event type: ${event.type}`)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Webhook error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * Handle successful checkout
 */
async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  try {
    const { campaign_id, user_id } = session.metadata || {}
    if (!campaign_id || !user_id) {
      console.error('Missing metadata in checkout session')
      return
    }

    const amountCents = session.amount_total || 0

    // Create payment record
    await supabaseAdmin.from('payments').insert({
      user_id,
      campaign_id,
      amount_cents: amountCents,
      stripe_charge_id: session.payment_intent,
      status: 'completed',
      metadata: {
        session_id: session.id,
      },
    })

    // Update campaign budget
    const { data: campaign } = await supabaseAdmin
      .from('campaigns')
      .select('budget_total')
      .eq('id', campaign_id)
      .single()

    if (campaign) {
      await supabaseAdmin
        .from('campaigns')
        .update({
          budget_total: (campaign.budget_total || 0) + amountCents,
        })
        .eq('id', campaign_id)
    }

    // Log transaction
    await supabaseAdmin.from('wallet_transactions').insert({
      user_id,
      type: 'debit',
      amount_cents: amountCents,
      description: `Campaign budget funding (Stripe)`,
      metadata: {
        campaign_id,
        payment_intent: session.payment_intent,
      },
    })

    console.log(`Payment completed: ${amountCents} cents for campaign ${campaign_id}`)
  } catch (error) {
    console.error('Error processing checkout completion:', error)
  }
}

/**
 * Handle charge failure
 */
async function handleChargeFailed(charge: Stripe.Charge) {
  try {
    const metadata = charge.metadata as Record<string, string> | undefined
    const userId = metadata?.user_id
    const campaignId = metadata?.campaign_id

    if (!userId || !campaignId) {
      console.error('Missing metadata in charge')
      return
    }

    // Create failed payment record
    await supabaseAdmin.from('payments').insert({
      user_id: userId,
      campaign_id: campaignId,
      amount_cents: charge.amount,
      stripe_charge_id: charge.id,
      status: 'failed',
      failure_reason: charge.failure_message,
      metadata: {
        failure_code: charge.failure_code,
      },
    })

    // TODO: Send failure notification to user

    console.log(`Charge failed: ${charge.id}`)
  } catch (error) {
    console.error('Error processing charge failure:', error)
  }
}

/**
 * Handle charge refund
 */
async function handleChargeRefunded(charge: Stripe.Charge) {
  try {
    const metadata = charge.metadata as Record<string, string> | undefined
    const userId = metadata?.user_id
    const campaignId = metadata?.campaign_id

    if (!userId || !campaignId) {
      console.error('Missing metadata in charge')
      return
    }

    // Update payment record
    const { data: payment } = await supabaseAdmin
      .from('payments')
      .select('id, amount_cents')
      .eq('stripe_charge_id', charge.id)
      .single()

    if (payment) {
      await supabaseAdmin
        .from('payments')
        .update({
          status: 'refunded',
        })
        .eq('id', payment.id)

      // Create refund transaction
      await supabaseAdmin.from('wallet_transactions').insert({
        user_id: userId,
        type: 'credit',
        amount_cents: payment.amount_cents,
        description: `Payment refund (Stripe)`,
        metadata: {
          campaign_id: campaignId,
          charge_id: charge.id,
        },
      })
    }

    console.log(`Charge refunded: ${charge.id}`)
  } catch (error) {
    console.error('Error processing charge refund:', error)
  }
}
