'use client'

import { confirmAction } from '@/components/dashboard/dialogs'
import { ColorField } from '@/components/dashboard/ColorField'

import { useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import QRCode from 'qrcode'
import { ArrowDownTrayIcon, ClipboardDocumentIcon, CheckIcon, ArrowTopRightOnSquareIcon } from '@heroicons/react/24/outline'
import { useInvalidateAll } from '@/lib/hooks/useDashboard'
import { analyzeCsv, CSV_MAX_BYTES, isCsvFileName, splitByContent, toCsv, type CsvAnalysis } from '@/lib/csv'
import { analyzePastedReviews, APP_STORE_COUNTRIES, type AppStoreApp } from '@/lib/admin/acquisition-reviews'
import { ColumnPickers, CsvPreview } from '@/components/dashboard/CsvPreview'
import { useProjectAccess } from '@/components/dashboard/useProjectAccess'
import { Banner, surface } from '@/components/dashboard/weekly/bricks'
import { EmptyState, focusRing, inputClass, PageHeader, pressable, primaryButton, secondaryButton, selectClass, Tabs } from '@/components/dashboard/ui'
import { Select } from '@/components/dashboard/Select'
import { WidgetGuide } from '@/components/dashboard/WidgetGuide'

type Tab = 'link' | 'showcase' | 'app_store' | 'pasted' | 'csv' | 'manual' | 'widget'
const TABS = [
  { id: 'link' as const, label: 'Lien & QR code' },
  { id: 'showcase' as const, label: 'Afficher sur mon site' },
  { id: 'app_store' as const, label: 'App Store' },
  { id: 'pasted' as const, label: 'Coller des avis' },
  { id: 'csv' as const, label: 'Fichier CSV' },
  { id: 'manual' as const, label: 'Saisie manuelle' },
  { id: 'widget' as const, label: 'Widget' },
]

export function CollectionPage() {
  const access = useProjectAccess()
  const [tab, setTab] = useState<Tab>('link')
  const tabs = TABS

  return (
    <div className="space-y-6 pb-16">
      <PageHeader eyebrow="Ajouter des avis" title="Collecte & affichage" description="Récoltez vos avis (lien, QR code, widget, CSV, saisie) et affichez vos meilleurs retours sur votre site." />

      {!access.isLoading && !access.activeSite ? (
        <EmptyState title="Aucun projet actif" body="Créez un projet pour importer des avis, en saisir ou installer le widget." href="/onboarding" label="Créer un projet" />
      ) : (
        <>
          {access.readOnly
            ? <Banner tone="warn" action={access.isFree ? <Link href="/pricing" className={primaryButton}>Passer à Pro</Link> : undefined}>{access.blockReason}</Banner>
            : access.blockReason && <Banner tone="warn" action={access.isFree ? <Link href="/pricing" className={primaryButton}>Passer à Pro</Link> : undefined}>{access.blockReason}</Banner>}

          <Tabs label="Mode d’ajout" tabs={tabs} value={tab} onChange={setTab} />

          <div role="tabpanel" aria-label={TABS.find((item) => item.id === tab)?.label} className="motion-safe:animate-[qualio-fade_200ms_ease-out]">
            <div hidden={tab !== 'link'}>
              <LinkPanel key={access.activeSite?.id} />
            </div>
            <div hidden={tab !== 'showcase'}>
              <ShowcasePanel key={access.activeSite?.id} />
            </div>
            <div hidden={tab !== 'app_store'}>
              <AppStorePanel />
            </div>
            <div hidden={tab !== 'pasted'}>
              <PastedPanel />
            </div>
            <div hidden={tab !== 'csv'}>
              <CsvPanel />
            </div>
            <div hidden={tab !== 'manual'}>
              <ManualPanel />
            </div>
            <div hidden={tab !== 'widget'}>
              <WidgetPanel key={access.activeSite?.id} />
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function notifyChange(message?: string) {
  window.dispatchEvent(new Event('app:refresh'))
  return message
}

/* ------------------------------------------------------------------ CSV */

function CsvPanel() {
  const access = useProjectAccess()
  const { invalidate } = useInvalidateAll()
  const draftKey = `qualio:csv-draft:${access.activeSite?.id ?? 'none'}`
  const [draftLoaded, setDraftLoaded] = useState(false)
  const [analysis, setAnalysis] = useState<CsvAnalysis | null>(() => readCsvDraft(draftKey)?.analysis ?? null)
  const [fileName, setFileName] = useState<string | null>(() => readCsvDraft(draftKey)?.fileName ?? null)
  const [fileBytes, setFileBytes] = useState<number | null>(() => readCsvDraft(draftKey)?.fileBytes ?? null)
  const [textCol, setTextCol] = useState(() => readCsvDraft(draftKey)?.textCol ?? -1)
  const [authorCol, setAuthorCol] = useState(() => readCsvDraft(draftKey)?.authorCol ?? -1)
  const [dateCol, setDateCol] = useState(() => readCsvDraft(draftKey)?.dateCol ?? -1)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const abortRef = useRef<AbortController | null>(null)
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const headers = analysis?.headers ?? []
  const split = useMemo(() => splitByContent(analysis?.rows ?? [], textCol, dateCol), [analysis, textCol, dateCol])
  const hasErrors = (analysis?.errors.length ?? 0) > 0
  const blocked = Boolean(access.blockReason) || !access.activeSite
  const remaining = access.site ? Math.max(0, access.site.feedbackLimit - access.site.feedback) : null

  useEffect(() => {
    const siteId = access.activeSite?.id
    if (!siteId) return
    const draft = readCsvDraft(`qualio:csv-draft:${siteId}`)
    if (draft) {
      setAnalysis(draft.analysis); setFileName(draft.fileName); setFileBytes(draft.fileBytes)
      setTextCol(draft.textCol); setAuthorCol(draft.authorCol); setDateCol(draft.dateCol)
    }
    setDraftLoaded(true)
  }, [access.activeSite?.id])

  useEffect(() => {
    if (!draftLoaded || !access.activeSite?.id) return
    if (!analysis || !fileName) {
      window.sessionStorage.removeItem(draftKey)
      return
    }
    window.sessionStorage.setItem(draftKey, JSON.stringify({ analysis, fileName, fileBytes, textCol, authorCol, dateCol }))
  }, [access.activeSite?.id, analysis, authorCol, dateCol, draftKey, draftLoaded, fileBytes, fileName, textCol])

  function reset() { setAnalysis(null); setFileName(null); setFileBytes(null); setTextCol(-1); setAuthorCol(-1); setDateCol(-1) }

  function loadFiles(fileList: FileList | File[] | null | undefined) {
    setStatus(null); setProgress(0)
    const files = Array.from(fileList ?? [])
    if (!files.length) return
    if (files.some((file) => !isCsvFileName(file.name))) {
      reset()
      return setStatus({ tone: 'error', text: 'Seuls les fichiers .csv sont acceptés.' })
    }
    if (files.some((file) => file.size > CSV_MAX_BYTES) || files.reduce((total, file) => total + file.size, 0) > CSV_MAX_BYTES) {
      reset()
      return setStatus({ tone: 'error', text: 'Les fichiers CSV ne doivent pas dépasser 5 Mo au total.' })
    }
    void Promise.all(files.map(async (file) => analyzeCsv(await file.text()))).then((analyses) => {
      const first = analyses[0]
      const firstHeaders = first.headers.map((header) => header.trim().toLowerCase())
      const mismatched = analyses.slice(1).some((result) => result.headers.length !== first.headers.length || result.headers.some((header, index) => header.trim().toLowerCase() !== firstHeaders[index]))
      const invalid = analyses.find((result) => result.errors.length > 0 || !result.headers.length || !result.rows.length)
      if (invalid || mismatched) {
        reset()
        return setStatus({ tone: 'error', text: mismatched ? 'Pour fusionner plusieurs CSV, utilisez la même structure de colonnes dans chaque fichier.' : invalid?.errors[0]?.message ?? 'Les fichiers doivent contenir des avis valides.' })
      }
      const merged = analyzeCsv(toCsv([first.headers, ...analyses.flatMap((result) => result.rows.map((row) => row.cells))]))
      setAnalysis(merged); setFileName(files.length === 1 ? files[0].name : `${files.length} fichiers CSV`); setFileBytes(files.reduce((total, file) => total + file.size, 0))
      setTextCol(merged.detected.text); setAuthorCol(merged.detected.author); setDateCol(merged.detected.date)
    }).catch(() => setStatus({ tone: 'error', text: 'Les fichiers n’ont pas pu être lus.' }))
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault(); setDragging(false)
    if (!blocked) loadFiles(event.dataTransfer.files)
  }

  function downloadSample() {
    const blob = new Blob(['content,author_name,created_at\n"Le parcours est clair",Camille,2026-10-01\n"J’ai besoin de comprendre le prix",Nora,2026-10-02\n"Le support répond vite",Moussa,2026-10-03\n'], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url; anchor.download = 'qualio-exemple.csv'; anchor.click()
    URL.revokeObjectURL(url)
  }

  async function importRows() {
    if (!access.activeSite || textCol < 0 || blocked || hasErrors) return
    const body = split.valid.map(({ cells }) => [cells[textCol] ?? '', authorCol >= 0 ? cells[authorCol] ?? '' : '', dateCol >= 0 ? cells[dateCol] ?? '' : ''])
    const skippedEmpty = split.ignored
    if (!body.length) return setStatus({ tone: 'error', text: 'Aucune ligne avec un texte à importer dans la colonne choisie.' })

    setBusy(true); setStatus(null); setProgress(30)
    try {
      const csv = toCsv([['content', 'author_name', 'created_at'], ...body])
      abortRef.current = new AbortController()
      const response = await fetch('/api/feedback/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ siteId: access.activeSite.id, csv }), signal: abortRef.current.signal })
      setProgress(100)
      const result = await response.json().catch(() => ({}))
      if (!response.ok) return setStatus({ tone: 'error', text: result.error ?? 'Le fichier n’a pas pu être importé.' })
      const ignored = (result.skipped ?? 0) + skippedEmpty
      const text = result.limitReached
        ? `${result.imported ?? 0} avis importés, ${result.overflow ?? 0} ignorés car la limite de votre plan est atteinte.`
        : `${result.imported ?? 0} avis importés${ignored ? `, ${ignored} ignoré(s)` : ''}.`
      setStatus({ tone: 'ok', text })
      reset()
      await invalidate(); await access.refetchBilling(); notifyChange()
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return setStatus({ tone: 'error', text: 'Import annulé. Votre fichier est toujours prêt à être importé.' })
      setStatus({ tone: 'error', text: 'Import impossible pour le moment. Réessayez.' })
    } finally { abortRef.current = null; setBusy(false) }
  }

  return (
    <section className={`${surface} space-y-5 p-5 sm:p-6`} aria-labelledby="csv-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id="csv-title" className="text-lg font-semibold text-gray-950 dark:text-white">Importer un fichier CSV</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-gray-600 dark:text-zinc-400">Une colonne de texte est obligatoire. Le nom et la date sont facultatifs. UTF-8, virgule ou point-virgule, 5 Mo et 5 000 lignes maximum.</p>
        </div>
        <button type="button" onClick={downloadSample} className={`${secondaryButton} shrink-0`}><ArrowDownTrayIcon className="h-4 w-4" aria-hidden />Modèle CSV</button>
      </div>

      {!fileName && (
        <label
          onDragOver={(event) => { event.preventDefault(); if (!blocked) setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex min-h-32 flex-col items-center justify-center rounded-xl border border-dashed px-4 py-6 text-center text-sm transition duration-150 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#c2410c] ${blocked ? 'cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400 dark:border-white/10 dark:bg-white/[0.02] dark:text-zinc-600' : dragging ? 'cursor-pointer border-gray-950 bg-gray-100 text-gray-950 dark:border-white dark:bg-white/[0.08] dark:text-white' : 'cursor-pointer border-gray-300 bg-gray-50 text-gray-700 hover:border-gray-500 dark:border-white/15 dark:bg-white/[0.03] dark:text-zinc-300'}`}
        >
          <span className="font-semibold">Glissez votre fichier ici</span>
          <span className="mt-1 text-gray-500 dark:text-zinc-400">ou touchez pour le choisir</span>
          <input type="file" accept=".csv,text/csv" multiple disabled={blocked} onChange={(event) => loadFiles(event.target.files)} className="sr-only" />
        </label>
      )}

      {fileName && analysis && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="min-w-0 font-medium text-gray-900 dark:text-white"><span className="break-all font-mono">{fileName}</span> · <span className="font-mono">{analysis.rows.length}</span> lignes{fileBytes !== null ? <> · <span className="font-mono">{formatFileSize(fileBytes)}</span></> : null}</p>
            <button type="button" onClick={reset} className={`${secondaryButton} min-h-9 px-3 text-xs`}>Choisir un autre fichier</button>
          </div>

          <ColumnPickers headers={headers} textCol={textCol} authorCol={authorCol} dateCol={dateCol} onText={setTextCol} onAuthor={setAuthorCol} onDate={setDateCol} />

          <CsvPreview analysis={analysis} textCol={textCol} authorCol={authorCol} dateCol={dateCol} />

          {progress > 0 && busy && <div className="h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-white/[0.08]" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Import en cours"><div className="h-full rounded-full bg-gray-950 transition-[width] duration-300 motion-reduce:transition-none dark:bg-white" style={{ width: `${progress}%` }} /></div>}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <button type="button" onClick={() => void importRows()} disabled={busy || blocked || textCol < 0 || hasErrors || split.valid.length === 0} className={primaryButton}>
              {busy ? 'Import en cours…' : `Importer ${split.valid.length} avis`}
            </button>
            {busy && <button type="button" onClick={() => abortRef.current?.abort()} className={secondaryButton}>Annuler l’import</button>}
            {remaining !== null && !blocked && <p className="font-mono text-xs text-gray-500 dark:text-zinc-400">{remaining} avis encore disponibles dans ce projet</p>}
          </div>
          <p className="text-xs text-gray-500 dark:text-zinc-400">{split.valid.length} avis seront importés{split.ignored ? ` · ${split.ignored} ligne${split.ignored > 1 ? 's' : ''} ignorée${split.ignored > 1 ? 's' : ''}` : ''}.</p>
        </div>
      )}

      {status && <p role={status.tone === 'error' ? 'alert' : 'status'} className={`rounded-lg border p-3 text-sm ${status.tone === 'error' ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200' : 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-100'}`}>{status.text}</p>}
      {status?.tone === 'ok' && <SynthesisHint />}
    </section>
  )
}

/* -------------------------------------------------------------- Manuel */

function ManualPanel() {
  const access = useProjectAccess()
  const { invalidate } = useInvalidateAll()
  const today = useMemo(() => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }), [])
  const [content, setContent] = useState('')
  const [authorName, setAuthorName] = useState('')
  const [date, setDate] = useState(today)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [addedTotal, setAddedTotal] = useState<number | null>(null)
  const blocked = Boolean(access.blockReason) || !access.activeSite

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (blocked || !access.activeSite || !content.trim()) return
    setBusy(true); setStatus(null)
    const response = await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ siteId: access.activeSite.id, content, authorName, createdAt: date || undefined, source: 'manual' }) })
    const result = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) return setStatus({ tone: 'error', text: result.error ?? 'Impossible d’enregistrer cet avis.' })
    setAddedTotal((access.site?.feedback ?? 0) + 1)
    setContent(''); setAuthorName(''); setDate(today)
    setStatus({ tone: 'ok', text: 'Avis ajouté.' })
    await invalidate(); await access.refetchBilling(); notifyChange()
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
      <form onSubmit={submit} className={`${surface} space-y-5 p-5 sm:p-6`} aria-labelledby="manual-title">
        <div>
          <h2 id="manual-title" className="text-lg font-semibold text-gray-950 dark:text-white">Ajouter un avis reçu ailleurs</h2>
          {access.activeSite && <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">Projet : {access.activeSite.name || access.activeSite.url || 'sans nom'}</p>}
        </div>
        <label className="block text-sm font-semibold text-gray-800 dark:text-zinc-200">
          Avis
          <textarea value={content} onChange={(event) => setContent(event.target.value)} required maxLength={2000} rows={5} disabled={blocked} placeholder="Collez le texte de l’avis…" className={`${inputClass} mt-2 min-h-32 py-3 text-sm leading-6`} />
          <span className="mt-1 block text-right font-mono text-[11px] font-normal text-gray-500 dark:text-zinc-500">{content.length} / 2000</span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-gray-800 dark:text-zinc-200">
            Date de l’avis
            <input type="date" value={date} max={today} onChange={(event) => setDate(event.target.value)} disabled={blocked} className={`${inputClass} mt-2 font-mono text-sm`} />
          </label>
          <label className="block text-sm font-semibold text-gray-800 dark:text-zinc-200">
            Nom <span className="font-normal text-gray-500 dark:text-zinc-400">(facultatif)</span>
            <input value={authorName} onChange={(event) => setAuthorName(event.target.value)} maxLength={160} disabled={blocked} className={`${inputClass} mt-2 text-sm`} />
          </label>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <button type="submit" disabled={busy || blocked || !content.trim()} className={primaryButton}>{busy ? 'Enregistrement…' : 'Ajouter l’avis'}</button>
          {status && <p role={status.tone === 'error' ? 'alert' : 'status'} className={`text-sm ${status.tone === 'error' ? 'text-red-700 dark:text-red-300' : 'text-emerald-800 dark:text-emerald-300'}`}>{status.text}</p>}
        </div>
        {status?.tone === 'ok' && addedTotal !== null && addedTotal >= 3 && <SynthesisHint />}
      </form>

      <aside className="space-y-3" aria-label="Conseils">
        <Tip title="Import CSV" body="Pour vos avis passés, utilisez l’onglet Fichier CSV : plus rapide pour plusieurs centaines d’avis." />
        <Tip title="Recommandations" body="Dès 3 avis, Qualio peut générer vos premières recommandations sourcées." />
      </aside>
    </div>
  )
}

/* -------------------------------------------------------------- Widget */

type WidgetSource = { id: string; public_key: string; link_slug?: string | null; active: boolean; accent_color?: string; position?: string; button_label?: string; thank_you_message?: string; form_title?: string; form_intro?: string; form_question?: string; display_name?: string | null; external_review_url?: string | null; link_enabled?: boolean | null }

function LinkPanel() {
  const access = useProjectAccess()
  const site = access.activeSite
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [copiedUrl, setCopiedUrl] = useState(false)
  const [copiedTpl, setCopiedTpl] = useState<'email' | 'sms' | null>(null)
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)

  const sourcesQuery = useQuery({
    queryKey: ['feedback-sources', site?.id],
    queryFn: async () => {
      const response = await fetch(`/api/feedback/sources?siteId=${encodeURIComponent(site!.id)}`)
      if (!response.ok) throw new Error('Impossible de charger le lien de collecte.')
      return response.json() as Promise<WidgetSource[]>
    },
    enabled: Boolean(site?.id),
  })
  const source = sourcesQuery.data?.[0]

  const [displayName, setDisplayName] = useState('')
  const [linkSlug, setLinkSlug] = useState('')
  const [externalReviewUrl, setExternalReviewUrl] = useState('')
  const [linkEnabled, setLinkEnabled] = useState(true)

  useEffect(() => {
    if (source) {
      setDisplayName(source.display_name ?? '')
      setLinkSlug(source.link_slug ?? '')
      setExternalReviewUrl(source.external_review_url ?? '')
      setLinkEnabled(source.link_enabled !== false)
    }
  }, [source])

  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const activeIdentifier = source ? (source.link_slug || source.public_key) : ''
  const reviewUrl = source ? `${origin}/avis/${activeIdentifier}` : ''

  useEffect(() => {
    let cancelled = false
    if (!reviewUrl) {
      setQrDataUrl(null)
      return
    }
    QRCode.toDataURL(reviewUrl, {
      width: 320,
      margin: 2,
      color: { dark: '#0b0b0c', light: '#ffffff' },
    })
      .then((url) => { if (!cancelled) setQrDataUrl(url) })
      .catch(() => { if (!cancelled) setQrDataUrl(null) })
    return () => { cancelled = true }
  }, [reviewUrl])

  if (!site) return null

  const writeBlocked = Boolean(access.blockReason)
  const projectLabel = displayName.trim() || site.name || 'notre équipe'

  async function createLinkSource() {
    if (!site) return
    setBusy(true); setMessage(null)
    try {
      const response = await fetch('/api/feedback/sources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId: site.id }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) return setMessage(result.error ?? 'Impossible de préparer le lien.')
      await sourcesQuery.refetch()
      setMessage('Lien de collecte prêt. Partagez-le ou téléchargez le QR code.')
    } catch {
      setMessage('Impossible de préparer le lien. Réessayez.')
    } finally {
      setBusy(false)
    }
  }

  async function saveLinkSettings(event: FormEvent) {
    event.preventDefault()
    if (!site || !source) return
    setBusy(true); setMessage(null)
    try {
      const response = await fetch('/api/feedback/sources', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteId: site.id,
          action: 'link_settings',
          displayName,
          linkSlug,
          externalReviewUrl,
          linkEnabled,
        }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) return setMessage(result.error ?? 'Impossible d’enregistrer les réglages du lien.')
      await sourcesQuery.refetch()
      setMessage('Réglages du lien enregistrés.')
    } catch {
      setMessage('Impossible d’enregistrer. Vérifiez votre connexion.')
    } finally {
      setBusy(false)
    }
  }

  async function copyText(text: string, onDone: () => void) {
    try {
      await navigator.clipboard.writeText(text)
      onDone()
    } catch {
      setMessage('La copie automatique a échoué. Sélectionnez le texte puis copiez-le.')
    }
  }

  function downloadQr() {
    if (!qrDataUrl) return
    const link = document.createElement('a')
    link.href = qrDataUrl
    link.download = `qualio-qr-avis.png`
    link.click()
  }

  const emailTemplate = `Bonjour,\n\nMerci pour votre confiance envers ${projectLabel}.\nPourriez-vous prendre 10 secondes pour nous laisser votre avis ?\n\n👉 ${reviewUrl}\n\nVotre retour nous aide directement à améliorer notre service.\nMerci beaucoup !`
  const smsTemplate = `Bonjour ! Merci d’avoir choisi ${projectLabel}. Votre avis en 10 secondes nous aide énormément : ${reviewUrl}`

  return (
    <section className={`${surface} space-y-6 p-5 sm:p-6`} aria-labelledby="link-collect-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id="link-collect-title" className="text-lg font-semibold text-gray-950 dark:text-white">
            Lien de collecte &amp; QR code
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-gray-600 dark:text-zinc-400">
            Envoyez ce lien par e-mail, WhatsApp, facture ou QR code pour récolter des avis notés (1 à 5 ★) sans rien installer sur votre site.
          </p>
        </div>
        {source && (
          <span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${source.active && linkEnabled ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200' : 'bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-zinc-300'}`}>
            {source.active && linkEnabled ? 'Lien actif' : 'Désactivé'}
          </span>
        )}
      </div>

      {!source ? (
        <button type="button" onClick={() => void createLinkSource()} disabled={busy || writeBlocked} className={primaryButton}>
          {busy ? 'Préparation…' : 'Préparer mon lien de collecte'}
        </button>
      ) : (
        <>
          {/* URL + QR code */}
          <div className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  readOnly
                  value={reviewUrl}
                  aria-label="URL du formulaire d’avis"
                  onFocus={(e) => e.currentTarget.select()}
                  className={`${inputClass} font-mono text-xs`}
                />
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => void copyText(reviewUrl, () => { setCopiedUrl(true); window.setTimeout(() => setCopiedUrl(false), 2000) })}
                    className={primaryButton}
                  >
                    {copiedUrl ? <CheckIcon className="h-4 w-4" aria-hidden /> : <ClipboardDocumentIcon className="h-4 w-4" aria-hidden />}
                    {copiedUrl ? 'Copié' : 'Copier le lien'}
                  </button>
                  <a
                    href={reviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={secondaryButton}
                    aria-label="Ouvrir la page de collecte dans un nouvel onglet"
                  >
                    <ArrowTopRightOnSquareIcon className="h-4 w-4" aria-hidden />
                    Aperçu
                  </a>
                </div>
              </div>
              <p className="text-xs text-gray-500 dark:text-zinc-400">
                Astuce : pré-remplissez vos e-mails en ajoutant <code className="rounded bg-gray-100 px-1 py-0.5 font-mono text-[11px] dark:bg-white/10">?name=Camille&amp;email=…</code> au lien.
              </p>
            </div>

            {qrDataUrl && (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-gray-200 bg-white p-3 dark:border-white/10 dark:bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrDataUrl} alt="QR code vers la page de collecte d’avis" className="h-32 w-32" />
                <button type="button" onClick={downloadQr} className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-900 hover:underline">
                  <ArrowDownTrayIcon className="h-3.5 w-3.5" aria-hidden />
                  Télécharger PNG
                </button>
              </div>
            )}
          </div>

          {/* Réglages du lien */}
          <form onSubmit={saveLinkSettings} className="grid gap-4 rounded-xl border border-gray-200 p-4 dark:border-white/[0.08] sm:grid-cols-2">
            <label className="block text-xs font-semibold text-gray-700 dark:text-zinc-300">
              Nom affiché sur la page
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={120}
                placeholder={site.name || 'Ex. Boutique Exemple'}
                className={`${inputClass} mt-1.5 text-sm`}
              />
            </label>
            <label className="block text-xs font-semibold text-gray-700 dark:text-zinc-300">
              Adresse lisible du lien (unique, optionnel)
              <div className="mt-1.5 flex items-center overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-white/[0.1] dark:bg-white/[0.04]">
                <span className="shrink-0 border-r border-gray-200 bg-gray-50 px-2.5 py-2 font-mono text-xs text-gray-500 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-zinc-400">
                  /avis/
                </span>
                <input
                  value={linkSlug}
                  onChange={(e) => setLinkSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                  maxLength={60}
                  placeholder="boutique-exemple"
                  className="w-full bg-transparent px-3 py-2 font-mono text-xs text-gray-950 outline-none dark:text-white"
                />
              </div>
              <span className="mt-1 block text-[11px] font-normal text-gray-500 dark:text-zinc-400">
                Laissez vide pour garder l’identifiant automatique. L’ancien lien reste toujours valide.
              </span>
            </label>
            <label className="block text-xs font-semibold text-gray-700 dark:text-zinc-300 sm:col-span-2">
              Lien avis externe (Google, Trustpilot, App Store — optionnel)
              <input
                type="url"
                value={externalReviewUrl}
                onChange={(e) => setExternalReviewUrl(e.target.value)}
                maxLength={500}
                placeholder="https://g.page/r/…"
                className={`${inputClass} mt-1.5 text-sm`}
              />
              <span className="mt-1 block text-[11px] font-normal text-gray-500 dark:text-zinc-400">
                Affiché après envoi à tous les répondants, quelle que soit leur note.
              </span>
            </label>
            <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-gray-700 dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={linkEnabled}
                  onChange={(e) => setLinkEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[#c2410c]"
                />
                Accepter les avis sur ce lien
              </label>
              <button type="submit" disabled={busy || writeBlocked} className={secondaryButton}>
                Enregistrer les réglages
              </button>
            </div>
          </form>

          {/* Modèles prêts à copier */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-white/[0.08] dark:bg-white/[0.03]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-gray-600 dark:text-zinc-400">Modèle e-mail après achat</h3>
                <button
                  type="button"
                  onClick={() => void copyText(emailTemplate, () => { setCopiedTpl('email'); window.setTimeout(() => setCopiedTpl(null), 2000) })}
                  className="text-xs font-semibold text-[#c2410c] hover:underline"
                >
                  {copiedTpl === 'email' ? 'Copié ✓' : 'Copier'}
                </button>
              </div>
              <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-gray-700 dark:text-zinc-300">{emailTemplate}</pre>
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-white/[0.08] dark:bg-white/[0.03]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-gray-600 dark:text-zinc-400">Modèle WhatsApp / SMS</h3>
                <button
                  type="button"
                  onClick={() => void copyText(smsTemplate, () => { setCopiedTpl('sms'); window.setTimeout(() => setCopiedTpl(null), 2000) })}
                  className="text-xs font-semibold text-[#c2410c] hover:underline"
                >
                  {copiedTpl === 'sms' ? 'Copié ✓' : 'Copier'}
                </button>
              </div>
              <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-gray-700 dark:text-zinc-300">{smsTemplate}</pre>
            </div>
          </div>
        </>
      )}

      {message && <p role="status" className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700 dark:bg-white/[0.05] dark:text-zinc-200">{message}</p>}
    </section>
  )
}

type ShowcaseData = {
  name: string
  accentColor: string
  average: number | null
  count: number
  hideBranding: boolean
  reviews: Array<{ authorName: string; rating: number | null; content: string; createdAt: string }>
}

function ShowcasePanel() {
  const access = useProjectAccess()
  const site = access.activeSite
  const plan = access.billing?.plan ?? 'free'
  const [format, setFormat] = useState<'both' | 'badge' | 'wall'>('both')
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const sourcesQuery = useQuery({
    queryKey: ['feedback-sources', site?.id],
    queryFn: async () => {
      const response = await fetch(`/api/feedback/sources?siteId=${encodeURIComponent(site!.id)}`)
      if (!response.ok) throw new Error('Impossible de charger la source.')
      return response.json() as Promise<WidgetSource[]>
    },
    enabled: Boolean(site?.id),
  })
  const source = sourcesQuery.data?.[0]

  const showcaseQuery = useQuery({
    queryKey: ['public-showcase-preview', source?.public_key],
    queryFn: async () => {
      const response = await fetch(`/api/public/showcase?key=${encodeURIComponent(source!.public_key)}`, { cache: 'no-store' })
      if (!response.ok) return null
      return response.json() as Promise<ShowcaseData>
    },
    enabled: Boolean(source?.public_key && source.active),
  })

  if (!site) return null

  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const accent = source?.accent_color ?? '#c2410c'
  const snippetLines = source
    ? [
        `<script src="${origin}/showcase.js" defer></script>`,
        ...(format === 'badge' || format === 'both'
          ? [`<div data-qualio-badge data-key="${source.public_key}" data-accent="${escapeAttr(accent)}"></div>`]
          : []),
        ...(format === 'wall' || format === 'both'
          ? [`<div data-qualio-wall data-key="${source.public_key}" data-accent="${escapeAttr(accent)}"></div>`]
          : []),
      ].join('\n')
    : ''

  async function prepareSource() {
    if (!site) return
    setBusy(true); setMessage(null)
    try {
      const response = await fetch('/api/feedback/sources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId: site.id }),
      })
      if (!response.ok) throw new Error('Impossible de préparer la clé.')
      await sourcesQuery.refetch()
    } catch {
      setMessage('Impossible de préparer la clé. Réessayez.')
    } finally {
      setBusy(false)
    }
  }

  async function copySnippet() {
    try {
      await navigator.clipboard.writeText(snippetLines)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setMessage('La copie automatique a échoué. Sélectionnez le code et copiez-le.')
    }
  }

  const preview = showcaseQuery.data

  return (
    <section className={`${surface} space-y-6 p-5 sm:p-6`} aria-labelledby="showcase-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id="showcase-title" className="text-lg font-semibold text-gray-950 dark:text-white">
            Afficher vos avis sur votre site
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-gray-600 dark:text-zinc-400">
            Affichez votre vraie note moyenne et les avis approuvés par leurs auteurs. Le plan {plan === 'free' ? 'Gratuit affiche jusqu’à 3 avis avec la mention Qualio (12 avis sans mention en Pro et Agence)' : 'affiche jusqu’à 12 avis sélectionnés sans mention Qualio'}.
          </p>
        </div>
        <Link href="/dashboard/feedback" className={secondaryButton}>
          Choisir mes avis à afficher
        </Link>
      </div>

      {!source ? (
        <button type="button" onClick={() => void prepareSource()} disabled={busy || Boolean(access.blockReason)} className={primaryButton}>
          {busy ? 'Préparation…' : 'Préparer le code d’affichage'}
        </button>
      ) : (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Format à intégrer">
            {([
              ['both', 'Badge + Mur d’avis'],
              ['badge', 'Badge de note seul'],
              ['wall', 'Mur d’avis seul'],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={format === value}
                onClick={() => setFormat(value)}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${focusRing} ${format === value ? 'border-gray-950 bg-gray-950 text-white dark:border-white dark:bg-white dark:text-gray-950' : 'border-gray-200 text-gray-600 hover:border-gray-400 dark:border-white/[0.1] dark:text-zinc-300'}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative overflow-x-auto rounded-xl bg-gray-950 p-4 pr-14 font-mono text-xs leading-6 text-gray-200">
            <pre className="whitespace-pre-wrap break-all">{snippetLines}</pre>
            <button
              type="button"
              onClick={() => void copySnippet()}
              aria-label="Copier le code d’affichage"
              className={`absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-white hover:bg-white/10 ${pressable} ${focusRing}`}
            >
              {copied ? <CheckIcon className="h-4 w-4" aria-hidden /> : <ClipboardDocumentIcon className="h-4 w-4" aria-hidden />}
            </button>
          </div>

          {/* Aperçu en direct */}
          <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-5 dark:border-white/[0.08] dark:bg-white/[0.03]">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-gray-500 dark:text-zinc-400">
              Aperçu en direct
            </p>
            {!preview || (preview.count === 0 && preview.reviews.length === 0) ? (
              <p className="text-sm text-gray-600 dark:text-zinc-300">
                Aucun avis noté ou mis en avant pour l’instant. Récoltez des avis avec votre lien ou cochez « Afficher sur mon site » dans l’onglet Avis.
              </p>
            ) : (
              <div className="space-y-5">
                {(format === 'badge' || format === 'both') && preview.count > 0 && preview.average != null && (
                  <div className="inline-flex items-center gap-2.5 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-950 shadow-sm">
                    <span className="font-semibold" style={{ color: accent }}>★ {String(preview.average).replace('.', ',')}/5</span>
                    <span className="text-gray-300">·</span>
                    <span className="text-xs text-gray-600">{preview.count} avis</span>
                    {!preview.hideBranding && (
                      <>
                        <span className="text-gray-300">·</span>
                        <span className="text-[11px] font-semibold text-gray-500">Qualio</span>
                      </>
                    )}
                  </div>
                )}

                {(format === 'wall' || format === 'both') && (
                  preview.reviews.length > 0 ? (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {preview.reviews.map((rev, idx) => (
                        <article key={idx} className="flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 text-gray-900">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold" style={{ color: accent }}>
                              {rev.rating ? '★'.repeat(rev.rating) : ''}
                            </span>
                            <span className="text-gray-400">
                              {new Intl.DateTimeFormat('fr-FR', { month: 'short', year: 'numeric' }).format(new Date(rev.createdAt))}
                            </span>
                          </div>
                          <p className="text-sm leading-relaxed">« {rev.content} »</p>
                          <p className="text-xs font-semibold text-gray-500">{rev.authorName}</p>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500 dark:text-zinc-400">
                      Aucun avis n’est encore mis en avant sur le mur.
                    </p>
                  )
                )}
              </div>
            )}
          </div>
        </>
      )}

      {message && <p role="status" className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700 dark:bg-white/[0.05] dark:text-zinc-200">{message}</p>}
    </section>
  )
}

function AppStorePanel() {
  const access = useProjectAccess()
  const { invalidate } = useInvalidateAll()
  const site = access.activeSite
  const [country, setCountry] = useState('fr')
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [importingId, setImportingId] = useState<string | null>(null)
  const [apps, setApps] = useState<AppStoreApp[]>([])
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  if (!site) return null
  const blocked = Boolean(access.blockReason)

  async function search(event: FormEvent) {
    event.preventDefault()
    if (query.trim().length < 2) {
      setStatus({ tone: 'error', text: 'Indiquez le nom d’une application iOS ou son lien App Store.' })
      return
    }
    setSearching(true); setStatus(null)
    try {
      const response = await fetch('/api/onboarding/app-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query.trim(), country }),
      })
      const body = (await response.json().catch(() => ({}))) as { apps?: AppStoreApp[]; error?: string }
      if (!response.ok) throw new Error(body.error ?? 'Recherche App Store indisponible.')
      const found = body.apps ?? []
      setApps(found)
      if (!found.length) setStatus({ tone: 'error', text: 'Aucune application trouvée sur cet App Store.' })
    } catch (err) {
      setStatus({ tone: 'error', text: err instanceof Error ? err.message : 'Recherche App Store indisponible.' })
    } finally {
      setSearching(false)
    }
  }

  async function importApp(app: AppStoreApp) {
    if (!site) return
    setImportingId(app.id); setStatus(null)
    try {
      const response = await fetch('/api/onboarding/quick-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId: site.id, source: 'app_store', appId: app.id, country, mode: 'dashboard' }),
      })
      const body = (await response.json().catch(() => ({}))) as { imported?: number; error?: string }
      if (!response.ok) throw new Error(body.error ?? 'Import App Store impossible.')
      await invalidate()
      notifyChange()
      setStatus({ tone: 'ok', text: `${body.imported ?? 0} avis récents importés pour ${app.name} (doublons ignorés).` })
    } catch (err) {
      setStatus({ tone: 'error', text: err instanceof Error ? err.message : 'Import App Store impossible.' })
    } finally {
      setImportingId(null)
    }
  }

  return (
    <section className={`${surface} space-y-5 p-5 sm:p-6`} aria-labelledby="appstore-title">
      <div>
        <h2 id="appstore-title" className="text-lg font-semibold text-gray-950 dark:text-white">Importer depuis l’App Store iOS</h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-gray-600 dark:text-zinc-400">
          Recherchez une application iOS pour importer ses avis récents dans ce projet (les avis déjà importés sont ignorés automatiquement).
        </p>
      </div>

      <form onSubmit={search} className="flex flex-col gap-2.5 sm:flex-row">
        <Select
          label="Pays"
          value={country}
          onChange={setCountry}
          buttonClassName={selectClass}
          options={APP_STORE_COUNTRIES.map((c) => ({ value: c.code, label: `${c.label} (${c.code.toUpperCase()})` }))}
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Nom de l’app iOS ou lien apps.apple.com…"
          className={`${inputClass} flex-1 text-sm`}
        />
        <button type="submit" disabled={searching || blocked} className={primaryButton}>
          {searching ? 'Recherche…' : 'Chercher'}
        </button>
      </form>

      {apps.length > 0 && (
        <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200 dark:divide-white/[0.08] dark:border-white/[0.08]">
          {apps.map((app) => (
            <li key={app.id} className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                {app.icon && <img src={app.icon} alt="" className="h-10 w-10 shrink-0 rounded-xl border border-gray-200 dark:border-white/10" />}
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-gray-950 dark:text-white">{app.name}</p>
                  <p className="truncate text-xs text-gray-500 dark:text-zinc-400">
                    {app.seller}{app.rating != null ? ` · ★ ${app.rating.toFixed(1)}` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={blocked || importingId === app.id}
                onClick={() => void importApp(app)}
                className={secondaryButton}
              >
                {importingId === app.id ? 'Import…' : 'Importer les avis récents'}
              </button>
            </li>
          ))}
        </ul>
      )}

      {status && (
        <p role="status" className={`rounded-lg p-3 text-sm ${status.tone === 'ok' ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200' : 'bg-rose-50 text-rose-900 dark:bg-rose-500/10 dark:text-rose-200'}`}>
          {status.text}
        </p>
      )}
    </section>
  )
}

function PastedPanel() {
  const access = useProjectAccess()
  const { invalidate } = useInvalidateAll()
  const site = access.activeSite
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const analysis = useMemo(() => analyzePastedReviews(text), [text])

  if (!site) return null
  const blocked = Boolean(access.blockReason)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!site) return
    if (analysis.reviews.length < 3) {
      setStatus({ tone: 'error', text: `Collez au moins 3 avis séparés par une ligne vide (${analysis.reviews.length} détecté${analysis.reviews.length > 1 ? 's' : ''}).` })
      return
    }
    setBusy(true); setStatus(null)
    try {
      const response = await fetch('/api/onboarding/quick-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId: site.id, source: 'pasted', text, mode: 'dashboard' }),
      })
      const body = (await response.json().catch(() => ({}))) as { imported?: number; error?: string }
      if (!response.ok) throw new Error(body.error ?? 'Import impossible.')
      setText('')
      await invalidate()
      notifyChange()
      setStatus({ tone: 'ok', text: `${body.imported ?? 0} avis ajoutés au projet.` })
    } catch (err) {
      setStatus({ tone: 'error', text: err instanceof Error ? err.message : 'Import impossible.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={`${surface} space-y-5 p-5 sm:p-6`} aria-labelledby="pasted-title">
      <div>
        <h2 id="pasted-title" className="text-lg font-semibold text-gray-950 dark:text-white">Coller des avis (Google, Trustpilot, support…)</h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-gray-600 dark:text-zinc-400">
          Séparez chaque avis par une ligne vide. Vous pouvez inclure la note sur une ligne dédiée (ex. « 2/5 »).
        </p>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <textarea
          rows={7}
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={busy || blocked}
          placeholder={'2/5\nImpossible de retrouver mes factures.\n\n5/5\nSupport rapide et clair !'}
          className={`${inputClass} text-sm leading-relaxed`}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-gray-500 dark:text-zinc-400">
            {analysis.reviews.length} avis détecté{analysis.reviews.length > 1 ? 's' : ''} (minimum 3)
          </p>
          <button type="submit" disabled={busy || blocked} className={primaryButton}>
            {busy ? 'Import en cours…' : 'Importer ces avis'}
          </button>
        </div>
      </form>
      {status && (
        <p role="status" className={`rounded-lg p-3 text-sm ${status.tone === 'ok' ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200' : 'bg-rose-50 text-rose-900 dark:bg-rose-500/10 dark:text-rose-200'}`}>
          {status.text}
        </p>
      )}
    </section>
  )
}

function WidgetPanel() {
  const access = useProjectAccess()
  const site = access.activeSite
  const plan = access.billing?.plan ?? 'free'
  const hasAdvancedWidget = plan === 'pro' || plan === 'agency'
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [testStartedAt, setTestStartedAt] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<{ created_at: string; content: string } | null>(null)
  const [thankYou, setThankYou] = useState('Votre message a bien été envoyé.')
  const [formCopy, setFormCopy] = useState({ title: 'Votre avis compte', intro: 'Dites-nous ce qui fonctionne ou ce qui pourrait être amélioré.', question: 'Votre avis' })
  const sourcesQuery = useQuery({
    queryKey: ['feedback-sources', site?.id],
    queryFn: async () => {
      const response = await fetch(`/api/feedback/sources?siteId=${encodeURIComponent(site!.id)}`)
      if (!response.ok) throw new Error(response.status === 401 ? 'Session expirée. Rechargez la page ou reconnectez-vous pour gérer le widget.' : 'Impossible de charger le widget. Réessayez dans un instant.')
      return response.json() as Promise<WidgetSource[]>
    },
    enabled: Boolean(site?.id),
  })
  const source = sourcesQuery.data?.[0]
  const feedbackQuery = useQuery({ queryKey: ['widget-feedback-counts', site?.id], queryFn: async () => { const response = await fetch(`/api/feedback?siteId=${encodeURIComponent(site!.id)}`); if (!response.ok) throw new Error('Impossible de charger la capacité du widget.'); return response.json() as Promise<Array<{ status?: string }>> }, enabled: Boolean(site?.id) })
  const feedbackItems = feedbackQuery.data ?? []
  const analysedCount = feedbackItems.filter((item) => item.status !== 'locked' && item.status !== 'archived').length
  const pendingCount = feedbackItems.filter((item) => item.status === 'locked').length
  const pendingCapacity = 100
  const [settings, setSettings] = useState({ accentColor: '#ee6018', position: 'right', buttonLabel: 'Laisser un avis' })
  useEffect(() => {
    if (source) { setSettings({ accentColor: source.accent_color ?? '#ee6018', position: source.position ?? 'right', buttonLabel: source.button_label ?? 'Laisser un avis' }); setThankYou(source.thank_you_message ?? 'Votre message a bien été envoyé.'); setFormCopy({ title: source.form_title ?? 'Votre avis compte', intro: source.form_intro ?? 'Dites-nous ce qui fonctionne ou ce qui pourrait être amélioré.', question: source.form_question ?? 'Votre avis' }) }
  }, [source])

  if (!site) return null
  if (!access.isLoading && !access.billing?.limits.widget) return <section className={`${surface} space-y-4 p-6`}><h2 className="text-lg font-semibold">Collecte temporairement indisponible</h2><p className="text-sm text-gray-600 dark:text-zinc-400">Votre plan ne permet pas encore d’installer cette source. Vos avis déjà reçus restent conservés.</p><Link href="/pricing" className={primaryButton}>Voir les offres</Link></section>

  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const script = source ? `<script src="${origin}/widget.js" data-key="${source.public_key}" data-accent="${escapeAttr(settings.accentColor)}" data-position="${settings.position}" data-label="${escapeAttr(settings.buttonLabel)}" data-thank-you="${escapeAttr(thankYou)}" data-title="${escapeAttr(formCopy.title)}" data-intro="${escapeAttr(formCopy.intro)}" data-question="${escapeAttr(formCopy.question)}"></script>` : ''
  const writeBlocked = Boolean(access.blockReason)

  async function action(kind: 'create' | 'disable' | 'enable' | 'regenerate' | 'settings') {
    if (!site) return
    if (kind === 'disable' && !(await confirmAction('Désactiver le widget ? Les avis déjà reçus restent conservés.'))) return
    if (kind === 'regenerate' && !(await confirmAction('Régénérer la clé ? Le script actuellement installé cessera de fonctionner.'))) return
    setBusy(true); setMessage(null)
    try {
    const init = kind === 'create'
      ? { method: 'POST', body: { siteId: site.id } }
      : { method: 'PATCH', body: kind === 'settings' ? { siteId: site.id, action: 'settings', ...settings, thankYou, formTitle: formCopy.title, formIntro: formCopy.intro, formQuestion: formCopy.question } : { siteId: site.id, action: kind } }
    const response = await fetch('/api/feedback/sources', { method: init.method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(init.body) })
    const result = await response.json().catch(() => ({}))
    setBusy(false)
    if (!response.ok) return setMessage(result.error ?? 'Impossible de modifier le widget.')
    await sourcesQuery.refetch()
    setMessage({ create: 'Widget prêt. Copiez le script sur votre site.', disable: 'Widget désactivé.', enable: 'Widget réactivé.', regenerate: 'Nouvelle clé créée. Copiez le nouveau script.', settings: 'Apparence enregistrée.' }[kind])
    } catch { setMessage('Impossible de modifier le widget. Vérifiez votre connexion et réessayez.') } finally { setBusy(false) }
  }

  async function copyScript() {
    try { await navigator.clipboard.writeText(script) } catch { return setMessage('La copie automatique a échoué. Sélectionnez le script puis copiez-le.') }
    setCopied(true); window.setTimeout(() => setCopied(false), 2000)
  }

  async function verify() {
    if (!site) return
    if (!testStartedAt) { setTestStartedAt(new Date().toISOString()); setReceipt(null); setMessage('Test démarré. Envoyez maintenant un avis depuis votre site publié, puis cliquez sur Vérifier la réception.'); return }
    setBusy(true)
    try {
    const response = await fetch(`/api/feedback?siteId=${encodeURIComponent(site.id)}`, { cache: 'no-store' })
    const list = await response.json().catch(() => [])
    if (!response.ok) return setMessage('Impossible de vérifier les avis reçus. Réessayez.')
    const received = Array.isArray(list) ? list.find((item: { source?: string; created_at: string }) => item.source === 'widget' && Date.parse(item.created_at) > Date.parse(testStartedAt)) : null
    setReceipt(received)
    setMessage(received ? 'Nouvel avis widget reçu depuis le début du test.' : 'Aucun nouvel avis widget depuis le début du test. Envoyez un avis depuis votre page publique, puis réessayez.')
    } catch { setMessage('Vérification impossible. Vérifiez votre connexion et réessayez.') } finally { setBusy(false) }
  }

  return (
    <section className={`${surface} space-y-5 p-5 sm:p-6`} aria-labelledby="widget-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id="widget-title" className="text-lg font-semibold text-gray-950 dark:text-white">Recevoir les prochains avis</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-gray-600 dark:text-zinc-400">Collez ce script dans votre site. La clé permet uniquement d’écrire un avis pour ce projet.</p>
        </div>
        {source && <span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${source.active ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200' : 'bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-zinc-300'}`}>{source.active ? 'Actif' : 'Désactivé'}</span>}
      </div>

      {!source ? (
        <button type="button" onClick={() => void action('create')} disabled={busy || writeBlocked} className={primaryButton}>{busy ? 'Préparation…' : 'Préparer le widget'}</button>
      ) : (
        <>
          <div className="relative overflow-x-auto rounded-xl bg-gray-950 p-4 pr-14 font-mono text-xs leading-6 text-gray-200">
            <code className="whitespace-pre-wrap break-all">{script}</code>
            <button type="button" onClick={() => void copyScript()} aria-label="Copier le script du widget" className={`absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-white hover:bg-white/10 ${pressable} ${focusRing}`}>
              {copied ? <CheckIcon className="h-4 w-4" aria-hidden /> : <ClipboardDocumentIcon className="h-4 w-4" aria-hidden />}
            </button>
          </div>

          <div className="grid gap-3 rounded-xl border border-gray-200 p-4 dark:border-white/[0.08] sm:grid-cols-[1fr_auto_auto] sm:items-end">
            <label className="block text-xs font-semibold text-gray-700 dark:text-zinc-300">Texte du bouton
              <input value={settings.buttonLabel} maxLength={60} onChange={(event) => setSettings((current) => ({ ...current, buttonLabel: event.target.value }))} className={`${inputClass} mt-2 text-sm`} />
            </label>
            <label className="block text-xs font-semibold text-gray-700 dark:text-zinc-300">Couleur
              <ColorField value={settings.accentColor} onChange={(accentColor) => setSettings((current) => ({ ...current, accentColor }))} />
            </label>
            <label className="block text-xs font-semibold text-gray-700 dark:text-zinc-300">Position
              <Select label="Position" value={settings.position} onChange={(position) => setSettings((current) => ({ ...current, position }))} className="mt-2" buttonClassName={`${selectClass} h-11 w-full`} options={[{ value: 'right', label: 'Droite' }, { value: 'left', label: 'Gauche' }]} />
            </label>
            <button type="button" onClick={() => void action('settings')} disabled={busy || !settings.buttonLabel.trim()} className={`${secondaryButton} sm:col-span-3 sm:justify-self-start`}>Enregistrer l’apparence</button>
          </div>

          <label className="block text-sm font-semibold">Message de remerciement<input maxLength={200} value={thankYou} onChange={(event) => setThankYou(event.target.value)} className={`${inputClass} mt-2`} /><span className="mt-2 block text-xs font-normal text-gray-500 dark:text-zinc-400">Inclus dans le script à copier. Le Gratuit peut déjà adapter ce message.</span></label>
          <div className="grid gap-3 sm:grid-cols-3" aria-label="Capacité du widget"><div className="rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-white/[0.08] dark:bg-white/[0.03]"><span className="block text-[11px] text-gray-500 dark:text-zinc-400">Avis analysés</span><strong className="mt-1 block font-mono text-lg text-gray-950 dark:text-white">{analysedCount}</strong></div><div className="rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-white/[0.08] dark:bg-white/[0.03]"><span className="block text-[11px] text-gray-500 dark:text-zinc-400">En attente</span><strong className="mt-1 block font-mono text-lg text-gray-950 dark:text-white">{pendingCount} / {pendingCapacity}</strong></div><div className="rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-white/[0.08] dark:bg-white/[0.03]"><span className="block text-[11px] text-gray-500 dark:text-zinc-400">Capacité d’analyse</span><strong className="mt-1 block font-mono text-lg text-gray-950 dark:text-white">{Math.max(0, (access.billing?.limits.feedbackPerProject ?? 0) - analysedCount).toLocaleString('fr-FR')}</strong></div></div>
          {pendingCount >= 80 && <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-100">{pendingCount} avis en attente sur {pendingCapacity}. Passez Pro pour les analyser avant d’atteindre la limite.</p>}
          <section className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-white/[0.08] dark:bg-white/[0.03]" aria-labelledby="widget-advanced-title">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 id="widget-advanced-title" className="text-sm font-semibold text-gray-950 dark:text-white">Personnalisation avancée</h3>
                <p className="mt-1 max-w-2xl text-xs leading-5 text-gray-600 dark:text-zinc-400">Adaptez le titre, l’introduction et la question du formulaire à votre expérience client.</p>
              </div>
              {!hasAdvancedWidget && <Link href="/pricing" className="inline-flex min-h-10 shrink-0 items-center rounded-lg bg-[#ee6018] px-3 text-xs font-bold text-white">Passer à Pro</Link>}
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-gray-500 dark:text-zinc-400">
              <span className="rounded-md border border-gray-200 px-2 py-1 dark:border-white/10">Titre du formulaire</span>
              <span className="rounded-md border border-gray-200 px-2 py-1 dark:border-white/10">Introduction</span>
              <span className="rounded-md border border-gray-200 px-2 py-1 dark:border-white/10">Question personnalisée</span>
              <span className="rounded-md border border-gray-200 px-2 py-1 dark:border-white/10">Ouverture par lien</span>
            </div>
            {hasAdvancedWidget && <div className="mt-4 grid gap-3 sm:grid-cols-3"><label className="text-xs font-semibold">Titre<input value={formCopy.title} onChange={(event) => setFormCopy((current) => ({ ...current, title: event.target.value }))} maxLength={120} className={`${inputClass} mt-2 text-sm`} /></label><label className="text-xs font-semibold">Introduction<input value={formCopy.intro} onChange={(event) => setFormCopy((current) => ({ ...current, intro: event.target.value }))} maxLength={300} className={`${inputClass} mt-2 text-sm`} /></label><label className="text-xs font-semibold">Question<input value={formCopy.question} onChange={(event) => setFormCopy((current) => ({ ...current, question: event.target.value }))} maxLength={160} className={`${inputClass} mt-2 text-sm`} /></label></div>}
            {!hasAdvancedWidget && <p className="mt-3 text-xs text-gray-600 dark:text-zinc-400">Le Gratuit inclut l’installation, la couleur, la position, le texte du bouton et le message de remerciement. Les réglages avancés sont disponibles avec Pro et Agence.</p>}
          </section>
          <WidgetGuide script={script} accentColor={settings.accentColor} buttonLabel={settings.buttonLabel} position={settings.position} projectName={site.name || site.url || 'Projet sans nom'} onMessage={setMessage} />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void verify()} disabled={busy || !source.active} className={primaryButton}>{busy ? 'Vérification…' : testStartedAt ? 'Vérifier la réception' : 'Démarrer un test de réception'}</button>
          </div>
          <details className="border-t border-gray-200 pt-4 dark:border-white/10"><summary className="cursor-pointer text-sm font-semibold text-gray-700 dark:text-zinc-300">Réglages avancés</summary><div className="mt-4 flex flex-wrap gap-2">
            {source.active
              ? <button type="button" onClick={() => void action('disable')} disabled={busy} className={secondaryButton}>Désactiver</button>
              : <button type="button" onClick={() => void action('enable')} disabled={busy || writeBlocked} className={secondaryButton}>Réactiver</button>}
            <button type="button" onClick={() => void action('regenerate')} disabled={busy} className={secondaryButton}>Régénérer la clé</button>
          </div></details>
        </>
      )}

      {message && <p role="status" className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700 dark:bg-white/[0.05] dark:text-zinc-200">{message}</p>}
      {receipt && <div className="space-y-2 border-t border-gray-200 pt-4 dark:border-white/10"><p className="text-sm font-semibold">Dernier avis reçu pendant ce test</p><p className="break-words text-sm text-gray-600 dark:text-zinc-300">{receipt.content}</p><p className="font-mono text-xs text-gray-500">{new Date(receipt.created_at).toLocaleString('fr-FR')}</p><Link href="/dashboard/feedback" className={secondaryButton}>Voir dans mes avis</Link></div>}

      {!source && <div className="border-t border-gray-100 pt-5 text-sm text-gray-600 dark:border-white/10 dark:text-zinc-400">Préparez le widget pour personnaliser son apparence, obtenir le script et choisir vos instructions d’installation.</div>}
    </section>
  )
}

/* ------------------------------------------------------------- Divers */

function SynthesisHint() {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-800 sm:flex-row sm:items-center sm:justify-between dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-200">
      <span>Dès 3 avis, vous pouvez obtenir vos recommandations.</span>
      <Link href="/dashboard" className={secondaryButton}>Voir les recommandations</Link>
    </div>
  )
}

function Tip({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl border border-gray-200/80 bg-white p-4 dark:border-white/[0.08] dark:bg-[#181B21]">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{title}</h3>
      <p className="mt-1.5 text-xs leading-5 text-gray-500 dark:text-zinc-400">{body}</p>
    </div>
  )
}

function escapeAttr(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character)
}

type CsvDraft = {
  analysis: CsvAnalysis
  fileName: string
  fileBytes: number | null
  textCol: number
  authorCol: number
  dateCol: number
}

function readCsvDraft(key: string): CsvDraft | null {
  if (typeof window === 'undefined') return null
  try {
    const value = window.sessionStorage.getItem(key)
    return value ? JSON.parse(value) as CsvDraft : null
  } catch {
    return null
  }
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} o`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`
}
