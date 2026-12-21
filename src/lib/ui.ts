/**
 * Design system Qualio - Classes Tailwind réutilisables
 * Centralisé ici pour cohérence et facilité de maintenance
 */

const press = 'transition duration-150 motion-safe:active:scale-[0.98] motion-reduce:transition-none'
export const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'

// Boutons
export const btnPrimary = `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-white ${press} ${focusRing} hover:bg-brand-hover disabled:opacity-50`
export const btnSecondary = `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-4 text-sm font-semibold text-ink-primary ${press} ${focusRing} hover:bg-elevated disabled:opacity-50`
export const btnSmall = `inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 text-xs font-medium text-ink-primary ${press} ${focusRing} hover:bg-elevated disabled:opacity-50`
export const btnDanger = `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-danger px-4 text-sm font-semibold text-white ${press} ${focusRing} hover:bg-danger-hover disabled:opacity-50`

// Entrées de formulaire
export const input = `min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3 text-base text-ink-primary placeholder:text-ink-muted ${focusRing}`
export const inputSmall = `min-h-9 w-full rounded-md border border-border-strong bg-surface px-2.5 text-sm text-ink-primary placeholder:text-ink-muted ${focusRing}`

// Conteneurs
export const panel = 'rounded-xl border border-border bg-surface'
export const card = 'rounded-lg border border-border bg-surface p-4'
export const badge = 'inline-flex items-center gap-1.5 rounded-full bg-elevated px-2.5 py-1 text-xs font-medium text-ink-primary'

// Texte
export const heading1 = 'text-3xl font-bold tracking-tight'
export const heading2 = 'text-2xl font-semibold tracking-tight'
export const heading3 = 'text-lg font-semibold'
export const textMuted = 'text-sm text-ink-secondary'
export const textSmall = 'text-xs text-ink-muted'
