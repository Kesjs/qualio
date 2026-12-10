import { NextRequest } from 'next/server'
import { db, fail, getTester, ok, requireUser, UUID_RE } from '@/lib/testing/server'

type Params = { params: Promise<{ appId: string }> }

/** Le testeur démarre sa mission : « accepté » devient « test en cours ». */
export async function POST(_request: NextRequest, { params }: Params) {
  const { appId } = await params
  const user = await requireUser()
  if (!user) return fail('Non autorisé.', 401)
  if (!UUID_RE.test(appId)) return fail('Mission introuvable.', 404)
  const client = db()
  const tester = await getTester(client, user.id)
  if (!tester) return fail('Complétez votre profil testeur.', 403, { code: 'no_profile' })
  if (tester.suspended_at) return fail('Votre compte testeur est suspendu.', 403)
  const { data: application } = await client.from('campaign_applications').select('id, status, campaign:campaigns(status)').eq('id', appId).eq('tester_id', user.id).maybeSingle()
  if (!application) return fail('Mission introuvable.', 404)
  const campaign = Array.isArray(application.campaign) ? application.campaign[0] : application.campaign
  if (application.status === 'in_progress') return ok({ ok: true, status: 'in_progress' })
  if (application.status !== 'accepted') return fail('Cette mission ne peut pas être démarrée.', 409)
  if (campaign?.status !== 'active') return fail('La campagne n’est plus en cours.', 409)
  const now = new Date().toISOString()
  const { error } = await client.from('campaign_applications').update({ status: 'in_progress', started_at: now, updated_at: now }).eq('id', appId).eq('status', 'accepted')
  if (error) return fail('Impossible de démarrer la mission.', 500)
  return ok({ ok: true, status: 'in_progress' })
}
