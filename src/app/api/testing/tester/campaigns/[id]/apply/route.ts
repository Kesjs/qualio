import { NextRequest } from 'next/server'
import { canApplyToCampaign } from '@/lib/testing/grades'
import { countSeats, db, fail, getTester, ok, requireUser, UUID_RE } from '@/lib/testing/server'

type Params = { params: Promise<{ id: string }> }

/** Candidature d'un testeur : profil requis, compte non suspendu, grade suffisant, campagne active, une seule candidature. */
export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params
  const user = await requireUser()
  if (!user) return fail('Non autorisé.', 401)
  if (!UUID_RE.test(id)) return fail('Campagne introuvable.', 404)
  const body = (await request.json().catch(() => null)) as { motivation?: unknown; invite?: unknown } | null
  const motivation = typeof body?.motivation === 'string' ? body.motivation.trim() : ''
  if (motivation.length > 500) return fail('Votre message est trop long (500 caractères maximum).', 400)

  const client = db()
  const tester = await getTester(client, user.id)
  if (!tester) return fail('Complétez votre profil testeur.', 403, { code: 'no_profile' })
  const { data: campaign } = await client.from('campaigns').select('id, creator_id, status, visibility, min_grade, published_at, testers_wanted, invite_token').eq('id', id).maybeSingle()
  if (!campaign) return fail('Campagne introuvable.', 404)
  if (campaign.creator_id === user.id) return fail('Vous ne pouvez pas tester votre propre campagne.', 403)
  // Lien d'invitation : le créateur a choisi lui-même ce testeur, donc grade, visibilité et fenêtre de priorité ne s'appliquent pas,
  // et la candidature est acceptée d'emblée tant qu'il reste des places.
  const invited = typeof body?.invite === 'string' && body.invite === campaign.invite_token && campaign.status === 'active'
  if (invited && tester.suspended_at) return fail('Votre compte testeur est suspendu.', 403)
  if (!invited) {
    const eligibility = canApplyToCampaign(campaign, tester.grade, Boolean(tester.suspended_at))
    if (!eligibility.ok) return fail(eligibility.reason, 403)
  }
  const autoAccept = invited && (await countSeats(client, id)) < campaign.testers_wanted
  const now = new Date().toISOString()

  const { error } = await client.from('campaign_applications').insert({
    campaign_id: id, tester_id: user.id, motivation: motivation || null,
    ...(autoAccept ? { status: 'accepted', accepted_at: now } : {}),
  })
  if (error) {
    if ((error as { code?: string }).code === '23505') return fail('Vous avez déjà candidaté à cette campagne.', 409)
    return fail('Impossible d’envoyer votre candidature.', 500)
  }
  return ok({ ok: true, status: autoAccept ? 'accepted' : 'applied' }, 201)
}
