import { NextRequest } from 'next/server'
import { db, fail, judgeReport, ok, requireUser, UUID_RE } from '@/lib/testing/server'

type Params = { params: Promise<{ reportId: string }> }

/** Le créateur valide un rapport utile ou signale un rapport bâclé. Seul un rapport en attente peut être jugé ici. */
export async function PATCH(request: NextRequest, { params }: Params) {
  const { reportId } = await params
  const user = await requireUser()
  if (!user) return fail('Non autorisé.', 401)
  if (!UUID_RE.test(reportId)) return fail('Rapport introuvable.', 404)
  const body = (await request.json().catch(() => null)) as { action?: unknown; reason?: unknown } | null
  if (body?.action !== 'validate' && body?.action !== 'flag') return fail('Action invalide.', 400)
  const reason = typeof body.reason === 'string' ? body.reason.trim() : ''
  if (body.action === 'flag' && (reason.length < 3 || reason.length > 500)) return fail('Indiquez pourquoi vous signalez ce rapport (3 à 500 caractères).', 400)

  const client = db()
  const { data: report } = await client.from('test_reports').select('id, application_id, tester_id, validation_status, campaign:campaigns(creator_id)').eq('id', reportId).maybeSingle()
  const campaign = Array.isArray(report?.campaign) ? report.campaign[0] : report?.campaign
  if (!report || !campaign || campaign.creator_id !== user.id) return fail('Rapport introuvable.', 404)
  if (report.validation_status !== 'pending') return fail('Ce rapport a déjà été jugé.', 409)

  const progress = await judgeReport(client, report, body.action === 'validate' ? 'validated' : 'flagged', 'creator', body.action === 'flag' ? reason : null)
  return ok({ ok: true, status: body.action === 'validate' ? 'validated' : 'flagged', testerGrade: progress.grade })
}
