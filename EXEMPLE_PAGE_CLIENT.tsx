/**
 * EXEMPLE - Page Dashboard Client
 * 
 * Cet exemple montre comment utiliser les composants créés
 * pour construire une page complète.
 * 
 * À adapter et intégrer dans: src/app/(authenticated)/(client)/page.tsx
 */

'use client'

import Link from 'next/link'
import { Plus, TrendingUp, Users, Zap } from 'lucide-react'
import { AppShell, PageHeader, Empty } from '@/components/shell'
import {
  StatsCard,
  CampaignCard,
  WalletSummary,
  FilterBar,
} from '@/components/dashboard'
import { btnPrimary, btnSecondary } from '@/lib/ui'
import { money } from '@/lib/pricing'

// Données d'exemple (à remplacer par des données réelles de l'API)
const mockCampaigns = [
  {
    id: 'camp-1',
    title: 'Tester le formulaire de création de facture',
    productName: 'InvoicePro',
    kind: 'functional' as const,
    status: 'live' as const,
    testersNeeded: 50,
    testersAssigned: 23,
    budget: 10000,
    spent: 4500,
    daysLeft: 5,
  },
  {
    id: 'camp-2',
    title: 'Test UX - Navigation principal',
    productName: 'FinanceApp',
    kind: 'ux' as const,
    status: 'pending' as const,
    testersNeeded: 30,
    testersAssigned: 0,
    budget: 6000,
    spent: 0,
    daysLeft: 14,
  },
  {
    id: 'camp-3',
    title: 'Avant lancement - v2.0',
    productName: 'TaskFlow',
    kind: 'prelaunch' as const,
    status: 'draft' as const,
    testersNeeded: 100,
    testersAssigned: 45,
    budget: 20000,
    spent: 9000,
    daysLeft: 10,
  },
]

const navigationItems = [
  {
    label: 'Dashboard',
    href: '/client',
    icon: TrendingUp,
    exact: true,
  },
  {
    label: 'Campagnes',
    href: '/client/campaigns',
    icon: Zap,
  },
  {
    label: 'Rapports',
    href: '/client/reports',
    icon: Users,
  },
]

// État pour les filtres (en production, ce serait dans Zustand/Context)
function ClientDashboard() {
  const [searchQuery, setSearchQuery] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState<string>('')

  // Filtrer les campagnes
  const filteredCampaigns = mockCampaigns.filter((campaign) => {
    const matchesSearch = campaign.title.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = !statusFilter || campaign.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const handleReset = () => {
    setSearchQuery('')
    setStatusFilter('')
  }

  return (
    <AppShell nav={navigationItems} role="client">
      {/* Header */}
      <PageHeader
        title="Dashboard"
        description="Bienvenue dans votre espace Qualio"
        actions={
          <Link href="/client/campaigns/new" className={btnPrimary}>
            <Plus className="h-4 w-4" />
            <span>Nouvelle campagne</span>
          </Link>
        }
      />

      {/* Stats Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatsCard
          title="Campagnes actives"
          value={2}
          icon={Zap}
          trend={{ value: 25, direction: 'up' }}
          description="Cette semaine"
        />
        <StatsCard
          title="Testeurs engagés"
          value={68}
          icon={Users}
          trend={{ value: 12, direction: 'up' }}
          description="Nombre total"
        />
        <StatsCard
          title="Rapports validés"
          value={45}
          icon={TrendingUp}
          trend={{ value: 8, direction: 'down' }}
          description="Cette semaine"
        />
        <StatsCard
          title="Budget dépensé"
          value={money(13500)}
          trend={{ value: 45, direction: 'up' }}
          description="45% du budget total"
        />
      </section>

      {/* Wallets & Quick Actions */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
        <div className="lg:col-span-2">
          {/* Placeholder pour d'autres widgets */}
          <div className="rounded-lg border border-dashed border-border p-8 text-center">
            <p className="text-sm text-ink-secondary">
              Widgets supplémentaires à ajouter ici
            </p>
          </div>
        </div>
        <WalletSummary
          balance={45000}
          pending={2000}
          earned={50000}
          spent={35000}
          role="client"
        />
      </section>

      {/* Campagnes */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Mes campagnes</h2>
          <span className="text-sm text-ink-secondary">
            {filteredCampaigns.length} campagne{filteredCampaigns.length !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Filtres */}
        <FilterBar
          searchPlaceholder="Rechercher une campagne..."
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          onReset={searchQuery || statusFilter ? handleReset : undefined}
          filters={
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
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

        {/* Campagnes Grid */}
        {filteredCampaigns.length === 0 ? (
          <Empty title="Aucune campagne trouvée">
            Créez votre première campagne pour commencer à tester vos produits avec de
            vrais utilisateurs.
            <Link href="/client/campaigns/new" className={`${btnPrimary} mt-4 inline-flex`}>
              Créer une campagne
            </Link>
          </Empty>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCampaigns.map((campaign) => (
              <CampaignCard key={campaign.id} {...campaign} />
            ))}
          </div>
        )}
      </section>
    </AppShell>
  )
}

export default ClientDashboard

// ═══════════════════════════════════════════════════════════════════════════
// EXEMPLE D'UTILISATION - CampaignForm
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Pour la page de création de campagne: src/app/(authenticated)/(client)/campaigns/new/page.tsx
 */

import { CampaignForm } from '@/components/dashboard'
import React from 'react'

export function CampaignCreationPage() {
  const products = [
    { id: 'prod-1', name: 'InvoicePro' },
    { id: 'prod-2', name: 'FinanceApp' },
    { id: 'prod-3', name: 'TaskFlow' },
  ]

  async function handleSubmit(formData: FormData) {
    // 1. Récupérer les données du formulaire
    const title = formData.get('title') as string
    const kind = formData.get('kind') as string
    const price = formData.get('price') as string
    const slots = formData.get('slots') as string
    // ... autres champs

    // 2. Envoyer au serveur (API route ou Server Action)
    const response = await fetch('/api/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        kind,
        price: Math.round(Number(price) * 100), // convertir en cents
        slots: Number(slots),
        // ... autres données
      }),
    })

    // 3. Gérer la réponse
    if (response.ok) {
      // Rediriger vers la campagne créée
      const { campaignId } = await response.json()
      // router.push(`/client/campaigns/${campaignId}`)
    }
  }

  return (
    <AppShell nav={navigationItems} role="client">
      <PageHeader title="Créer une nouvelle campagne" />
      <CampaignForm products={products} onSubmit={handleSubmit} />
    </AppShell>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// NOTES POUR LE DÉVELOPPEMENT
// ═══════════════════════════════════════════════════════════════════════════

/**
 * 1. Remplacer les données d'exemple par des appels API réels
 * 2. Utiliser React.useState pour les filtres
 * 3. Implémenter les routes API correspondantes
 * 4. Brancher le routeur Next.js pour les navigations
 * 5. Ajouter la gestion des erreurs et loading states
 * 6. Implémenter la pagination si nécessaire
 * 7. Ajouter les animations avec Framer Motion
 * 8. Implémenter les notifications (Sonner)
 */
