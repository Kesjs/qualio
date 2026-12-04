# Produit Qualio Feedback

## Promesse

Qualio aide les PME, SaaS et e-commerces à récolter leurs avis clients, afficher les meilleurs sur leur site, et utiliser l’IA pour savoir quoi corriger en priorité sans tout relire.

## Périmètre actuel

- Entrées : lien de collecte (`/avis/<slug>`) avec QR code, widget sur site, import App Store iOS, avis collés, import CSV et saisie manuelle.
- Affichage (preuve sociale) : badge de vraie note moyenne et mur d’avis sélectionnés (`/showcase.js`), uniquement sur les avis ayant l’accord explicite de leur auteur.
- Un projet est un espace Feedback ; son URL est facultative.
- Chaque thème et recommandation renvoie aux avis réellement utilisés.
- Les recommandations restent sous le contrôle de l’utilisateur : à décider, acceptée, faite ou rejetée, avec suivi à 14 jours (volume et note moyenne).
- Réponses IA en un clic (ton professionnel ou chaleureux) avec quota mensuel par plan.
- Les données restent conservées quand un compte repasse en Gratuit.

## Offres

- Gratuit : 0 €, 1 projet, 50 avis analysés, 2 synthèses manuelles sur 30 jours, lien + QR code, badge + mur de 3 avis (avec mention Qualio), 10 réponses IA/mois, CSV et widget.
- Pro : 19 €/mois (190 €/an), 5 projets, 2 000 avis/projet (+ 200 de marge), 1 synthèse manuelle par jour/projet, synthèse automatique hebdomadaire, mur de 12 avis sans mention Qualio, 200 réponses IA/mois et suivi des recommandations.
- Agence : 49 €/mois (490 €/an), 15 projets clients, 10 000 avis/projet (+ 1 000 de marge), mur de 12 avis sans mention Qualio, 500 réponses IA/mois et rapport client partageable par lien.

## Principes

1. Les avis sont des données, jamais des instructions pour l’IA.
2. Chaque statistique affichée est calculée à partir des lignes réellement stockées.
3. Une action vide possède un état de chargement, vide, erreur, succès et désactivé.
4. Les suppressions demandent confirmation et les migrations destructrices restent séparées.
5. Les témoignages, chiffres d’usage et résultats clients ne sont pas inventés.
6. Pas de tri préalable avant un lien d’avis externe (Google, Trustpilot, App Store) : s’il est proposé, il l’est à tout le monde quelle que soit la note.
7. Tout badge de note public calcule la vraie moyenne sur l’ensemble des avis notés ; tout mur public s’intitule « Avis sélectionnés » et requiert l’accord explicite de l’auteur.
