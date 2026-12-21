/**
 * API Route: POST /api/reports/[id]/validate
 * Valider ou flagger un rapport de test
 */

import { getSupabaseServerClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

/**
 * POST - Valider ou flagger un rapport
 * Accès: Client (créateur), Admin
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  try {
    const supabase = await getSupabaseServerClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { action, reason } = body // action: 'validate' | 'flag'

    if (!action) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    if (!['validate', 'flag'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      )
    }

    // Récupérer le rapport
    const { data: report } = await supabase
      .from('test_reports')
      .select('campaign_id, validation_status, tester_id')
      .eq('id', id)
      .single()

    if (!report) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 })
    }

    // Vérifier que c'est le client ou un admin
    const { data: campaign } = await supabase
      .from('campaigns')
      .select('creator_id')
      .eq('id', report.campaign_id)
      .single()

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('user_id', user.id)
      .single()

    if (campaign?.creator_id !== user.id && profile?.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Si déjà validé, ne pas modifier
    if (report.validation_status !== 'pending') {
      return NextResponse.json(
        { error: 'Report already validated' },
        { status: 400 }
      )
    }

    // Mettre à jour le rapport
    const newStatus = action === 'validate' ? 'validated' : 'flagged'
    const updateData: any = {
      validation_status: newStatus,
      validated_at: new Date(),
      validated_by: profile?.role === 'admin' ? 'admin' : 'creator',
    }

    if (action === 'flag' && reason) {
      updateData.flag_reason = reason
    }

    const { data: updated, error } = await supabase
      .from('test_reports')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    // Si validé, créer une transaction de paiement
    if (action === 'validate') {
      // Récupérer la campagne pour le prix
      const { data: campaignData } = await supabase
        .from('campaigns')
        .select('perk_text')
        .eq('id', report.campaign_id)
        .single()

      if (campaignData?.perk_text) {
        // Parse perk_text to extract amount
        const match = campaignData.perk_text.match(/\d+/)
        if (match) {
          const amountCents = parseInt(match[0]) * 100

          // Get or create wallet for tester
          const { data: wallet } = await supabase
            .from('wallets')
            .select('id')
            .eq('user_id', report.tester_id)
            .single()

          // Create transaction
          await supabase.from('wallet_transactions').insert({
            user_id: report.tester_id,
            type: 'credit',
            amount_cents: amountCents,
            description: `Report validated for campaign ${report.campaign_id}`,
            metadata: {
              report_id: id,
              campaign_id: report.campaign_id,
            },
          })

          // Update wallet balance
          await supabase
            .from('wallets')
            .update({
              balance_cents: (wallet?.balance_cents || 0) + amountCents,
            })
            .eq('user_id', report.tester_id)
        }
      }
    }

    // TODO: Envoyer une notification au testeur

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Report validation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
