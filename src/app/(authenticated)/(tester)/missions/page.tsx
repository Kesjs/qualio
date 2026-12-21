/**
 * Page: Missions Disponibles (Tester)
 * Affiche le catalogue des campagnes disponibles à tester
 */

import Link from 'next/link'
import { Search, Filter, Zap } from 'lucide-react'
import { PageHeader, Empty } from '@/components/shell'
import { StatsCard } from '@/components/dashboard'
import { btnPrimary } from '@/lib/ui'
import { getSupabaseServerClient } from '@/lib/supabase/server'

export default async function MissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; category?: string; grade?: string }>
}) {
  const params = await searchParams
  const supabase = await getSupabaseServerClient()

  // Récupérer l'utilisateur et son profil
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data: testerProfile } = await supabase
    .from('tester_profiles')
    .select('grade, interests, categories')
    .eq('user_id', user.id)
    .single()

  // Récupérer les applications existantes du testeur
  const { data: existingApps } = await supabase
    .from('campaign_applications')
    .select('campaign_id, status')
    .eq('tester_id', user.id)

  const appliedCampaigns = new Set(existingApps?.map((a) => a.campaign_id) || [])

  // Récupérer les campagnes disponibles
  let query = supabase
    .from('campaigns')
    .select(
      `
      *,
      creator:user_profiles(display_name),
      tasks:campaign_tasks(count),
      applications:campaign_applications(count)
    `
    )
    .eq('status', 'active')
    .eq('visibility', 'public')

  // Filtres
  if (params.search) {
    query = query.or(
      `name.ilike.%${params.search}%,description.ilike.%${params.search}%`
    )
  }

  if (params.category) {
    query = query.eq('category', params.category)
  }

  if (params.grade) {
    query = query.eq('min_grade', params.grade)
  }

  // Filter par grade minimum du testeur
  if (testerProfile?.grade) {
    const gradeHierarchy: Record<string, number> = {
      explorer: 0,
      confirmed: 1,
      specialist: 2,
      elite: 3,
    }
    const userGradeLevel = gradeHierarchy[testerProfile.grade] || 0
    // Note: Filtering on client side for now since Supabase doesn't support grade comparison easily
  }

  const { data: campaigns, error } = await query
    .order('published_at', { ascending: false })
    .limit(50)

  // Filter client-side by grade
  const filteredCampaigns = campaigns?.filter((c) => {
    const gradeHierarchy: Record<string, number> = {
      explorer: 0,
      confirmed: 1,
      specialist: 2,
      elite: 3,
    }
    const userGradeLevel = gradeHierarchy[testerProfile?.grade || 'explorer'] || 0
    const minGradeLevel = gradeHierarchy[c.min_grade] || 0
    return userGradeLevel >= minGradeLevel
  }) || []

  // Stats
  const applied = appliedCampaigns.size
  const recommendations = filteredCampaigns.filter(
    (c) => testerProfile?.categories?.includes(c.category)
  ).length

  const categories = [
    'SaaS Productivity',
    'eCommerce',
    'Education',
    'Health & Wellness',
    'Finance',
    'Social Media',
    'Travel',
    'Other',
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        title="Missions Disponibles"
        description="Trouvez et appliquez à des missions de test correspondant à vos intérêts"
      />

      {/* Stats */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Missions disponibles"
          value={filteredCampaigns.length}
          icon={Zap}
          description="À tester"
        />
        <StatsCard
          title="Mes candidatures"
          value={applied}
          icon={Zap}
          description="Déjà appliquées"
        />
        <StatsCard
          title="Recommandées"
          value={recommendations}
          icon={Zap}
          description="Pour vos intérêts"
        />
        <StatsCard
          title="Votre grade"
          value={testerProfile?.grade || 'explorer'}
          icon={Zap}
          description="Profil actuel"
        />
      </section>

      {/* Filtres et recherche */}
      <section className="flex gap-4 flex-col md:flex-row">
        {/* Recherche */}
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-ink-secondary" />
          <input
            type="text"
            placeholder="Rechercher une mission..."
            defaultValue={params.search || ''}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-surface text-ink-primary placeholder:text-ink-secondary"
          />
        </div>

        {/* Filtres */}
        <div className="flex gap-2">
          <select
            defaultValue={params.category || ''}
            className="px-3 py-2 rounded-lg border border-border bg-surface text-sm text-ink-primary"
          >
            <option value="">Toutes les catégories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            defaultValue={params.grade || ''}
            className="px-3 py-2 rounded-lg border border-border bg-surface text-sm text-ink-primary"
          >
            <option value="">Tous les grades</option>
            <option value="explorer">Explorer</option>
            <option value="confirmed">Confirmed</option>
            <option value="specialist">Specialist</option>
            <option value="elite">Elite</option>
          </select>
        </div>
      </section>

      {/* Grille de missions */}
      {filteredCampaigns.length === 0 ? (
        <Empty title="Aucune mission trouvée">
          Essayez de modifier vos filtres ou revenir plus tard pour voir de nouvelles missions
        </Empty>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCampaigns.map((campaign) => {
            const isApplied = appliedCampaigns.has(campaign.id)
            const applicantsCount = campaign.applications?.[0]?.count || 0
            const spotsLeft = campaign.testers_wanted - applicantsCount
            const tasksCount = campaign.tasks?.[0]?.count || 0
            const isRecommended =
              testerProfile?.categories?.includes(campaign.category)

            return (
              <div
                key={campaign.id}
                className="rounded-lg border border-border bg-elevated p-6 hover:shadow-md transition"
              >
                {/* Badge recommandé */}
                {isRecommended && (
                  <div className="mb-3 inline-block px-2 py-1 rounded-full bg-brand/10 text-brand text-xs font-semibold">
                    ✓ Recommandé pour vous
                  </div>
                )}

                {/* Titre et créateur */}
                <h3 className="font-bold text-lg text-ink-primary mb-1">
                  {campaign.name}
                </h3>
                <p className="text-xs text-ink-secondary mb-3">
                  Par {campaign.creator?.display_name || 'Client'}
                </p>

                {/* Description */}
                <p className="text-sm text-ink-secondary mb-4 line-clamp-2">
                  {campaign.description}
                </p>

                {/* Infos de la mission */}
                <div className="space-y-2 mb-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">Récompense:</span>
                    <span className="font-semibold text-ink-primary">
                      ${campaign.perk_text}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">Tâches:</span>
                    <span className="font-semibold text-ink-primary">{tasksCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">Places:</span>
                    <span
                      className={`font-semibold ${
                        spotsLeft > 0
                          ? 'text-green-600'
                          : 'text-red-600'
                      }`}
                    >
                      {spotsLeft > 0
                        ? `${spotsLeft} restantes`
                        : 'Complet'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">Grade min:</span>
                    <span className="font-semibold text-ink-primary capitalize">
                      {campaign.min_grade}
                    </span>
                  </div>
                </div>

                {/* Catégorie */}
                <div className="mb-4">
                  <span className="inline-block px-2 py-1 rounded-full bg-brand/10 text-brand text-xs font-medium">
                    {campaign.category}
                  </span>
                </div>

                {/* Boutons d'action */}
                <div className="flex gap-2">
                  <Link
                    href={`/tester/missions/${campaign.id}`}
                    className="flex-1 px-4 py-2 rounded-lg border border-border bg-surface text-ink-primary text-sm font-medium hover:bg-elevated transition text-center"
                  >
                    Voir détails
                  </Link>
                  {isApplied ? (
                    <button disabled className="flex-1 px-4 py-2 rounded-lg bg-green-100 text-green-700 text-sm font-medium">
                      ✓ Candidature
                    </button>
                  ) : spotsLeft === 0 ? (
                    <button disabled className="flex-1 px-4 py-2 rounded-lg bg-gray-100 text-gray-700 text-sm font-medium">
                      Complet
                    </button>
                  ) : (
                    <Link
                      href={`/tester/missions/${campaign.id}/apply`}
                      className={btnPrimary + ' flex-1 justify-center'}
                    >
                      Candidater
                    </Link>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
