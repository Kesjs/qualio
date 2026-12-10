'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

type Props =
  | { kind: 'campaign'; id: string }
  | { kind: 'report'; id: string }
  | { kind: 'tester'; id: string; suspended: boolean }

const BTN = 'min-h-11 rounded-lg border border-gray-200 px-3 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-white/10 dark:text-zinc-200 dark:hover:bg-white/[0.06]'
const PRIMARY = 'min-h-11 rounded-lg bg-[#ee6018] px-3 text-xs font-bold text-white disabled:opacity-50'

/** Actions de modération : approuver/refuser une campagne, réhabiliter un rapport, suspendre un testeur. */
export function AdminTestingActions(props: Props) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function call(url: string, body: unknown) {
    setBusy(true)
    setError(null)
    try {
      const response = await fetch(url, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      const payload = await response.json().catch(() => null)
      if (!response.ok) setError(payload?.error ?? 'Action impossible.')
      else router.refresh()
    } catch {
      setError('Connexion impossible.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {props.kind === 'campaign' && (
        <>
          <button disabled={busy} className={PRIMARY} onClick={() => call(`/api/admin/testing/campaigns/${props.id}`, { action: 'approve' })}>Approuver</button>
          <button disabled={busy} className={BTN} onClick={() => { const reason = window.prompt('Motif du refus (visible par le créateur)') ; if (reason) void call(`/api/admin/testing/campaigns/${props.id}`, { action: 'reject', reason }) }}>Refuser</button>
        </>
      )}
      {props.kind === 'report' && <button disabled={busy} className={BTN} onClick={() => call(`/api/admin/testing/reports/${props.id}`, { action: 'validate' })}>Réhabiliter le rapport</button>}
      {props.kind === 'tester' && <button disabled={busy} className={BTN} onClick={() => call(`/api/admin/testing/testers/${props.id}`, { action: props.suspended ? 'unsuspend' : 'suspend' })}>{props.suspended ? 'Réactiver' : 'Suspendre'}</button>}
      {error && <span role="alert" className="text-xs text-red-600">{error}</span>}
    </div>
  )
}
