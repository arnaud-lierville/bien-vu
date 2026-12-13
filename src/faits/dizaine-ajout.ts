// Passer la dizaine : dans la cible n, on voit de quoi atteindre la dizaine suivante de a.
// 7 + 6 : p = 3, 6 = 3 + 3 ; 7 + 3 + 3 = 10 + 3 = 13.
// Piège : a + n est déjà rond (34 + 6 = 40).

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
    return [{ decomposition: null, fait: ID, chaine: [somme(a, n), feuille(a + n)] }];
  }
  if (p < n) {
    const reste = n - p;
    return [
      {
        decomposition: somme(p, reste),
        fait: ID,
        chaine: [somme(a, p, reste), somme(a + p, reste), feuille(a + n)],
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

/** Sommes de deux termes non nuls, sans doublon d'ordre : 6 -> 5 + 1, 4 + 2, 3 + 3. */
function ecritures(cible: Nombre): Expression[] {
  const n = entierPositif(cible);
  if (n === null) return [];
  const resultat: Expression[] = [];
  for (let b = 1; b <= n / 2; b++) resultat.push(somme(n - b, b));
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
