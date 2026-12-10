import { CAMPAIGN_CATEGORIES, PRIORITY_WINDOW_HOURS, type CampaignCategory } from './constants'

export const GRADES = ['explorer', 'confirmed', 'specialist', 'elite'] as const
export type Grade = (typeof GRADES)[number]

export const GRADE_LABELS: Record<Grade, string> = {
  explorer: 'Explorateur',
  confirmed: 'Testeur Confirmé',
  specialist: 'Testeur Spécialiste',
  elite: 'Auditeur Élite',
}

export const GRADE_PERKS: Record<Grade, string[]> = {
  explorer: ['Accès aux campagnes publiques', 'Récompenses offertes par les créateurs (essais, abonnements, codes)', 'Un historique vérifié de vos tests'],
  confirmed: ['Accès 24 h avant les Explorateurs aux nouvelles campagnes', 'Campagnes réservées aux testeurs Confirmés et plus', 'Votre grade est visible des créateurs qui vous évaluent'],
  specialist: ['Campagnes réservées aux Spécialistes', 'Vos spécialisations par type d’application sont visibles des créateurs', 'Priorité naturelle sur les campagnes ciblées'],
  elite: ['Campagnes d’audit réservées aux Élite', 'Le plus haut niveau de confiance auprès des créateurs', 'Un profil de référence : au moins 25 rapports validés'],
}

/** Seuils appliqués par le moteur de grades (source unique, testée). */
export const GRADE_RULES = {
  confirmed: { validated: 3, categories: 2 },
  specialist: { validated: 10, reliability: 0.8, categoryDepth: 3 },
  elite: { validated: 25, reliability: 0.9, maxFlagged: 2 },
  specializationDepth: 3,
  pointsPerValidated: 10,
  pointsPerFlagged: 5,
} as const

export function gradeRank(grade: Grade): number {
  return GRADES.indexOf(grade)
}

export function isGrade(value: unknown): value is Grade {
  return typeof value === 'string' && (GRADES as readonly string[]).includes(value)
}

export function isGradeAtLeast(grade: Grade, minimum: Grade): boolean {
  return gradeRank(grade) >= gradeRank(minimum)
}

export type ReportOutcome = { category: string | null | undefined; status: 'validated' | 'flagged' }

export type TesterProgress = {
  validated: number
  flagged: number
  categoriesTested: number
  reliability: number
  points: number
  grade: Grade
  specializations: CampaignCategory[]
  categoryCounts: Record<string, number>
}

/** Part de rapports validés parmi les rapports jugés ; 1 tant qu'aucun rapport n'a été jugé. */
export function reliabilityRatio(validated: number, flagged: number): number {
  const judged = validated + flagged
  return judged === 0 ? 1 : validated / judged
}

/**
 * Calcule le grade, les points et les spécialisations d'un testeur à partir de ses rapports jugés.
 * Les rapports en attente ne comptent pas : seule la validation (créateur, automatique ou admin) fait progresser.
 */
export function computeTesterProgress(outcomes: ReportOutcome[]): TesterProgress {
  const categoryCounts: Record<string, number> = {}
  let validated = 0
  let flagged = 0
  for (const outcome of outcomes) {
    if (outcome.status === 'flagged') {
      flagged += 1
      continue
    }
    validated += 1
    const category = outcome.category && (CAMPAIGN_CATEGORIES as readonly string[]).includes(outcome.category) ? outcome.category : 'autre'
    categoryCounts[category] = (categoryCounts[category] ?? 0) + 1
  }
  const categoriesTested = Object.keys(categoryCounts).length
  const reliability = reliabilityRatio(validated, flagged)
  const deepest = Math.max(0, ...Object.values(categoryCounts))
  const specializations = (Object.entries(categoryCounts) as Array<[CampaignCategory, number]>)
    .filter(([, count]) => count >= GRADE_RULES.specializationDepth)
    .map(([category]) => category)
    .sort()

  let grade: Grade = 'explorer'
  if (validated >= GRADE_RULES.confirmed.validated && categoriesTested >= GRADE_RULES.confirmed.categories) grade = 'confirmed'
  if (grade === 'confirmed' && validated >= GRADE_RULES.specialist.validated && reliability >= GRADE_RULES.specialist.reliability && deepest >= GRADE_RULES.specialist.categoryDepth) grade = 'specialist'
  if (grade === 'specialist' && validated >= GRADE_RULES.elite.validated && reliability >= GRADE_RULES.elite.reliability && flagged <= GRADE_RULES.elite.maxFlagged) grade = 'elite'

  const points = Math.max(0, validated * GRADE_RULES.pointsPerValidated - flagged * GRADE_RULES.pointsPerFlagged)
  return { validated, flagged, categoriesTested, reliability, points, grade, specializations, categoryCounts }
}

/** Prochain palier et ce qu'il reste à faire, pour l'afficher dans l'espace testeur. */
export function nextGradeGoal(progress: TesterProgress): { next: Grade; remaining: string[] } | null {
  if (progress.grade === 'elite') return null
  const remaining: string[] = []
  if (progress.grade === 'explorer') {
    const rule = GRADE_RULES.confirmed
    if (progress.validated < rule.validated) remaining.push(`${rule.validated - progress.validated} rapport(s) validé(s) de plus`)
    if (progress.categoriesTested < rule.categories) remaining.push(`tester au moins ${rule.categories} types d’applications différents`)
    return { next: 'confirmed', remaining }
  }
  if (progress.grade === 'confirmed') {
    const rule = GRADE_RULES.specialist
    if (progress.validated < rule.validated) remaining.push(`${rule.validated - progress.validated} rapport(s) validé(s) de plus`)
    if (progress.reliability < rule.reliability) remaining.push(`fiabilité d’au moins ${Math.round(rule.reliability * 100)} %`)
    if (Math.max(0, ...Object.values(progress.categoryCounts)) < rule.categoryDepth) remaining.push(`${rule.categoryDepth} rapports validés dans une même catégorie`)
    return { next: 'specialist', remaining }
  }
  const rule = GRADE_RULES.elite
  if (progress.validated < rule.validated) remaining.push(`${rule.validated - progress.validated} rapport(s) validé(s) de plus`)
  if (progress.reliability < rule.reliability) remaining.push(`fiabilité d’au moins ${Math.round(rule.reliability * 100)} %`)
  if (progress.flagged > rule.maxFlagged) remaining.push(`pas plus de ${rule.maxFlagged} rapports signalés`)
  return { next: 'elite', remaining }
}

export type CampaignAccessInput = {
  status: string
  visibility: string
  min_grade: string
  published_at: string | null
}

/**
 * Un testeur voit-il cette campagne dans le catalogue ?
 * - seule une campagne active est visible ;
 * - une bêta privée est réservée au grade Spécialiste et au-dessus ;
 * - les nouvelles campagnes publiques passent 24 h en priorité Confirmé+ avant d'être visibles des Explorateurs.
 */
export function isCampaignVisibleToGrade(campaign: CampaignAccessInput, grade: Grade, now = Date.now()): boolean {
  if (campaign.status !== 'active') return false
  if (campaign.visibility === 'private' && !isGradeAtLeast(grade, 'specialist')) return false
  if (grade === 'explorer' && campaign.visibility === 'public' && campaign.published_at) {
    const opensForExplorers = Date.parse(campaign.published_at) + PRIORITY_WINDOW_HOURS * 3600_000
    if (Number.isFinite(opensForExplorers) && now < opensForExplorers) return false
  }
  return true
}

/** Un testeur peut-il candidater (grade minimum demandé, compte non suspendu) ? */
export function canApplyToCampaign(campaign: CampaignAccessInput, grade: Grade, suspended = false, now = Date.now()): { ok: true } | { ok: false; reason: string } {
  if (suspended) return { ok: false, reason: 'Votre compte testeur est suspendu.' }
  if (!isCampaignVisibleToGrade(campaign, grade, now)) return { ok: false, reason: 'Cette campagne n’est pas disponible pour votre profil.' }
  if (!isGrade(campaign.min_grade) || !isGradeAtLeast(grade, campaign.min_grade)) {
    return { ok: false, reason: `Cette campagne demande le grade ${isGrade(campaign.min_grade) ? GRADE_LABELS[campaign.min_grade] : 'supérieur'} minimum.` }
  }
  return { ok: true }
}
