// Registre des faits numériques.

import type { Fait, Niveau } from '../core/modele';
import { dizaineAjout } from './dizaine-ajout';

export const registre: readonly Fait[] = [dizaineAjout];

export function trouverFait(id: string): Fait | undefined {
  return registre.find((f) => f.id === id);
}

/** Faits disponibles à un niveau donné. */
export function faitsDuNiveau(niveau: Niveau): Fait[] {
  return registre.filter((f) => f.niveaux.includes(niveau));
}
