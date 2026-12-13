// Préférences d'affichage persistantes (thème, taille du texte projeté).

export type Theme = 'auto' | 'clair' | 'sombre';

const CLE_THEME = 'bien-vu:theme';
const CLE_ECHELLE = 'bien-vu:echelle';

export const ECHELLE_MIN = 0.6;
export const ECHELLE_MAX = 2.4;
export const PAS_ECHELLE = 0.1;

function lire(cle: string): string | null {
  try {
    return localStorage.getItem(cle);
  } catch {
    return null;
  }
}

function ecrire(cle: string, valeur: string): void {
  try {
    localStorage.setItem(cle, valeur);
  } catch {
    // Stockage indisponible (navigation privée…) : on ignore.
  }
}

export function lireTheme(): Theme {
  const t = lire(CLE_THEME);
  return t === 'clair' || t === 'sombre' ? t : 'auto';
}

export function appliquerTheme(theme: Theme): void {
  if (theme === 'auto') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  ecrire(CLE_THEME, theme);
}

export function themeSuivant(theme: Theme): Theme {
  return theme === 'auto' ? 'clair' : theme === 'clair' ? 'sombre' : 'auto';
}

export function lireEchelle(): number {
  const e = Number(lire(CLE_ECHELLE));
  return Number.isFinite(e) && e >= ECHELLE_MIN && e <= ECHELLE_MAX ? e : 1;
}

export function enregistrerEchelle(echelle: number): number {
  const e = Math.round(Math.min(ECHELLE_MAX, Math.max(ECHELLE_MIN, echelle)) * 10) / 10;
  ecrire(CLE_ECHELLE, String(e));
  return e;
}
