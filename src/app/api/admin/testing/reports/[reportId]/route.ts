import { NextRequest } from 'next/server'
import { requireAdminApi } from '@/lib/admin/auth'
import { db, fail, judgeReport, ok, UUID_RE } from '@/lib/testing/server'

type Params = { params: Promise<{ reportId: string }> }

/** Signalements : l'admin peut réhabiliter un rapport signalé (validate) ou signaler un rapport abusif (flag). */
export async function PATCH(request: NextRequest, { params }: Params) {
  const admin = await requireAdminApi()
  if (!admin) return fail('Non autorisé.', 401)
  const { reportId } = await params
  if (!UUID_RE.test(reportId)) return fail('Rapport introuvable.', 404)
  const body = (await request.json().catch(() => null)) as { action?: unknown; reason?: unknown } | null
  if (body?.action !== 'validate' && body?.action !== 'flag') return fail('Action invalide.', 400)
  const reason = typeof body.reason === 'string' ? body.reason.trim() : ''
  if (body.action === 'flag' && (reason.length < 3 || reason.length > 500)) return fail('Indiquez un motif (3 à 500 caractères).', 400)
  const client = db()
  const { data: report } = await client.from('test_reports').select('id, application_id, tester_id, validation_status').eq('id', reportId).maybeSingle()
  if (!report) return fail('Rapport introuvable.', 404)
  const verdict = body.action === 'validate' ? 'validated' : 'flagged'
  if (report.validation_status === verdict) return ok({ ok: true, status: verdict })
  await judgeReport(client, report, verdict, 'admin', verdict === 'flagged' ? reason : null)
  return ok({ ok: true, status: verdict })
}
