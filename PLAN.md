# Bien vu ! — plan d'implémentation

Une tranche verticale complète d'abord, puis on élargit. Chaque étape se termine par
`npm run check` vert, un commit `étape N : …` et une pause pour validation.

## Étape 0 — Échafaudage
- [x] Vite + TypeScript strict + Vitest + KaTeX
- [x] Arborescence décrite dans `CLAUDE.md`, `vite.config.ts` avec `base: '/bien-vu/'`
- [x] Script `npm run check`
- [x] Workflow GitHub Actions de déploiement sur GitHub Pages
- **Vérification** : `npm run dev` affiche « Bien vu ! » ; `npm run check` vert.

## Étape 1 — Cœur du moteur
- [x] `rationnel.ts` (opérations, comparaison, normalisation, écriture décimale française)
- [x] `rng.ts` (mulberry32 + entier, choix, melange)
- [x] `expression.ts` (evaluer, normaliser, egales)
- [x] `latex.ts` (virgule décimale, ×, ÷, fractions, %, h/min)
- [x] `analyseur.ts` (toutes les saisies listées dans `CLAUDE.md`)
- [x] `jugement.ts` (générique)
- **Vérification** : tests unitaires ; 0,1 + 0,2 = 0,3 exactement ; `4x3`, `0,3+2,3`, `1/2+1/4`,
  `30-1`, `15 %`, `1 h 20` analysés correctement.

## Étape 2 — Premier fait + mode Projeter
- [x] Fait `dizaine-ajout` + tests
- [x] `ecritures.ts` + `generateur.ts` (variété, piège, déterminisme)
- [x] Mode **Projeter** : deux colonnes,
      plein écran, taille du texte réglable, thèmes clair/sombre
- [x] Déroulé d'un exercice : écritures d'un coup, calculs un par un, glisser / toucher une
      écriture dans la case, verdict et suggestion, « Voir la réponse », fin d'exercice
- **Vérification** : l'exemple de référence (6 ; 7, 18, 15, 9) se déroule exactement comme dans
  `CLAUDE.md`.

## Étape 3 — Réglages et URL
- [x] Panneau de réglages (niveau, faits, cible, nombre de calculs, champ) — variante et piège
      viendront avec les faits / le déroulé qui les utilisent
- [x] État complet dans le hash de l'URL ; **Relancer** change la graine
- **Vérification** : copier l'URL dans un autre onglet redonne la même situation.

## Étape 4 — Mode M'entraîner
- [ ] Phase 1 : saisie, validation, doublons, « autre écriture », « voir toutes les écritures »
- [ ] Phase 2 : même déroulé que Projeter + saisie au clavier dans la case, verdicts, corrections
- [ ] `aria-live` sur les verdicts
- **Vérification** : parcours élève complet au clavier sur l'exemple de référence.

## Étape 5 — Mode Imprimer
- [ ] Fiche élève A4, corrigé optionnel, 1 à 4 situations par page
- **Vérification** : aperçu avant impression propre dans Chrome et Firefox.

## Étape 6 — Séries
- [ ] Créer, renommer, réordonner, supprimer ; projeter et imprimer une série
- [ ] `localStorage` + export/import JSON versionné
- **Vérification** : une série survit au rechargement et s'importe dans un autre navigateur.

## Étape 7 — Autres faits (un commit par lot, tests d'abord)
- [ ] 7a : `dizaine-retrait`, `presque-doubles`, `centaine` (vérifier les corrections multiples
      sur 7 + 6)
- [ ] 7b : `unite-decimale`, `durees`
- [ ] 7c : `distributivite`, `facteurs`, `division`, `compensation`
- [ ] 7d : `fractions-pourcentages`
- **Vérification** : chaque fait sélectionnable dans les réglages et visible dans les trois modes.

## Étape 8 — Variantes de consigne
- [ ] Variante `operations` (même cible, une opération par ligne)
- [ ] Variante `inverse` (une décomposition, repérer les partenaires pour lesquels elle est judicieuse)

## Étape 9 — Finitions
- [ ] Raccourcis clavier documentés (aide `?`)
- [ ] Contrôle accessibilité (focus, contraste, lecteur d'écran sur les verdicts)
- [ ] README (usage enseignant, ajout d'un fait)
- [ ] Déploiement GitHub Pages vérifié en ligne
