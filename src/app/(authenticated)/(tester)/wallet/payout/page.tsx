/**
 * Page: Effectuer un Retrait (Tester)
 * Formulaire pour retirer les gains
 */

'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ArrowLeft, AlertCircle } from 'lucide-react'
import { PageHeader } from '@/components/shell'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

export default function PayoutPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [wallet, setWallet] = useState<any>(null)

  // Form data
  const [method, setMethod] = useState('bank_transfer')
  const [amount, setAmount] = useState<number | null>(null)
  const [bankDetails, setBankDetails] = useState({
    accountHolder: '',
    iban: '',
    bic: '',
  })
  const [paypalEmail, setPaypalEmail] = useState('')

  // Load wallet on mount
  useEffect(() => {
    const loadWallet = async () => {
      const supabase = getSupabaseBrowserClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.push('/auth/login')
        return
      }

      const { data } = await supabase
        .from('wallets')
        .select('*')
        .eq('user_id', user.id)
        .single()

      setWallet(data)
      if (data?.balance_cents) {
        setAmount(data.balance_cents / 100)
      }
    }

    loadWallet()
  }, [router])

  async function handleSubmit(e: React.FormEvent) {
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

      if (!amount || amount < 10) {
        toast.error('Le montant minimum est 10€')
        return
      }

      if (amount > (wallet?.balance_cents || 0) / 100) {
        toast.error('Solde insuffisant')
        return
      }

      // Validate method-specific fields
      if (method === 'bank_transfer') {
        if (!bankDetails.accountHolder || !bankDetails.iban) {
          toast.error('Veuillez remplir les coordonnées bancaires')
          return
        }
      } else if (method === 'paypal') {
        if (!paypalEmail) {
          toast.error('Veuillez entrer votre email PayPal')
          return
        }
      }

      // Create payout request
      const { error } = await supabase.from('payouts').insert({
        user_id: user.id,
        amount_cents: Math.round(amount * 100),
        payout_method: method,
        status: 'pending',
        bank_details: method === 'bank_transfer' ? bankDetails : null,
        paypal_email: method === 'paypal' ? paypalEmail : null,
      })

      if (error) {
        toast.error('Erreur lors de la demande de retrait')
        return
      }

      // Update wallet balance
      await supabase
        .from('wallets')
        .update({
          balance_cents: Math.max(0, (wallet?.balance_cents || 0) - Math.round(amount * 100)),
          pending_cents: (wallet?.pending_cents || 0) + Math.round(amount * 100),
        })
        .eq('user_id', user.id)

      toast.success('Demande de retrait créée!')
      router.push('/tester/wallet')
    } catch (error) {
      toast.error('Une erreur est survenue')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  if (!wallet) return null

  const balance = wallet.balance_cents / 100
  const minimumPayout = 10

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/tester/wallet"
          className="text-ink-secondary hover:text-ink-primary"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">Demande de Retrait</h1>
          <p className="text-sm text-ink-secondary mt-1">
            Solde actuel: <strong>${balance.toFixed(2)}</strong>
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8 max-w-2xl">
        {/* Montant */}
        <section className="rounded-lg border border-border bg-elevated p-6">
          <h2 className="text-lg font-semibold mb-4">Montant</h2>
          <div>
            <label className="text-sm font-semibold text-ink-primary block mb-2">
              Montant à retirer (€) *
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.01"
                min={minimumPayout}
                max={balance}
                value={amount || ''}
                onChange={(e) => setAmount(parseFloat(e.target.value) || null)}
                required
                className="flex-1 px-4 py-2 rounded-lg border border-border bg-surface text-ink-primary placeholder:text-ink-secondary focus:outline-none focus:ring-2 focus:ring-brand"
              />
              <button
                type="button"
                onClick={() => setAmount(balance)}
                className="px-4 py-2 rounded-lg border border-border bg-surface text-ink-primary hover:bg-elevated text-sm font-medium"
              >
                Max
              </button>
            </div>
            <p className="text-xs text-ink-secondary mt-2">
              Minimum: €{minimumPayout} • Maximum: €{balance.toFixed(2)}
            </p>
          </div>
        </section>

        {/* Méthode de paiement */}
        <section className="rounded-lg border border-border bg-elevated p-6">
          <h2 className="text-lg font-semibold mb-4">Méthode de paiement</h2>
          <div className="space-y-3">
            {/* Bank Transfer */}
            <label className="flex items-start gap-3 p-4 rounded-lg border border-border cursor-pointer hover:bg-surface"
              style={{ borderColor: method === 'bank_transfer' ? 'var(--brand)' : undefined }}
            >
              <input
                type="radio"
                name="method"
                value="bank_transfer"
                checked={method === 'bank_transfer'}
                onChange={(e) => setMethod(e.target.value)}
                className="mt-1"
              />
              <div className="flex-1">
                <p className="font-semibold text-ink-primary">Virement Bancaire (SEPA)</p>
                <p className="text-xs text-ink-secondary">Délai: 2-5 jours ouvrables</p>
              </div>
            </label>

            {/* PayPal */}
            <label className="flex items-start gap-3 p-4 rounded-lg border border-border cursor-pointer hover:bg-surface"
              style={{ borderColor: method === 'paypal' ? 'var(--brand)' : undefined }}
            >
              <input
                type="radio"
                name="method"
                value="paypal"
                checked={method === 'paypal'}
                onChange={(e) => setMethod(e.target.value)}
                className="mt-1"
              />
              <div className="flex-1">
                <p className="font-semibold text-ink-primary">PayPal</p>
                <p className="text-xs text-ink-secondary">Délai: 1-3 jours</p>
              </div>
            </label>

            {/* Wise */}
            <label className="flex items-start gap-3 p-4 rounded-lg border border-border cursor-pointer hover:bg-surface"
              style={{ borderColor: method === 'wise' ? 'var(--brand)' : undefined }}
            >
              <input
                type="radio"
                name="method"
                value="wise"
                checked={method === 'wise'}
                onChange={(e) => setMethod(e.target.value)}
                className="mt-1"
              />
              <div className="flex-1">
                <p className="font-semibold text-ink-primary">Wise (TransferWise)</p>
                <p className="text-xs text-ink-secondary">Délai: 1-2 jours • Frais applicables</p>
              </div>
            </label>
          </div>
        </section>

        {/* Détails selon la méthode */}
        {method === 'bank_transfer' && (
          <section className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Coordonnées Bancaires (SEPA)</h2>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-ink-primary block mb-2">
                  Titulaire du compte *
                </label>
                <input
                  type="text"
                  value={bankDetails.accountHolder}
                  onChange={(e) =>
                    setBankDetails({ ...bankDetails, accountHolder: e.target.value })
                  }
                  placeholder="Votre nom complet"
                  required
                  className="w-full px-4 py-2 rounded-lg border border-border bg-surface text-ink-primary placeholder:text-ink-secondary focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-ink-primary block mb-2">
                  IBAN *
                </label>
                <input
                  type="text"
                  value={bankDetails.iban}
                  onChange={(e) =>
                    setBankDetails({ ...bankDetails, iban: e.target.value.toUpperCase() })
                  }
                  placeholder="FR1420041010050500013M02606"
                  required
                  className="w-full px-4 py-2 rounded-lg border border-border bg-surface text-ink-primary placeholder:text-ink-secondary focus:outline-none focus:ring-2 focus:ring-brand font-mono text-sm"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-ink-primary block mb-2">
                  BIC (Optionnel)
                </label>
                <input
                  type="text"
                  value={bankDetails.bic}
                  onChange={(e) =>
                    setBankDetails({ ...bankDetails, bic: e.target.value.toUpperCase() })
                  }
                  placeholder="BNAGFRPP"
                  className="w-full px-4 py-2 rounded-lg border border-border bg-surface text-ink-primary placeholder:text-ink-secondary focus:outline-none focus:ring-2 focus:ring-brand font-mono text-sm"
                />
              </div>

              <div className="p-3 rounded-lg bg-blue-100/50 text-blue-700 text-xs flex gap-2">
                <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                <p>Vos données bancaires sont chiffrées et jamais partagées</p>
              </div>
            </div>
          </section>
        )}

        {method === 'paypal' && (
          <section className="rounded-lg border border-border bg-elevated p-6">
            <h2 className="text-lg font-semibold mb-4">Email PayPal</h2>
            <div>
              <label className="text-sm font-semibold text-ink-primary block mb-2">
                Email PayPal *
              </label>
              <input
                type="email"
                value={paypalEmail}
                onChange={(e) => setPaypalEmail(e.target.value)}
                placeholder="votre@email.com"
                required
                className="w-full px-4 py-2 rounded-lg border border-border bg-surface text-ink-primary placeholder:text-ink-secondary focus:outline-none focus:ring-2 focus:ring-brand"
              />
            </div>
          </section>
        )}

        {/* Résumé */}
        <section className="rounded-lg border border-border bg-elevated p-6">
          <h2 className="text-lg font-semibold mb-4">Résumé</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-secondary">Montant:</span>
              <span className="font-semibold text-ink-primary">
                €{(amount || 0).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-secondary">Frais:</span>
              <span className="font-semibold text-ink-primary">
                €{method === 'wise' ? '0.50 - 1.50' : '0.00'}
              </span>
            </div>
            <div className="border-t border-border pt-2 flex justify-between">
              <span className="text-ink-secondary">Vous recevrez:</span>
              <span className="font-bold text-brand text-lg">
                €{(
                  (amount || 0) -
                  (method === 'wise' ? 1.0 : 0)
                ).toFixed(2)}
              </span>
            </div>
          </div>
        </section>

        {/* Conditions */}
        <div className="flex items-start gap-3">
          <input
            type="checkbox"
            id="terms"
            required
            className="mt-1 w-4 h-4 rounded border-border cursor-pointer"
          />
          <label htmlFor="terms" className="text-xs text-ink-secondary">
            Je confirme que les informations saisies sont exactes et que je suis le
            propriétaire du compte. Je comprends que les retraits peuvent être annulés
            si les informations sont incorrectes.
          </label>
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
            disabled={loading || !amount}
            className="px-6 py-2 rounded-lg bg-brand text-white font-medium hover:bg-brand/90 disabled:opacity-50"
          >
            {loading ? 'Traitement...' : 'Confirmer le retrait'}
          </button>
        </div>
      </form>
    </div>
  )
}
