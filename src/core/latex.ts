// Expression -> LaTeX (pour KaTeX) : virgule décimale, espaces de milliers, ×, ÷, \frac, %, h/min.

import type { Expression, Nombre } from './expression';
import {
  estDecimal,
  estEntier,
  multiplier,
  plancher,
  rationnel,
  soustraire,
  valeurAbsolue,
  versDecimal,
  type Rationnel,
} from './rationnel';

/** Groupe les chiffres par trois à partir de 1000 : 1572 -> 1\,572. */
function grouperMilliers(entiere: string): string {
  if (entiere.length < 4) return entiere;
  return entiere.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,');
}

/** Écriture décimale française en LaTeX : 12{,}5 ; 1\,572. */
function decimalLatex(r: Rationnel): string {
  const texte = versDecimal(r);
  if (texte === null) return fractionLatex(r);
  const negatif = texte.startsWith('-');
  const [entiere = '', decimale] = (negatif ? texte.slice(1) : texte).split(',');
  const corps = grouperMilliers(entiere) + (decimale === undefined ? '' : `{,}${decimale}`);
  return (negatif ? '-' : '') + corps;
}

function fractionLatex(r: Rationnel): string {
  if (estEntier(r)) return decimalLatex(r);
  const abs = valeurAbsolue(r);
  return `${r.num < 0 ? '-' : ''}\\frac{${abs.num}}{${abs.den}}`;
}

/** Durée en minutes -> « 1 h 20 min », « 45 min », « 2 h ». */
function dureeLatex(minutes: Rationnel): string {
  const soixante = rationnel(60);
  const h = plancher(multiplier(minutes, rationnel(1, 60)));
  const m = soustraire(minutes, multiplier(h, soixante));
  const parties: string[] = [];
  if (h.num !== 0) parties.push(`${decimalLatex(h)}\\,\\text{h}`);
  if (m.num !== 0 || h.num === 0) parties.push(`${decimalLatex(m)}\\,\\text{min}`);
  return parties.join('\\,');
}

export function nombreLatex(n: Nombre): string {
  switch (n.unite) {
    case 'minute':
      return dureeLatex(n.valeur);
    case 'pourcent':
      return `${decimalLatex(multiplier(n.valeur, rationnel(100)))}\\,\\%`;
    case 'aucune':
      if (n.forme === 'fraction' || !estDecimal(n.valeur)) return fractionLatex(n.valeur);
      return decimalLatex(n.valeur);
  }
}

/** Priorité : plus elle est haute, plus l'expression « colle ». */
function priorite(e: Expression): number {
  switch (e.type) {
    case 'somme':
    case 'difference':
      return 1;
    case 'produit':
    case 'quotient':
      return 2;
    case 'nombre':
      return 3;
  }
}

function entourer(e: Expression, prioriteMin: number): string {
  const s = versLatex(e);
  return priorite(e) < prioriteMin ? `\\left(${s}\\right)` : s;
}

export function versLatex(e: Expression): string {
  switch (e.type) {
    case 'nombre':
      return nombreLatex(e.n);
    case 'somme':
      return e.termes.map((t) => versLatex(t)).join(' + ');
    case 'difference':
      return `${versLatex(e.gauche)} - ${entourer(e.droite, 2)}`;
    case 'produit':
      return e.facteurs.map((f) => entourer(f, 2)).join(' \\times ');
    case 'quotient':
      return `${entourer(e.gauche, 2)} \\div ${entourer(e.droite, 3)}`;
  }
}

/** Chaîne de calcul : « 7 + 3 + 3 = 10 + 3 = 13 ». */
export function chaineLatex(etapes: readonly Expression[]): string {
  return etapes.map(versLatex).join(' = ');
}

/** Découpe une expression à deux opérandes en [gauche, signe, droite] (LaTeX), pour aligner
 *  des écritures en colonne sur leur signe. null si l'expression n'est pas binaire. */
export function partiesBinaires(e: Expression): [string, string, string] | null {
  switch (e.type) {
    case 'somme':
      if (e.termes.length !== 2) return null;
      return [versLatex(e.termes[0] as Expression), '+', versLatex(e.termes[1] as Expression)];
    case 'produit':
      if (e.facteurs.length !== 2) return null;
      return [entourer(e.facteurs[0] as Expression, 2), '\\times', entourer(e.facteurs[1] as Expression, 2)];
    case 'difference':
      return [versLatex(e.gauche), '-', entourer(e.droite, 2)];
    case 'quotient':
      return [entourer(e.gauche, 2), '\\div', entourer(e.droite, 3)];
    case 'nombre':
      return null;
  }
}
