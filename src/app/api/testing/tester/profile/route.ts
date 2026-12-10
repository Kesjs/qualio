import { NextRequest } from 'next/server'
import { computeTesterProgress, nextGradeGoal } from '@/lib/testing/grades'
import { parseTesterProfile } from '@/lib/testing/profile'
import { db, fail, getTester, ok, requireUser } from '@/lib/testing/server'

/** Profil testeur, grade et prochain palier. `profile: null` tant que l'onboarding testeur n'est pas fait. */
export async function GET() {
  const user = await requireUser()
  if (!user) return fail('Non autorisé.', 401)
  const client = db()
  const profile = await getTester(client, user.id)
  if (!profile) return ok({ profile: null })
  const { data } = await client.from('test_reports').select('validation_status, campaign:campaigns(category)').eq('tester_id', user.id).in('validation_status', ['validated', 'flagged'])
  const progress = computeTesterProgress(((data ?? []) as Array<{ validation_status: 'validated' | 'flagged'; campaign: { category: string } | { category: string }[] | null }>).map((row) => ({ status: row.validation_status, category: Array.isArray(row.campaign) ? row.campaign[0]?.category : row.campaign?.category })))
  return ok({ profile, progress, goal: nextGradeGoal(progress) })
}

/** Crée ou met à jour le profil. Grade, points et suspension ne sont jamais modifiables ici. */
export async function PUT(request: NextRequest) {
  const user = await requireUser()
  if (!user) return fail('Non autorisé.', 401)
  const parsed = parseTesterProfile(await request.json().catch(() => null))
  if (!parsed.ok) return fail(parsed.error, 400)
  const client = db()
  const existing = await getTester(client, user.id)
  const now = new Date().toISOString()
  const { error } = existing
    ? await client.from('tester_profiles').update({ ...parsed.value, updated_at: now }).eq('user_id', user.id)
    : await client.from('tester_profiles').insert({ ...parsed.value, user_id: user.id })
  if (error) return fail('Impossible d’enregistrer le profil.', 500)
  return ok({ ok: true, created: !existing })
}
