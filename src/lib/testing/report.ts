import {
  BROWSERS, DEVICES, INTERESTS, TASK_RESULTS, type Interest, type TaskResult,
} from './constants'

export type ReportTaskInput = {
  task_id: string
  result: TaskResult
  difficulty: number | null
  issues: string | null
  repro_steps: string | null
  expected: string | null
  actual: string | null
  suggestion: string | null
  attachment_url: string | null
}
export type ReportInput = {
  browser: string
  device: string
  overall_rating: number | null
  liked: string | null
  general_impression: string | null
  interest: Interest
  tasks: ReportTaskInput[]
}

function opt(value: unknown, max: number): { ok: true; value: string | null } | { ok: false } {
  if (value == null || value === '') return { ok: true, value: null }
  if (typeof value !== 'string' || value.trim().length > max) return { ok: false }
  return { ok: true, value: value.trim() || null }
}

function attachment(value: unknown): { ok: true; value: string | null } | { ok: false } {
  if (value == null || value === '') return { ok: true, value: null }
  if (typeof value !== 'string' || value.length > 500) return { ok: false }
  try {
    const url = new URL(value.trim())
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return { ok: false }
    return { ok: true, value: url.toString() }
  } catch {
    return { ok: false }
  }
}

/**
 * Valide un rapport structuré. `expectedTaskIds` = tâches de la campagne : le rapport doit toutes les couvrir,
 * une seule fois, et un résultat « difficile » ou « impossible » exige de décrire le problème.
 */
export function parseReportInput(body: unknown, expectedTaskIds: string[]): { ok: true; value: ReportInput } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Données invalides.' }
  const raw = body as Record<string, unknown>
  const browser = typeof raw.browser === 'string' ? raw.browser.trim() : ''
  const device = typeof raw.device === 'string' ? raw.device.trim() : ''
  if (browser.length < 2 || browser.length > 80) return { ok: false, error: 'Indiquez le navigateur utilisé.' }
  if (device.length < 2 || device.length > 80) return { ok: false, error: 'Indiquez l’appareil utilisé.' }
  const rating = raw.overall_rating == null || raw.overall_rating === '' ? null : Number(raw.overall_rating)
  if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) return { ok: false, error: 'La note globale doit être comprise entre 1 et 5.' }
  const liked = opt(raw.liked, 1000)
  const impression = opt(raw.general_impression, 2000)
  if (!liked.ok || !impression.ok) return { ok: false, error: 'Un commentaire est trop long.' }
  const interest = typeof raw.interest === 'string' && (INTERESTS as readonly string[]).includes(raw.interest) ? (raw.interest as Interest) : null
  if (!interest) return { ok: false, error: 'Indiquez si vous souhaitez être recontacté.' }

  const rawTasks = Array.isArray(raw.tasks) ? raw.tasks : []
  const seen = new Set<string>()
  const tasks: ReportTaskInput[] = []
  for (const item of rawTasks) {
    if (!item || typeof item !== 'object') return { ok: false, error: 'Tâche invalide.' }
    const entry = item as Record<string, unknown>
    const taskId = typeof entry.task_id === 'string' ? entry.task_id : ''
    if (!expectedTaskIds.includes(taskId)) return { ok: false, error: 'Une tâche ne fait pas partie de cette campagne.' }
    if (seen.has(taskId)) return { ok: false, error: 'Une tâche est renseignée deux fois.' }
    seen.add(taskId)
    const result = typeof entry.result === 'string' && (TASK_RESULTS as readonly string[]).includes(entry.result) ? (entry.result as TaskResult) : null
    if (!result) return { ok: false, error: 'Indiquez le résultat de chaque tâche.' }
    const difficulty = entry.difficulty == null || entry.difficulty === '' ? null : Number(entry.difficulty)
    if (difficulty !== null && (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 5)) return { ok: false, error: 'La difficulté doit être comprise entre 1 et 5.' }
    const issues = opt(entry.issues, 2000)
    const repro = opt(entry.repro_steps, 2000)
    const expected = opt(entry.expected, 1000)
    const actual = opt(entry.actual, 1000)
    const suggestion = opt(entry.suggestion, 1000)
    const file = attachment(entry.attachment_url)
    if (!issues.ok || !repro.ok || !expected.ok || !actual.ok || !suggestion.ok) return { ok: false, error: 'Un champ de la tâche est trop long.' }
    if (!file.ok) return { ok: false, error: 'Le lien de capture ou de vidéo doit être une adresse http(s) valide.' }
    if (result !== 'success' && !issues.value) return { ok: false, error: 'Décrivez le problème rencontré pour les tâches difficiles ou impossibles.' }
    tasks.push({ task_id: taskId, result, difficulty, issues: issues.value, repro_steps: repro.value, expected: expected.value, actual: actual.value, suggestion: suggestion.value, attachment_url: file.value })
  }
  if (tasks.length !== expectedTaskIds.length) return { ok: false, error: 'Renseignez toutes les tâches de la campagne.' }
  return { ok: true, value: { browser, device, overall_rating: rating, liked: liked.value, general_impression: impression.value, interest, tasks } }
}

export const DEVICE_SUGGESTIONS = DEVICES
export const BROWSER_SUGGESTIONS = BROWSERS
