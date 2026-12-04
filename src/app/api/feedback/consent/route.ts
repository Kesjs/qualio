import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdminClient } from '@/lib/supabase/server'
import { verifyConsentToken } from '@/lib/feedback/consent-token'

function corsHeaders(extra: Record<string, string> = {}) {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    ...extra,
  }
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { token?: unknown; consent?: unknown } | null
  const token = typeof body?.token === 'string' ? body.token.trim() : ''
  const consent = Boolean(body?.consent)

  const feedbackId = verifyConsentToken(token)
  if (!feedbackId) {
    return NextResponse.json(
      { error: 'Le lien de confirmation a expiré ou est invalide.' },
      { status: 403, headers: corsHeaders() },
    )
  }

  const admin = getSupabaseAdminClient() as any
  const updates: Record<string, unknown> = { public_consent: consent }
  if (!consent) {
    updates.is_featured = false
    updates.featured_at = null
  }

  const { data, error } = await admin
    .from('feedback_items')
    .update(updates)
    .eq('id', feedbackId)
    .select('id, public_consent')
    .maybeSingle()

  if (error) {
    console.error('[Feedback consent] update failed', error)
    return NextResponse.json(
      { error: 'Impossible d’enregistrer votre choix.' },
      { status: 500, headers: corsHeaders() },
    )
  }
  if (!data) {
    return NextResponse.json(
      { error: 'Avis introuvable.' },
      { status: 404, headers: corsHeaders() },
    )
  }

  return NextResponse.json({ ok: true, publicConsent: Boolean(data.public_consent) }, { headers: corsHeaders() })
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() })
}
