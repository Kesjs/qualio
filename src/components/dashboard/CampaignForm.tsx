'use client'

import { useActionState, useState } from 'react'
import { KINDS, money, rewardFor } from '@/lib/pricing'
import { btnPrimary, btnSecondary, input, panel } from '@/lib/ui'

/**
 * Champ de formulaire réutilisable
 */
const Field = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="text-sm font-semibold">{label}</span>
    {hint && <span className="mt-0.5 block text-sm text-ink-secondary">{hint}</span>}
    <span className="mt-2 block">{children}</span>
  </label>
)

interface CampaignFormProps {
  products: { id: string; name: string }[]
  onSubmit?: (formData: FormData) => Promise<void>
  isLoading?: boolean
}

/**
 * Formulaire de création/édition de campagne
 * - Infos produit (existant ou nouveau)
 * - Type de test et objectif
 * - Missions
 * - Prix par test
 * - Budget (quotidien, total ou combiné)
 */
export function CampaignForm({ products, onSubmit, isLoading = false }: CampaignFormProps) {
  const [product, setProduct] = useState(products[0]?.id ?? 'new')
  const [price, setPrice] = useState('2')
  const [slots, setSlots] = useState('10')

  // Calculs
  const priceCents = Math.round(Number(price.replace(',', '.')) * 100) || 0
  const numSlots = Number(slots) || 0
  const testerReward = rewardFor(priceCents)
  const platformComission = priceCents - testerReward

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    if (onSubmit) {
      await onSubmit(formData)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-8">
      {/* Section 1: Infos Produit & Campagne */}
      <section className={`${panel} space-y-5 p-5`}>
        <Field label="Produit à tester">
          <select
            name="product"
            value={product}
            onChange={(e) => setProduct(e.target.value)}
            className={input}
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
            <option value="new">Ajouter un nouveau produit…</option>
          </select>
        </Field>

        {product === 'new' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nom du produit">
              <input name="product_name" required className={input} />
            </Field>
            <Field label="URL du produit">
              <input
                name="product_url"
                type="url"
                placeholder="https://example.com"
                required
                className={input}
              />
            </Field>
          </div>
        )}

        <Field label="Nom de la campagne">
          <input
            name="title"
            required
            className={input}
            placeholder="ex: Tester le formulaire de création de facture"
          />
        </Field>

        <Field label="Type de test">
          <select name="kind" className={input} defaultValue="journey">
            {Object.entries(KINDS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Objectif de la campagne" hint="Que voulez-vous apprendre de ces tests ?">
          <textarea
            name="objective"
            rows={3}
            className={input}
            placeholder="Identifier les points de friction lors de la création d'une première facture"
          />
        </Field>
      </section>

      {/* Section 2: Missions */}
      <section className={`${panel} p-5`}>
        <Field
          label="Missions à accomplir"
          hint="Une mission par ligne, dans l'ordre où les testeurs les réaliseront."
        >
          <textarea
            name="tasks"
            rows={5}
            required
            className={input}
            placeholder={'Se créer un compte\nCréer un client/entreprise\nCréer et envoyer une facture\nSoumettre votre avis'}
          />
        </Field>
      </section>

      {/* Section 3: Budget & Pricing */}
      <section className={`${panel} space-y-5 p-5`}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Prix par test validé ($)">
            <input
              name="price"
              type="number"
              step="0.01"
              min="0.50"
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className={input}
              required
            />
          </Field>

          <Field label="Nombre de testeurs visés">
            <input
              name="slots"
              type="number"
              inputMode="numeric"
              value={slots}
              onChange={(e) => setSlots(e.target.value)}
              className={input}
              required
            />
          </Field>

          <Field label="Budget total ($)" hint="Montant maximum pour cette campagne (facultatif)">
            <input name="budget_total" type="number" step="0.01" min="0" inputMode="decimal" className={input} />
          </Field>

          <Field label="Budget quotidien ($)" hint="Dépense max par jour (facultatif)">
            <input name="budget_daily" type="number" step="0.01" min="0" inputMode="decimal" className={input} />
          </Field>
        </div>

        {/* Résumé économique */}
        {priceCents > 0 && (
          <div className="rounded-lg bg-elevated p-3 font-mono text-sm">
            <div className="space-y-1 text-ink-secondary">
              <div className="flex justify-between">
                <span>Testeur reçoit :</span>
                <span className="font-semibold text-ink-primary">{money(testerReward)}</span>
              </div>
              <div className="flex justify-between">
                <span>Plateforme reçoit :</span>
                <span className="font-semibold text-ink-primary">{money(platformComission)}</span>
              </div>
              {numSlots > 0 && (
                <div className="flex justify-between border-t border-border pt-1">
                  <span>Coût total max :</span>
                  <span className="font-semibold text-ink-primary">{money(priceCents * numSlots)}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          name="intent"
          value="submit"
          disabled={isLoading}
          className={btnPrimary}
        >
          Envoyer pour vérification
        </button>
        <button
          type="submit"
          name="intent"
          value="draft"
          disabled={isLoading}
          className={btnSecondary}
        >
          Enregistrer le brouillon
        </button>
      </div>
    </form>
  )
}
