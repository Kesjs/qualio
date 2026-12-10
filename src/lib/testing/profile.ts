import { BROWSERS, CAMPAIGN_CATEGORIES, DEVICES, DIGITAL_LEVELS } from './constants'

export type TesterProfileInput = {
  display_name: string
  interests: string[]
  categories: string[]
  digital_level: string
  devices: string[]
  browsers: string[]
  country: string | null
  public_profile: boolean
}

function pick(value: unknown, allowed: readonly string[], max: number): string[] | null {
  if (value == null) return []
  if (!Array.isArray(value)) return null
  const out: string[] = []
  for (const item of value) {
    if (typeof item !== 'string' || !allowed.includes(item)) return null
    if (!out.includes(item)) out.push(item)
  }
  return out.length <= max ? out : null
}

/** Profil testeur : centres d'intérêt libres (courts), catégories/appareils/navigateurs parmi des listes connues. */
export function parseTesterProfile(body: unknown): { ok: true; value: TesterProfileInput } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Données invalides.' }
  const raw = body as Record<string, unknown>
  const name = typeof raw.display_name === 'string' ? raw.display_name.trim() : ''
  if (name.length < 2 || name.length > 60) return { ok: false, error: 'Votre nom d’affichage doit contenir entre 2 et 60 caractères.' }
  const interestsRaw = raw.interests == null ? [] : raw.interests
  if (!Array.isArray(interestsRaw) || interestsRaw.length > 10 || interestsRaw.some((i) => typeof i !== 'string' || i.trim().length < 2 || i.trim().length > 40)) {
    return { ok: false, error: 'Indiquez 10 centres d’intérêt au maximum (40 caractères chacun).' }
  }
  const interests = [...new Set((interestsRaw as string[]).map((i) => i.trim()))]
  const categories = pick(raw.categories, CAMPAIGN_CATEGORIES, CAMPAIGN_CATEGORIES.length)
  if (!categories) return { ok: false, error: 'Catégories invalides.' }
  const level = typeof raw.digital_level === 'string' && (DIGITAL_LEVELS as readonly string[]).includes(raw.digital_level) ? raw.digital_level : null
  if (!level) return { ok: false, error: 'Choisissez votre niveau numérique.' }
  const devices = pick(raw.devices, DEVICES, DEVICES.length)
  const browsers = pick(raw.browsers, BROWSERS, BROWSERS.length)
  if (!devices || !devices.length) return { ok: false, error: 'Indiquez au moins un appareil.' }
  if (!browsers || !browsers.length) return { ok: false, error: 'Indiquez au moins un navigateur.' }
  const country = typeof raw.country === 'string' && raw.country.trim() ? raw.country.trim().slice(0, 60) : null
  return { ok: true, value: { display_name: name, interests, categories, digital_level: level, devices, browsers, country, public_profile: raw.public_profile === true } }
}
