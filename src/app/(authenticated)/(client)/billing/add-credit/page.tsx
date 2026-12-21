/**
 * Page: Ajouter des Crédits (Client)
 * Formulaire pour ajouter des crédits via Stripe
 */

'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { PageHeader } from '@/components/shell'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

const PRESET_AMOUNTS = [
  { label: '€50', value: 5000 },
  { label: '€100', value: 10000 },
  { label: '€250', value: 25000 },
  { label: '€500', value: 50000 },
  { label: '€1000', value: 100000 },
]

export default function AddCreditPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [amount, setAmount] = useState<number | null>(null)
  const [campaignId, setCampaignId] = useState<string | null>(null)
  const [campaigns, setCampaigns] = useState<any[]>([])
  const [customAmount, setCustomAmount] = useState('')

  // Load campaigns on mount
  React.useEffect(() => {
    const loadCampaigns = async () => {
      const supabase = getSupabaseBrowserClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.push('/auth/login')
        return
      }

      const { data } = await supabase
        .from('campaigns')
        .select('id, name, status')
        .eq('creator_id', user.id)

      if (data) {
        setCampaigns(data)
      }
    }

    loadCampaigns()
  }, [router])

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    const supabase = getSupabaseBrowserClient()

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        toast.error('Non authentifié')
        return
      }

      // Use custom amount if provided, otherwise use selected preset
      const finalAmount = customAmount ? Math.round(parseFloat(customAmount) * 100) : amount

      if (!finalAmount || finalAmount < 100) {
        toast.error('Le montant minimum est 1€')
        return
      }

      if (finalAmount > 100000000) {
        toast.error('Le montant maximum est 1 000 000€')
        return
      }

      // Call checkout endpoint
      const response = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          campaignId: campaignId || 'general',
          amountCents: finalAmount,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        toast.error(error.error || 'Erreur lors de la création du paiement')
        return
      }

      const { url } = await response.json()

      if (url) {
        window.location.href = url
      } else {
        toast.error('Erreur lors de la redirection vers Stripe')
      }
    } catch (error) {
      toast.error('Une erreur est survenue')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/client/billing"
          className="text-ink-secondary hover:text-ink-primary"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">Ajouter des Crédits</h1>
          <p className="text-sm text-ink-secondary mt-1">
            Financez vos campagnes de test avec des crédits
          </p>
        </div>
      </div>

      <form onSubmit={handleCheckout} className="max-w-2xl space-y-8">
        {/* Montants prédéfinis */}
        <section className="rounded-lg border border-border bg-elevated p-6">
          <h2 className="text-lg font-semibold mb-4">Montants rapides</h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {PRESET_AMOUNTS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => {
                  setAmount(preset.value)
                  setCustomAmount('')
                }}
                className={`p-3 rounded-lg border-2 transition text-center font-semibold ${
                  amount === preset.value
                    ? 'border-brand bg-brand/10 text-brand'
                    : 'border-border bg-surface text-ink-primary hover:border-brand'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </section>

        {/* Montant personnalisé */}
        <section className="rounded-lg border border-border bg-elevated p-6">
          <h2 className="text-lg font-semibold mb-4">Montant personnalisé</h2>
          <div>
            <label className="text-sm font-semibold text-ink-primary block mb-2">
              Montant (€)
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-ink-secondary">
                  €
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max="1000000"
                  value={customAmount}
                  onChange={(e) => {
                    setCustomAmount(e.target.value)
                    setAmount(null)
                  }}
                  placeholder="0.00"
                  className="w-full pl-8 pr-4 py-2 rounded-lg border border-border bg-surface text-ink-primary placeholder:text-ink-secondary focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>
            </div>
            <p className="text-xs text-ink-secondary mt-2">
              Minimum: 1€ • Maximum: 1 000 000€
            </p>
          </div>
        </section>

        {/* Campagne (optionnel) */}
        {campaigns.length > 0 && (
          <section className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Campagne (optionnel)</h2>
            <label className="text-sm font-semibold text-ink-primary block mb-2">
              Allouer les crédits à une campagne spécifique
            </label>
            <select
              value={campaignId || ''}
              onChange={(e) => setCampaignId(e.target.value || null)}
              className="w-full px-4 py-2 rounded-lg border border-border bg-surface text-ink-primary focus:outline-none focus:ring-2 focus:ring-brand"
            >
              <option value="">Crédits généraux (tous les projets)</option>
              {campaigns.map((campaign) => (
                <option key={campaign.id} value={campaign.id}>
                  {campaign.name}
                </option>
              ))}
            </select>
          </section>
        )}

        {/* Résumé */}
        <section className="rounded-lg border border-border bg-elevated p-6">
          <h2 className="text-lg font-semibold mb-4">Résumé</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-secondary">Montant:</span>
              <span className="font-semibold text-ink-primary">
                €{(customAmount ? parseFloat(customAmount) : (amount || 0) / 100).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-secondary">Frais Stripe:</span>
              <span className="font-semibold text-ink-primary">
                ~€
                {(
                  (customAmount
                    ? parseFloat(customAmount)
                    : (amount || 0) / 100) * 0.029 +
                  0.30
                ).toFixed(2)}
              </span>
            </div>
            <div className="border-t border-border pt-2 flex justify-between">
              <span className="text-ink-secondary">Total à payer:</span>
              <span className="font-bold text-brand text-lg">
                €
                {(
                  (customAmount
                    ? parseFloat(customAmount)
                    : (amount || 0) / 100) *
                    1.029 +
                  0.30
                ).toFixed(2)}
              </span>
            </div>
          </div>
        </section>

        {/* Infos de sécurité */}
        <div className="p-4 rounded-lg bg-blue-100/50 text-blue-700 text-xs">
          <p className="font-semibold mb-2">🔒 Sécurité de vos données</p>
          <p>
            Vos paiements sont traités en toute sécurité par Stripe. Vos données bancaires ne
            sont jamais stockées sur nos serveurs.
          </p>
        </div>

        {/* Boutons */}
        <div className="flex gap-3 pt-4 border-t border-border">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-6 py-2 rounded-lg border border-border bg-surface text-ink-primary font-medium hover:bg-elevated"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={
              loading ||
              (!amount && !customAmount) ||
              (customAmount && parseFloat(customAmount) < 1)
            }
            className="px-6 py-2 rounded-lg bg-brand text-white font-medium hover:bg-brand/90 disabled:opacity-50"
          >
            {loading ? 'Redirection vers Stripe...' : 'Continuer vers le paiement'}
          </button>
        </div>
      </form>
    </div>
  )
}
