import { NextRequest } from 'next/server'
import { CAMPAIGN_CATEGORIES } from '@/lib/testing/constants'
import { canApplyToCampaign, isCampaignVisibleToGrade } from '@/lib/testing/grades'
import { db, fail, getTester, ok, requireUser, SEAT_STATUSES } from '@/lib/testing/server'

/** Catalogue des campagnes ouvertes, filtré selon le grade du testeur (priorité 24 h, bêtas privées). L'adresse du SaaS n'y figure pas. */
export async function GET(request: NextRequest) {
  const user = await requireUser()
  if (!user) return fail('Non autorisé.', 401)
  const client = db()
  const tester = await getTester(client, user.id)
  if (!tester) return fail('Complétez votre profil testeur.', 403, { code: 'no_profile' })

  const category = request.nextUrl.searchParams.get('category')
  let query = client.from('campaigns').select('id, name, description, category, stage, testers_wanted, min_grade, visibility, perk_text, target_profile, status, published_at, tasks:campaign_tasks(id)').eq('status', 'active').order('published_at', { ascending: false }).limit(100)
  if (category && (CAMPAIGN_CATEGORIES as readonly string[]).includes(category)) query = query.eq('category', category)
  const { data: campaigns, error } = await query
  if (error) return fail('Impossible de charger les campagnes.', 500)

  const visible = ((campaigns ?? []) as Array<{ id: string; status: string; visibility: string; min_grade: string; published_at: string | null; testers_wanted: number; tasks: unknown[] }>).filter((c) => isCampaignVisibleToGrade(c, tester.grade))
  const ids = visible.map((c) => c.id)
  const seats: Record<string, number> = {}
  const mine: Record<string, string> = {}
  if (ids.length) {
    const [{ data: taken }, { data: own }] = await Promise.all([
      client.from('campaign_applications').select('campaign_id').in('campaign_id', ids).in('status', SEAT_STATUSES as unknown as string[]),
      client.from('campaign_applications').select('campaign_id, status').in('campaign_id', ids).eq('tester_id', user.id),
    ])
    for (const row of (taken ?? []) as Array<{ campaign_id: string }>) seats[row.campaign_id] = (seats[row.campaign_id] ?? 0) + 1
    for (const row of (own ?? []) as Array<{ campaign_id: string; status: string }>) mine[row.campaign_id] = row.status
  }
  return ok({
    grade: tester.grade,
    campaigns: visible.map(({ tasks, ...c }) => {
      const eligibility = canApplyToCampaign(c, tester.grade, Boolean(tester.suspended_at))
      return { ...c, tasks_count: tasks.length, seats_left: Math.max(0, c.testers_wanted - (seats[c.id] ?? 0)), my_status: mine[c.id] ?? null, can_apply: eligibility.ok, reason: eligibility.ok ? null : eligibility.reason }
    }),
  })
}
