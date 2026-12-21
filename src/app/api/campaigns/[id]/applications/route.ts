/**
 * API Route: GET/POST /api/campaigns/[id]/applications
 * Gérer les candidatures à une campagne
 */

import { getSupabaseServerClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

/**
 * GET - Récupérer les candidatures d'une campagne
 * Accès: Client (créateur), Admin
 */
export async function GET(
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

    // Récupérer la campagne
    const { data: campaign } = await supabase
      .from('campaigns')
      .select('creator_id')
      .eq('id', id)
      .single()

    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
    }

    // Vérifier que c'est le client ou un admin
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('user_id', user.id)
      .single()

    if (campaign.creator_id !== user.id && profile?.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Parse query parameters
    const { searchParams } = new URL(request.url)
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100)
    const offset = parseInt(searchParams.get('offset') || '0')
    const status = searchParams.get('status') // 'applied' | 'accepted' | 'rejected'

    // Récupérer les candidatures
    let query = supabase
      .from('campaign_applications')
      .select(
        `
        *,
        tester:auth.users(id, email),
        tester_profile:tester_profiles(*)
      `,
        { count: 'exact' }
      )
      .eq('campaign_id', id)

    // Apply status filter if provided
    if (status && ['applied', 'accepted', 'rejected', 'in_progress', 'submitted', 'validated', 'flagged'].includes(status)) {
      query = query.eq('status', status)
    }

    const { data: applications, count } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    return NextResponse.json({
      applications,
      pagination: {
        limit,
        offset,
        total: count,
        hasMore: offset + limit < (count || 0),
      },
    })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST - Accepter ou refuser une candidature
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
    const { applicationId, action } = body // action: 'accept' | 'reject'

    if (!applicationId || !action) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    if (!['accept', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      )
    }

    // Récupérer la candidature
    const { data: app } = await supabase
      .from('campaign_applications')
      .select('campaign_id, status')
      .eq('id', applicationId)
      .single()

    if (!app) {
      return NextResponse.json(
        { error: 'Application not found' },
        { status: 404 }
      )
    }

    // Vérifier que c'est le client
    const { data: campaign } = await supabase
      .from('campaigns')
      .select('creator_id')
      .eq('id', app.campaign_id)
      .single()

    if (campaign?.creator_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Can only accept/reject if status is 'applied'
    if (app.status !== 'applied') {
      return NextResponse.json(
        { error: 'Application cannot be modified in current status' },
        { status: 400 }
      )
    }

    // Mettre à jour la candidature
    const newStatus = action === 'accept' ? 'accepted' : 'rejected'
    const updateData: any = {
      status: newStatus,
    }

    if (action === 'accept') {
      updateData.accepted_at = new Date()
      updateData.started_at = new Date()
    }

    const { data: updated, error } = await supabase
      .from('campaign_applications')
      .update(updateData)
      .eq('id', applicationId)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    // TODO: Envoyer une notification au testeur

    return NextResponse.json(updated)
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
