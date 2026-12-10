import { db, fail, getTester, ok, requireUser } from '@/lib/testing/server'

/** Missions du testeur : candidatures, état d'avancement, statut du rapport (« produits découverts » = missions rendues). */
export async function GET() {
  const user = await requireUser()
  if (!user) return fail('Non autorisé.', 401)
  const client = db()
  if (!(await getTester(client, user.id))) return fail('Complétez votre profil testeur.', 403, { code: 'no_profile' })
  const { data, error } = await client
    .from('campaign_applications')
    .select('id, status, created_at, accepted_at, submitted_at, campaign:campaigns(id, name, category, stage, status, perk_text)')
    .eq('tester_id', user.id)
    .order('created_at', { ascending: false })
  if (error) return fail('Impossible de charger vos missions.', 500)
  const ids = (data ?? []).map((a: { id: string }) => a.id)
  const reports: Record<string, { validation_status: string; flag_reason: string | null }> = {}
  if (ids.length) {
    const { data: rows } = await client.from('test_reports').select('application_id, validation_status, flag_reason').in('application_id', ids)
    for (const row of (rows ?? []) as Array<{ application_id: string; validation_status: string; flag_reason: string | null }>) reports[row.application_id] = row
  }
  return ok({ applications: (data ?? []).map((a: { id: string }) => ({ ...a, report: reports[a.id] ?? null })) })
}
