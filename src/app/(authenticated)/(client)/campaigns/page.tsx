/**
 * Page: Mes Campagnes
 * Liste toutes les campagnes du client
 */

import Link from 'next/link'
import { Plus } from 'lucide-react'
import { PageHeader, Empty } from '@/components/shell'
import { CampaignCard, FilterBar } from '@/components/dashboard'
import { btnPrimary } from '@/lib/ui'
import { getSupabaseServerClient } from '@/lib/supabase/server'

export default async function CampaignsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string }>
}) {
  const params = await searchParams
  const supabase = await getSupabaseServerClient()

  // Récupérer l'utilisateur
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  // Récupérer les campagnes
  let query = supabase.from('campaigns').select('*').eq('user_id', user.id)

  // Filtres
  if (params.search) {
    query = query.ilike('title', `%${params.search}%`)
  }

  if (params.status) {
    query = query.eq('status', params.status)
  }

  const { data: campaigns } = await query.order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Mes Campagnes"
        description="Gérez toutes vos campagnes de test"
        actions={
          <Link href="/client/campaigns/new" className={btnPrimary}>
            <Plus className="h-4 w-4" />
            <span>Nouvelle campagne</span>
          </Link>
        }
      />

      {/* Filtres */}
      <FilterBar
        searchPlaceholder="Rechercher une campagne..."
        searchValue={params.search || ''}
        filters={
          <select
            defaultValue={params.status || ''}
            className="px-3 py-2 rounded-lg border border-border-strong bg-surface text-sm"
          >
            <option value="">Tous les statuts</option>
            <option value="draft">Brouillon</option>
            <option value="pending">En vérification</option>
            <option value="live">En cours</option>
            <option value="paused">En pause</option>
            <option value="done">Terminée</option>
          </select>
        }
      />

      {/* Grid de campagnes */}
      {!campaigns || campaigns.length === 0 ? (
        <Empty title="Aucune campagne trouvée">
          Créez votre première campagne pour commencer à tester vos produits avec de vrais
          utilisateurs.
          <Link href="/client/campaigns/new" className={`${btnPrimary} mt-4 inline-flex`}>
            Créer une campagne
          </Link>
        </Empty>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {campaigns.map((campaign) => (
            <CampaignCard
              key={campaign.id}
              id={campaign.id}
              title={campaign.title}
              productName={campaign.title} // À adapter
              kind={campaign.kind}
              status={campaign.status}
              testersNeeded={campaign.testers_needed}
              testersAssigned={campaign.testers_assigned || 0}
              budget={campaign.budget_total}
              spent={campaign.budget_spent || 0}
              href={`/client/campaigns/${campaign.id}`}
            />
          ))}
        </div>
      )}
    </div>
  )
}
