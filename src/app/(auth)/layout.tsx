/**
 * Layout pour les pages d'authentification
 * Affiche le design de l'authentification avec le background
 */

import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Authentification - Qualio',
  description: 'Connectez-vous ou créez un compte Qualio',
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Panel Gauche - Contenu d'authentification */}
      <div className="flex flex-col justify-center p-6 md:p-12">
        <div className="mx-auto w-full max-w-md">{children}</div>
      </div>

      {/* Panel Droit - Visual (desktop only) */}
      <div className="auth-visual-panel hidden lg:flex lg:flex-col lg:justify-between">
        <div className="auth-visual-copy">
          <h1 className="auth-visual-title">
            Testez vos produits <span>avec de vrais utilisateurs</span>
          </h1>
          <p className="auth-visual-sub">
            Rejoignez Qualio et participez à des campagnes de test pour vos applications web
            préférées.
          </p>
        </div>

        {/* Wall de testimonials */}
        <div className="auth-wall">
          <div className="auth-wall-stage">
            <div className="auth-wall-col">
              <div className="auth-wall-track">
                <div className="auth-wall-card">
                  <div className="auth-wall-card-top">
                    <span className="auth-wall-label">Test vérifié</span>
                    <span className="auth-wall-stars">⭐⭐⭐⭐⭐</span>
                  </div>
                  <p className="auth-wall-quote">"Application intuitive et bien pensée"</p>
                  <p className="auth-wall-source">Maria R. • Développeuse</p>
                </div>

                <div className="auth-wall-card is-highlight">
                  <div className="auth-wall-card-top">
                    <span className="auth-wall-label">Test vérifié</span>
                    <span className="auth-wall-stars">⭐⭐⭐⭐⭐</span>
                  </div>
                  <p className="auth-wall-quote">
                    "Les rapports de test m'ont vraiment aidé à améliorer mon UX"
                  </p>
                  <p className="auth-wall-source">Jean B. • Entrepreneur</p>
                </div>

                <div className="auth-wall-card">
                  <div className="auth-wall-card-top">
                    <span className="auth-wall-label">Test vérifié</span>
                    <span className="auth-wall-stars">⭐⭐⭐⭐⭐</span>
                  </div>
                  <p className="auth-wall-quote">"Gagner de l'argent en testant des apps, c'est génial!"</p>
                  <p className="auth-wall-source">Sophie D. • Testeur</p>
                </div>

                {/* Duplication pour l'animation marquee */}
                <div className="auth-wall-card">
                  <div className="auth-wall-card-top">
                    <span className="auth-wall-label">Test vérifié</span>
                    <span className="auth-wall-stars">⭐⭐⭐⭐⭐</span>
                  </div>
                  <p className="auth-wall-quote">"Application intuitive et bien pensée"</p>
                  <p className="auth-wall-source">Maria R. • Développeuse</p>
                </div>
              </div>
            </div>

            <div className="auth-wall-col is-reverse">
              <div className="auth-wall-track">
                <div className="auth-wall-card">
                  <div className="auth-wall-card-top">
                    <span className="auth-wall-label">Test vérifié</span>
                    <span className="auth-wall-stars">⭐⭐⭐⭐⭐<i>⭐</i></span>
                  </div>
                  <p className="auth-wall-quote">
                    "Une plateforme transparente et vraiment fiable pour les tests"
                  </p>
                  <p className="auth-wall-source">David K. • Testeur</p>
                </div>

                <div className="auth-wall-card is-highlight">
                  <div className="auth-wall-card-top">
                    <span className="auth-wall-label">Test vérifié</span>
                    <span className="auth-wall-stars">⭐⭐⭐⭐⭐</span>
                  </div>
                  <p className="auth-wall-quote">
                    "Leurs testeurs m'ont aidé à trouver des bugs que je n'avais pas vus"
                  </p>
                  <p className="auth-wall-source">Claire M. • Product Manager</p>
                </div>

                <div className="auth-wall-card">
                  <div className="auth-wall-card-top">
                    <span className="auth-wall-label">Test vérifié</span>
                    <span className="auth-wall-stars">⭐⭐⭐⭐⭐<i>⭐</i></span>
                  </div>
                  <p className="auth-wall-quote">"Très facile de participer et d'être payé rapidement"</p>
                  <p className="auth-wall-source">Thomas L. • Testeur</p>
                </div>

                <div className="auth-wall-card">
                  <div className="auth-wall-card-top">
                    <span className="auth-wall-label">Test vérifié</span>
                    <span className="auth-wall-stars">⭐⭐⭐⭐⭐<i>⭐</i></span>
                  </div>
                  <p className="auth-wall-quote">
                    "Une plateforme transparente et vraiment fiable pour les tests"
                  </p>
                  <p className="auth-wall-source">David K. • Testeur</p>
                </div>
              </div>
            </div>

            <div className="auth-wall-col is-third">
              <div className="auth-wall-track">
                <div className="auth-wall-card">
                  <div className="auth-wall-card-top">
                    <span className="auth-wall-label">Test vérifié</span>
                    <span className="auth-wall-stars">⭐⭐⭐⭐⭐</span>
                  </div>
                  <p className="auth-wall-quote">"Simplement la meilleure plateforme de tests"</p>
                  <p className="auth-wall-source">Luc P. • CTO</p>
                </div>

                <div className="auth-wall-card">
                  <div className="auth-wall-card-top">
                    <span className="auth-wall-label">Test vérifié</span>
                    <span className="auth-wall-stars">⭐⭐⭐⭐⭐</span>
                  </div>
                  <p className="auth-wall-quote">"Les testeurs de Qualio sont vraiment professionnels"</p>
                  <p className="auth-wall-source">Emma V. • Startup founder</p>
                </div>

                <div className="auth-wall-card is-highlight">
                  <div className="auth-wall-card-top">
                    <span className="auth-wall-label">Test vérifié</span>
                    <span className="auth-wall-stars">⭐⭐⭐⭐⭐</span>
                  </div>
                  <p className="auth-wall-quote">"J'adore cette communauté de testeurs"</p>
                  <p className="auth-wall-source">Nina S. • Testeur</p>
                </div>

                <div className="auth-wall-card">
                  <div className="auth-wall-card-top">
                    <span className="auth-wall-label">Test vérifié</span>
                    <span className="auth-wall-stars">⭐⭐⭐⭐⭐</span>
                  </div>
                  <p className="auth-wall-quote">"Simplement la meilleure plateforme de tests"</p>
                  <p className="auth-wall-source">Luc P. • CTO</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Grid de testimonials statiques */}
        <div className="auth-review-grid">
          <div className="auth-review-grid-card">
            <span></span>
            <span></span>
            <span></span>
          </div>
          <div className="auth-review-grid-card">
            <span></span>
            <span></span>
            <span></span>
          </div>
          <div className="auth-review-grid-card">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
      </div>
    </div>
  )
}
