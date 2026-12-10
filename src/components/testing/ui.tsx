'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { APPLICATION_STATUS_LABELS, CAMPAIGN_STATUS_LABELS, type ApplicationStatus, type CampaignStatus } from '@/lib/testing/constants'
import { GRADE_LABELS, type Grade } from '@/lib/testing/grades'

export const cardClass = 'rounded-2xl border border-gray-200/80 bg-white p-5 dark:border-white/[0.08] dark:bg-[#181B21]'
export const inputClass = 'mt-2 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm font-normal text-gray-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-100'
export const primaryButton = 'inline-flex min-h-11 items-center justify-center rounded-lg bg-[#ee6018] px-5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50'
export const secondaryButton = 'inline-flex min-h-11 items-center justify-center rounded-lg border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-white/10 dark:bg-transparent dark:text-zinc-200 dark:hover:bg-white/[0.04]'
export const labelClass = 'block text-sm font-semibold text-gray-800 dark:text-zinc-200'

export type ApiState<T> = { data: T | null; error: string | null; code: string | null; loading: boolean; reload: () => void }

/** Charge une route JSON et la rafraîchit à intervalle régulier (suivi synchronisé entre créateur et testeur). */
export function useApi<T>(url: string | null, pollMs = 0): ApiState<T> {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [code, setCode] = useState<string | null>(null)
  const [loading, setLoading] = useState(Boolean(url))
  const urlRef = useRef(url)
  urlRef.current = url

  const load = useCallback(async () => {
    const target = urlRef.current
    if (!target) return
    try {
      const response = await fetch(target, { cache: 'no-store' })
      const payload = await response.json().catch(() => null)
      if (urlRef.current !== target) return
      if (!response.ok) {
        setError(payload?.error ?? 'Impossible de charger les données.')
        setCode(payload?.code ?? null)
      } else {
        setData(payload as T)
        setError(null)
        setCode(null)
      }
    } catch {
      setError('Connexion impossible. Vérifiez votre réseau.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    setLoading(Boolean(url))
    void load()
  }, [url, load])

  useEffect(() => {
    if (!pollMs || !url) return
    const timer = setInterval(() => { if (document.visibilityState === 'visible') void load() }, pollMs)
    return () => clearInterval(timer)
  }, [pollMs, url, load])

  return { data, error, code, loading, reload: () => void load() }
}

/** Appel d'écriture : retourne l'erreur lisible ou null. */
export async function sendJson(url: string, method: 'POST' | 'PATCH' | 'PUT' | 'DELETE', body?: unknown): Promise<{ ok: boolean; error: string | null; data: any }> {
  try {
    const response = await fetch(url, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
    const data = await response.json().catch(() => null)
    return { ok: response.ok, error: response.ok ? null : data?.error ?? 'Une erreur est survenue.', data }
  } catch {
    return { ok: false, error: 'Connexion impossible. Vérifiez votre réseau.', data: null }
  }
}

const TONES: Record<string, string> = {
  gray: 'bg-gray-100 text-gray-700 dark:bg-white/[0.08] dark:text-zinc-300',
  orange: 'bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300',
  green: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  red: 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300',
  blue: 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
}
export function Badge({ children, tone = 'gray' }: { children: React.ReactNode; tone?: keyof typeof TONES }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${TONES[tone]}`}>{children}</span>
}

export function CampaignStatusBadge({ status }: { status: CampaignStatus }) {
  const tone = status === 'active' ? 'green' : status === 'rejected' ? 'red' : status === 'pending_review' ? 'orange' : status === 'paused' ? 'blue' : 'gray'
  return <Badge tone={tone}>{CAMPAIGN_STATUS_LABELS[status]}</Badge>
}
export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const tone = status === 'validated' ? 'green' : status === 'flagged' || status === 'rejected' ? 'red' : status === 'accepted' || status === 'in_progress' ? 'blue' : status === 'submitted' ? 'orange' : 'gray'
  return <Badge tone={tone}>{APPLICATION_STATUS_LABELS[status]}</Badge>
}
export function GradeBadge({ grade }: { grade: Grade }) {
  const tone = grade === 'elite' ? 'orange' : grade === 'specialist' ? 'blue' : grade === 'confirmed' ? 'green' : 'gray'
  return <Badge tone={tone}>{GRADE_LABELS[grade]}</Badge>
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  return <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800 dark:bg-red-500/10 dark:text-red-300">{children}</p>
}
export function Loading({ label = 'Chargement…' }: { label?: string }) {
  return <p role="status" className="py-10 text-center text-sm text-gray-500 dark:text-zinc-400">{label}</p>
}
export function PageHeader({ eyebrow, title, subtitle, action }: { eyebrow?: string; title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#ee6018]">{eyebrow}</p>}
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-gray-950 dark:text-white md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500 dark:text-zinc-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
export function formatDate(value: string | null | undefined) {
  return value ? new Date(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
}
