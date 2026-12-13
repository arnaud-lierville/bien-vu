// Types du modèle partagés par le moteur (core/) et les faits (faits/).

import type { Expression, Nombre } from './expression';
import type { Rng } from './rng';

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

export type Intervalle = { min: number; max: number };
/** Bornes de la cible et du partenaire. */
export type ChampNumerique = { cible: Intervalle; partenaire: Intervalle };

export interface Fait {
  id: string;
  /** Ex. « Passer la dizaine ». */
  libelle: string;
  operations: Operation[];
  niveaux: Niveau[];
  /** Champ par défaut pour chacun des niveaux où le fait est proposé. */
  champParDefaut: Partial<Record<Niveau, ChampNumerique>>;
  /** Solutions judicieuses pour (cible, operation, partenaire). [] si le fait ne s'applique pas.
   *  Une solution avec decomposition = null signale le piège. */
  solutions(cible: Nombre, op: Operation, partenaire: Nombre): Solution[];
  /** Partenaires du champ pour lesquels ce fait s'applique (solution ou piège), mélangés. */
  partenairesFavorables(cible: Nombre, op: Operation, champ: ChampNumerique, rng: Rng): Nombre[];
  /** Phase 1 : écritures de la cible relevant de ce fait (peut renvoyer []). */
  ecritures(cible: Nombre): Expression[];
}

export type Variante = 'partenaires' | 'operations' | 'inverse';

export type Params = {
  niveau: Niveau;
  /** ids des faits actifs. */
  faits: string[];
  /** Cible imposée (null = tirée au hasard). */
  cible: number | null;
  /** Partenaires imposés, dans l'ordre (sinon tirés). */
  partenaires?: number[];
  /** 3 à 6. */
  nbLignes: number;
  piege: boolean;
  variante: Variante;
  /** Champs numériques modifiés, par id de fait (sinon le champ par défaut du niveau). */
  champs?: Record<string, ChampNumerique>;
};

export type Ligne = { operation: Operation; partenaire: Nombre };

export type Situation = {
  graine: number;
  params: Params;
  cible: Nombre;
  /** Phase 1 (union des faits actifs, dédoublonnée). */
  ecritures: Expression[];
  /** Phase 2. */
  lignes: Ligne[];
  variante: Variante;
  inverse?: { decomposition: Expression; candidats: Nombre[] };
};
