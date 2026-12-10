import { BILLING_PLANS, type PlanId } from '@/lib/billing/plans'
import { isGradeAtLeast, type Grade } from './grades'

export type CampaignPolicyInput = { testers_wanted: number; min_grade: Grade; visibility: 'public' | 'private' }

/** Vérifie une campagne contre les limites du plan (emplacements, testeurs, ciblage, bêta privée). */
export function checkCampaignAgainstPlan(plan: PlanId, input: CampaignPolicyInput, slotsUsed: number, options: { excludeSelf?: boolean } = {}): { ok: true } | { ok: false; error: string; code: 'slots' | 'testers' | 'targeting' | 'private' } {
  const limits = BILLING_PLANS[plan].testing
  const used = options.excludeSelf ? Math.max(0, slotsUsed - 1) : slotsUsed
  if (used >= limits.activeCampaigns) {
    return { ok: false, code: 'slots', error: `Votre plan ${BILLING_PLANS[plan].label} inclut ${limits.activeCampaigns} campagne(s) en ligne à la fois. Terminez-en une ou passez à un plan supérieur.` }
  }
  if (input.testers_wanted > limits.testersPerCampaign) {
    return { ok: false, code: 'testers', error: `Votre plan ${BILLING_PLANS[plan].label} permet jusqu’à ${limits.testersPerCampaign} testeurs par campagne.` }
  }
  if (!limits.gradeTargeting && isGradeAtLeast(input.min_grade, 'confirmed')) {
    return { ok: false, code: 'targeting', error: 'Le ciblage par grade de testeur est disponible à partir du plan Pro.' }
  }
  if (input.visibility === 'private' && !limits.privateCampaigns) {
    return { ok: false, code: 'private', error: 'Les bêtas privées sont réservées au plan Agence.' }
  }
  return { ok: true }
}

export function canUseAiValidationReport(plan: PlanId) {
  return BILLING_PLANS[plan].testing.aiValidationReport
}
export function canSeeLeadDetails(plan: PlanId) {
  return BILLING_PLANS[plan].testing.leadsExport
}
