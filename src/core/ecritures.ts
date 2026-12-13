// Phase 1 : écritures attendues de la cible (union des faits actifs).

import { signature, type Expression, type Nombre } from './expression';
import type { Fait } from './modele';
import { melange, type Rng } from './rng';

/** Nombre maximal d'écritures attendues affichées. */
export const MAX_ECRITURES = 6;

/** Union dédoublonnée (à l'ordre près) des écritures des faits, sans tirage. */
export function toutesLesEcritures(cible: Nombre, faits: readonly Fait[]): Expression[] {
  const vues = new Set<string>();
  const resultat: Expression[] = [];
  for (const fait of faits) {
    for (const e of fait.ecritures(cible)) {
      const s = signature(e);
      if (!vues.has(s)) {
        vues.add(s);
        resultat.push(e);
      }
    }
  }
  return resultat;
}

/** Au plus MAX_ECRITURES écritures, tirées au hasard, dans un ordre aléatoire. */
export function ecrituresAttendues(cible: Nombre, faits: readonly Fait[], rng: Rng): Expression[] {
  return melange(rng, toutesLesEcritures(cible, faits)).slice(0, MAX_ECRITURES);
}
