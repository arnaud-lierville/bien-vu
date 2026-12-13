// Routage par hash : #/projeter?g=123. Complété à l'étape 3 (état complet dans l'URL).

export type Route = { vue: 'projeter'; graine: number | null };

/** Lit le hash courant. Sans graine : exemple de référence. */
export function lireRoute(hash = location.hash): Route {
  const [, requete = ''] = hash.replace(/^#\/?/, '').split('?');
  const g = new URLSearchParams(requete).get('g');
  const graine = g !== null && /^\d+$/.test(g) ? Number(g) >>> 0 : null;
  return { vue: 'projeter', graine };
}

export function hashPour(route: Route): string {
  return route.graine === null ? '#/projeter' : `#/projeter?g=${route.graine}`;
}

export function ecouterRoute(rappel: (route: Route) => void): void {
  window.addEventListener('hashchange', () => rappel(lireRoute()));
  rappel(lireRoute());
}
