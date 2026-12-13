// Nombres rationnels exacts : num/den entiers, den > 0, fraction irréductible.
// AUCUN calcul en flottant : 0,1 + 0,2 = 0,3 exactement.

export type Rationnel = { readonly num: number; readonly den: number };

function pgcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

function verifierEntier(n: number): void {
  if (!Number.isSafeInteger(n)) throw new RangeError(`Entier hors limites : ${n}`);
}

/** Construit un rationnel normalisé (irréductible, dénominateur positif). */
export function rationnel(num: number, den = 1): Rationnel {
  verifierEntier(num);
  verifierEntier(den);
  if (den === 0) throw new RangeError('Dénominateur nul');
  if (den < 0) {
    num = -num;
    den = -den;
  }
  const d = pgcd(num, den) || 1;
  // `+ 0` évite -0.
  return { num: num / d + 0, den: den / d };
}

export const ZERO = rationnel(0);
export const UN = rationnel(1);

export function ajouter(a: Rationnel, b: Rationnel): Rationnel {
  const d = pgcd(a.den, b.den);
  return rationnel(a.num * (b.den / d) + b.num * (a.den / d), (a.den / d) * b.den);
}

export function soustraire(a: Rationnel, b: Rationnel): Rationnel {
  return ajouter(a, oppose(b));
}

export function multiplier(a: Rationnel, b: Rationnel): Rationnel {
  // Simplification croisée avant le produit pour limiter les débordements.
  const d1 = pgcd(a.num, b.den) || 1;
  const d2 = pgcd(b.num, a.den) || 1;
  return rationnel((a.num / d1) * (b.num / d2), (a.den / d2) * (b.den / d1));
}

export function diviser(a: Rationnel, b: Rationnel): Rationnel {
  if (b.num === 0) throw new RangeError('Division par zéro');
  return multiplier(a, rationnel(b.den, b.num));
}

export function oppose(a: Rationnel): Rationnel {
  return rationnel(-a.num, a.den);
}

export function valeurAbsolue(a: Rationnel): Rationnel {
  return a.num < 0 ? oppose(a) : a;
}

/** -1, 0 ou 1 selon que a <, =, > b. */
export function comparer(a: Rationnel, b: Rationnel): -1 | 0 | 1 {
  const s = soustraire(a, b).num;
  return s < 0 ? -1 : s > 0 ? 1 : 0;
}

export function egal(a: Rationnel, b: Rationnel): boolean {
  return a.num === b.num && a.den === b.den;
}

export function estNul(a: Rationnel): boolean {
  return a.num === 0;
}

export function estEntier(a: Rationnel): boolean {
  return a.den === 1;
}

/** Partie entière par défaut (⌊a⌋). */
export function plancher(a: Rationnel): Rationnel {
  return rationnel(Math.floor(a.num / a.den));
}

/** Partie entière par excès (⌈a⌉). */
export function plafond(a: Rationnel): Rationnel {
  return rationnel(Math.ceil(a.num / a.den));
}

/** Reste « mathématique » : a − b × ⌊a / b⌋, toujours dans [0, b[ pour b > 0. */
export function modulo(a: Rationnel, b: Rationnel): Rationnel {
  return soustraire(a, multiplier(b, plancher(diviser(a, b))));
}

/** Vrai si a s'écrit avec un nombre fini de décimales (dénominateur de la forme 2^i·5^j). */
export function estDecimal(a: Rationnel): boolean {
  let d = a.den;
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  return d === 1;
}

/** Nombre de décimales de l'écriture décimale (null si elle est infinie). */
export function nombreDecimales(a: Rationnel): number | null {
  if (!estDecimal(a)) return null;
  let n = 0;
  let r = a;
  while (!estEntier(r)) {
    r = multiplier(r, rationnel(10));
    n++;
  }
  return n;
}

/**
 * Écriture décimale française, sans séparateur de milliers : « 0,3 », « -12,25 », « 7 ».
 * Renvoie null si l'écriture décimale est infinie (ex. 1/3).
 */
export function versDecimal(a: Rationnel): string | null {
  const n = nombreDecimales(a);
  if (n === null) return null;
  const signe = a.num < 0 ? '-' : '';
  const abs = valeurAbsolue(a);
  const echelle = 10 ** n;
  const entierEchelle = (abs.num * (echelle / abs.den)).toString().padStart(n + 1, '0');
  if (n === 0) return signe + entierEchelle;
  return `${signe}${entierEchelle.slice(0, -n)},${entierEchelle.slice(-n)}`;
}

/**
 * Lit une écriture décimale (virgule ou point) : « 0,3 », « 12.5 », « 7 ».
 * Renvoie null si la chaîne n'est pas une écriture décimale valide.
 */
export function depuisDecimal(texte: string): Rationnel | null {
  const m = /^(-?)(\d+)(?:[.,](\d+))?$/.exec(texte.trim());
  if (!m) return null;
  const [, signe = '', entiere = '', decimale = ''] = m;
  const num = Number(entiere + decimale);
  const den = 10 ** decimale.length;
  if (!Number.isSafeInteger(num) || !Number.isSafeInteger(den)) return null;
  return rationnel(signe ? -num : num, den);
}

/** Pour le débogage et les clés : « 3/4 », « 7 ». */
export function versTexte(a: Rationnel): string {
  return a.den === 1 ? `${a.num}` : `${a.num}/${a.den}`;
}
