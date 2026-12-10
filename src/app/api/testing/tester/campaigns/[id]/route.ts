import { NextRequest } from 'next/server'
import { canApplyToCampaign, isCampaignVisibleToGrade } from '@/lib/testing/grades'
import { db, fail, getTester, ok, requireUser, UUID_RE } from '@/lib/testing/server'

type Params = { params: Promise<{ id: string }> }
const ACCESS_STATUSES = ['accepted', 'in_progress', 'submitted', 'validated', 'flagged']

/**
 * Détail d'une campagne pour un testeur. L'adresse du SaaS, les accès de démonstration et les consignes détaillées
 * ne sont révélés qu'après acceptation de la candidature.
 */
export async function GET(request: NextRequest, { params }: Params) {
  const { id } = await params
  const user = await requireUser()
  if (!user) return fail('Non autorisé.', 401)
  if (!UUID_RE.test(id)) return fail('Campagne introuvable.', 404)
  const client = db()
  const tester = await getTester(client, user.id)
  if (!tester) return fail('Complétez votre profil testeur.', 403, { code: 'no_profile' })

  const [{ data: campaign }, { data: application }] = await Promise.all([
    client.from('campaigns').select('id, creator_id, name, description, category, stage, status, testers_wanted, min_grade, visibility, perk_text, perk_reveal, target_profile, demo_access, saas_url, published_at, invite_token').eq('id', id).maybeSingle(),
    client.from('campaign_applications').select('id, status, motivation, created_at').eq('campaign_id', id).eq('tester_id', user.id).maybeSingle(),
  ])
  if (!campaign) return fail('Campagne introuvable.', 404)
  // Un lien d'invitation valide ouvre une campagne active même si elle n'est pas dans le catalogue du testeur.
  const inviteToken = request.nextUrl.searchParams.get('invite')
  const invited = Boolean(inviteToken) && inviteToken === campaign.invite_token && campaign.status === 'active'
  if (!application && !invited && !isCampaignVisibleToGrade(campaign, tester.grade)) return fail('Campagne introuvable.', 404)

  const unlocked = Boolean(application && ACCESS_STATUSES.includes(application.status))
  const { data: tasks } = await client.from('campaign_tasks').select('id, position, title, instructions').eq('campaign_id', id).order('position')
  const { saas_url, demo_access, perk_reveal, invite_token: _token, creator_id: creatorId, ...publicFields } = campaign
  void _token
  const { data: report } = application ? await client.from('test_reports').select('id, validation_status, flag_reason, created_at').eq('application_id', application.id).maybeSingle() : { data: null }
  const eligibility = invited
    ? tester.suspended_at ? { ok: false as const, reason: 'Votre compte testeur est suspendu.' } : creatorId === user.id ? { ok: false as const, reason: 'Vous ne pouvez pas tester votre propre campagne.' } : { ok: true as const }
    : canApplyToCampaign(campaign, tester.grade, Boolean(tester.suspended_at))
  // La récompense (code ou lien) n'est révélée qu'une fois le rapport validé.
  const rewardUnlocked = application?.status === 'validated'
  return ok({
    invited: invited && !application,
    campaign: { ...publicFields, ...(unlocked ? { saas_url, demo_access } : {}), ...(rewardUnlocked && perk_reveal ? { perk_reveal } : {}) },
    tasks: (tasks ?? []).map((t: { id: string; position: number; title: string; instructions: string | null }) => ({ ...t, instructions: unlocked ? t.instructions : null })),
    application: application ?? null,
    report: report ?? null,
    unlocked,
    can_apply: !application && eligibility.ok,
    reason: application || eligibility.ok ? null : eligibility.reason,
  })
}
