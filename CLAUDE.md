# Bien vu ! — instructions pour Claude Code

## Le projet

« Bien vu ! » est une app web statique et responsive qui génère des situations de calcul mental.
L'idée centrale : **ce que l'on peut voir dans un nombre**. Selon le calcul à faire, on ne
« voit » pas la même chose dans un nombre, et c'est ce regard qui rend le calcul facile.

Exemple de référence (à reproduire à l'identique) :

> **Ce que l'on peut voir dans 6**
> 6 = 5 + 1 · 6 = 1 + 5 · 6 = 4 + 2 · 6 = 2 + 4 · 6 = 3 + 3
>
> **… si on lui ajoute**
> 6 + 7 = 3 + 3 + 7 = 3 + 10 = 13
> 6 + 18 = 4 + 2 + 18 = 4 + 20 = 24
> 6 + 15 = 1 + 5 + 15 = 1 + 20 = 21
> 6 + 9 = 5 + 1 + 9 = 5 + 10 = 15

**L'ordre des termes compte** : la cible est écrite à gauche (6 + 9), et ce qu'on y voit doit
coller au partenaire. 6 + 9 = 5 + 1 + 9 est judicieux (1 + 9 = 10) ; 1 + 5 + 9 ne l'est pas.
Donc 6 = 4 + 2 et 6 = 2 + 4 sont deux écritures distinctes.

Usages : **projection au tableau**, **entraînement autonome** des élèves (sur ordinateur),
**impression**. Niveaux : cycle 2 au cycle 4.

## Vocabulaire

- **Code : identifiants en français** (`cible`, `partenaire`, `decomposition`, `fait`,
  `situation`, `serie`…), sans accents dans les identifiants. Commentaires en français.
- **Interface : on parle de *voir*, jamais de *décomposer*.**

| Concept (code) | Texte affiché |
|---|---|
| Phase 1 | « Ce que l'on peut voir dans 6 » (écritures « 6 = 5 + 1 » en colonne, alignées sur le signe) |
| Phase 2 (une seule opération) | « … si on lui ajoute » (suite de la phrase de la phase 1 ; « … si on l'enlève à », « … si on le multiplie par »…) puis la liste des partenaires |
| Phrases par opération | `+` « si on lui ajoute 7 ? » · `−` « si on l'enlève à 43 ? » · `×` « si on le multiplie par 25 ? » · `÷` « si on le divise par 12 ? » · `de` « pour calculer 15 % de 80 ? » |
| Verdict `judicieuse` | « ✓ Bien vu ! » |
| Verdict `valide-inutile` | « On voit bien 6, mais ça n'aide pas ici » |
| Verdict `fausse` | « Ce n'est pas 6 » |
| Piège | « Rien de spécial à voir : 34 + 6 = 40 » |
| Modes | **Projeter** · **M'entraîner** · **Imprimer** |

Tous les textes d'interface sont centralisés dans `src/ui/textes.ts`.

## Stack et commandes

- Vite + **TypeScript strict** (`strict`, `noUncheckedIndexedAccess`), **sans framework**.
- CSS natif : variables CSS, thèmes clair/sombre (`prefers-color-scheme` + bascule manuelle),
  `@media print`.
- **KaTeX** pour tout affichage mathématique (`katex.renderToString`, CSS KaTeX importée).
- **Vitest** pour les tests.
- Pas d'autre dépendance d'exécution sans me demander.
- Déploiement : **GitHub Pages** via GitHub Actions. `base: '/bien-vu/'` dans `vite.config.ts`.
  Routage **par hash** (`#/projeter?…`) : pas de routage serveur.

Scripts `package.json` :
- `npm run dev`, `npm run build`, `npm run preview`
- `npm test` (Vitest)
- `npm run check` = `tsc --noEmit && vitest run && vite build` — **doit être vert à la fin de chaque étape**.

## Arborescence

```
src/
  core/
    rationnel.ts      # type Rationnel (num/den entiers, normalisé) — AUCUN flottant pour les calculs
    rng.ts            # PRNG à graine (mulberry32) + utilitaires (entier, choix, melange)
    expression.ts     # arbre d'expression, evaluer, normaliser, egales
    latex.ts          # Expression -> LaTeX (virgule décimale, ×, ÷, \frac, %, h/min)
    analyseur.ts      # saisie élève (texte) -> Expression | erreur lisible
    jugement.ts       # verdict générique
    modele.ts         # types partagés (Operation, Niveau, Solution, Fait, Situation…)
    generateur.ts     # Params + graine -> Situation
    ecritures.ts      # phase 1 : écritures attendues d'une cible
  faits/
    index.ts          # registre des faits
    dizaine-ajout.ts, dizaine-retrait.ts, presque-doubles.ts, centaine.ts,
    unite-decimale.ts, durees.ts, distributivite.ts, facteurs.ts,
    division.ts, compensation.ts, fractions-pourcentages.ts
  series/
    stockage.ts       # localStorage + export/import JSON (schéma versionné)
  ui/
    textes.ts, etat.ts, routeur.ts, katex.ts
    reglages.ts, projeter.ts, entrainer.ts, imprimer.ts, series.ts
  styles/
    base.css, themes.css, projeter.css, reglages.css, entrainer.css, impression.css
  main.ts
tests/                # miroir de src/ (core/, faits/, ui/ pour les fonctions pures)
```

## Modèle

```ts
type Operation = '+' | '-' | '×' | '÷' | 'de';
type Niveau = 'C2' | 'C3' | 'C4';

// Nombres : Rationnel couvre entiers, décimaux, fractions. % et durées = unités d'affichage.
type Unite = 'aucune' | 'pourcent' | 'minute';
type Nombre = { valeur: Rationnel; unite: Unite; forme?: 'decimal' | 'fraction' };

type Expression =
  | { type: 'nombre'; n: Nombre }
  | { type: 'somme'; termes: Expression[] }
  | { type: 'difference'; gauche: Expression; droite: Expression }
  | { type: 'produit'; facteurs: Expression[] }
  | { type: 'quotient'; gauche: Expression; droite: Expression };

type Solution = {
  decomposition: Expression | null;   // null = piège (« rien de spécial à voir »)
  fait: string;                       // id du fait mobilisé (libellé affiché en correction)
  chaine: Expression[];               // étapes du calcul : 7+3+3 = 10+3 = 13
};

interface Fait {
  id: string;
  libelle: string;                    // ex. « Passer la dizaine »
  operations: Operation[];
  niveaux: Niveau[];
  champParDefaut: Record<Niveau, ChampNumerique>;  // bornes de cible et de partenaire
  /** Solutions judicieuses pour (cible, operation, partenaire). [] si le fait ne s'applique pas.
   *  Une solution avec decomposition = null signale le piège. */
  solutions(cible: Nombre, op: Operation, partenaire: Nombre): Solution[];
  /** Partenaires pour lesquels ce fait s'applique, tirés au hasard dans le champ. */
  partenairesFavorables(cible: Nombre, op: Operation, champ: ChampNumerique, rng: Rng): Nombre[];
  /** Phase 1 : écritures de la cible relevant de ce fait (peut renvoyer []). */
  ecritures(cible: Nombre): Expression[];
}

type Ligne = { operation: Operation; partenaire: Nombre };
type Situation = {
  graine: number;
  params: Params;
  cible: Nombre;
  ecritures: Expression[];            // phase 1 (union des faits actifs, dédoublonnée)
  lignes: Ligne[];                    // phase 2
  variante: 'partenaires' | 'operations' | 'inverse';
  inverse?: { decomposition: Expression; candidats: Nombre[] };
};
```

**Point clé** : les « familles » sont des **faits numériques**, indépendants les uns des autres.
Les solutions d'une ligne sont l'**union** des solutions de tous les faits actifs pour cette
opération. Ainsi 7 + 6 propose naturellement deux corrections : « passer la dizaine »
(6 = 3 + 3) et « presque double » (6 = 7 − 1). La correction affiche **toutes** les solutions,
chacune avec le libellé de son fait.

## Les faits numériques

Notation : `a` = partenaire, `n` = cible. « Rond » = multiple de 10 (ou 100, 1000, 1, selon le fait).

| id | Op. | Ce qu'on voit dans la cible | Solution(s) | Piège | Écritures phase 1 |
|---|---|---|---|---|---|
| `dizaine-ajout` | + | de quoi atteindre la dizaine suivante de `a` | `p = 10 − (a mod 10)`, si `0 < p < n` : `n = (n − p) + p` (p collé à `a` : n + a) | `n + a` rond (p = n) | sommes de 2 termes, ordonnées |
| `dizaine-retrait` | − (a − n) | de quoi revenir à la dizaine de `a` | `r = a mod 10`, si `0 < r < n` : `n = r + (n − r)` | `a − n` rond (r = n) | sommes de 2 termes |
| `presque-doubles` | + | `a` ± 1 ou 2 | si `n > a` : `n = a + (n − a)` ; si `n < a` : `n = a − (a − n)` | `n = a` (double) | — |
| `centaine` | + | de quoi atteindre la centaine suivante de `a` | `p = 100 − (a mod 100)`, si `0 < p < n` | `a + n` multiple de 100 | sommes de 2 termes |
| `unite-decimale` | + | de quoi atteindre l'unité suivante de `a` (décimal) | `p = ⌈a⌉ − a`, si `0 < p < n` | `a + n` entier | sommes de 2 décimaux |
| `durees` | + | de quoi atteindre l'heure suivante (cible en min ; partenaire = **durée**, ex. 2 h 45 min) | `p = 60 − minutes(a)`, si `0 < p < n` | tombe sur l'heure | sommes de 2 durées |
| `distributivite` | × | dizaines + unités | `n = 10k + u` (ex. 12 = 10 + 2) | `n` < 10 ou multiple de 10 | sommes dizaines + unités |
| `facteurs` | × | un facteur qui, avec `a`, fait 10/100/1000 | `n = k × m` avec `a × k` ∈ {10, 100, 1000} (25×4, 125×8, 5×2, 50×2, 20×5…) | `a × n` déjà rond directement | produits de 2 facteurs |
| `division` | ÷ (n ÷ a) | deux multiples de `a`, dont un rond | `n = p + q` (ou `p − q`), `p` et `q` multiples de `a`, `p` multiple de 10 ou 100 | `n` = `a` × (10, 100) directement | sommes de 2 termes ronds |
| `compensation` | +, −, × | un nombre rond moins un petit | `n = R − k`, `R` rond (10/100), `1 ≤ k ≤ 2` (k ≤ 3 en C4) | — | différences `R − k` |
| `fractions-pourcentages` | de | des repères : 1, ½, ¼, 10 %, 5 %, 1 %, 50 %, 25 % | `n = x + y` ou `x − y` avec `x, y` repères, et `x de a`, `y de a` « simples » (entiers en C3, décimaux à 1 chiffre en C4) | `n` est lui-même un repère | sommes/différences de 2 repères |

Champs numériques par défaut (modifiables dans les réglages) :

| Fait | C2 | C3 | C4 |
|---|---|---|---|
| `dizaine-ajout`, `dizaine-retrait` | cible 2–9, partenaire 2–99 | cible 2–99, partenaire ≤ 999 | idem C3 |
| `presque-doubles` | ≤ 20 | ≤ 100 | ≤ 100 |
| `centaine` | — | cible 11–99, partenaire ≤ 999 | idem |
| `unite-decimale` | — | 1 décimale | 1 ou 2 décimales |
| `durees` | — | cible 5–55 min | cible 5–120 min |
| `distributivite`, `facteurs`, `compensation` | — | cible ≤ 99, partenaire ≤ 9 ou 25/50 | cible ≤ 999, partenaire ≤ 125 |
| `division` | — | dividende ≤ 999, diviseur ≤ 12 | dividende ≤ 9999, diviseur ≤ 25 |
| `fractions-pourcentages` | — | ½, ¼, ¾, 10 %–75 % | tous repères, quantités ≤ 1000 |

Précisions :
- Solutions multiples : toutes sont « Bien vu ! » (union). Ex. 19 × 6 → 20 − 1 (compensation)
  **et** 10 + 9 (distributivité).
- `facteurs` : **tous** les `k` qui conviennent sont judicieux (60 × 5 → 2 × 30 et 20 × 3 ;
  48 × 25 → 4 × 12).
- `division` : seuls le multiple rond de `a` **juste en dessous** de `n` (`p + q`) et celui
  **juste au-dessus** (`p − q`) sont judicieux : 156 ÷ 12 → 120 + 36 et 180 − 24 ; 60 + 96 et
  144 + 12 sont « valide-inutile ». Le générateur choisit des dividendes tels que `q ÷ a ≤ 10`
  (pas de décomposition à 3 termes).
- Phase 1 : au plus **8** écritures, sans `0 + n` ; `5 + 1` et `1 + 5` sont distinctes.

Chaque fait a son fichier de tests : l'exemple de référence + cas limites + propriété
« toute solution a la même valeur que la cible » (vérifiée sur 1000 tirages à graine fixe).

## Générateur

Entrées : `Params` = faits actifs, niveau, champ, cible imposée ou tirée, nombre de lignes
(3 à 6), piège oui/non, variante, + graine.

Règles :
1. **Variété** : les lignes doivent mener à des décompositions **différentes** (signature
   normalisée de la solution principale). On retente un tirage (max 200 essais) avant de
   relâcher la contrainte.
   **Faits « de la cible »** (`distributivite`, `compensation`) : ce qu'on y voit ne dépend pas
   du partenaire (12 = 10 + 2 pour ×7, ×8, ×9). Au plus **une ligne** par fait de ce type, les
   autres lignes venant de faits dépendant du partenaire (12 × 7 → 10 + 2 ; 12 × 25 → 4 × 3 ;
   12 × 5 → 2 × 6). Si seuls des faits de la cible sont actifs : variante `operations` si
   plusieurs opérations sont possibles (19 + 47, 63 − 19, 19 × 6 → 20 − 1), sinon la
   répétition de la décomposition est acceptée (seul le calcul change).
2. **Piège** (option désactivée par défaut, inutilisée dans le déroulé actuel de Projeter qui ne
   propose pas « Rien de spécial à voir ») : si l'option est active, exactement une ligne piège, à une position aléatoire
   (jamais systématiquement la dernière). Une ligne n'est un piège que si **aucun** fait actif
   n'y propose de solution judicieuse (4 + 6 n'est pas un piège si `presque-doubles` est actif :
   6 = 4 + 2).
3. Pas de partenaire répété ; pas de ligne sans aucune solution ni piège : ces lignes sont
   écartées au tirage (ex. 6 + 33 en `dizaine-ajout` seul : p = 7 > 6).
4. Variante `operations` : même cible, une opération différente par ligne (faits de plusieurs
   opérations). Variante `inverse` : on donne une décomposition et 4 à 6 candidats ; la tâche
   est de repérer pour lesquels elle est judicieuse.
5. Déterministe : même `Params` + même graine ⇒ même `Situation`.

## Jugement (générique, dans `core/jugement.ts`)

1. Analyser la saisie → `Expression` (sinon : message d'erreur de saisie, pas de verdict).
2. Si `valeur ≠ cible` → `fausse`.
3. Si la saisie est égale **dans le même ordre** à la décomposition d'une des solutions →
   `judicieuse`. Comparaison : on aplatit les sommes/produits imbriqués, **sans trier** ; les
   nombres sont comparés par leur valeur.
4. Sinon → `valide-inutile`, avec une **suggestion** :
   - mêmes termes dans un autre ordre (1 + 5 au lieu de 5 + 1) → « Presque ! Essaie dans l'autre
     ordre » ;
   - ligne piège → inviter à regarder le calcul tel quel ;
   - sinon → indice propre au fait (« Cherche ce qui manque à 9 pour arriver à la dizaine »).
5. « Rien de spécial à voir » est un choix comme les autres : judicieux sur une ligne piège,
   `valide-inutile` (avec suggestion) ailleurs. (Pas proposé dans le déroulé actuel.)
6. Plusieurs solutions judicieuses : n'importe laquelle est « Bien vu ! ».

Phase 1 (écritures proposées) : affichées « 6 = 5 + 1 », **ordonnées** (2 + 4 ≠ 4 + 2). Elles
contiennent toujours les décompositions judicieuses des lignes, complétées par d'autres
écritures jusqu'à **8 au plus**, dans un **ordre aléatoire**.

Phase 1 en autonomie : chaque écriture saisie est acceptée si sa valeur égale la cible ;
doublons signalés (dans le même ordre) ; une écriture juste hors de la liste (ex. 2 + 2 + 2) est
acceptée et marquée « autre écriture ».

## Analyseur de saisie

Accepte : entiers, décimaux à virgule ou point, `+ - − * × x · / : ÷`, parenthèses, fractions
`a/b`, pourcentages `15 %`, durées `1 h 20`, `20 min`, `20` (minutes implicites quand la cible
est une durée). Espaces libres. Messages d'erreur courts et compréhensibles par un élève.

## Interface

### Responsive (toutes les vues)
Mobile d'abord : utilisable du téléphone (≥ 320 px) à la tablette, à l'ordinateur et au
vidéoprojecteur. Tailles fluides (`clamp()`), cibles tactiles ≥ 44 px, aucun défilement
horizontal de la page (une longue formule KaTeX défile dans son propre bloc), colonnes
empilées sous 900 px.

### Réglages (enseignant)
Fenêtre « Réglages » : niveau → filtre les faits proposés (cases à cocher regroupées par
opération) · cible (« nombre à regarder ») imposée ou au hasard · nombre de calculs (3 à 6) ·
champ numérique par fait (avancé, replié, « Valeurs par défaut ») · **Générer** (nouvelle
graine). Variante et piège : ajoutés au panneau quand un déroulé les utilisera. Nombres ≤ 10 000.
**Relancer** garde les réglages (sauf les partenaires imposés de l'exemple) et change la graine.

L'état complet (params + graine) est dans le hash, lisible et validé à la lecture (toute valeur
invalide reprend une valeur sûre) ; les champs égaux au défaut du niveau ne sont pas écrits :
`#/projeter?niveau=C2&faits=dizaine-ajout&cible=6&partenaires=7,18,15,9&lignes=4&graine=178`.
Sans réglages dans l'URL : l'exemple de référence ; sans graine : une graine est tirée et écrite
dans l'URL (`history.replaceState`).

### Projeter — déroulé d'un exercice
- Deux colonnes **côte à côte** : phase 1 à gauche, phase 2 à droite ; empilées sous 900 px.
  Pas de numérotation « 1. » / « 2. ».
- Très gros caractères (taille pilotée par une variable CSS, réglable + / −), fort contraste,
  plein écran (Fullscreen API).
- Les **deux parties de la phrase** s'affichent d'emblée : « Ce que l'on peut voir dans 6 » et
  « … si on lui ajoute ».
- Colonne de gauche : bouton « Affiche les écritures » → **toutes** les écritures d'un coup
  (« 6 = 5 + 1 »…, alignées sur le « = »), sans « Rien de spécial à voir ».
- Colonne de droite : pas de bouton. Dès que les écritures sont affichées, le **calcul 1**
  apparaît (« 6 + 9 = [ ] + 9 ») ; quand le calcul n est fait et juste (ou sa réponse vue), le
  calcul n + 1 apparaît. Les lignes terminées restent affichées.
- On **glisse** une écriture de gauche dans la case (souris, doigt, stylet) ; la **toucher** (ou
  `Entrée` au clavier) la pose aussi dans la case du calcul en cours. Une écriture reste
  disponible après usage.
  - Elle aide → le calcul se déroule jusqu'au bout : « 6 + 9 = 5 + 1 + 9 = 5 + 10 = 15 ✓ Bien vu ! ».
  - Sinon → l'essai reste dans la case (en rouge) avec le message « On voit bien 6, mais ça
    n'aide pas ici » et une suggestion (ordre ou indice du fait) ; on réessaie.
- Chaque calcul en cours a un bouton « Voir la réponse » (toutes les solutions, avec le libellé
  de leur fait si plusieurs faits sont actifs) : il termine la ligne.
- Fini quand tous les calculs sont faits : « Bien vu ! Exercice terminé. » + « Nouvel exercice ».
- Outils : Relancer, Recommencer (même exercice), Exemple, A− / A+, plein écran, thème.
  Clavier : `→` = afficher les écritures, `+` / `−` = taille.
- Dans une série : `PageSuivante` / `PagePrécédente` changent de situation.

### M'entraîner
Même déroulé que Projeter. En plus de glisser / toucher une écriture, l'élève peut **taper** sa
propre décomposition dans la case (validation à `Entrée`, messages d'erreur de saisie). Pas de
score ni de chrono.

### Imprimer
Fiche élève A4 (titre, consignes, pointillés de réponse) ; corrigé optionnel sur page séparée ;
1 à 4 situations par page ; toute une série d'un coup. Uniquement `@media print`, pas de
génération PDF. Vérifier que KaTeX est rendu avant `window.print()`.

### Séries
Une série = nom + liste de situations (params + graine). Créer, renommer, réordonner,
supprimer, projeter, imprimer. Stockage `localStorage` ; **export/import JSON** avec
`{ version: 1, … }` et validation à l'import.

## Conventions et méthode de travail

- Suivre `PLAN.md` **étape par étape**. Cocher les cases au fur et à mesure.
- **Tester le cœur et les faits avant l'interface.** Le moteur (`core/`, `faits/`) ne touche
  jamais au DOM.
- Aucun calcul en flottant : tout passe par `Rationnel`.
- Fin de chaque étape : `npm run check` vert → commit (message en français, préfixe
  `étape N :`) → résumé de ce qui a été fait et de ce qui reste → **attendre mon feu vert**.
- En cas d'ambiguïté didactique (quelle décomposition est « judicieuse »), **me poser la
  question** plutôt que trancher.
- Accessibilité : navigation clavier complète, focus visible, contraste AA, `aria-live` pour
  les verdicts.
