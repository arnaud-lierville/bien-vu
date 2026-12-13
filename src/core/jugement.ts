// Jugement générique des réponses élève. Indépendant des faits : il ne connaît que la cible
// et les solutions de la ligne. L'ordre des termes compte (6 + 9 : 5 + 1 oui, 1 + 5 non).

import { analyser, type ErreurSaisie, type OptionsAnalyse } from './analyseur';
import {
  egales,
  egalesOrdonnees,
  estNombreSeul,
  evaluer,
  type Expression,
  type Nombre,
} from './expression';
import type { Solution } from './modele';
import { egal } from './rationnel';

export type Verdict = 'judicieuse' | 'valide-inutile' | 'fausse';

/** Ce qu'on suggère quand la réponse est juste mais n'aide pas. */
export type Suggestion =
  | { type: 'ordre' } // bons termes, mauvais ordre
  | { type: 'piege' } // ligne piège : rien à changer
  | { type: 'indice'; fait: string }; // indice propre au fait de la solution attendue

export type JugementVerdict = {
  type: 'verdict';
  verdict: Verdict;
  /** Réponse jugée (absente pour « Rien de spécial à voir »). */
  expression?: Expression;
  /** Solutions reconnues (judicieuse), sinon toutes les solutions (pour la correction). */
  solutions: Solution[];
  suggestion?: Suggestion;
};

export type JugementLigne = { type: 'erreur-saisie'; erreur: ErreurSaisie } | JugementVerdict;

/** Choix d'une réponse : une écriture de la cible, ou « Rien de spécial à voir ». */
export type Choix = { type: 'ecriture'; expression: Expression } | { type: 'rien' };

const optionsPour = (cible: Nombre): OptionsAnalyse => ({ duree: cible.unite === 'minute' });

const judicieuses = (solutions: readonly Solution[]): Solution[] =>
  solutions.filter((s) => s.decomposition !== null);

/** Suggestion pour une réponse juste mais pas judicieuse. */
function suggerer(solutions: readonly Solution[], expression?: Expression): Suggestion | undefined {
  const attendues = judicieuses(solutions);
  if (attendues.length === 0) return solutions.length > 0 ? { type: 'piege' } : undefined;
  if (expression && attendues.some((s) => egales(expression, s.decomposition as Expression))) {
    return { type: 'ordre' };
  }
  return { type: 'indice', fait: (attendues[0] as Solution).fait };
}

/** Juge un choix (écriture de la liste ou saisie analysée) pour une ligne. */
export function jugerChoix(choix: Choix, cible: Nombre, solutions: readonly Solution[]): JugementVerdict {
  if (choix.type === 'rien') {
    const piege = solutions.filter((s) => s.decomposition === null);
    if (piege.length > 0) return { type: 'verdict', verdict: 'judicieuse', solutions: piege };
    const suggestion = suggerer(solutions);
    return {
      type: 'verdict',
      verdict: 'valide-inutile',
      solutions: judicieuses(solutions),
      ...(suggestion ? { suggestion } : {}),
    };
  }
  const { expression } = choix;
  if (!egal(evaluer(expression), cible.valeur)) {
    return { type: 'verdict', verdict: 'fausse', expression, solutions: [...solutions] };
  }
  const reconnues = judicieuses(solutions).filter((s) =>
    egalesOrdonnees(expression, s.decomposition as Expression),
  );
  if (reconnues.length > 0) {
    return { type: 'verdict', verdict: 'judicieuse', expression, solutions: reconnues };
  }
  const suggestion = suggerer(solutions, expression);
  return {
    type: 'verdict',
    verdict: 'valide-inutile',
    expression,
    solutions: [...solutions],
    ...(suggestion ? { suggestion } : {}),
  };
}

/** Phase 2 : juge une décomposition tapée par l'élève. */
export function jugerLigne(saisie: string, cible: Nombre, solutions: readonly Solution[]): JugementLigne {
  const r = analyser(saisie, optionsPour(cible));
  if (!r.ok) return { type: 'erreur-saisie', erreur: r.erreur };
  return jugerChoix({ type: 'ecriture', expression: r.expression }, cible, solutions);
}

/** Phase 2 : l'élève choisit « Rien de spécial à voir ». */
export function jugerRienDeSpecial(solutions: readonly Solution[], cible: Nombre): JugementVerdict {
  return jugerChoix({ type: 'rien' }, cible, solutions);
}

export type JugementEcriture =
  | { type: 'erreur-saisie'; erreur: ErreurSaisie }
  | { type: 'pas-un-calcul' }
  | { type: 'fausse'; expression: Expression }
  | { type: 'doublon'; expression: Expression }
  | { type: 'attendue'; expression: Expression; index: number }
  | { type: 'autre-ecriture'; expression: Expression };

/**
 * Phase 1 : une écriture de la cible proposée par l'élève (l'ordre compte : 2 + 4 ≠ 4 + 2).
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
  if (dejaSaisies.some((d) => egalesOrdonnees(d, expression))) return { type: 'doublon', expression };
  const index = attendues.findIndex((a) => egalesOrdonnees(a, expression));
  if (index >= 0) return { type: 'attendue', expression, index };
  return { type: 'autre-ecriture', expression };
}
