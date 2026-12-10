import { Suspense } from 'react'
import { AuthCodeRedirect } from '@/components/auth/AuthCodeRedirect'
import { LightLanding } from '@/components/landing/LightLanding'
import { FAQ } from '@/components/landing/content'

const softwareJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Qualio',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  url: 'https://tryqualio.pro',
  inLanguage: 'fr',
  description:
    'Plateforme de campagnes de test pour SaaS : de vrais testeurs essaient vos parcours avant le lancement, des rapports structurés indiquent quoi corriger, puis la collecte et l’analyse des avis clients prennent le relais.',
  offers: [
    {
      '@type': 'Offer',
      name: 'Gratuit',
      price: '0',
      priceCurrency: 'EUR',
    },
    {
      '@type': 'Offer',
      name: 'Pro',
      price: '19',
      priceCurrency: 'EUR',
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: '19',
        priceCurrency: 'EUR',
        unitText: 'MONTH',
      },
    },
    {
      '@type': 'Offer',
      name: 'Agence',
      price: '49',
      priceCurrency: 'EUR',
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: '49',
        priceCurrency: 'EUR',
        unitText: 'MONTH',
      },
    },
  ],
}

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.a,
    },
  })),
}

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <Suspense fallback={null}>
        <AuthCodeRedirect />
      </Suspense>
      <LightLanding />
    </>
  )
}
