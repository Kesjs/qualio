import { NextRequest } from 'next/server'
import { requireAdminApi } from '@/lib/admin/auth'
import { db, fail, ok, UUID_RE } from '@/lib/testing/server'

type Params = { params: Promise<{ id: string }> }

/** Suspension ou réactivation d'un testeur (qualité des rapports, fraude). */
export async function PATCH(request: NextRequest, { params }: Params) {
  const admin = await requireAdminApi()
  if (!admin) return fail('Non autorisé.', 401)
  const { id } = await params
  if (!UUID_RE.test(id)) return fail('Testeur introuvable.', 404)
  const body = (await request.json().catch(() => null)) as { action?: unknown } | null
  if (body?.action !== 'suspend' && body?.action !== 'unsuspend') return fail('Action invalide.', 400)
  const client = db()
  const { data, error } = await client.from('tester_profiles').update({ suspended_at: body.action === 'suspend' ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq('user_id', id).select('user_id').maybeSingle()
  if (error) return fail('Impossible de mettre à jour le testeur.', 500)
  if (!data) return fail('Testeur introuvable.', 404)
  return ok({ ok: true })
}
