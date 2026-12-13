// Générateur pseudo-aléatoire à graine (mulberry32) : même graine ⇒ même suite.

export interface Rng {
  /** Nombre dans [0, 1[. */
  suivant(): number;
}

export function creerRng(graine: number): Rng {
  let etat = graine >>> 0;
  return {
    suivant(): number {
      etat = (etat + 0x6d2b79f5) >>> 0;
      let t = etat;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
}

/** Entier uniforme dans [min, max] (bornes incluses). */
export function entier(rng: Rng, min: number, max: number): number {
  if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
    throw new RangeError(`Intervalle invalide : [${min}, ${max}]`);
  }
  return min + Math.floor(rng.suivant() * (max - min + 1));
}

/** Élément tiré au hasard dans une liste non vide. */
export function choix<T>(rng: Rng, liste: readonly T[]): T {
  if (liste.length === 0) throw new RangeError('Choix dans une liste vide');
  return liste[entier(rng, 0, liste.length - 1)] as T;
}

/** Copie mélangée (Fisher-Yates) ; la liste d'origine n'est pas modifiée. */
export function melange<T>(rng: Rng, liste: readonly T[]): T[] {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = entier(rng, 0, i);
    [copie[i], copie[j]] = [copie[j] as T, copie[i] as T];
  }
  return copie;
}

/** Nouvelle graine (pour « Relancer ») : entier 32 bits non signé. */
export function nouvelleGraine(rng?: Rng): number {
  const x = rng ? rng.suivant() : Math.random();
  return Math.floor(x * 4294967296) >>> 0;
}
