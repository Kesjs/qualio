'use client'

import { FormEvent, useState } from 'react'
import { INTERESTS, INTEREST_LABELS, TASK_RESULTS, TASK_RESULT_LABELS, type Interest, type TaskResult } from '@/lib/testing/constants'
import { ErrorNote, inputClass, labelClass, primaryButton, sendJson, cardClass } from './ui'

export type ReportTask = { id: string; position: number; title: string; instructions: string | null }
type TaskAnswer = { result: TaskResult | ''; difficulty: string; issues: string; repro_steps: string; expected: string; actual: string; suggestion: string; attachment_url: string }
const emptyAnswer: TaskAnswer = { result: '', difficulty: '', issues: '', repro_steps: '', expected: '', actual: '', suggestion: '', attachment_url: '' }

/** Formulaire de rapport structuré : une carte par tâche, puis navigateur/appareil, impressions et choix de contact. */
export function ReportForm({ applicationId, tasks, defaults, onSent }: { applicationId: string; tasks: ReportTask[]; defaults: { browser: string; device: string }; onSent: () => void }) {
  const [answers, setAnswers] = useState<Record<string, TaskAnswer>>(() => Object.fromEntries(tasks.map((t) => [t.id, { ...emptyAnswer }])))
  const [browser, setBrowser] = useState(defaults.browser)
  const [device, setDevice] = useState(defaults.device)
  const [rating, setRating] = useState('')
  const [liked, setLiked] = useState('')
  const [impression, setImpression] = useState('')
  const [interest, setInterest] = useState<Interest | ''>('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const patch = (id: string, change: Partial<TaskAnswer>) => setAnswers((current) => ({ ...current, [id]: { ...current[id], ...change } }))

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!interest) return setError('Indiquez si vous souhaitez être recontacté.')
    for (const task of tasks) {
      const a = answers[task.id]
      if (!a.result) return setError(`Indiquez le résultat de la tâche « ${task.title} ».`)
      if (a.result !== 'success' && a.issues.trim().length < 3) return setError(`Décrivez le problème rencontré pour « ${task.title} ».`)
    }
    setBusy(true)
    const result = await sendJson(`/api/testing/tester/applications/${applicationId}/report`, 'POST', {
      browser, device, overall_rating: rating || null, liked, general_impression: impression, interest,
      tasks: tasks.map((task) => ({ task_id: task.id, ...answers[task.id] })),
    })
    setBusy(false)
    if (!result.ok) return setError(result.error)
    onSent()
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      {tasks.map((task, index) => {
        const a = answers[task.id]
        const trouble = a.result === 'difficult' || a.result === 'impossible'
        return (
          <fieldset key={task.id} className={`${cardClass} space-y-4`}>
            <legend className="px-1 text-sm font-bold text-[#ee6018]">Tâche {index + 1}</legend>
            <div><p className="font-semibold text-gray-950 dark:text-white">{task.title}</p>{task.instructions && <p className="mt-1 text-sm text-gray-600 dark:text-zinc-300">{task.instructions}</p>}</div>
            <div role="radiogroup" aria-label={`Résultat de la tâche ${index + 1}`} className="flex flex-wrap gap-2">
              {TASK_RESULTS.map((r) => <button key={r} type="button" role="radio" aria-checked={a.result === r} onClick={() => patch(task.id, { result: r })} className={`min-h-10 rounded-full border px-3.5 text-sm font-medium ${a.result === r ? 'border-[#ee6018] bg-orange-50 text-[#c2410c] dark:bg-orange-500/10 dark:text-orange-300' : 'border-gray-200 text-gray-600 dark:border-white/10 dark:text-zinc-300'}`}>{TASK_RESULT_LABELS[r]}</button>)}
            </div>
            {a.result && (
              <label className={labelClass}>Difficulté ressentie (1 facile – 5 très difficile)
                <select value={a.difficulty} onChange={(e) => patch(task.id, { difficulty: e.target.value })} className={inputClass}><option value="">—</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select>
              </label>
            )}
            {trouble && (
              <div className="space-y-4">
                <label className={labelClass}>Problème observé <span className="text-red-600">*</span><textarea rows={3} maxLength={2000} value={a.issues} onChange={(e) => patch(task.id, { issues: e.target.value })} className={inputClass} /></label>
                <label className={labelClass}>Étapes pour reproduire<textarea rows={3} maxLength={2000} value={a.repro_steps} onChange={(e) => patch(task.id, { repro_steps: e.target.value })} placeholder="1. J’ouvre… 2. Je clique sur…" className={inputClass} /></label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className={labelClass}>Résultat attendu<textarea rows={2} maxLength={1000} value={a.expected} onChange={(e) => patch(task.id, { expected: e.target.value })} className={inputClass} /></label>
                  <label className={labelClass}>Résultat obtenu<textarea rows={2} maxLength={1000} value={a.actual} onChange={(e) => patch(task.id, { actual: e.target.value })} className={inputClass} /></label>
                </div>
              </div>
            )}
            {a.result && (
              <>
                <label className={labelClass}>Suggestion d’amélioration <span className="font-normal text-gray-500">(facultatif)</span><textarea rows={2} maxLength={1000} value={a.suggestion} onChange={(e) => patch(task.id, { suggestion: e.target.value })} className={inputClass} /></label>
                <label className={labelClass}>Lien vers une capture d’écran ou une vidéo <span className="font-normal text-gray-500">(facultatif)</span><input type="url" inputMode="url" maxLength={500} value={a.attachment_url} onChange={(e) => patch(task.id, { attachment_url: e.target.value })} placeholder="https://…" className={inputClass} /></label>
              </>
            )}
          </fieldset>
        )
      })}

      <div className={`${cardClass} space-y-4`}>
        <h2 className="font-semibold">Votre environnement et vos impressions</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>Navigateur utilisé<input required minLength={2} maxLength={80} value={browser} onChange={(e) => setBrowser(e.target.value)} className={inputClass} /></label>
          <label className={labelClass}>Appareil utilisé<input required minLength={2} maxLength={80} value={device} onChange={(e) => setDevice(e.target.value)} className={inputClass} /></label>
        </div>
        <label className={labelClass}>Note globale du produit
          <select value={rating} onChange={(e) => setRating(e.target.value)} className={inputClass}><option value="">—</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} / 5</option>)}</select>
        </label>
        <label className={labelClass}>Ce que vous avez apprécié<textarea rows={2} maxLength={1000} value={liked} onChange={(e) => setLiked(e.target.value)} className={inputClass} /></label>
        <label className={labelClass}>Impression générale<textarea rows={3} maxLength={2000} value={impression} onChange={(e) => setImpression(e.target.value)} className={inputClass} /></label>
      </div>

      <fieldset className={`${cardClass} space-y-3`}>
        <legend className="px-1 font-semibold">Et après ? <span className="text-red-600">*</span></legend>
        <p className="text-sm text-gray-600 dark:text-zinc-300">Si vous choisissez une option de contact, le créateur pourra voir votre nom et votre e-mail. Choisissez « Ne pas être recontacté » pour rester anonyme.</p>
        {INTERESTS.map((value) => (
          <label key={value} className="flex min-h-10 items-center gap-3 text-sm"><input type="radio" name="interest" checked={interest === value} onChange={() => setInterest(value)} />{INTEREST_LABELS[value]}</label>
        ))}
      </fieldset>

      {error && <ErrorNote>{error}</ErrorNote>}
      <button disabled={busy} className={primaryButton}>{busy ? 'Envoi…' : 'Envoyer mon rapport'}</button>
    </form>
  )
}
