// Types du modèle partagés par le moteur (core/) et les faits (faits/).
// Complété à l'étape 2 (Fait, ChampNumerique, Params, Situation…).

import type { Expression } from './expression';

export type Operation = '+' | '-' | '×' | '÷' | 'de';
export type Niveau = 'C2' | 'C3' | 'C4';

export type Solution = {
  /** null = piège (« rien de spécial à voir »). */
  decomposition: Expression | null;
  /** id du fait mobilisé (son libellé est affiché en correction). */
  fait: string;
  /** Étapes du calcul : 7 + 3 + 3 = 10 + 3 = 13. */
  chaine: Expression[];
};
