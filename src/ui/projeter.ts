// Mode Projeter : deux colonnes, dévoilement pas à pas, plein écran, taille réglable.

import { feuille } from '../core/expression';
import { chaineLatex, versLatex } from '../core/latex';
import { faitsActifs, solutionsDeLigne } from '../core/generateur';
import type { Situation, Solution } from '../core/modele';
import { trouverFait } from '../faits/index';
import {
  appliquerTheme,
  enregistrerEchelle,
  lireEchelle,
  lireTheme,
  PAS_ECHELLE,
  themeSuivant,
} from './etat';
import { rendreLatex } from './katex';
import { textes } from './textes';

type Actions = { relancer(): void; exemple(): void };

/** Petit constructeur d'éléments. */
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  classe?: string,
  enfants: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  e.append(...enfants);
  return e;
}

function html<K extends keyof HTMLElementTagNameMap>(tag: K, classe: string, contenu: string) {
  const e = el(tag, classe);
  e.innerHTML = contenu;
  return e;
}

function bouton(libelle: string, action: () => void, aide?: string): HTMLButtonElement {
  const b = el('button', 'outil', [libelle]);
  b.type = 'button';
  if (aide) {
    b.title = aide;
    b.setAttribute('aria-label', aide);
  }
  b.addEventListener('click', action);
  return b;
}

/**
 * Un « dévoilable » est un groupe d'éléments qui apparaissent ensemble
 * (ex. toutes les décompositions d'une ligne).
 */
class Devoilement {
  private readonly groupes: HTMLButtonElement[][] = [];
  private readonly historique: number[] = [];

  /** Crée un bouton rattaché au groupe `index` (nouveau groupe si index = undefined). */
  element(contenu: HTMLElement, index?: number): { bouton: HTMLButtonElement; index: number } {
    const i = index ?? this.groupes.length;
    const b = el('button', 'devoilable', [contenu]);
    b.type = 'button';
    contenu.classList.add('contenu');
    b.addEventListener('click', () => this.basculer(i));
    (this.groupes[i] ??= []).push(b);
    this.appliquer(b, false);
    return { bouton: b, index: i };
  }

  private estDevoile(i: number): boolean {
    return this.historique.includes(i);
  }

  private appliquer(b: HTMLButtonElement, visible: boolean): void {
    b.dataset.etat = visible ? 'visible' : 'masque';
    if (visible) b.removeAttribute('aria-label');
    else b.setAttribute('aria-label', textes.projeter.devoiler);
    b.title = visible ? textes.projeter.masquer : textes.projeter.devoiler;
  }

  private afficher(i: number, visible: boolean): void {
    for (const b of this.groupes[i] ?? []) this.appliquer(b, visible);
  }

  basculer(i: number): void {
    if (this.estDevoile(i)) {
      this.historique.splice(this.historique.indexOf(i), 1);
      this.afficher(i, false);
    } else {
      this.historique.push(i);
      this.afficher(i, true);
    }
  }

  suivant(): void {
    const i = this.groupes.findIndex((_, k) => !this.estDevoile(k));
    if (i >= 0) this.basculer(i);
  }

  precedent(): void {
    const i = this.historique.at(-1);
    if (i !== undefined) this.basculer(i);
  }

  tout(visible: boolean): void {
    this.historique.length = 0;
    this.groupes.forEach((_, i) => {
      if (visible) this.historique.push(i);
      this.afficher(i, visible);
    });
  }
}

function construirePhase1(situation: Situation, cibleHtml: string, d: Devoilement): HTMLElement {
  const titre = html('h2', 'phase-titre', textes.phase1.titre(cibleHtml));
  const liste = el('ul', 'ecritures');
  for (const e of situation.ecritures) {
    const { bouton } = d.element(html('span', 'ecriture', rendreLatex(versLatex(e))));
    liste.append(el('li', '', [bouton]));
  }
  liste.append(el('li', 'suite', [textes.phase1.suite]));
  return el('section', 'phase phase1', [titre, liste]);
}

function construireSolution(s: Solution, avecLibelle: boolean, d: Devoilement, groupes: [number?, number?]) {
  const ligne = el('div', 'solution');
  if (s.decomposition === null) {
    const a = d.element(el('span', 'piege', [textes.phase2.rienDeSpecial]), groupes[0]);
    const b = d.element(html('span', 'chaine', ` : ${rendreLatex(chaineLatex(s.chaine))}`), groupes[1]);
    ligne.append(a.bouton, b.bouton);
    return { ligne, groupes: [a.index, b.index] as [number, number] };
  }
  const decomposition = html('span', 'decomposition', rendreLatex(versLatex(s.decomposition)));
  if (avecLibelle) {
    decomposition.append(el('span', 'libelle', [trouverFait(s.fait)?.libelle ?? s.fait]));
  }
  const a = d.element(decomposition, groupes[0]);
  const b = d.element(html('span', 'chaine', `(${rendreLatex(chaineLatex(s.chaine))})`), groupes[1]);
  ligne.append(a.bouton, b.bouton);
  return { ligne, groupes: [a.index, b.index] as [number, number] };
}

function construirePhase2(situation: Situation, cibleHtml: string, d: Devoilement): HTMLElement {
  const faits = faitsActifs(situation.params);
  const avecLibelle = faits.length > 1;
  const operation = situation.lignes[0]?.operation ?? '+';
  const titre = html('h2', 'phase-titre', textes.phase2.titre[operation](cibleHtml));
  const liste = el('ol', 'lignes');
  for (const ligne of situation.lignes) {
    const partenaire = html('span', 'partenaire', rendreLatex(versLatex(feuille(ligne.partenaire))));
    const fleche = el('span', 'fleche', ['→']);
    fleche.setAttribute('aria-hidden', 'true');
    const solutions = el('div', 'solutions');
    // Deux temps : toutes les décompositions de la ligne, puis toutes les chaînes.
    let groupes: [number?, number?] = [];
    for (const s of solutionsDeLigne(situation.cible, ligne, faits)) {
      const r = construireSolution(s, avecLibelle, d, groupes);
      groupes = r.groupes;
      solutions.append(r.ligne);
    }
    liste.append(el('li', 'ligne', [partenaire, fleche, solutions]));
  }
  return el('section', 'phase phase2', [titre, liste]);
}

/** Affiche la situation dans `racine`. Renvoie une fonction de nettoyage. */
export function afficherProjeter(racine: HTMLElement, situation: Situation, actions: Actions): () => void {
  const d = new Devoilement();
  const cibleHtml = rendreLatex(versLatex(feuille(situation.cible)));

  const projection = el('main', 'projection', [
    construirePhase1(situation, cibleHtml, d),
    construirePhase2(situation, cibleHtml, d),
  ]);
  projection.id = 'contenu';
  let echelle = lireEchelle();
  const appliquerEchelle = (e: number) => {
    echelle = enregistrerEchelle(e);
    projection.style.setProperty('--echelle', String(echelle));
  };
  appliquerEchelle(echelle);

  // Barre d'outils.
  let theme = lireTheme();
  const boutonTheme = bouton(textes.theme[theme], () => {
    theme = themeSuivant(theme);
    appliquerTheme(theme);
    boutonTheme.textContent = textes.theme[theme];
  });
  const pleinEcranPossible = document.fullscreenEnabled;
  const boutonPleinEcran = bouton(textes.projeter.pleinEcran, () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen();
  });
  const majPleinEcran = () => {
    boutonPleinEcran.textContent = document.fullscreenElement
      ? textes.projeter.quitterPleinEcran
      : textes.projeter.pleinEcran;
  };
  document.addEventListener('fullscreenchange', majPleinEcran);

  const outils = el('div', 'outils', [
    bouton(textes.projeter.relancer, actions.relancer),
    bouton(textes.projeter.exemple, actions.exemple),
    bouton(textes.projeter.toutDevoiler, () => d.tout(true)),
    bouton(textes.projeter.toutMasquer, () => d.tout(false)),
    bouton(textes.projeter.plusPetit, () => appliquerEchelle(echelle - PAS_ECHELLE), textes.projeter.plusPetitAide),
    bouton(textes.projeter.plusGrand, () => appliquerEchelle(echelle + PAS_ECHELLE), textes.projeter.plusGrandAide),
    ...(pleinEcranPossible ? [boutonPleinEcran] : []),
    boutonTheme,
  ]);
  outils.setAttribute('role', 'toolbar');
  outils.setAttribute('aria-label', 'Outils de projection');

  const entete = el('header', 'barre', [el('p', 'marque', [textes.titre]), outils]);
  const aide = el('p', 'aide', [textes.projeter.aide]);

  racine.replaceChildren(entete, projection, aide);

  // Clavier : → / Espace dévoilent, ← masque, + / − règlent la taille.
  const estSaisie = (t: EventTarget | null) =>
    t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement;
  const touche = (ev: KeyboardEvent) => {
    if (ev.altKey || ev.ctrlKey || ev.metaKey || estSaisie(ev.target)) return;
    switch (ev.key) {
      case 'ArrowRight':
      case ' ':
        ev.preventDefault();
        d.suivant();
        break;
      case 'ArrowLeft':
        ev.preventDefault();
        d.precedent();
        break;
      case '+':
      case '=':
        appliquerEchelle(echelle + PAS_ECHELLE);
        break;
      case '-':
        appliquerEchelle(echelle - PAS_ECHELLE);
        break;
    }
  };
  // Empêche l'Espace d'activer aussi le bouton qui a le focus (Firefox le fait au relâchement).
  const relache = (ev: KeyboardEvent) => {
    if (ev.key === ' ' && !estSaisie(ev.target)) ev.preventDefault();
  };
  document.addEventListener('keydown', touche);
  document.addEventListener('keyup', relache);

  return () => {
    document.removeEventListener('keydown', touche);
    document.removeEventListener('keyup', relache);
    document.removeEventListener('fullscreenchange', majPleinEcran);
  };
}
