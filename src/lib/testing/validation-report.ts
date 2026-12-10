import type { TaskResult } from './constants'

export type ReportForSummary = {
  id: string
  overall_rating: number | null
  liked: string | null
  general_impression: string | null
  interest: string
  tasks: Array<{
    task_id: string
    result: TaskResult
    difficulty: number | null
    issues: string | null
    repro_steps: string | null
    expected: string | null
    actual: string | null
    suggestion: string | null
  }>
}
export type TaskForSummary = { id: string; title: string }

export type Severity = 'high' | 'medium' | 'low'
export type TaskStat = {
  taskId: string
  title: string
  responses: number
  success: number
  difficult: number
  impossible: number
  successRate: number
  avgDifficulty: number | null
  severity: Severity | null
  issues: string[]
  reproSteps: string[]
  suggestions: string[]
}
export type ValidationSummary = {
  reportsCount: number
  overallSuccessRate: number
  avgRating: number | null
  taskStats: TaskStat[]
  liked: string[]
  impressions: string[]
  interest: Record<string, number>
  lowSample: boolean
}

export const LOW_SAMPLE_THRESHOLD = 5
const MAX_EXAMPLES = 4

/** Part de réussite : « réussi » = 1, « réussi avec difficulté » = 0,5, « impossible » = 0. Arrondi à l'unité (%). */
function rate(success: number, difficult: number, total: number) {
  return total === 0 ? 0 : Math.round(((success + difficult * 0.5) / total) * 100)
}

function severityOf(stat: { responses: number; difficult: number; impossible: number; successRate: number }): Severity | null {
  if (stat.responses === 0) return null
  const impossibleShare = stat.impossible / stat.responses
  const troubleShare = (stat.impossible + stat.difficult) / stat.responses
  if (impossibleShare >= 0.3 || stat.successRate < 50) return 'high'
  if (troubleShare >= 0.3 || stat.impossible > 0) return 'medium'
  if (stat.difficult > 0) return 'low'
  return null
}

function uniq(values: Array<string | null | undefined>, max = MAX_EXAMPLES) {
  const out: string[] = []
  for (const value of values) {
    const clean = value?.trim()
    if (clean && !out.includes(clean)) out.push(clean)
    if (out.length >= max) break
  }
  return out
}

/** Agrège les rapports validés ou en attente (jamais les signalés) en un rapport de validation lisible. */
export function buildValidationSummary(tasks: TaskForSummary[], reports: ReportForSummary[]): ValidationSummary {
  const taskStats: TaskStat[] = tasks.map((task) => {
    const answers = reports.flatMap((report) => report.tasks.filter((entry) => entry.task_id === task.id))
    const success = answers.filter((a) => a.result === 'success').length
    const difficult = answers.filter((a) => a.result === 'difficult').length
    const impossible = answers.filter((a) => a.result === 'impossible').length
    const difficulties = answers.map((a) => a.difficulty).filter((value): value is number => typeof value === 'number')
    const successRate = rate(success, difficult, answers.length)
    const base = { responses: answers.length, difficult, impossible, successRate }
    return {
      taskId: task.id, title: task.title, responses: answers.length, success, difficult, impossible, successRate,
      avgDifficulty: difficulties.length ? Math.round((difficulties.reduce((sum, value) => sum + value, 0) / difficulties.length) * 10) / 10 : null,
      severity: severityOf(base),
      issues: uniq(answers.filter((a) => a.result !== 'success').map((a) => a.issues)),
      reproSteps: uniq(answers.filter((a) => a.result !== 'success').map((a) => a.repro_steps), 2),
      suggestions: uniq(answers.map((a) => a.suggestion)),
    }
  })
  const totalAnswers = taskStats.reduce((sum, stat) => sum + stat.responses, 0)
  const weighted = taskStats.reduce((sum, stat) => sum + (stat.success + stat.difficult * 0.5), 0)
  const ratings = reports.map((r) => r.overall_rating).filter((value): value is number => typeof value === 'number')
  const interest: Record<string, number> = {}
  for (const report of reports) interest[report.interest] = (interest[report.interest] ?? 0) + 1
  return {
    reportsCount: reports.length,
    overallSuccessRate: totalAnswers === 0 ? 0 : Math.round((weighted / totalAnswers) * 100),
    avgRating: ratings.length ? Math.round((ratings.reduce((sum, value) => sum + value, 0) / ratings.length) * 10) / 10 : null,
    taskStats,
    liked: uniq(reports.map((r) => r.liked), 6),
    impressions: uniq(reports.map((r) => r.general_impression), 6),
    interest,
    lowSample: reports.length < LOW_SAMPLE_THRESHOLD,
  }
}

export type RecommendationDraft = {
  fingerprint: string
  title: string
  action: string
  rationale: string
  priority: Severity
  confidence: 'high' | 'medium' | 'low'
  uncertainty: string | null
  theme: string
}

const SEVERITY_ORDER: Record<Severity, number> = { high: 0, medium: 1, low: 2 }

/** Transforme les frictions prioritaires en recommandations vérifiables pour le suivi Qualio (idempotent via l'empreinte). */
export function buildRecommendationDrafts(campaignId: string, campaignName: string, summary: ValidationSummary): RecommendationDraft[] {
  const confidence: RecommendationDraft['confidence'] = summary.reportsCount >= 10 ? 'high' : summary.reportsCount >= LOW_SAMPLE_THRESHOLD ? 'medium' : 'low'
  return summary.taskStats
    .filter((stat) => stat.severity === 'high' || stat.severity === 'medium')
    .sort((a, b) => SEVERITY_ORDER[a.severity!] - SEVERITY_ORDER[b.severity!] || a.successRate - b.successRate)
    .map((stat) => {
      const trouble = stat.difficult + stat.impossible
      const issue = stat.issues[0] ? ` Problème signalé : « ${stat.issues[0].slice(0, 200)} ».` : ''
      const repro = stat.reproSteps[0] ? ` Pour reproduire : ${stat.reproSteps[0].slice(0, 200)}.` : ''
      const suggestion = stat.suggestions[0] ? ` Piste proposée par les testeurs : ${stat.suggestions[0].slice(0, 200)}.` : ''
      return {
        fingerprint: `test-${campaignId.slice(0, 8)}-${stat.taskId.slice(0, 8)}`,
        title: `Corriger le parcours « ${stat.title} »`.slice(0, 200),
        action: `Reprendre l’étape « ${stat.title} » de ${campaignName}.${issue}${repro}${suggestion}`.trim(),
        rationale: `${trouble} testeur(s) sur ${stat.responses} ont eu des difficultés ou n’ont pas pu réaliser cette tâche (réussite ${stat.successRate} %).`,
        priority: stat.severity!,
        confidence,
        uncertainty: summary.lowSample ? `Échantillon réduit : ${summary.reportsCount} rapport(s) seulement.` : null,
        theme: 'Test bêta',
      }
    })
}

export type NarrativeInput = { campaignName: string; summary: ValidationSummary }

/** Texte de synthèse déterministe, utilisé seul (plan Gratuit) ou en secours de la synthèse IA. */
export function buildFallbackNarrative({ campaignName, summary }: NarrativeInput): { summary: string; priorities: string[] } {
  if (summary.reportsCount === 0) return { summary: `Aucun rapport reçu pour ${campaignName} pour le moment.`, priorities: [] }
  const worst = summary.taskStats.filter((stat) => stat.severity).sort((a, b) => a.successRate - b.successRate)
  const lines = [`${summary.reportsCount} testeur(s) ont rendu un rapport pour ${campaignName}, avec un taux de réussite global de ${summary.overallSuccessRate} %.`]
  if (worst[0]) lines.push(`Le parcours le plus fragile est « ${worst[0].title} » (${worst[0].successRate} % de réussite).`)
  else lines.push('Aucune difficulté notable n’a été signalée sur les parcours testés.')
  if (summary.lowSample) lines.push(`Le nombre de rapports reste faible (moins de ${LOW_SAMPLE_THRESHOLD}) : lisez ces résultats comme des indices, pas comme des certitudes.`)
  return { summary: lines.join(' '), priorities: worst.slice(0, 3).map((stat) => `${stat.title} : ${stat.successRate} % de réussite`) }
}
