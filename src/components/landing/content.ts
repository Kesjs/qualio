/** Textes de la landing (document de lancement V1, chapitre 4). Rien ici qui ne soit branché. */

export const REASSURANCE = ['Prêt en quelques minutes', 'Dès 3 avis', 'App Store, CSV, avis collés ou widget', 'Chaque conseil est sourcé', 'Sans carte bancaire']

export const PROBLEMS = [
  ['Éparpillés', 'Un CSV ici, des avis App Store ou Google là, un message dans le support. Personne n’a la vue d’ensemble.'],
  ['Trop longs à lire', 'Relire des centaines d’avis à la main prend des heures, alors on se fie aux trois derniers.'],
  ['Sans preuve', 'Une conclusion sans les avis qui la soutiennent ne convainc personne en réunion.'],
] as const

export const STEPS = [
  {
    n: '01',
    tag: 'Avis existants',
    title: 'Importez ou collez vos avis existants.',
    body: 'App Store iOS, export CSV ou simple copier-coller depuis Google, Trustpilot ou votre support : l’historique est classé dès la première minute.',
  },
  {
    n: '02',
    tag: 'Collecte continue',
    title: 'Posez le widget sur votre site ou app (optionnel).',
    body: 'Copiez un script léger. Vos utilisateurs laissent leur retour sans quitter leur parcours, et il arrive directement dans le même espace.',
  },
  {
    n: '03',
    tag: 'Synthèse IA',
    title: 'Repérez ce qui revient, avec les citations à l’appui.',
    body: 'Qualio regroupe les thèmes récurrents et affiche, pour chaque priorité, le nombre exact d’avis concernés et les verbatims qui la prouvent.',
  },
  {
    n: '04',
    tag: 'Décision & suivi',
    title: 'Votre équipe décide et suit l’effet dans le temps.',
    body: 'Rien n’est appliqué automatiquement : vous acceptez, reportez ou écartez chaque piste, puis suivez l’évolution des retours après vos correctifs.',
  },
] as const

export const AUDIENCES = [
  {
    tag: 'SaaS, apps & produit',
    title: 'Vos avis dictent la prochaine priorité.',
    body: 'Avis App Store, CSV support ou widget in-app : réunissez tous vos retours pour savoir quoi corriger en premier, citations clients à l’appui.',
    chips: ['App Store & CSV', 'Widget in-app', 'Priorités hebdo'],
  },
  {
    tag: 'Boutiques en ligne',
    title: 'Voyez la friction avant qu’elle ne coûte des ventes.',
    body: 'Livraison, paiement, retours : collez vos avis existants ou posez le widget pour traiter d’abord les sujets qui bloquent le plus de clients.',
    chips: ['Avis collés & CSV', 'Widget site', 'Suivi des frictions'],
  },
  {
    tag: 'Agences et freelances',
    title: 'Un espace clair par client.',
    body: 'Chaque client a son projet avec ses sources, ses synthèses et un rapport partageable par lien pour montrer ce qui remonte et ce qui progresse.',
    chips: ['Multi-projets', 'Rapport client', 'Recommandations'],
  },
] as const

/** Chaque ligne doit rester vraie : si une fonction n'est pas branchée, on retire la ligne. */
export const COMPARISON = [
  ['Avis cités à l’appui de chaque conseil', 'Selon ce que vous lui demandez', 'Oui, toujours'],
  ['Mémoire des avis d’une semaine à l’autre', 'Non, il faut tout recoller', 'Oui'],
  ['Collecte continue sur votre site', 'Non', 'Oui, avec le widget'],
  ['Rappel chaque semaine', 'Non', 'Oui, par email (Pro et Agence)'],
  ['Alerte quand un thème négatif augmente', 'Non', 'Oui (Pro et Agence)'],
  ['Effet de vos décisions sur les avis', 'Non', 'Oui, avec le suivi des tendances'],
  ['Suivi de ce que vous avez accepté ou écarté', 'Non', 'Oui (Pro et Agence)'],
  ['Partage d’une tâche avec ses avis à l’appui', 'À recopier à la main', 'Oui : copie, e-mail, CSV ; lien et PDF avec Pro'],
] as const

export const FAQ = [
  {
    q: 'Faut-il installer quelque chose sur mon site ?',
    a: 'Seulement si vous voulez le widget : vous copiez un script et le placez dans votre site, sans modifier votre code. Sinon, rien à installer.',
  },
  {
    q: 'Puis-je importer mes anciens avis ?',
    a: 'Oui, par import CSV. Vos avis passés gardent leur date, leur source et leur contexte, et sont analysés avec les nouveaux.',
  },
  {
    q: 'Comment savoir d’où vient une synthèse ?',
    a: 'Chaque thème renvoie aux avis qui le justifient. Les faits et les éléments incertains sont séparés, pour que vous puissiez vérifier.',
  },
  {
    q: 'L’IA décide-t-elle à ma place ?',
    a: 'Non. Qualio propose des recommandations sourcées. Votre équipe accepte, reporte ou écarte chacune d’elles.',
  },
  {
    q: 'Combien coûte le plan gratuit ?',
    a: 'Rien, sans limite de durée. Il inclut 1 projet, 50 avis analysés, 2 synthèses manuelles sur 30 jours, le widget, l’import CSV et la saisie manuelle.',
  },
  {
    q: 'Que se passe-t-il si je dépasse 50 avis ?',
    a: 'Les avis reçus restent conservés. Ce qui dépasse la capacité analysée du plan Gratuit passe en lecture seule jusqu’à votre changement de plan. Rien n’est perdu.',
  },
  {
    // À confirmer avec les conditions du fournisseur d'IA choisi avant publication (doc 4.2), et à répéter dans la page Confidentialité.
    q: 'Mes avis restent-ils privés ?',
    a: 'Vos avis ne sont visibles que de vous. Pour écrire les recommandations, ils sont envoyés à un fournisseur d’IA, uniquement pour cet usage.',
  },
  {
    q: 'Que se passe-t-il si je quitte Pro ?',
    a: 'Vos données restent. Ce qui dépasse la limite du plan Gratuit passe en lecture seule. Vous pouvez gérer ou arrêter votre abonnement depuis vos réglages.',
  },
] as const

/**
 * Témoignages : remplissez ce tableau avec de vrais retours (avec accord écrit, section 4.9).
 * Tant qu'il est vide, la bande « Bêta ouverte » prend sa place.
 */
export const TESTIMONIALS: { quote: string; name: string; role: string }[] = []
