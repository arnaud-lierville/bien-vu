// Jugement générique des saisies élève. Indépendant des faits : il ne connaît que la cible
// et les solutions de la ligne.

import { analyser, type ErreurSaisie, type OptionsAnalyse } from './analyseur';
import { egales, estNombreSeul, evaluer, type Expression, type Nombre } from './expression';
import type { Solution } from './modele';
import { egal } from './rationnel';

export type Verdict = 'judicieuse' | 'valide-inutile' | 'fausse';

export type JugementLigne =
  | { type: 'erreur-saisie'; erreur: ErreurSaisie }
  | { type: 'verdict'; verdict: Verdict; expression?: Expression; solutions: Solution[] };

const optionsPour = (cible: Nombre): OptionsAnalyse => ({ duree: cible.unite === 'minute' });

/** Solutions qui ne sont pas des pièges. */
const judicieuses = (solutions: readonly Solution[]): Solution[] =>
  solutions.filter((s) => s.decomposition !== null);

/**
 * Phase 2 : juge ce que l'élève voit dans la cible pour une ligne.
 * `solutions` renvoyées : celles reconnues (judicieuse), sinon toutes (à afficher en correction).
 */
export function jugerLigne(saisie: string, cible: Nombre, solutions: readonly Solution[]): JugementLigne {
  const r = analyser(saisie, optionsPour(cible));
  if (!r.ok) return { type: 'erreur-saisie', erreur: r.erreur };
  const expression = r.expression;
  if (!egal(evaluer(expression), cible.valeur)) {
    return { type: 'verdict', verdict: 'fausse', expression, solutions: [...solutions] };
  }
  const reconnues = judicieuses(solutions).filter((s) =>
    egales(expression, s.decomposition as Expression),
  );
  if (reconnues.length > 0) {
    return { type: 'verdict', verdict: 'judicieuse', expression, solutions: reconnues };
  }
  return { type: 'verdict', verdict: 'valide-inutile', expression, solutions: [...solutions] };
}

/** Phase 2 : l'élève clique « Rien de spécial à voir ». */
export function jugerRienDeSpecial(solutions: readonly Solution[]): JugementLigne {
  const piege = solutions.filter((s) => s.decomposition === null);
  if (piege.length > 0) return { type: 'verdict', verdict: 'judicieuse', solutions: piege };
  return { type: 'verdict', verdict: 'valide-inutile', solutions: judicieuses(solutions) };
}

export type JugementEcriture =
  | { type: 'erreur-saisie'; erreur: ErreurSaisie }
  | { type: 'pas-un-calcul' }
  | { type: 'fausse'; expression: Expression }
  | { type: 'doublon'; expression: Expression }
  | { type: 'attendue'; expression: Expression; index: number }
  | { type: 'autre-ecriture'; expression: Expression };

/**
 * Phase 1 : une écriture de la cible proposée par l'élève.
 * `attendues` : écritures de la liste ; `dejaSaisies` : écritures déjà acceptées.
 */
export function jugerEcriture(
  saisie: string,
  cible: Nombre,
  attendues: readonly Expression[],
  dejaSaisies: readonly Expression[],
): JugementEcriture {
  const r = analyser(saisie, optionsPour(cible));
  if (!r.ok) return { type: 'erreur-saisie', erreur: r.erreur };
  const expression = r.expression;
  if (estNombreSeul(expression)) return { type: 'pas-un-calcul' };
  if (!egal(evaluer(expression), cible.valeur)) return { type: 'fausse', expression };
  if (dejaSaisies.some((d) => egales(d, expression))) return { type: 'doublon', expression };
  const index = attendues.findIndex((a) => egales(a, expression));
  if (index >= 0) return { type: 'attendue', expression, index };
  return { type: 'autre-ecriture', expression };
}
