// Arbre d'expression : nombres (avec unité d'affichage), sommes, différences, produits, quotients.

import {
  ajouter,
  diviser,
  egal,
  estNul,
  multiplier,
  rationnel,
  soustraire,
  versTexte,
  type Rationnel,
} from './rationnel';

/** Unités d'affichage. La valeur est toujours la valeur mathématique :
 *  15 % ⇒ 3/20 ; 1 h 20 min ⇒ 80 (minutes). */
export type Unite = 'aucune' | 'pourcent' | 'minute';
export type Nombre = { valeur: Rationnel; unite: Unite; forme?: 'decimal' | 'fraction' };

export type Expression =
  | { type: 'nombre'; n: Nombre }
  | { type: 'somme'; termes: Expression[] }
  | { type: 'difference'; gauche: Expression; droite: Expression }
  | { type: 'produit'; facteurs: Expression[] }
  | { type: 'quotient'; gauche: Expression; droite: Expression };

// --- Constructeurs ---------------------------------------------------------------------------

export function nombre(valeur: Rationnel, unite: Unite = 'aucune', forme?: Nombre['forme']): Nombre {
  return forme ? { valeur, unite, forme } : { valeur, unite };
}

/** Feuille « nombre ». Accepte un entier ou un rationnel. */
export function feuille(n: number | Rationnel | Nombre): Expression {
  if (typeof n === 'number') return { type: 'nombre', n: nombre(rationnel(n)) };
  if ('num' in n) return { type: 'nombre', n: nombre(n) };
  return { type: 'nombre', n };
}

type Operande = Expression | number;
const vers = (e: Operande): Expression => (typeof e === 'number' ? feuille(e) : e);

export function somme(...termes: Operande[]): Expression {
  return { type: 'somme', termes: termes.map(vers) };
}
export function difference(gauche: Operande, droite: Operande): Expression {
  return { type: 'difference', gauche: vers(gauche), droite: vers(droite) };
}
export function produit(...facteurs: Operande[]): Expression {
  return { type: 'produit', facteurs: facteurs.map(vers) };
}
export function quotient(gauche: Operande, droite: Operande): Expression {
  return { type: 'quotient', gauche: vers(gauche), droite: vers(droite) };
}

// --- Évaluation ------------------------------------------------------------------------------

/** Valeur exacte. Lève une RangeError en cas de division par zéro. */
export function evaluer(e: Expression): Rationnel {
  switch (e.type) {
    case 'nombre':
      return e.n.valeur;
    case 'somme':
      return e.termes.map(evaluer).reduce(ajouter, rationnel(0));
    case 'difference':
      return soustraire(evaluer(e.gauche), evaluer(e.droite));
    case 'produit':
      return e.facteurs.map(evaluer).reduce(multiplier, rationnel(1));
    case 'quotient':
      return diviser(evaluer(e.gauche), evaluer(e.droite));
  }
}

/** Vrai si l'expression contient une division par zéro. */
export function contientDivisionParZero(e: Expression): boolean {
  switch (e.type) {
    case 'nombre':
      return false;
    case 'somme':
      return e.termes.some(contientDivisionParZero);
    case 'produit':
      return e.facteurs.some(contientDivisionParZero);
    case 'difference':
      return contientDivisionParZero(e.gauche) || contientDivisionParZero(e.droite);
    case 'quotient':
      return (
        contientDivisionParZero(e.gauche) ||
        contientDivisionParZero(e.droite) ||
        estNul(evaluer(e.droite))
      );
  }
}

// --- Normalisation ---------------------------------------------------------------------------
// Aplatir les sommes/produits imbriqués, trier termes et facteurs ; différences et quotients
// gardent leur ordre. Les nombres sont comparés par leur valeur seule (½ = 0,5 = 50 %).

export function normaliser(e: Expression): Expression {
  switch (e.type) {
    case 'nombre':
      return e;
    case 'somme': {
      const termes = e.termes
        .map(normaliser)
        .flatMap((t) => (t.type === 'somme' ? t.termes : [t]));
      return { type: 'somme', termes: trier(termes) };
    }
    case 'produit': {
      const facteurs = e.facteurs
        .map(normaliser)
        .flatMap((f) => (f.type === 'produit' ? f.facteurs : [f]));
      return { type: 'produit', facteurs: trier(facteurs) };
    }
    case 'difference':
    case 'quotient':
      return { type: e.type, gauche: normaliser(e.gauche), droite: normaliser(e.droite) };
  }
}

function trier(liste: Expression[]): Expression[] {
  return liste
    .map((e) => ({ e, cle: cle(e) }))
    .sort((a, b) => (a.cle < b.cle ? -1 : a.cle > b.cle ? 1 : 0))
    .map(({ e }) => e);
}

/** Clé textuelle d'une expression (déjà normalisée ou non). */
function cle(e: Expression): string {
  switch (e.type) {
    case 'nombre':
      return versTexte(e.n.valeur);
    case 'somme':
      return `(${e.termes.map(cle).join('+')})`;
    case 'produit':
      return `(${e.facteurs.map(cle).join('*')})`;
    case 'difference':
      return `(${cle(e.gauche)}-${cle(e.droite)})`;
    case 'quotient':
      return `(${cle(e.gauche)}:${cle(e.droite)})`;
  }
}

/** Signature normalisée : deux expressions égales à la normalisation près ont la même. */
export function signature(e: Expression): string {
  return cle(normaliser(e));
}

/** Égalité à la normalisation près (2 + 4 = 4 + 2 ; (1 + 2) + 3 = 1 + 2 + 3). */
export function egales(a: Expression, b: Expression): boolean {
  return signature(a) === signature(b);
}

/** Aplatit les sommes/produits imbriqués SANS trier : l'ordre des termes est conservé. */
export function aplatir(e: Expression): Expression {
  switch (e.type) {
    case 'nombre':
      return e;
    case 'somme':
      return {
        type: 'somme',
        termes: e.termes.map(aplatir).flatMap((t) => (t.type === 'somme' ? t.termes : [t])),
      };
    case 'produit':
      return {
        type: 'produit',
        facteurs: e.facteurs.map(aplatir).flatMap((f) => (f.type === 'produit' ? f.facteurs : [f])),
      };
    case 'difference':
    case 'quotient':
      return { type: e.type, gauche: aplatir(e.gauche), droite: aplatir(e.droite) };
  }
}

/** Signature ordonnée : 5 + 1 et 1 + 5 diffèrent ; (5 + 1) + 9 et 5 + 1 + 9 sont égales. */
export function signatureOrdonnee(e: Expression): string {
  return cle(aplatir(e));
}

/** Égalité dans le même ordre (à l'aplatissement près). */
export function egalesOrdonnees(a: Expression, b: Expression): boolean {
  return signatureOrdonnee(a) === signatureOrdonnee(b);
}

/** Égalité de valeur. */
export function memeValeur(a: Expression, b: Expression): boolean {
  return egal(evaluer(a), evaluer(b));
}

/** Vrai si l'expression est un nombre seul (pas un calcul). */
export function estNombreSeul(e: Expression): boolean {
  return e.type === 'nombre';
}
