'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, ExternalLink, Star } from 'lucide-react'

type ReviewFormProps = {
  publicKey: string
  projectName: string
  accentColor: string
  formTitle: string
  formIntro: string
  formQuestion: string
  thankYouMessage: string
  externalReviewUrl: string | null
}

const RATING_LABELS: Record<number, string> = {
  1: 'Décevant',
  2: 'Passable',
  3: 'Correct',
  4: 'Très bien',
  5: 'Excellent',
}

export function ReviewForm({
  publicKey,
  projectName,
  accentColor,
  formTitle,
  formIntro,
  formQuestion,
  thankYouMessage,
  externalReviewUrl,
}: ReviewFormProps) {
  const [rating, setRating] = useState<number>(0)
  const [hovered, setHovered] = useState<number>(0)
  const [content, setContent] = useState('')
  const [authorName, setAuthorName] = useState('')
  const [authorEmail, setAuthorEmail] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [consentToken, setConsentToken] = useState<string | null>(null)
  const [publicConsent, setPublicConsent] = useState(false)
  const [consentSaving, setConsentSaving] = useState(false)
  const [consentStatus, setConsentStatus] = useState<string | null>(null)

  const displayRating = hovered || rating

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    if (rating < 1 || rating > 5) {
      setError('Choisissez une note de 1 à 5 étoiles.')
      return
    }
    const trimmed = content.trim()
    if (trimmed.length < 15) {
      setError('Ajoutez au moins quelques mots (15 caractères minimum) pour aider l’équipe.')
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch('/api/feedback/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: publicKey,
          channel: 'link',
          rating,
          content: trimmed,
          authorName: authorName.trim(),
          authorEmail: authorEmail.trim(),
          honeypot,
          sourceUrl: typeof window !== 'undefined' ? window.location.href : '',
        }),
      })
      const body = (await response.json().catch(() => ({}))) as { error?: string; consentToken?: string }
      if (!response.ok) {
        throw new Error(body.error ?? 'Votre avis n’a pas pu être enregistré. Réessayez.')
      }
      setConsentToken(typeof body.consentToken === 'string' ? body.consentToken : null)
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue. Réessayez.')
    } finally {
      setSubmitting(false)
    }
  }

  async function togglePublicConsent(checked: boolean) {
    if (!consentToken) return
    setPublicConsent(checked)
    setConsentSaving(true)
    setConsentStatus(null)
    try {
      const response = await fetch('/api/feedback/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: consentToken, consent: checked }),
      })
      if (!response.ok) throw new Error('Impossible d’enregistrer votre choix.')
      setConsentStatus(checked ? 'Accord enregistré, merci !' : 'Votre avis restera privé.')
    } catch {
      setPublicConsent(!checked)
      setConsentStatus('Impossible d’enregistrer votre choix. Réessayez.')
    } finally {
      setConsentSaving(false)
    }
  }

  return (
    <div className="w-full max-w-lg">
      <div className="rounded-2xl border border-[#e6e6ea] bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between gap-3 border-b border-[#f0f0f3] pb-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#71717a]">
              Avis client
            </p>
            <p className="mt-0.5 truncate text-base font-semibold tracking-tight text-[#0b0b0c]">
              {projectName}
            </p>
          </div>
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ background: accentColor }}
            aria-hidden="true"
          />
        </div>

        {sent ? (
          <div className="py-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Check size={24} strokeWidth={2.5} aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-xl font-semibold tracking-tight text-[#0b0b0c]">
              {rating <= 3 ? 'Merci, votre retour est transmis en priorité' : 'Merci pour votre retour'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#52525b]">
              {rating <= 3
                ? 'Votre message a été transmis directement à notre équipe pour amélioration.'
                : thankYouMessage}
            </p>

            {rating >= 4 && consentToken && (
              <div className="mt-5 rounded-xl border border-[#e6e6ea] bg-[#fbfbfb] p-4 text-left">
                <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#27272a]">
                  <input
                    type="checkbox"
                    checked={publicConsent}
                    disabled={consentSaving}
                    onChange={(e) => void togglePublicConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#c2410c]"
                  />
                  <span>
                    J’accepte que mon avis (avec mon prénom) puisse être affiché sur le site de{' '}
                    <strong>{projectName}</strong>.
                  </span>
                </label>
                {consentStatus && (
                  <p className="mt-2 pl-6 text-[11px] font-medium text-[#52525b]">{consentStatus}</p>
                )}
              </div>
            )}

            {externalReviewUrl && (
              <div className="mt-6 border-t border-[#f0f0f3] pt-5">
                <p className="text-xs text-[#71717a]">
                  Vous souhaitez aussi partager votre avis publiquement ?
                </p>
                <a
                  href={externalReviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg border border-[#e6e6ea] bg-white px-4 py-2.5 text-xs font-semibold text-[#0b0b0c] transition hover:bg-[#f4f4f5]"
                >
                  Publier aussi sur notre page d’avis
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-5 space-y-5" noValidate>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-[#0b0b0c]">{formTitle}</h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[#52525b]">{formIntro}</p>
            </div>

            {/* Sélection 1 à 5 étoiles */}
            <div>
              <span className="block text-xs font-semibold text-[#3f3f46]">
                Votre note <span className="text-[#c2410c]">*</span>
              </span>
              <div className="mt-2 flex items-center gap-1.5" role="radiogroup" aria-label="Note de 1 à 5 étoiles">
                {[1, 2, 3, 4, 5].map((value) => {
                  const active = value <= displayRating
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={rating === value}
                      aria-label={`${value} étoile${value > 1 ? 's' : ''} — ${RATING_LABELS[value]}`}
                      onClick={() => setRating(value)}
                      onMouseEnter={() => setHovered(value)}
                      onMouseLeave={() => setHovered(0)}
                      disabled={submitting}
                      className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#e6e6ea] bg-white transition hover:border-[#d4d4d8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c2410c] disabled:opacity-60"
                    >
                      <Star
                        size={22}
                        fill={active ? accentColor : 'none'}
                        color={active ? accentColor : '#a1a1aa'}
                        strokeWidth={1.8}
                      />
                    </button>
                  )
                })}
                {displayRating > 0 && (
                  <span className="ml-2 text-xs font-medium text-[#52525b]">
                    {displayRating}/5 · {RATING_LABELS[displayRating]}
                  </span>
                )}
              </div>
            </div>

            {/* Commentaire */}
            <div>
              <label htmlFor="review-content" className="block text-xs font-semibold text-[#3f3f46]">
                {formQuestion} <span className="text-[#c2410c]">*</span>
              </label>
              <textarea
                id="review-content"
                rows={4}
                required
                maxLength={2000}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                disabled={submitting}
                placeholder="Qu’est-ce qui vous a plu ou qu’est-ce qu’on pourrait améliorer ?"
                className="mt-1.5 w-full rounded-lg border border-[#d4d4d8] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#0b0b0c] outline-none transition placeholder:text-[#a1a1aa] focus:border-[#0b0b0c]"
              />
            </div>

            {/* Coordonnées optionnelles */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="review-name" className="block text-xs font-semibold text-[#3f3f46]">
                  Prénom ou nom <span className="font-normal text-[#71717a]">(optionnel)</span>
                </label>
                <input
                  id="review-name"
                  type="text"
                  maxLength={160}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  disabled={submitting}
                  placeholder="Ex. Camille"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d8] bg-white px-3 text-sm text-[#0b0b0c] outline-none transition placeholder:text-[#a1a1aa] focus:border-[#0b0b0c]"
                />
              </div>
              <div>
                <label htmlFor="review-email" className="block text-xs font-semibold text-[#3f3f46]">
                  E-mail <span className="font-normal text-[#71717a]">(jamais publié)</span>
                </label>
                <input
                  id="review-email"
                  type="email"
                  maxLength={320}
                  value={authorEmail}
                  onChange={(e) => setAuthorEmail(e.target.value)}
                  disabled={submitting}
                  placeholder="camille@exemple.fr"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d8] bg-white px-3 text-sm text-[#0b0b0c] outline-none transition placeholder:text-[#a1a1aa] focus:border-[#0b0b0c]"
                />
              </div>
            </div>

            {/* Champ piège anti-robot */}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              className="hidden"
            />

            {error && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-900">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold text-white transition hover:brightness-95 disabled:cursor-wait disabled:opacity-60"
              style={{ background: accentColor }}
            >
              {submitting ? 'Envoi en cours…' : 'Envoyer mon avis'}
              {!submitting && <ArrowRight size={15} aria-hidden="true" />}
            </button>
          </form>
        )}
      </div>

      <p className="mt-4 text-center text-xs text-[#71717a]">
        Collecté avec{' '}
        <Link href="/" className="font-semibold text-[#0b0b0c] underline underline-offset-2">
          Qualio
        </Link>
      </p>
    </div>
  )
}
