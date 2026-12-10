import { NextRequest } from 'next/server'
import { canTransitionApplication } from '@/lib/testing/campaign'
import type { ApplicationStatus } from '@/lib/testing/constants'
import { queueNotification } from '@/lib/testing/notify'
import { countSeats, db, fail, loadOwnedCampaign, ok, requireUser, UUID_RE } from '@/lib/testing/server'

type Params = { params: Promise<{ id: string; appId: string }> }

/** Le créateur accepte ou refuse une candidature (dans la limite du nombre de testeurs recherchés). */
export async function PATCH(request: NextRequest, { params }: Params) {
  const { id, appId } = await params
  const user = await requireUser()
  if (!user) return fail('Non autorisé.', 401)
  if (!UUID_RE.test(appId)) return fail('Candidature introuvable.', 404)
  const body = (await request.json().catch(() => null)) as { action?: unknown } | null
  if (body?.action !== 'accept' && body?.action !== 'reject') return fail('Action invalide.', 400)
  const client = db()
  const campaign = await loadOwnedCampaign(client, id, user.id)
  if (!campaign) return fail('Campagne introuvable.', 404)
  const { data: application } = await client.from('campaign_applications').select('id, status, tester_id').eq('id', appId).eq('campaign_id', id).maybeSingle()
  if (!application) return fail('Candidature introuvable.', 404)

  const target: ApplicationStatus = body.action === 'accept' ? 'accepted' : 'rejected'
  if (!canTransitionApplication(application.status, target)) return fail('Cette candidature a déjà été traitée.', 409)
  if (target === 'accepted') {
    if (campaign.status !== 'active') return fail('La campagne doit être en cours pour accepter des testeurs.', 409)
    if ((await countSeats(client, id)) >= campaign.testers_wanted) return fail('Le nombre de testeurs recherché est atteint.', 409)
  }
  const now = new Date().toISOString()
  const { error } = await client.from('campaign_applications').update({ status: target, updated_at: now, ...(target === 'accepted' ? { accepted_at: now } : {}) }).eq('id', appId).eq('status', 'applied')
  if (error) return fail('Impossible de mettre à jour la candidature.', 500)
  if (target === 'accepted') queueNotification(client, { kind: 'application_accepted', userId: application.tester_id, key: `application:${appId}:accepted`, campaignId: id, campaignName: campaign.name })
  return ok({ ok: true, status: target })
}
