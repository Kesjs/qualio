import { NextRequest } from 'next/server'
import { getUserPlan, isSiteWritable, READ_ONLY_MESSAGE } from '@/lib/billing/limits'
import { parseCampaignInput } from '@/lib/testing/campaign'
import { db, fail, ok, requireUser } from '@/lib/testing/server'

/** Liste des campagnes du créateur connecté, avec les compteurs de suivi. */
export async function GET() {
  const user = await requireUser()
  if (!user) return fail('Non autorisé.', 401)
  const client = db()
  const { data: campaigns, error } = await client
    .from('campaigns')
    .select('id, site_id, name, category, stage, status, testers_wanted, visibility, min_grade, created_at, published_at, site:sites(name, url)')
    .eq('creator_id', user.id)
    .order('created_at', { ascending: false })
  if (error) return fail('Impossible de charger les campagnes.', 500)
  const ids = (campaigns ?? []).map((c: { id: string }) => c.id)
  const counts: Record<string, Record<string, number>> = {}
  if (ids.length) {
    const { data: apps } = await client.from('campaign_applications').select('campaign_id, status').in('campaign_id', ids)
    for (const app of (apps ?? []) as Array<{ campaign_id: string; status: string }>) {
      counts[app.campaign_id] ??= {}
      counts[app.campaign_id][app.status] = (counts[app.campaign_id][app.status] ?? 0) + 1
    }
  }
  return ok({ campaigns: (campaigns ?? []).map((c: { id: string }) => ({ ...c, counts: counts[c.id] ?? {} })) })
}

/** Création d'une campagne en brouillon (les limites du plan sont vérifiées à l'envoi en modération). */
export async function POST(request: NextRequest) {
  const user = await requireUser()
  if (!user) return fail('Non autorisé.', 401)
  const body = await request.json().catch(() => null)
  const parsed = parseCampaignInput(body)
  if (!parsed.ok) return fail(parsed.error, 400)
  const client = db()
  const { data: site } = await client.from('sites').select('id').eq('id', parsed.value.site_id).eq('user_id', user.id).maybeSingle()
  if (!site) return fail('Projet introuvable.', 404)
  const plan = await getUserPlan(client, user.id)
  if (!(await isSiteWritable(client, user.id, site.id, plan))) return fail(READ_ONLY_MESSAGE, 403)

  const { tasks, ...campaign } = parsed.value
  const { data: created, error } = await client.from('campaigns').insert({ ...campaign, creator_id: user.id, status: 'draft' }).select('id').single()
  if (error || !created) return fail('Impossible de créer la campagne.', 500)
  const { error: taskError } = await client.from('campaign_tasks').insert(tasks.map((task, position) => ({ campaign_id: created.id, position, title: task.title, instructions: task.instructions })))
  if (taskError) {
    await client.from('campaigns').delete().eq('id', created.id)
    return fail('Impossible d’enregistrer les tâches.', 500)
  }
  return ok({ id: created.id }, 201)
}
