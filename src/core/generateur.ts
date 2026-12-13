// Params + graine -> Situation. Déterministe : même Params + même graine ⇒ même Situation.

import { ecrituresProposees } from './ecritures';
import {
  feuille,
  nombre,
  signatureOrdonnee,
  somme,
  type Expression,
  type Nombre,
} from './expression';
import type { ChampNumerique, Fait, Ligne, Operation, Params, Situation, Solution } from './modele';
import { rationnel, versTexte } from './rationnel';
import { choix, creerRng, entier, melange, type Rng } from './rng';
import { registre } from '../faits/index';

/** Nombre de cibles essayées (cible tirée) avant d'accepter une situation incomplète. */
const ESSAIS_CIBLE = 50;

/** Faits actifs : ceux demandés, disponibles au niveau, dans l'ordre du registre. */
export function faitsActifs(params: Pick<Params, 'faits' | 'niveau'>, faits = registre): Fait[] {
  return faits.filter((f) => params.faits.includes(f.id) && f.niveaux.includes(params.niveau));
}

const cleSolution = (s: Solution): string =>
  s.decomposition === null ? 'piege' : signatureOrdonnee(s.decomposition);

/** Énoncé d'une ligne, la cible à gauche : 6 + 9. */
export function enonceLigne(cible: Nombre, ligne: Ligne): Expression {
  switch (ligne.operation) {
    case '+':
      return somme(feuille(cible), feuille(ligne.partenaire));
    default:
      throw new Error(`Opération pas encore prise en charge : ${ligne.operation}`);
  }
}

/** La ligne où la cible est remplacée par ce qu'on y voit : 6 + 9 -> 5 + 1 + 9. */
export function substituer(ligne: Ligne, vue: Expression): Expression {
  switch (ligne.operation) {
    case '+':
      return somme(vue, feuille(ligne.partenaire));
    default:
      throw new Error(`Opération pas encore prise en charge : ${ligne.operation}`);
  }
}

/**
 * Solutions d'une ligne : union des solutions des faits actifs pour son opération.
 * Une ligne n'est un piège que si aucun fait n'y propose de solution judicieuse.
 */
export function solutionsDeLigne(cible: Nombre, ligne: Ligne, faits: readonly Fait[]): Solution[] {
  const toutes = faits
    .filter((f) => f.operations.includes(ligne.operation))
    .flatMap((f) => f.solutions(cible, ligne.operation, ligne.partenaire));
  const judicieuses = toutes.filter((s) => s.decomposition !== null);
  const retenues = judicieuses.length > 0 ? judicieuses : toutes.slice(0, 1);
  const vues = new Set<string>();
  return retenues.filter((s) => {
    const k = cleSolution(s);
    if (vues.has(k)) return false;
    vues.add(k);
    return true;
  });
}

export const estPiege = (solutions: readonly Solution[]): boolean =>
  solutions.length > 0 && solutions.every((s) => s.decomposition === null);

/** Champ numérique d'un fait : celui des réglages, sinon celui du niveau. */
export function champDe(fait: Fait, params: Pick<Params, 'niveau' | 'champs'>): ChampNumerique | undefined {
  return params.champs?.[fait.id] ?? fait.champParDefaut[params.niveau];
}

const entierEnNombre = (n: number): Nombre => nombre(rationnel(n));

/** Tire une cible dans le champ d'un des faits actifs. */
function tirerCible(faits: readonly Fait[], params: Params, rng: Rng): Nombre {
  const fait = choix(rng, faits);
  const champ = champDe(fait, params);
  if (!champ) throw new Error(`Pas de champ pour ${fait.id} en ${params.niveau}`);
  return entierEnNombre(entier(rng, champ.cible.min, champ.cible.max));
}

/** `complet` : assez de lignes, toutes variées, et le piège demandé. */
type Tirage = { lignes: Ligne[]; variees: number; complet: boolean };

/** Tire les lignes de la phase 2 pour une cible et une opération. */
function tirerLignes(
  cible: Nombre,
  operation: Operation,
  faits: readonly Fait[],
  params: Params,
  rng: Rng,
): Tirage {
  // Candidats : union des partenaires favorables des faits, sans doublon.
  const vus = new Set<string>();
  const candidats: Nombre[] = [];
  for (const f of faits) {
    const champ = champDe(f, params);
    if (!champ || !f.operations.includes(operation)) continue;
    for (const p of f.partenairesFavorables(cible, operation, champ, rng)) {
      const k = versTexte(p.valeur);
      if (!vus.has(k)) {
        vus.add(k);
        candidats.push(p);
      }
    }
  }

  const judicieux: { ligne: Ligne; cle: string }[] = [];
  const pieges: Ligne[] = [];
  for (const partenaire of melange(rng, candidats)) {
    const ligne: Ligne = { operation, partenaire };
    const sols = solutionsDeLigne(cible, ligne, faits);
    if (sols.length === 0) continue;
    if (estPiege(sols)) pieges.push(ligne);
    else judicieux.push({ ligne, cle: cleSolution(sols[0] as Solution) });
  }

  const besoin = params.nbLignes - (params.piege ? 1 : 0);
  // Variété : d'abord des décompositions principales différentes, puis on relâche.
  const choisis: Ligne[] = [];
  const cles = new Set<string>();
  for (const j of judicieux) {
    if (choisis.length >= besoin) break;
    if (!cles.has(j.cle)) {
      cles.add(j.cle);
      choisis.push(j.ligne);
    }
  }
  for (const j of judicieux) {
    if (choisis.length >= besoin) break;
    if (!choisis.includes(j.ligne)) choisis.push(j.ligne);
  }

  const lignes = [...choisis];
  const piege = params.piege ? pieges[0] : undefined;
  if (piege) lignes.splice(entier(rng, 0, lignes.length), 0, piege);
  const complet = cles.size === besoin && (!params.piege || piege !== undefined);
  return { lignes, variees: cles.size, complet };
}

/** Préfère le tirage le plus complet, puis le plus varié. */
const meilleurQue = (a: Tirage, b: Tirage): boolean =>
  a.lignes.length !== b.lignes.length ? a.lignes.length > b.lignes.length : a.variees > b.variees;

export function generer(params: Params, graine: number): Situation {
  const rng = creerRng(graine);
  const faits = faitsActifs(params);
  if (faits.length === 0) throw new Error('Aucun fait actif pour ce niveau');
  const operations = [...new Set(faits.flatMap((f) => f.operations))];

  let cible: Nombre = entierEnNombre(params.cible ?? 0);
  let lignes: Ligne[] = [];

  if (params.partenaires && params.partenaires.length > 0 && params.cible !== null) {
    const operation = choix(rng, operations);
    lignes = params.partenaires.map((p) => ({ operation, partenaire: entierEnNombre(p) }));
  } else {
    let meilleur: { cible: Nombre; tirage: Tirage } | null = null;
    const essais = params.cible === null ? ESSAIS_CIBLE : 1;
    for (let i = 0; i < essais; i++) {
      const c = params.cible === null ? tirerCible(faits, params, rng) : cible;
      const tirage = tirerLignes(c, choix(rng, operations), faits, params, rng);
      if (!meilleur || meilleurQue(tirage, meilleur.tirage)) meilleur = { cible: c, tirage };
      if (tirage.complet) break;
    }
    if (meilleur) {
      cible = meilleur.cible;
      lignes = meilleur.tirage.lignes;
    }
  }

  // Phase 1 : toujours les décompositions judicieuses des lignes, plus d'autres écritures.
  const obligatoires = lignes
    .flatMap((l) => solutionsDeLigne(cible, l, faits))
    .flatMap((s) => (s.decomposition ? [s.decomposition] : []));

  return {
    graine,
    params,
    cible,
    ecritures: ecrituresProposees(cible, faits, obligatoires, rng),
    lignes,
    variante: params.variante,
  };
}

/** Paramètres par défaut (cycle 2, passer la dizaine). */
export const paramsParDefaut: Params = {
  niveau: 'C2',
  faits: ['dizaine-ajout'],
  cible: null,
  nbLignes: 4,
  piege: false,
  variante: 'partenaires',
};

/** Paramètres de l'exemple de référence : 6 ; 7, 18, 15, 9. */
export const paramsReference: Params = {
  niveau: 'C2',
  faits: ['dizaine-ajout'],
  cible: 6,
  partenaires: [7, 18, 15, 9],
  nbLignes: 4,
  piege: false,
  variante: 'partenaires',
};
