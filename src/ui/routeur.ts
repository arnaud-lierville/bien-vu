// Routage par hash. L'état complet d'une situation (réglages + graine) est dans l'URL :
// #/projeter?niveau=C2&faits=dizaine-ajout&cible=6&partenaires=7,18,15,9&lignes=4&graine=178
// Sans réglages (#/ ou rien) : l'exemple de référence. Sans graine : une graine sera tirée.

import type { ChampNumerique, Niveau, Params, Variante } from '../core/modele';
import { faitsDuNiveau, trouverFait } from '../faits/index';

export const LIGNES_MIN = 3;
export const LIGNES_MAX = 6;
const NIVEAUX: readonly Niveau[] = ['C2', 'C3', 'C4'];
const VARIANTES: readonly Variante[] = ['partenaires', 'operations', 'inverse'];
/** Plus grand nombre accepté (cible, partenaire, bornes du champ) : garde le tirage rapide. */
export const NOMBRE_MAX = 10_000;

export type Route = { vue: 'projeter'; params: Params | null; graine: number | null };

const entier = (texte: string | null, min: number, max: number): number | null => {
  if (texte === null || !/^\d+$/.test(texte)) return null;
  const n = Number(texte);
  return n >= min && n <= max ? n : null;
};

/** « 2-9,2-99 » -> champ (cible 2 à 9, partenaire 2 à 99). */
function lireChamp(texte: string): ChampNumerique | null {
  const m = /^(\d+)-(\d+),(\d+)-(\d+)$/.exec(texte);
  if (!m) return null;
  const [c1, c2, p1, p2] = m.slice(1).map(Number) as [number, number, number, number];
  if (c1 < 1 || p1 < 1 || c1 > c2 || p1 > p2 || c2 > NOMBRE_MAX || p2 > NOMBRE_MAX) return null;
  return { cible: { min: c1, max: c2 }, partenaire: { min: p1, max: p2 } };
}

const ecrireChamp = (c: ChampNumerique) => `${c.cible.min}-${c.cible.max},${c.partenaire.min}-${c.partenaire.max}`;

const memeChamp = (a: ChampNumerique, b: ChampNumerique | undefined) =>
  b !== undefined && ecrireChamp(a) === ecrireChamp(b);

/** Lit et valide les réglages : toute valeur absente ou invalide reprend une valeur sûre. */
export function lireParams(requete: URLSearchParams): Params {
  const niveau = NIVEAUX.find((n) => n === requete.get('niveau')) ?? 'C2';
  const disponibles = faitsDuNiveau(niveau).map((f) => f.id);
  const demandes = (requete.get('faits') ?? '').split(',').filter((id) => disponibles.includes(id));
  const faits = demandes.length > 0 ? [...new Set(demandes)] : disponibles.slice(0, 1);
  const cible = entier(requete.get('cible'), 1, NOMBRE_MAX);
  const partenaires = (requete.get('partenaires') ?? '')
    .split(',')
    .map((p) => entier(p, 1, NOMBRE_MAX))
    .filter((p): p is number => p !== null);
  const nbLignes = entier(requete.get('lignes'), LIGNES_MIN, LIGNES_MAX) ?? 4;
  const variante = VARIANTES.find((v) => v === requete.get('variante')) ?? 'partenaires';

  const champs: Record<string, ChampNumerique> = {};
  for (const id of faits) {
    const texte = requete.get(`champ.${id}`);
    const champ = texte ? lireChamp(texte) : null;
    if (champ) champs[id] = champ;
  }

  return {
    niveau,
    faits,
    cible,
    ...(cible !== null && partenaires.length > 0 ? { partenaires: partenaires.slice(0, LIGNES_MAX) } : {}),
    nbLignes,
    piege: requete.get('piege') === '1',
    variante,
    ...(Object.keys(champs).length > 0 ? { champs } : {}),
  };
}

/** Écrit les réglages dans l'URL (on omet ce qui vaut la valeur par défaut). */
export function ecrireParams(params: Params): URLSearchParams {
  const r = new URLSearchParams();
  r.set('niveau', params.niveau);
  r.set('faits', params.faits.join(','));
  if (params.cible !== null) r.set('cible', String(params.cible));
  if (params.cible !== null && params.partenaires?.length) r.set('partenaires', params.partenaires.join(','));
  r.set('lignes', String(params.nbLignes));
  if (params.piege) r.set('piege', '1');
  if (params.variante !== 'partenaires') r.set('variante', params.variante);
  for (const [id, champ] of Object.entries(params.champs ?? {})) {
    const fait = trouverFait(id);
    if (params.faits.includes(id) && !memeChamp(champ, fait?.champParDefaut[params.niveau])) {
      r.set(`champ.${id}`, ecrireChamp(champ));
    }
  }
  return r;
}

export function lireRoute(hash = location.hash): Route {
  const [, requete = ''] = hash.replace(/^#\/?/, '').split('?');
  const r = new URLSearchParams(requete);
  const graine = entier(r.get('graine'), 0, 0xffffffff);
  r.delete('graine');
  return { vue: 'projeter', params: [...r.keys()].length > 0 ? lireParams(r) : null, graine };
}

export function hashPour(route: Route): string {
  const r = route.params ? ecrireParams(route.params) : new URLSearchParams();
  if (route.graine !== null) r.set('graine', String(route.graine));
  const requete = r.toString().replaceAll('%2C', ',');
  return requete ? `#/projeter?${requete}` : '#/projeter';
}

export function ecouterRoute(rappel: (route: Route) => void): void {
  window.addEventListener('hashchange', () => rappel(lireRoute()));
  rappel(lireRoute());
}
