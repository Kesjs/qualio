import { NextRequest } from 'next/server'
import { requireAdminApi } from '@/lib/admin/auth'
import { canTransitionCampaign } from '@/lib/testing/campaign'
import type { CampaignStatus } from '@/lib/testing/constants'
import { queueNotification } from '@/lib/testing/notify'
import { db, fail, ok, UUID_RE } from '@/lib/testing/server'

type Params = { params: Promise<{ id: string }> }

/** Modération : approuver (mise en ligne) ou refuser (motif obligatoire) une campagne en attente. */
export async function PATCH(request: NextRequest, { params }: Params) {
  const admin = await requireAdminApi()
  if (!admin) return fail('Non autorisé.', 401)
  const { id } = await params
  if (!UUID_RE.test(id)) return fail('Campagne introuvable.', 404)
  const body = (await request.json().catch(() => null)) as { action?: unknown; reason?: unknown } | null
  if (body?.action !== 'approve' && body?.action !== 'reject') return fail('Action invalide.', 400)
  const reason = typeof body.reason === 'string' ? body.reason.trim() : ''
  if (body.action === 'reject' && (reason.length < 3 || reason.length > 500)) return fail('Indiquez un motif de refus (3 à 500 caractères).', 400)

  const client = db()
  const { data: campaign } = await client.from('campaigns').select('id, status, name, creator_id').eq('id', id).maybeSingle()
  if (!campaign) return fail('Campagne introuvable.', 404)
  const target: CampaignStatus = body.action === 'approve' ? 'active' : 'rejected'
  if (!canTransitionCampaign(campaign.status, target)) return fail('Cette campagne n’est pas en attente de modération.', 409)
  const now = new Date().toISOString()
  const { error } = await client.from('campaigns').update(
    body.action === 'approve' ? { status: 'active', published_at: now, rejection_reason: null, updated_at: now } : { status: 'rejected', rejection_reason: reason, updated_at: now },
  ).eq('id', id).eq('status', 'pending_review')
  if (error) return fail('Impossible de mettre à jour la campagne.', 500)
  queueNotification(client, body.action === 'approve'
    ? { kind: 'campaign_approved', userId: campaign.creator_id, key: `campaign:${id}:approved:${now}`, campaignId: id, campaignName: campaign.name }
    : { kind: 'campaign_rejected', userId: campaign.creator_id, key: `campaign:${id}:rejected:${now}`, campaignId: id, campaignName: campaign.name, reason })
  return ok({ ok: true, status: target })
}
