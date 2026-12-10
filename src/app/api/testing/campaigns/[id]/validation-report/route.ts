import { NextRequest } from 'next/server'
import { getUserPlan } from '@/lib/billing/limits'
import { generateCampaignNarrative } from '@/lib/testing/narrative'
import { canUseAiValidationReport } from '@/lib/testing/quotas'
import { db, fail, loadOwnedCampaign, ok, requireUser } from '@/lib/testing/server'
import { buildFallbackNarrative, buildRecommendationDrafts, buildValidationSummary, type ReportForSummary } from '@/lib/testing/validation-report'

export const maxDuration = 60
type Params = { params: Promise<{ id: string }> }

/**
 * Génère (ou régénère) le rapport final de validation : agrégats déterministes, synthèse rédigée (IA sur Pro/Agence),
 * puis recommandations vérifiables ajoutées au suivi Qualio du projet. Les rapports signalés sont exclus.
 */
export async function POST(_request: NextRequest, { params }: Params) {
  const { id } = await params
  const user = await requireUser()
  if (!user) return fail('Non autorisé.', 401)
  const client = db()
  const campaign = await loadOwnedCampaign(client, id, user.id)
  if (!campaign) return fail('Campagne introuvable.', 404)
  if (!['active', 'paused', 'completed'].includes(campaign.status)) return fail('Le rapport est disponible une fois la campagne en ligne.', 409)

  const [{ data: tasks }, { data: rows }] = await Promise.all([
    client.from('campaign_tasks').select('id, title').eq('campaign_id', id).order('position'),
    client.from('test_reports').select('id, overall_rating, liked, general_impression, interest, tasks:test_report_tasks(task_id, result, difficulty, issues, repro_steps, expected, actual, suggestion)').eq('campaign_id', id).neq('validation_status', 'flagged'),
  ])
  const reports = (rows ?? []) as ReportForSummary[]
  if (!reports.length) return fail('Aucun rapport exploitable pour le moment.', 409)

  const summary = buildValidationSummary(tasks ?? [], reports)
  const plan = await getUserPlan(client, user.id)
  const narrativeInput = { campaignName: campaign.name as string, summary }
  const narrative = canUseAiValidationReport(plan) ? await generateCampaignNarrative(narrativeInput) : { ...buildFallbackNarrative(narrativeInput), source: 'fallback' as const }

  // Recommandations : idempotentes grâce à l'empreinte ; une recommandation déjà décidée n'est pas rouverte.
  const drafts = buildRecommendationDrafts(id, campaign.name, summary)
  let created = 0
  for (const draft of drafts) {
    const { data: existing } = await client.from('feedback_recommendations').select('id, status').eq('user_id', user.id).eq('site_id', campaign.site_id).eq('fingerprint', draft.fingerprint).maybeSingle()
    const payload = {
      user_id: user.id, site_id: campaign.site_id, title: draft.title, action: draft.action, theme: draft.theme, rationale: draft.rationale,
      description: `${draft.action}\n\nPourquoi : ${draft.rationale}`, priority: draft.priority, confidence: draft.confidence, uncertainty: draft.uncertainty,
      feedback_ids: [], fingerprint: draft.fingerprint,
    }
    if (existing?.id) {
      if (existing.status === 'open') await client.from('feedback_recommendations').update(payload).eq('id', existing.id).eq('user_id', user.id)
    } else {
      const { error } = await client.from('feedback_recommendations').insert({ ...payload, status: 'open', baseline_count: 0 })
      if (!error) created += 1
    }
  }

  const row = { campaign_id: id, summary, narrative, reports_count: reports.length, recommendations_created: created, generated_at: new Date().toISOString() }
  const { error } = await client.from('campaign_validation_reports').upsert(row, { onConflict: 'campaign_id' })
  if (error) return fail('Impossible d’enregistrer le rapport.', 500)
  return ok({ validation: row })
}
