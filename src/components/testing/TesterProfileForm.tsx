'use client'

import { FormEvent, useState } from 'react'
import { BROWSERS, CAMPAIGN_CATEGORIES, CATEGORY_LABELS, DEVICES, DIGITAL_LEVELS, DIGITAL_LEVEL_LABELS } from '@/lib/testing/constants'
import { ErrorNote, inputClass, labelClass, primaryButton, sendJson } from './ui'

export type TesterProfileValues = { display_name: string; interests: string[]; categories: string[]; digital_level: string; devices: string[]; browsers: string[]; country: string | null }

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return <button type="button" role="checkbox" aria-checked={checked} onClick={onChange} className={`min-h-10 rounded-full border px-3.5 text-sm font-medium transition-colors ${checked ? 'border-[#ee6018] bg-orange-50 text-[#c2410c] dark:bg-orange-500/10 dark:text-orange-300' : 'border-gray-200 text-gray-600 dark:border-white/10 dark:text-zinc-300'}`}>{label}</button>
}
function toggle(list: string[], value: string) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
}

/** Profil testeur : utilisé à l'inscription (onboarding) et pour la mise à jour depuis « Mon profil ». */
export function TesterProfileForm({ initial, submitLabel, onSaved }: { initial?: Partial<TesterProfileValues>; submitLabel: string; onSaved: () => void }) {
  const [name, setName] = useState(initial?.display_name ?? '')
  const [interests, setInterests] = useState((initial?.interests ?? []).join(', '))
  const [categories, setCategories] = useState<string[]>(initial?.categories ?? [])
  const [level, setLevel] = useState(initial?.digital_level ?? 'intermediate')
  const [devices, setDevices] = useState<string[]>(initial?.devices ?? [])
  const [browsers, setBrowsers] = useState<string[]>(initial?.browsers ?? [])
  const [country, setCountry] = useState(initial?.country ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    const result = await sendJson('/api/testing/tester/profile', 'PUT', {
      display_name: name, interests: interests.split(',').map((item) => item.trim()).filter(Boolean), categories, digital_level: level, devices, browsers, country,
    })
    setBusy(false)
    if (!result.ok) return setError(result.error)
    onSaved()
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <label className={labelClass}>Nom affiché aux créateurs
        <input required minLength={2} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="Prénom ou pseudo" className={inputClass} />
      </label>
      <label className={labelClass}>Centres d’intérêt <span className="font-normal text-gray-500">(séparés par des virgules, 10 max)</span>
        <input value={interests} onChange={(e) => setInterests(e.target.value)} placeholder="facturation, IA, e-commerce" className={inputClass} />
      </label>
      <fieldset className="space-y-2"><legend className={labelClass}>Catégories de logiciels que vous maîtrisez ou appréciez</legend>
        <div className="flex flex-wrap gap-2">{CAMPAIGN_CATEGORIES.map((c) => <Toggle key={c} label={CATEGORY_LABELS[c]} checked={categories.includes(c)} onChange={() => setCategories(toggle(categories, c))} />)}</div>
      </fieldset>
      <label className={labelClass}>Niveau d’expérience numérique
        <select value={level} onChange={(e) => setLevel(e.target.value)} className={inputClass}>{DIGITAL_LEVELS.map((l) => <option key={l} value={l}>{DIGITAL_LEVEL_LABELS[l]}</option>)}</select>
      </label>
      <fieldset className="space-y-2"><legend className={labelClass}>Appareils utilisés</legend>
        <div className="flex flex-wrap gap-2">{DEVICES.map((d) => <Toggle key={d} label={d} checked={devices.includes(d)} onChange={() => setDevices(toggle(devices, d))} />)}</div>
      </fieldset>
      <fieldset className="space-y-2"><legend className={labelClass}>Navigateurs utilisés</legend>
        <div className="flex flex-wrap gap-2">{BROWSERS.map((b) => <Toggle key={b} label={b} checked={browsers.includes(b)} onChange={() => setBrowsers(toggle(browsers, b))} />)}</div>
      </fieldset>
      <label className={labelClass}>Pays <span className="font-normal text-gray-500">(facultatif)</span>
        <input maxLength={60} value={country} onChange={(e) => setCountry(e.target.value)} className={inputClass} />
      </label>
      {error && <ErrorNote>{error}</ErrorNote>}
      <button disabled={busy} className={primaryButton}>{busy ? 'Enregistrement…' : submitLabel}</button>
    </form>
  )
}
