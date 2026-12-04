import Link from 'next/link'
import type { Metadata } from 'next'
import { getSupabaseAdminClient } from '@/lib/supabase/server'
import { ReviewForm } from './ReviewForm'

export const revalidate = 0

type Props = {
  params: Promise<{ key: string }>
  searchParams: Promise<{ name?: string; email?: string }>
}

type SourceRow = {
  public_key: string
  active: boolean
  link_enabled: boolean | null
  accent_color: string | null
  form_title: string | null
  form_intro: string | null
  form_question: string | null
  thank_you_message: string | null
  display_name: string | null
  external_review_url: string | null
  site_id: string
}

async function findCollectionSource(admin: any, rawKey: string, columns: string) {
  const key = rawKey.trim()
  if (!key) return null
  const byKey = await admin
    .from('collection_sources')
    .select(columns)
    .eq('public_key', key)
    .eq('type', 'widget')
    .maybeSingle()
  if (byKey.data) return byKey.data

  const normalizedSlug = key.toLowerCase()
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalizedSlug)) return null
  const bySlug = await admin
    .from('collection_sources')
    .select(columns)
    .eq('link_slug', normalizedSlug)
    .eq('type', 'widget')
    .maybeSingle()
  return bySlug.data ?? null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key } = await params
  const admin = getSupabaseAdminClient() as any
  const source = (await findCollectionSource(admin, key, 'display_name, site_id')) as {
    display_name?: string | null
    site_id?: string
  } | null

  let name = source?.display_name?.trim() || ''
  if (!name && source?.site_id) {
    const { data: site } = await admin.from('sites').select('name').eq('id', source.site_id).maybeSingle()
    name = site?.name?.trim() || ''
  }

  return {
    title: name ? `Donner votre avis — ${name}` : 'Donner votre avis — Qualio',
    description: name
      ? `Partagez votre avis sur ${name} en quelques secondes.`
      : 'Partagez votre avis en quelques secondes.',
    robots: { index: false, follow: false },
  }
}

export default async function PublicReviewPage({ params, searchParams }: Props) {
  const { key } = await params
  const sp = await searchParams
  const prefillName = typeof sp?.name === 'string' ? sp.name.trim().slice(0, 160) : ''
  const prefillEmail = typeof sp?.email === 'string' ? sp.email.trim().slice(0, 320) : ''
  const admin = getSupabaseAdminClient() as any

  const source = (await findCollectionSource(
    admin,
    key,
    'public_key, active, link_enabled, accent_color, form_title, form_intro, form_question, thank_you_message, display_name, external_review_url, site_id',
  )) as SourceRow | null

  if (!source || !source.active || source.link_enabled === false) {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#fbfbfb] px-4 py-12 text-[#0b0b0c]">
        <div className="w-full max-w-md rounded-2xl border border-[#e6e6ea] bg-white p-7 text-center shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#71717a]">Lien indisponible</p>
          <h1 className="mt-2 text-xl font-semibold tracking-tight">Ce formulaire d’avis n’est pas actif.</h1>
          <p className="mt-2 text-sm leading-relaxed text-[#52525b]">
            Ce lien a peut-être été désactivé ou modifié par son propriétaire.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center justify-center rounded-lg border border-[#e6e6ea] px-4 py-2 text-xs font-semibold text-[#0b0b0c] transition hover:bg-[#f4f4f5]"
          >
            Découvrir Qualio
          </Link>
        </div>
      </main>
    )
  }

  let siteName = ''
  if (source.site_id) {
    const { data: site } = await admin.from('sites').select('name').eq('id', source.site_id).maybeSingle()
    siteName = site?.name?.trim() || ''
  }

  const projectName = source.display_name?.trim() || siteName || 'Notre équipe'
  const accentColor =
    source.accent_color && /^#[0-9a-f]{6}$/i.test(source.accent_color) ? source.accent_color : '#c2410c'

  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#fbfbfb] px-4 py-10 text-[#0b0b0c]">
      <ReviewForm
        publicKey={source.public_key}
        projectName={projectName}
        accentColor={accentColor}
        formTitle={source.form_title?.trim() || 'Votre avis compte'}
        formIntro={
          source.form_intro?.trim() || 'Dites-nous ce qui fonctionne ou ce qui pourrait être amélioré.'
        }
        formQuestion={source.form_question?.trim() || 'Votre avis'}
        thankYouMessage={source.thank_you_message?.trim() || 'Merci ! Votre avis a bien été envoyé.'}
        externalReviewUrl={source.external_review_url?.trim() || null}
        initialName={prefillName}
        initialEmail={prefillEmail}
      />
    </main>
  )
}
