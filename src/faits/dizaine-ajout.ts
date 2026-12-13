// Passer la dizaine : dans la cible n, on voit de quoi atteindre la dizaine suivante de a.
// La cible est écrite à gauche (n + a) : le complément p doit être collé à a.
// 6 + 9 : p = 1, 6 = 5 + 1 ; 5 + 1 + 9 = 5 + 10 = 15.
// Piège : n + a est déjà rond (6 + 34 = 40).

import { feuille, somme, nombre, type Expression, type Nombre } from '../core/expression';
import type { ChampNumerique, Fait, Operation, Solution } from '../core/modele';
import { estEntier, rationnel } from '../core/rationnel';
import { melange, type Rng } from '../core/rng';

const ID = 'dizaine-ajout';

/** Valeur entière positive d'un nombre sans unité, sinon null. */
function entierPositif(n: Nombre): number | null {
  if (n.unite !== 'aucune' || !estEntier(n.valeur) || n.valeur.num <= 0) return null;
  return n.valeur.num;
}

function solutions(cible: Nombre, op: Operation, partenaire: Nombre): Solution[] {
  if (op !== '+') return [];
  const n = entierPositif(cible);
  const a = entierPositif(partenaire);
  if (n === null || a === null) return [];
  const p = 10 - (a % 10);
  if (p === n) {
    return [{ decomposition: null, fait: ID, chaine: [somme(n, a), feuille(n + a)] }];
  }
  if (p < n) {
    const reste = n - p;
    return [
      {
        decomposition: somme(reste, p),
        fait: ID,
        chaine: [somme(reste, p, a), somme(reste, p + a), feuille(n + a)],
      },
    ];
  }
  return [];
}

function partenairesFavorables(
  cible: Nombre,
  op: Operation,
  champ: ChampNumerique,
  rng: Rng,
): Nombre[] {
  const resultat: Nombre[] = [];
  for (let a = champ.partenaire.min; a <= champ.partenaire.max; a++) {
    const partenaire = nombre(rationnel(a));
    if (solutions(cible, op, partenaire).length > 0) resultat.push(partenaire);
  }
  return melange(rng, resultat);
}

/** Sommes ordonnées de deux termes non nuls : 6 -> 5 + 1, 1 + 5, 4 + 2, 2 + 4, 3 + 3. */
function ecritures(cible: Nombre): Expression[] {
  const n = entierPositif(cible);
  if (n === null) return [];
  const resultat: Expression[] = [];
  for (let b = 1; b <= n / 2; b++) {
    resultat.push(somme(n - b, b));
    if (n - b !== b) resultat.push(somme(b, n - b));
  }
  return resultat;
}

export const dizaineAjout: Fait = {
  id: ID,
  libelle: 'Passer la dizaine',
  operations: ['+'],
  niveaux: ['C2', 'C3', 'C4'],
  champParDefaut: {
    C2: { cible: { min: 2, max: 9 }, partenaire: { min: 2, max: 99 } },
    C3: { cible: { min: 2, max: 99 }, partenaire: { min: 2, max: 999 } },
    C4: { cible: { min: 2, max: 99 }, partenaire: { min: 2, max: 999 } },
  },
  solutions,
  partenairesFavorables,
  ecritures,
};
