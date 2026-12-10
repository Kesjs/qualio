import { NextRequest } from 'next/server'
import { BILLING_PLANS } from '@/lib/billing/plans'
import { getUserPlan, isSiteWritable, READ_ONLY_MESSAGE } from '@/lib/billing/limits'
import { canTransitionCampaign, isCampaignEditable, parseCampaignInput } from '@/lib/testing/campaign'
import type { CampaignStatus } from '@/lib/testing/constants'
import { checkCampaignAgainstPlan, canSeeLeadDetails, canUseAiValidationReport } from '@/lib/testing/quotas'
import { countCampaignSlots, db, fail, loadOwnedCampaign, ok, requireUser } from '@/lib/testing/server'

type Params = { params: Promise<{ id: string }> }

/** Détail complet d'une campagne pour son créateur : tâches, candidatures, rapports, rapport final, testeurs intéressés. */
export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params
  const user = await requireUser()
  if (!user) return fail('Non autorisé.', 401)
  const client = db()
  const campaign = await loadOwnedCampaign(client, id, user.id)
  if (!campaign) return fail('Campagne introuvable.', 404)

  const [{ data: tasks }, { data: applications }, { data: reports }, { data: validation }, plan] = await Promise.all([
    client.from('campaign_tasks').select('id, position, title, instructions').eq('campaign_id', id).order('position'),
    client.from('campaign_applications').select('id, tester_id, status, motivation, created_at, accepted_at, started_at, submitted_at').eq('campaign_id', id).order('created_at'),
    client.from('test_reports').select('id, application_id, tester_id, browser, device, overall_rating, liked, general_impression, interest, contact_consent, validation_status, validated_by, flag_reason, created_at, tasks:test_report_tasks(task_id, result, difficulty, issues, repro_steps, expected, actual, suggestion, attachment_url)').eq('campaign_id', id).order('created_at', { ascending: false }),
    client.from('campaign_validation_reports').select('summary, narrative, reports_count, recommendations_created, generated_at').eq('campaign_id', id).maybeSingle(),
    getUserPlan(client, user.id),
  ])
  const testerIds = [...new Set(((applications ?? []) as Array<{ tester_id: string }>).map((a) => a.tester_id))]
  const profiles: Record<string, unknown> = {}
  if (testerIds.length) {
    const { data } = await client.from('tester_profiles').select('user_id, display_name, grade, digital_level, devices, browsers, specializations, validated_reports, interests').in('user_id', testerIds)
    for (const profile of (data ?? []) as Array<{ user_id: string }>) profiles[profile.user_id] = profile
  }
  const leadsAllowed = canSeeLeadDetails(plan)
  const consenting = ((reports ?? []) as Array<{ id: string; contact_consent: boolean; interest: string; validation_status: string; tester_id: string }>).filter((r) => r.contact_consent && r.validation_status !== 'flagged')
  return ok({
    campaign,
    tasks: tasks ?? [],
    applications: ((applications ?? []) as Array<{ tester_id: string }>).map((a) => ({ ...a, tester: profiles[a.tester_id] ?? null })),
    reports: ((reports ?? []) as Array<{ tester_id: string }>).map((r) => ({ ...r, tester: profiles[r.tester_id] ?? null })),
    validation: validation ?? null,
    plan: { id: plan, label: BILLING_PLANS[plan].label, aiValidationReport: canUseAiValidationReport(plan), leadsExport: leadsAllowed },
    leads: { count: consenting.length, items: leadsAllowed ? consenting.map((r) => ({ report_id: r.id, tester: profiles[r.tester_id] ?? null, interest: r.interest })) : [] },
  })
}

type PatchBody = { action?: string } & Record<string, unknown>

/** Modifier (brouillon/refusée), envoyer en modération, retirer, mettre en pause, reprendre ou terminer. */
export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params
  const user = await requireUser()
  if (!user) return fail('Non autorisé.', 401)
  const body = (await request.json().catch(() => null)) as PatchBody | null
  if (!body || typeof body.action !== 'string') return fail('Action invalide.', 400)
  const client = db()
  const campaign = await loadOwnedCampaign(client, id, user.id)
  if (!campaign) return fail('Campagne introuvable.', 404)
  const status = campaign.status as CampaignStatus
  const now = new Date().toISOString()

  if (body.action === 'update') {
    if (!isCampaignEditable(status)) return fail('Une campagne en ligne ou en modération ne peut plus être modifiée. Mettez-la en pause ou retirez-la d’abord.', 409)
    const parsed = parseCampaignInput({ ...body, site_id: campaign.site_id })
    if (!parsed.ok) return fail(parsed.error, 400)
    const { tasks, site_id: _site, ...fields } = parsed.value
    void _site
    const { error } = await client.from('campaigns').update({ ...fields, status: 'draft', rejection_reason: null, updated_at: now }).eq('id', id).eq('creator_id', user.id)
    if (error) return fail('Impossible d’enregistrer la campagne.', 500)
    await client.from('campaign_tasks').delete().eq('campaign_id', id)
    const { error: taskError } = await client.from('campaign_tasks').insert(tasks.map((task, position) => ({ campaign_id: id, position, title: task.title, instructions: task.instructions })))
    if (taskError) return fail('Impossible d’enregistrer les tâches.', 500)
    return ok({ ok: true })
  }

  if (body.action === 'regenerate_invite') {
    if (status === 'completed') return fail('Cette campagne est terminée.', 409)
    const token = crypto.randomUUID().replace(/-/g, '')
    const { error } = await client.from('campaigns').update({ invite_token: token, updated_at: now }).eq('id', id).eq('creator_id', user.id)
    if (error) return fail('Impossible de régénérer le lien.', 500)
    return ok({ ok: true, invite_token: token })
  }

  const transitions: Record<string, CampaignStatus> = { submit: 'pending_review', withdraw: 'draft', pause: 'paused', resume: 'active', complete: 'completed' }
  const target = transitions[body.action]
  if (!target) return fail('Action invalide.', 400)
  if (!canTransitionCampaign(status, target)) return fail('Cette action n’est pas possible dans l’état actuel de la campagne.', 409)

  if (body.action === 'submit') {
    const plan = await getUserPlan(client, user.id)
    if (!(await isSiteWritable(client, user.id, campaign.site_id, plan))) return fail(READ_ONLY_MESSAGE, 403)
    const { count: taskCount } = await client.from('campaign_tasks').select('id', { count: 'exact', head: true }).eq('campaign_id', id)
    if (!taskCount) return fail('Ajoutez au moins une tâche avant d’envoyer la campagne en modération.', 400)
    const slots = await countCampaignSlots(client, user.id, id)
    const check = checkCampaignAgainstPlan(plan, campaign, slots)
    if (!check.ok) return fail(check.error, 402, { code: check.code })
  }

  const patch: Record<string, unknown> = { status: target, updated_at: now }
  if (body.action === 'submit') patch.rejection_reason = null
  if (body.action === 'complete') patch.completed_at = now
  const { error } = await client.from('campaigns').update(patch).eq('id', id).eq('creator_id', user.id).eq('status', status)
  if (error) return fail('Impossible de mettre à jour la campagne.', 500)
  return ok({ ok: true, status: target })
}

/** Suppression d'un brouillon ou d'une campagne refusée (aucun testeur n'y a participé). */
export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params
  const user = await requireUser()
  if (!user) return fail('Non autorisé.', 401)
  const client = db()
  const campaign = await loadOwnedCampaign(client, id, user.id)
  if (!campaign) return fail('Campagne introuvable.', 404)
  if (!isCampaignEditable(campaign.status)) return fail('Seul un brouillon ou une campagne refusée peut être supprimé.', 409)
  const { error } = await client.from('campaigns').delete().eq('id', id).eq('creator_id', user.id)
  if (error) return fail('Impossible de supprimer la campagne.', 500)
  return ok({ ok: true })
}
