'use client'

import { FormEvent, useState } from 'react'
import { CAMPAIGN_CATEGORIES, CAMPAIGN_STAGES, CATEGORY_LABELS, STAGE_LABELS } from '@/lib/testing/constants'
import { GRADES, GRADE_LABELS } from '@/lib/testing/grades'
import { ErrorNote, inputClass, labelClass, primaryButton, secondaryButton, sendJson, useApi, cardClass } from './ui'

type Site = { id: string; name: string | null; url: string | null }
export type CampaignFormValues = {
  site_id?: string; name: string; saas_url: string; description: string; category: string; stage: string; testers_wanted: number
  min_grade: string; visibility: string; target_profile: string; perk_text: string; perk_reveal: string; demo_access: string
  tasks: Array<{ title: string; instructions: string }>
}

const empty: CampaignFormValues = {
  name: '', saas_url: '', description: '', category: 'saas_b2b', stage: 'beta', testers_wanted: 5, min_grade: 'explorer', visibility: 'public',
  target_profile: '', perk_text: '', perk_reveal: '', demo_access: '', tasks: [{ title: '', instructions: '' }],
}

/** Création et édition d'une campagne : infos du produit, tâches à tester, ciblage, récompense. */
export function CampaignForm({ campaignId, initial, onDone }: { campaignId?: string; initial?: Partial<CampaignFormValues>; onDone: (id: string) => void }) {
  const sites = useApi<Site[]>(campaignId ? null : '/api/sites')
  const [values, setValues] = useState<CampaignFormValues>({ ...empty, ...initial, tasks: initial?.tasks?.length ? initial.tasks : empty.tasks })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = <K extends keyof CampaignFormValues>(key: K, value: CampaignFormValues[K]) => setValues((v) => ({ ...v, [key]: value }))
  const siteId = values.site_id ?? sites.data?.[0]?.id ?? ''

  function updateTask(index: number, change: Partial<{ title: string; instructions: string }>) {
    set('tasks', values.tasks.map((task, i) => (i === index ? { ...task, ...change } : task)))
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    const payload = { ...values, site_id: siteId, tasks: values.tasks.filter((t) => t.title.trim()) }
    const result = campaignId
      ? await sendJson(`/api/testing/campaigns/${campaignId}`, 'PATCH', { action: 'update', ...payload })
      : await sendJson('/api/testing/campaigns', 'POST', payload)
    setBusy(false)
    if (!result.ok) return setError(result.error)
    onDone(campaignId ?? result.data.id)
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className={`${cardClass} space-y-5`}>
        <h2 className="font-semibold">Le produit à tester</h2>
        {!campaignId && (
          <label className={labelClass}>Projet Qualio
            <select required value={siteId} onChange={(e) => set('site_id', e.target.value)} className={inputClass}>{(sites.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name || s.url || 'Projet sans nom'}</option>)}</select>
          </label>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          <label className={labelClass}>Nom de la campagne<input required minLength={3} maxLength={120} value={values.name} onChange={(e) => set('name', e.target.value)} placeholder="FactureFlow — bêta v0.3" className={inputClass} /></label>
          <label className={labelClass}>Adresse du SaaS<input required inputMode="url" value={values.saas_url} onChange={(e) => set('saas_url', e.target.value)} placeholder="https://mon-saas.com" className={inputClass} /></label>
        </div>
        <label className={labelClass}>Présentation du produit et de ses fonctionnalités<textarea required minLength={10} maxLength={2000} rows={4} value={values.description} onChange={(e) => set('description', e.target.value)} className={inputClass} /></label>
        <div className="grid gap-5 sm:grid-cols-3">
          <label className={labelClass}>Catégorie<select value={values.category} onChange={(e) => set('category', e.target.value)} className={inputClass}>{CAMPAIGN_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}</select></label>
          <label className={labelClass}>Stade<select value={values.stage} onChange={(e) => set('stage', e.target.value)} className={inputClass}>{CAMPAIGN_STAGES.map((s) => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}</select></label>
          <label className={labelClass}>Testeurs recherchés<input type="number" min={1} max={500} required value={values.testers_wanted} onChange={(e) => set('testers_wanted', Number(e.target.value))} className={inputClass} /></label>
        </div>
        <label className={labelClass}>Accès de démonstration <span className="font-normal text-gray-500">(compte test, jamais de vraies données)</span><textarea maxLength={500} rows={2} value={values.demo_access} onChange={(e) => set('demo_access', e.target.value)} className={inputClass} /></label>
      </div>

      <div className={`${cardClass} space-y-4`}>
        <div><h2 className="font-semibold">Parcours à tester</h2><p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">1 à 8 tâches courtes, par exemple « S’inscrire », « Créer un client », « Générer une facture ».</p></div>
        {values.tasks.map((task, index) => (
          <div key={index} className="space-y-2 rounded-xl border border-gray-200/80 p-3 dark:border-white/[0.08]">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#ee6018]">{index + 1}</span>
              <input aria-label={`Titre de la tâche ${index + 1}`} maxLength={140} value={task.title} onChange={(e) => updateTask(index, { title: e.target.value })} placeholder="Titre de la tâche" className={`${inputClass} mt-0`} />
              {values.tasks.length > 1 && <button type="button" onClick={() => set('tasks', values.tasks.filter((_, i) => i !== index))} aria-label={`Supprimer la tâche ${index + 1}`} className="min-h-10 rounded-lg px-3 text-sm text-red-600">✕</button>}
            </div>
            <textarea aria-label={`Consignes de la tâche ${index + 1}`} rows={2} maxLength={1000} value={task.instructions} onChange={(e) => updateTask(index, { instructions: e.target.value })} placeholder="Consignes (facultatif)" className={`${inputClass} mt-0`} />
          </div>
        ))}
        {values.tasks.length < 8 && <button type="button" onClick={() => set('tasks', [...values.tasks, { title: '', instructions: '' }])} className={secondaryButton}>+ Ajouter une tâche</button>}
      </div>

      <div className={`${cardClass} space-y-5`}>
        <h2 className="font-semibold">Profil des testeurs et récompense</h2>
        <label className={labelClass}>Profil souhaité <span className="font-normal text-gray-500">(facultatif)</span><textarea maxLength={500} rows={2} value={values.target_profile} onChange={(e) => set('target_profile', e.target.value)} placeholder="Freelances, gérants de PME, utilisateurs mobiles…" className={inputClass} /></label>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className={labelClass}>Grade minimum<select value={values.min_grade} onChange={(e) => set('min_grade', e.target.value)} className={inputClass}>{GRADES.map((g) => <option key={g} value={g}>{GRADE_LABELS[g]}</option>)}</select><span className="mt-1 block text-xs font-normal text-gray-500">Le ciblage par grade est inclus à partir du plan Pro.</span></label>
          <label className={labelClass}>Visibilité<select value={values.visibility} onChange={(e) => set('visibility', e.target.value)} className={inputClass}><option value="public">Publique</option><option value="private">Bêta privée (Spécialistes et plus, plan Agence)</option></select></label>
        </div>
        <label className={labelClass}>Récompense offerte aux testeurs <span className="font-normal text-gray-500">(recommandé)</span><input maxLength={300} value={values.perk_text} onChange={(e) => set('perk_text', e.target.value)} placeholder="3 mois offerts, -50 % à vie pour les 10 premiers…" className={inputClass} /></label>
        <label className={labelClass}>Code ou lien de la récompense <span className="font-normal text-gray-500">(facultatif)</span><input maxLength={300} value={values.perk_reveal} onChange={(e) => set('perk_reveal', e.target.value)} placeholder="Code promo FONDATEUR50 ou lien d’activation" className={inputClass} /><span className="mt-1 block text-xs font-normal text-gray-500">Révélé automatiquement au testeur (page et e-mail) quand son rapport est validé. Jamais visible avant.</span></label>
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}
      <button disabled={busy || (!campaignId && !siteId)} className={primaryButton}>{busy ? 'Enregistrement…' : campaignId ? 'Enregistrer les modifications' : 'Créer le brouillon'}</button>
    </form>
  )
}
