import { parseOptionalProjectUrl } from '@/lib/projects/url'
import {
  CAMPAIGN_CATEGORIES, CAMPAIGN_STAGES, type ApplicationStatus, type CampaignStatus,
} from './constants'
import { GRADES, type Grade } from './grades'

export type CampaignTaskInput = { title: string; instructions: string | null }
export type CampaignInput = {
  site_id: string
  name: string
  saas_url: string
  description: string
  category: string
  stage: string
  testers_wanted: number
  min_grade: Grade
  visibility: 'public' | 'private'
  target_profile: string | null
  perk_text: string | null
  perk_reveal: string | null
  demo_access: string | null
  tasks: CampaignTaskInput[]
}

const MAX_TASKS = 8

function text(value: unknown, min: number, max: number): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length >= min && trimmed.length <= max ? trimmed : null
}
function optionalText(value: unknown, max: number): { ok: true; value: string | null } | { ok: false } {
  if (value == null || value === '') return { ok: true, value: null }
  if (typeof value !== 'string') return { ok: false }
  const trimmed = value.trim()
  if (trimmed.length > max) return { ok: false }
  return { ok: true, value: trimmed || null }
}

/** Valide et normalise le corps d'une campagne. Retourne un message d'erreur lisible sinon. */
export function parseCampaignInput(body: unknown, options: { requireSite?: boolean } = {}): { ok: true; value: CampaignInput } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Données invalides.' }
  const raw = body as Record<string, unknown>
  const siteId = typeof raw.site_id === 'string' ? raw.site_id : ''
  if (options.requireSite !== false && !/^[0-9a-f-]{36}$/i.test(siteId)) return { ok: false, error: 'Choisissez un projet.' }
  const name = text(raw.name, 3, 120)
  if (!name) return { ok: false, error: 'Le nom doit contenir entre 3 et 120 caractères.' }
  const url = parseOptionalProjectUrl(raw.saas_url)
  if (url.error || !url.url) return { ok: false, error: url.error ?? 'Indiquez l’adresse du SaaS à tester.' }
  const description = text(raw.description, 10, 2000)
  if (!description) return { ok: false, error: 'Décrivez votre produit (10 à 2 000 caractères).' }
  const category = typeof raw.category === 'string' && (CAMPAIGN_CATEGORIES as readonly string[]).includes(raw.category) ? raw.category : null
  if (!category) return { ok: false, error: 'Choisissez une catégorie.' }
  const stage = typeof raw.stage === 'string' && (CAMPAIGN_STAGES as readonly string[]).includes(raw.stage) ? raw.stage : null
  if (!stage) return { ok: false, error: 'Choisissez le stade du produit.' }
  const wanted = Number(raw.testers_wanted)
  if (!Number.isInteger(wanted) || wanted < 1 || wanted > 500) return { ok: false, error: 'Le nombre de testeurs doit être compris entre 1 et 500.' }
  const minGrade = raw.min_grade == null || raw.min_grade === '' ? 'explorer' : raw.min_grade
  if (typeof minGrade !== 'string' || !(GRADES as readonly string[]).includes(minGrade)) return { ok: false, error: 'Grade minimum invalide.' }
  const visibility = raw.visibility == null || raw.visibility === '' ? 'public' : raw.visibility
  if (visibility !== 'public' && visibility !== 'private') return { ok: false, error: 'Visibilité invalide.' }
  const target = optionalText(raw.target_profile, 500)
  const perk = optionalText(raw.perk_text, 300)
  const demo = optionalText(raw.demo_access, 500)
  const reveal = optionalText(raw.perk_reveal, 300)
  if (!target.ok || !perk.ok || !demo.ok || !reveal.ok) return { ok: false, error: 'Un des champs facultatifs est trop long.' }

  const rawTasks = Array.isArray(raw.tasks) ? raw.tasks : []
  const tasks: CampaignTaskInput[] = []
  for (const item of rawTasks) {
    if (!item || typeof item !== 'object') return { ok: false, error: 'Tâche invalide.' }
    const title = text((item as Record<string, unknown>).title, 3, 140)
    if (!title) return { ok: false, error: 'Chaque tâche doit avoir un titre de 3 à 140 caractères.' }
    const instructions = optionalText((item as Record<string, unknown>).instructions, 1000)
    if (!instructions.ok) return { ok: false, error: 'Les consignes d’une tâche sont trop longues.' }
    tasks.push({ title, instructions: instructions.value })
  }
  if (tasks.length < 1) return { ok: false, error: 'Ajoutez au moins une tâche à tester.' }
  if (tasks.length > MAX_TASKS) return { ok: false, error: `Une campagne compte ${MAX_TASKS} tâches au maximum.` }

  return {
    ok: true,
    value: {
      site_id: siteId, name, saas_url: url.url, description, category, stage,
      testers_wanted: wanted, min_grade: minGrade as Grade, visibility, target_profile: target.value, perk_text: perk.value, perk_reveal: reveal.value, demo_access: demo.value, tasks,
    },
  }
}

// ---- Transitions de statut -------------------------------------------------------------------

const CAMPAIGN_TRANSITIONS: Record<CampaignStatus, CampaignStatus[]> = {
  draft: ['pending_review'],
  pending_review: ['active', 'rejected', 'draft'],
  active: ['paused', 'completed'],
  paused: ['active', 'completed'],
  completed: [],
  rejected: ['draft', 'pending_review'],
}

export function canTransitionCampaign(from: CampaignStatus, to: CampaignStatus): boolean {
  return CAMPAIGN_TRANSITIONS[from]?.includes(to) ?? false
}
/** Une campagne ne se modifie en profondeur que tant qu'elle n'est pas en ligne. */
export function isCampaignEditable(status: CampaignStatus): boolean {
  return status === 'draft' || status === 'rejected'
}
/** Statuts qui occupent un emplacement de campagne dans le quota du plan. */
export const SLOT_STATUSES: CampaignStatus[] = ['pending_review', 'active', 'paused']

const APPLICATION_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  applied: ['accepted', 'rejected'],
  accepted: ['in_progress'],
  rejected: [],
  in_progress: ['submitted'],
  submitted: ['validated', 'flagged'],
  validated: [],
  flagged: ['validated'],
}
export function canTransitionApplication(from: ApplicationStatus, to: ApplicationStatus): boolean {
  return APPLICATION_TRANSITIONS[from]?.includes(to) ?? false
}
