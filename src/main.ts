import 'katex/dist/katex.min.css';
import './styles/themes.css';
import './styles/base.css';
import './styles/projeter.css';
import { generer, paramsParDefaut, paramsReference } from './core/generateur';
import { nouvelleGraine } from './core/rng';
import { appliquerTheme, lireTheme } from './ui/etat';
import { afficherProjeter } from './ui/projeter';
import { ecouterRoute, hashPour } from './ui/routeur';

/** Graine qui redonne l'exemple de référence à l'identique (ordre de la phase 1 compris). */
const GRAINE_REFERENCE = 178;

const racine = document.querySelector<HTMLDivElement>('#app');
if (!racine) throw new Error('Élément #app introuvable');

appliquerTheme(lireTheme());

let nettoyer: (() => void) | null = null;

ecouterRoute((route) => {
  nettoyer?.();
  const situation =
    route.graine === null
      ? generer(paramsReference, GRAINE_REFERENCE)
      : generer(paramsParDefaut, route.graine);
  nettoyer = afficherProjeter(racine, situation, {
    relancer: () => (location.hash = hashPour({ vue: 'projeter', graine: nouvelleGraine() })),
    exemple: () => (location.hash = hashPour({ vue: 'projeter', graine: null })),
  });
});
