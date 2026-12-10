/** Constantes partagées de la plateforme de test (campagnes, testeurs, rapports). */

export const CAMPAIGN_CATEGORIES = ['saas_b2b', 'finance', 'ia', 'ecommerce', 'productivite', 'mobile_web', 'education', 'autre'] as const
export type CampaignCategory = (typeof CAMPAIGN_CATEGORIES)[number]
export const CATEGORY_LABELS: Record<CampaignCategory, string> = {
  saas_b2b: 'SaaS B2B',
  finance: 'Facturation & finance',
  ia: 'Outils IA',
  ecommerce: 'E-commerce',
  productivite: 'Productivité',
  mobile_web: 'Mobile web',
  education: 'Éducation',
  autre: 'Autre',
}

export const CAMPAIGN_STAGES = ['prototype', 'beta', 'ready'] as const
export type CampaignStage = (typeof CAMPAIGN_STAGES)[number]
export const STAGE_LABELS: Record<CampaignStage, string> = { prototype: 'Prototype', beta: 'Bêta', ready: 'Prêt à lancer' }

export const CAMPAIGN_STATUSES = ['draft', 'pending_review', 'active', 'paused', 'completed', 'rejected'] as const
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number]
export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, string> = {
  draft: 'Brouillon',
  pending_review: 'En modération',
  active: 'En cours',
  paused: 'En pause',
  completed: 'Terminée',
  rejected: 'Refusée',
}

export const APPLICATION_STATUSES = ['applied', 'accepted', 'rejected', 'in_progress', 'submitted', 'validated', 'flagged'] as const
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]
export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  applied: 'Candidature envoyée',
  accepted: 'Accepté',
  rejected: 'Refusé',
  in_progress: 'Test en cours',
  submitted: 'Rapport envoyé',
  validated: 'Rapport validé',
  flagged: 'Rapport signalé',
}

export const TASK_RESULTS = ['success', 'difficult', 'impossible'] as const
export type TaskResult = (typeof TASK_RESULTS)[number]
export const TASK_RESULT_LABELS: Record<TaskResult, string> = { success: 'Réussi', difficult: 'Réussi avec difficulté', impossible: 'Impossible' }

export const INTERESTS = ['continue', 'free_trial', 'demo', 'info', 'no_contact'] as const
export type Interest = (typeof INTERESTS)[number]
export const INTEREST_LABELS: Record<Interest, string> = {
  continue: 'Continuer à découvrir le produit',
  free_trial: 'Bénéficier d’un essai gratuit',
  demo: 'Obtenir une démonstration',
  info: 'Recevoir des informations sur les offres',
  no_contact: 'Ne pas être recontacté',
}

export const DIGITAL_LEVELS = ['beginner', 'intermediate', 'advanced'] as const
export type DigitalLevel = (typeof DIGITAL_LEVELS)[number]
export const DIGITAL_LEVEL_LABELS: Record<DigitalLevel, string> = { beginner: 'Débutant', intermediate: 'Intermédiaire', advanced: 'Avancé' }

export const DEVICES = ['iPhone', 'Android', 'iPad / tablette', 'Mac', 'Windows', 'Linux'] as const
export const BROWSERS = ['Chrome', 'Safari', 'Firefox', 'Edge', 'Brave', 'Opera', 'Samsung Internet'] as const

/** Délai de validation automatique d'un rapport sans réponse du créateur (protège le testeur). */
export const AUTO_VALIDATE_AFTER_DAYS = 7
/** Avance accordée aux testeurs Confirmé et au-dessus sur les nouvelles campagnes publiques. */
export const PRIORITY_WINDOW_HOURS = 24
