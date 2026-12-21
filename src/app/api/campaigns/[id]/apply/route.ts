/**
 * API Route: POST /api/campaigns/[id]/apply
 * Testeur candidature pour une campagne
 */

import { getSupabaseServerClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await getSupabaseServerClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    // Vérifier que c'est un testeur
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('user_id', user.id)
      .single()

    if (profile?.role !== 'tester') {
      return NextResponse.json({ error: 'Only testers can apply' }, { status: 403 })
    }

    // Vérifier que la campagne existe et est active
    const { data: campaign } = await supabase
      .from('campaigns')
      .select('*')
      .eq('id', id)
      .single()

    if (!campaign || campaign.status !== 'live') {
      return NextResponse.json({ error: 'Campaign not available' }, { status: 404 })
    }

    // Vérifier qu'il n'a pas déjà candidaté
    const { data: existing } = await supabase
      .from('test_assignments')
      .select('id')
      .eq('campaign_id', id)
      .eq('tester_id', user.id)
      .single()

    if (existing) {
      return NextResponse.json({ error: 'Already applied' }, { status: 400 })
    }

    // Créer l'assignment
    const { data: assignment, error } = await supabase
      .from('test_assignments')
      .insert({
        campaign_id: id,
        tester_id: user.id,
        status: 'pending',
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    // Incrémenter le nombre de testeurs assignés
    await supabase
      .from('campaigns')
      .update({ testers_assigned: (campaign.testers_assigned || 0) + 1 })
      .eq('id', id)

    return NextResponse.json(assignment, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
