import type { PlanId } from '@/lib/billing/plans'
import { computeEffect, EFFECT_WINDOW_MS, lockedEffect, type Effect } from '@/lib/feedback/effect'

type DecidedRecommendation = { status: string; theme?: string | null; decided_at?: string | null }

/**
 * Ajoute l'effet (avis sur le thème 14 jours avant / 14 jours après la décision) aux recommandations acceptées ou faites.
 * Gratuit : on indique seulement que l'effet existe (« mesuré avec Pro »). Utilisé par l'API et par l'email du lundi.
 */
export async function attachEffects<T extends DecidedRecommendation>(client: any, input: { userId: string; siteId: string; plan: PlanId; recommendations: T[] }): Promise<Array<T & { effect?: Effect }>> {
  const { userId, siteId, plan } = input
  const measureTheme = async (theme: string, from: string, to: string) => {
    const { data } = await client
      .from('feedback_items')
      .select('rating')
      .eq('user_id', userId)
      .eq('site_id', siteId)
      .eq('theme', theme)
      .not('status', 'in', '(archived,locked)')
      .gte('created_at', from)
      .lt('created_at', to)
    const rows = (data ?? []) as Array<{ rating?: number | null }>
    const ratings = rows
      .map((row) => row.rating)
      .filter((value): value is number => typeof value === 'number' && value >= 1 && value <= 5)
    const avgRating = ratings.length
      ? Math.round((ratings.reduce((sum, n) => sum + n, 0) / ratings.length) * 10) / 10
      : null
    return { count: rows.length, avgRating }
  }
  return Promise.all(input.recommendations.map(async (recommendation) => {
    if (!['accepted', 'done'].includes(recommendation.status) || !recommendation.theme || !recommendation.decided_at) return recommendation
    if (plan === 'free') return { ...recommendation, effect: lockedEffect() }
    const decidedAt = recommendation.decided_at
    const decided = Date.parse(decidedAt)
    const [before, after] = await Promise.all([
      measureTheme(recommendation.theme, new Date(decided - EFFECT_WINDOW_MS).toISOString(), decidedAt),
      measureTheme(recommendation.theme, decidedAt, new Date(Math.min(decided + EFFECT_WINDOW_MS, Date.now())).toISOString()),
    ])
    return {
      ...recommendation,
      effect: computeEffect({
        beforeCount: before.count,
        afterCount: after.count,
        beforeRating: before.avgRating,
        afterRating: after.avgRating,
        decidedAt,
      }),
    }
  }))
}
