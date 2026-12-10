/** Source unique des offres, prix et limites vérifiées côté serveur (doc, chapitre 2). */
export const BILLING_PLANS = {
  free: {
    label: 'Gratuit',
    priceEur: 0,
    annualPriceEur: null,
    priceEnv: null,
    annualPriceEnv: null,
    projects: 1,
    /** Avis conservés (non archivés) par projet. */
    feedbackPerProject: 50,
    feedbackContinuityBuffer: 0,
    /** Quota de synthèses manuelles par projet sur une fenêtre glissante. */
    synthesisQuota: { count: 2, windowDays: 30 },
    synthesisCooldownHours: 0,
    /** Le widget sert de point d'entrée au Gratuit ; l'analyse reste limitée par le quota. */
    widget: true,
    showcaseMax: 3,
    hideShowcaseBranding: false,
    replyMonthlyLimit: 10,
    testing: { activeCampaigns: 1, testersPerCampaign: 5, gradeTargeting: false, privateCampaigns: false, aiValidationReport: false, leadsExport: false },
    // Texte affiché sur la landing et la page tarifs (doc 4.2). Les limites réellement appliquées sont les champs ci-dessus.
    features: ['1 projet', '50 avis analysés', '2 synthèses manuelles sur 30 jours', 'Lien de collecte, QR code, widget & CSV', 'Badge de note + mur de 3 avis sur votre site', '10 réponses IA par mois', 'Partage de tâches : copie, e-mail, CSV', '1 campagne de test (5 testeurs max)'],
  },
  pro: {
    label: 'Pro',
    priceEur: 19,
    annualPriceEur: 190,
    priceEnv: 'STRIPE_PRICE_PRO',
    annualPriceEnv: 'STRIPE_PRICE_PRO_ANNUAL',
    projects: 5,
    feedbackPerProject: 2000,
    /** Marge de continuité pour éviter une coupure brutale chez les premiers clients payants. */
    feedbackContinuityBuffer: 200,
    synthesisQuota: null,
    // 1 synthèse manuelle par jour et par projet, en plus de la synthèse automatique hebdomadaire.
    synthesisCooldownHours: 24,
    widget: true,
    showcaseMax: 12,
    hideShowcaseBranding: true,
    replyMonthlyLimit: 200,
    testing: { activeCampaigns: 5, testersPerCampaign: 30, gradeTargeting: true, privateCampaigns: false, aiValidationReport: true, leadsExport: true },
    features: ['5 projets', '2 000 avis par projet + 200 de marge de continuité', 'Synthèse automatique chaque semaine', 'Badge de note + mur jusqu’à 12 avis (sans mention Qualio)', '200 réponses IA par mois', 'Email du lundi & historique des décisions', 'Évolution des avis 14 jours après vos décisions', 'Partage de tâches par lien et PDF', '5 campagnes de test (30 testeurs) avec ciblage par grade', 'Rapport de validation IA et testeurs intéressés'],
  },
  agency: {
    label: 'Agence',
    priceEur: 49,
    annualPriceEur: 490,
    priceEnv: 'STRIPE_PRICE_AGENCY',
    annualPriceEnv: 'STRIPE_PRICE_AGENCY_ANNUAL',
    projects: 15,
    feedbackPerProject: 10000,
    /** Marge de continuité équivalente à 10 % de la capacité Agence. */
    feedbackContinuityBuffer: 1000,
    /** L'Agence garde au moins la cadence Pro, avec ses capacités multi-clients. */
    synthesisQuota: null,
    synthesisCooldownHours: 24,
    widget: true,
    showcaseMax: 12,
    hideShowcaseBranding: true,
    replyMonthlyLimit: 500,
    testing: { activeCampaigns: 20, testersPerCampaign: 100, gradeTargeting: true, privateCampaigns: true, aiValidationReport: true, leadsExport: true },
    features: [
      '15 projets clients',
      '10 000 avis par projet + 1 000 de marge de continuité',
      'Synthèse automatique chaque semaine',
      '1 synthèse manuelle par jour et par projet',
      'Badge & mur jusqu’à 12 avis (sans mention Qualio)',
      '500 réponses IA par mois',
      'Widget & lien de collecte sur 15 sites',
      'Rapport client partageable par lien & export CSV',
      '20 campagnes de test et ciblage des testeurs Élite',
      'Support prioritaire',
    ],
  },
} as const

/** Plafond d'avis importés lors d'un parcours d'onboarding pour garder de la capacité sur le plan Gratuit. */
export const ONBOARDING_IMPORT_LIMIT = 15

/** Avis du widget reçus au-delà de la limite du plan, conservés mais non analysés (plafond anti-abus). */
export const LOCKED_FEEDBACK_MAX = 100

export type PaidPlan = Exclude<keyof typeof BILLING_PLANS, 'free'>
export type PlanId = keyof typeof BILLING_PLANS
export type BillingInterval = 'month' | 'year'

export type SubscriptionForPlan = {
  plan?: unknown
  status?: unknown
  source?: unknown
  current_period_end?: string | null
}

export function isPaidPlan(value: unknown): value is PaidPlan {
  return value === 'pro' || value === 'agency'
}

export function isBillingInterval(value: unknown): value is BillingInterval {
  return value === 'month' || value === 'year'
}

function isExpired(value: string | null | undefined, now = Date.now()) {
  if (!value) return false
  const timestamp = Date.parse(value)
  return Number.isFinite(timestamp) && timestamp < now
}

/**
 * Plan réellement appliqué. Il n'y a plus d'essai Pro : sans abonnement, c'est Gratuit.
 * « trialing » reste toléré uniquement pour un abonnement Stripe (essai créé à la main dans Stripe).
 */
export function resolvePlan(subscription: SubscriptionForPlan | null | undefined, now = Date.now()): PlanId {
  if (!subscription) return 'free'
  const status = String(subscription.status ?? '')
  if (!['active', 'trialing'].includes(status)) return 'free'

  const source = String(subscription.source ?? 'stripe')
  if (source === 'manual' && isExpired(subscription.current_period_end, now)) return 'free'
  if (subscription.plan === 'agency') return 'agency'
  if (subscription.plan === 'pro') return 'pro'
  return 'free'
}

export function getPriceId(plan: PaidPlan, interval: BillingInterval = 'month') {
  const envKey = interval === 'year' ? BILLING_PLANS[plan].annualPriceEnv : BILLING_PLANS[plan].priceEnv
  return envKey ? process.env[envKey] ?? '' : ''
}

export function getPlanFromPriceId(priceId: string | null | undefined) {
  if (!priceId) return 'free' as const
  if (priceId === process.env.STRIPE_PRICE_AGENCY || priceId === process.env.STRIPE_PRICE_AGENCY_ANNUAL) return 'agency' as const
  if (priceId === process.env.STRIPE_PRICE_PRO || priceId === process.env.STRIPE_PRICE_PRO_ANNUAL) return 'pro' as const
  return 'free' as const
}

export function getIntervalFromPriceId(priceId: string | null | undefined): BillingInterval | null {
  if (!priceId) return null
  if (priceId === process.env.STRIPE_PRICE_PRO_ANNUAL || priceId === process.env.STRIPE_PRICE_AGENCY_ANNUAL) return 'year'
  if (priceId === process.env.STRIPE_PRICE_PRO || priceId === process.env.STRIPE_PRICE_AGENCY) return 'month'
  return null
}

/** Date à partir de laquelle une nouvelle synthèse manuelle est possible (null = dès maintenant). */
export function nextSynthesisAt(plan: PlanId, lastManualSynthesisAt: string | null | undefined, now = Date.now()): string | null {
  if (!lastManualSynthesisAt) return null
  const cooldown = BILLING_PLANS[plan].synthesisCooldownHours
  if (cooldown <= 0) return null
  const last = Date.parse(lastManualSynthesisAt)
  if (!Number.isFinite(last)) return null
  const next = last + cooldown * 3600_000
  return next > now ? new Date(next).toISOString() : null
}
