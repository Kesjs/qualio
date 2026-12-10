import { NextRequest } from 'next/server'
import { queueNotification } from '@/lib/testing/notify'
import { parseReportInput } from '@/lib/testing/report'
import { db, fail, getTester, ok, requireUser, UUID_RE } from '@/lib/testing/server'

type Params = { params: Promise<{ appId: string }> }

/** Envoi du rapport structuré : une seule soumission par mission, toutes les tâches de la campagne doivent être renseignées. */
export async function POST(request: NextRequest, { params }: Params) {
  const { appId } = await params
  const user = await requireUser()
  if (!user) return fail('Non autorisé.', 401)
  if (!UUID_RE.test(appId)) return fail('Mission introuvable.', 404)
  const client = db()
  const tester = await getTester(client, user.id)
  if (!tester) return fail('Complétez votre profil testeur.', 403, { code: 'no_profile' })
  if (tester.suspended_at) return fail('Votre compte testeur est suspendu.', 403)

  const { data: application } = await client.from('campaign_applications').select('id, status, campaign_id, campaign:campaigns(status, name, creator_id)').eq('id', appId).eq('tester_id', user.id).maybeSingle()
  if (!application) return fail('Mission introuvable.', 404)
  const campaign = Array.isArray(application.campaign) ? application.campaign[0] : application.campaign
  if (application.status !== 'in_progress') return fail(application.status === 'accepted' ? 'Démarrez d’abord la mission.' : 'Cette mission n’accepte plus de rapport.', 409)
  if (!['active', 'paused'].includes(campaign?.status ?? '')) return fail('La campagne est terminée.', 409)

  const { data: tasks } = await client.from('campaign_tasks').select('id').eq('campaign_id', application.campaign_id)
  const parsed = parseReportInput(await request.json().catch(() => null), ((tasks ?? []) as Array<{ id: string }>).map((t) => t.id))
  if (!parsed.ok) return fail(parsed.error, 400)

  const { tasks: answers, ...report } = parsed.value
  const { data: created, error } = await client.from('test_reports').insert({
    ...report, application_id: appId, campaign_id: application.campaign_id, tester_id: user.id, contact_consent: report.interest !== 'no_contact',
  }).select('id').single()
  if (error || !created) {
    if ((error as { code?: string } | null)?.code === '23505') return fail('Un rapport a déjà été envoyé pour cette mission.', 409)
    return fail('Impossible d’enregistrer le rapport.', 500)
  }
  const { error: taskError } = await client.from('test_report_tasks').insert(answers.map((answer) => ({ ...answer, report_id: created.id })))
  if (taskError) {
    await client.from('test_reports').delete().eq('id', created.id)
    return fail('Impossible d’enregistrer le détail du rapport.', 500)
  }
  const now = new Date().toISOString()
  await client.from('campaign_applications').update({ status: 'submitted', submitted_at: now, updated_at: now }).eq('id', appId)
  if (campaign?.creator_id) queueNotification(client, { kind: 'report_received', userId: campaign.creator_id, key: `report:${created.id}:received`, campaignId: application.campaign_id, campaignName: campaign.name, testerName: tester.display_name })
  return ok({ ok: true, reportId: created.id }, 201)
}
