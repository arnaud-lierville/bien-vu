import 'katex/dist/katex.min.css';
import './styles/themes.css';
import './styles/base.css';
import './styles/projeter.css';
import './styles/reglages.css';
import { generer, paramsReference } from './core/generateur';
import type { Params } from './core/modele';
import { nouvelleGraine } from './core/rng';
import { appliquerTheme, lireTheme } from './ui/etat';
import { afficherProjeter } from './ui/projeter';
import { ouvrirReglages } from './ui/reglages';
import { ecouterRoute, hashPour, type Route } from './ui/routeur';

/** Graine qui redonne l'exemple de référence à l'identique (ordre de la phase 1 compris). */
const GRAINE_REFERENCE = 178;
const routeReference: Route = { vue: 'projeter', params: paramsReference, graine: GRAINE_REFERENCE };

const racine = document.querySelector<HTMLDivElement>('#app');
if (!racine) throw new Error('Élément #app introuvable');

appliquerTheme(lireTheme());

let nettoyer: (() => void) | null = null;

const aller = (route: Route) => (location.hash = hashPour(route));

/** Relancer garde les réglages mais pas les partenaires imposés (propres à l'exemple). */
function sansPartenaires(params: Params): Params {
  const { partenaires: _, ...reste } = params;
  return reste;
}

ecouterRoute((lue) => {
  // L'URL porte toujours l'état complet : on la complète si besoin, sans ajouter d'historique.
  const route: Route =
    lue.params === null ? routeReference : { ...lue, graine: lue.graine ?? nouvelleGraine() };
  const hash = hashPour(route);
  if (location.hash !== hash) history.replaceState(null, '', hash);

  const params = route.params ?? paramsReference;
  nettoyer?.();
  nettoyer = afficherProjeter(racine, generer(params, route.graine ?? GRAINE_REFERENCE), {
    relancer: () => aller({ vue: 'projeter', params: sansPartenaires(params), graine: nouvelleGraine() }),
    exemple: () => aller(routeReference),
    reglages: () =>
      ouvrirReglages(params, (nouveaux) => aller({ vue: 'projeter', params: nouveaux, graine: nouvelleGraine() })),
  });
});
