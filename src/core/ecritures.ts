// Phase 1 : écritures attendues de la cible (union des faits actifs).

import { signatureOrdonnee, type Expression, type Nombre } from './expression';
import type { Fait } from './modele';
import { melange, type Rng } from './rng';

/** Nombre maximal d'écritures affichées. */
export const MAX_ECRITURES = 8;

/** Union dédoublonnée (dans le même ordre) des écritures des faits, sans tirage. */
export function toutesLesEcritures(cible: Nombre, faits: readonly Fait[]): Expression[] {
  const vues = new Set<string>();
  const resultat: Expression[] = [];
  for (const fait of faits) {
    for (const e of fait.ecritures(cible)) {
      const s = signatureOrdonnee(e);
      if (!vues.has(s)) {
        vues.add(s);
        resultat.push(e);
      }
    }
  }
  return resultat;
}

/**
 * Écritures proposées : toutes les `obligatoires` (décompositions judicieuses des lignes),
 * complétées au hasard par d'autres écritures jusqu'à MAX_ECRITURES, dans un ordre aléatoire.
 */
export function ecrituresProposees(
  cible: Nombre,
  faits: readonly Fait[],
  obligatoires: readonly Expression[],
  rng: Rng,
): Expression[] {
  const vues = new Set<string>();
  const retenues: Expression[] = [];
  const ajouter = (e: Expression) => {
    const s = signatureOrdonnee(e);
    if (!vues.has(s)) {
      vues.add(s);
      retenues.push(e);
    }
  };
  obligatoires.forEach(ajouter);
  for (const e of melange(rng, toutesLesEcritures(cible, faits))) {
    if (retenues.length >= MAX_ECRITURES) break;
    ajouter(e);
  }
  return melange(rng, retenues);
}
