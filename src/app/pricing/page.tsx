import type { Metadata } from 'next'
import { Suspense } from 'react'
import { PricingPlans } from '@/components/billing/PricingPlans'

export const metadata: Metadata = {
  title: 'Tarifs — Qualio : Gratuit, Pro (19 €/mois) et Agence (49 €/mois)',
  description: 'Commencez gratuitement sans carte bancaire (50 avis, lien + QR code, badge et mur de 3 avis). Passez à Pro (19 €/mois) ou Agence (49 €/mois) sans engagement annuel.',
  alternates: { canonical: '/pricing' },
}

export default function PricingPage() {
  return <Suspense fallback={null}><PricingPlans /></Suspense>
}
