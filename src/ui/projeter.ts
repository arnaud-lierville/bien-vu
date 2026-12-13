// Mode Projeter : deux colonnes, dévoilement pas à pas, choix d'une écriture pour une ligne,
// plein écran, taille réglable.

import { feuille } from '../core/expression';
import { chaineLatex, versLatex } from '../core/latex';
import { enonceLigne, faitsActifs, solutionsDeLigne } from '../core/generateur';
import { toutesLesEcritures } from '../core/ecritures';
import { jugerChoix, type Choix, type JugementVerdict } from '../core/jugement';
import type { Ligne, Situation, Solution } from '../core/modele';
import { trouverFait } from '../faits/index';
import {
  appliquerTheme,
  enregistrerEchelle,
  lireEchelle,
  lireTheme,
  PAS_ECHELLE,
  themeSuivant,
} from './etat';
import { rendreLatex as katex } from './katex';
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

function bouton(libelle: string, action: () => void, aide?: string, classe = 'outil'): HTMLButtonElement {
  const b = el('button', classe, [libelle]);
  b.type = 'button';
  if (aide) {
    b.title = aide;
    b.setAttribute('aria-label', aide);
  }
  b.addEventListener('click', action);
  return b;
}

// --- Dévoilement pas à pas ------------------------------------------------------------------

/**
 * Un groupe est soit un bouton à dévoiler, soit une zone pilotée par un rappel.
 * Un clic sur un bouton masqué le dévoile ; sur un bouton dévoilé, il le surligne (ou non).
 * `avantClic` permet d'intercepter le clic (choix d'une écriture pour la ligne active).
 */
type Groupe = { boutons: HTMLButtonElement[]; rappel?: (visible: boolean) => void };

class Devoilement {
  private readonly groupes: Groupe[] = [];
  private readonly historique: number[] = [];

  zone(rappel: (visible: boolean) => void): number {
    this.groupes.push({ boutons: [], rappel });
    rappel(false);
    return this.groupes.length - 1;
  }

  element(contenu: HTMLElement, avantClic?: (i: number) => boolean): { bouton: HTMLButtonElement; index: number } {
    const i = this.groupes.push({ boutons: [] }) - 1;
    const b = el('button', 'devoilable', [contenu]);
    b.type = 'button';
    contenu.classList.add('contenu');
    b.addEventListener('click', () => {
      if (avantClic?.(i)) return;
      if (this.estDevoile(i)) this.surligner(b, b.getAttribute('aria-pressed') !== 'true');
      else this.basculer(i);
    });
    this.groupes[i]?.boutons.push(b);
    this.appliquer(b, false);
    return { bouton: b, index: i };
  }

  estDevoile(i: number): boolean {
    return this.historique.includes(i);
  }

  private surligner(b: HTMLButtonElement, oui: boolean): void {
    b.classList.toggle('surligne', oui);
    b.setAttribute('aria-pressed', String(oui));
  }

  private appliquer(b: HTMLButtonElement, visible: boolean): void {
    b.dataset.etat = visible ? 'visible' : 'masque';
    if (visible) {
      b.removeAttribute('aria-label');
      if (!b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', 'false');
      b.title = textes.projeter.surligner;
    } else {
      b.setAttribute('aria-label', textes.projeter.devoiler);
      b.removeAttribute('aria-pressed');
      b.classList.remove('surligne');
      b.title = textes.projeter.devoiler;
    }
  }

  private afficher(i: number, visible: boolean): void {
    const g = this.groupes[i];
    if (!g) return;
    for (const b of g.boutons) this.appliquer(b, visible);
    g.rappel?.(visible);
  }

  devoiler(i: number): void {
    if (!this.estDevoile(i)) this.basculer(i);
  }

  masquer(i: number): void {
    if (this.estDevoile(i)) this.basculer(i);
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

  /** Masque le groupe i et tous ceux qui le suivent dans l'ordre de construction. */
  masquerAPartirDe(i: number): void {
    for (const k of [...this.historique]) if (k >= i) this.basculer(k);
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

// --- Rendu d'une ligne -----------------------------------------------------------------------

/** Ce qui entoure la cible dans l'énoncé : 6 + 9 -> [cible] « + 9 ». */
function gabarit(ligne: Ligne): { avant: string; apres: string } {
  const a = versLatex(feuille(ligne.partenaire));
  switch (ligne.operation) {
    case '+':
      return { avant: '', apres: `{}+ ${a}` };
    default:
      return { avant: '', apres: '' };
  }
}

/** « [5 + 1] + 9 » : ce qu'on voit, à la place de la cible. */
function ligneAvecVue(ligne: Ligne, vue: HTMLElement): HTMLElement {
  const { avant, apres } = gabarit(ligne);
  const e = el('span', 'avec-vue');
  if (avant) e.append(html('span', '', katex(avant)));
  e.append(vue);
  if (apres) e.append(html('span', '', katex(apres)));
  return e;
}

/** Suite de la chaîne après la première étape : « = 5 + 10 = 15 ». */
function suiteChaine(s: Solution): string {
  const suite = s.chaine.slice(1);
  return suite.length ? katex(`{}= ${chaineLatex(suite)}`) : '';
}

function texteSuggestion(j: JugementVerdict, ligne: Ligne): string {
  const s = j.suggestion;
  if (!s) return '';
  if (s.type === 'ordre') return textes.suggestions.ordre;
  if (s.type === 'piege') return textes.suggestions.piege;
  const indice = textes.suggestions.indices[s.fait];
  return indice ? indice(katex(versLatex(feuille(ligne.partenaire)))) : textes.suggestions.parDefaut;
}

type EtatLigne = {
  ligne: Ligne;
  solutions: Solution[];
  choix: Choix | null;
  jugement: JugementVerdict | null;
  /** Réponse dévoilée : 0 rien, 1 ce qu'on voit, 2 ce qu'on voit + le calcul. */
  etape: 0 | 1 | 2;
  groupes: [number, number];
  li: HTMLLIElement;
  enonce: HTMLButtonElement;
  reponse: HTMLDivElement;
  voir: HTMLButtonElement;
};

// --- Vue complète ----------------------------------------------------------------------------

/** Affiche la situation dans `racine`. Renvoie une fonction de nettoyage. */
export function afficherProjeter(racine: HTMLElement, situation: Situation, actions: Actions): () => void {
  const d = new Devoilement();
  const faits = faitsActifs(situation.params);
  const avecLibelle = faits.length > 1;
  const cibleHtml = katex(versLatex(feuille(situation.cible)));
  const lignes: EtatLigne[] = [];
  let active: EtatLigne | null = null;
  let groupePhase2 = -1;

  function activer(l: EtatLigne | null): void {
    active = l;
    for (const x of lignes) {
      const oui = x === l;
      x.li.classList.toggle('active', oui);
      x.enonce.setAttribute('aria-pressed', String(oui));
    }
  }

  /** Choix d'une écriture (ou de « Rien de spécial ») pour la ligne active. */
  function choisir(choix: Choix): boolean {
    if (!active || !d.estDevoile(groupePhase2)) return false;
    const l = active;
    l.choix = choix;
    l.jugement = jugerChoix(choix, situation.cible, l.solutions);
    d.masquer(l.groupes[1]);
    d.masquer(l.groupes[0]);
    rendreLigne(l);
    activer(lignes.find((x) => x !== l && x.choix === null && x.etape === 0) ?? null);
    return true;
  }

  function rendreLigne(l: EtatLigne): void {
    const morceaux: HTMLElement[] = [];
    if (l.etape > 0) {
      // Réponse attendue : toutes les solutions.
      for (const s of l.solutions) {
        const ligneSol = el('div', 'solution');
        if (s.decomposition === null) {
          ligneSol.append(el('span', 'piege', [textes.phase2.rienDeSpecial]));
          if (l.etape === 2) ligneSol.append(html('span', 'chaine', ` : ${katex(chaineLatex(s.chaine))}`));
        } else {
          ligneSol.append(ligneAvecVue(l.ligne, html('span', 'vue', katex(versLatex(s.decomposition)))));
          if (l.etape === 2) ligneSol.append(html('span', 'chaine', suiteChaine(s)));
          if (avecLibelle) ligneSol.append(el('span', 'libelle', [trouverFait(s.fait)?.libelle ?? s.fait]));
        }
        morceaux.push(ligneSol);
      }
    } else if (l.choix && l.jugement) {
      // Essai : l'écriture choisie, et le verdict.
      const j = l.jugement;
      const ligneChoix = el('div', 'solution');
      const sol = j.verdict === 'judicieuse' ? j.solutions[0] : undefined;
      if (l.choix.type === 'rien') {
        ligneChoix.append(el('span', 'piege', [textes.phase2.rienDeSpecial]));
        if (sol) ligneChoix.append(html('span', 'chaine', ` : ${katex(chaineLatex(sol.chaine))}`));
      } else {
        ligneChoix.append(ligneAvecVue(l.ligne, html('span', 'vue', katex(versLatex(l.choix.expression)))));
        if (sol) ligneChoix.append(html('span', 'chaine', suiteChaine(sol)));
      }
      morceaux.push(ligneChoix);
      const verdict = el('p', `verdict verdict-${j.verdict}`);
      verdict.innerHTML =
        j.verdict === 'judicieuse'
          ? textes.verdicts.judicieuse
          : j.verdict === 'fausse'
            ? textes.verdicts.fausse(cibleHtml)
            : textes.verdicts.valideInutile(cibleHtml);
      const suggestion = texteSuggestion(j, l.ligne);
      if (suggestion) verdict.append(el('br'), html('span', 'suggestion', suggestion));
      morceaux.push(verdict);
    } else {
      // Pas encore de réponse : une case vide à la place de la cible.
      morceaux.push(el('div', 'solution', [ligneAvecVue(l.ligne, el('span', 'vue vide'))]));
    }
    l.reponse.replaceChildren(...morceaux);
    l.voir.textContent = l.etape === 2 ? textes.phase2.masquerReponse : textes.phase2.voirReponse;
    l.voir.setAttribute('aria-expanded', String(l.etape === 2));
  }

  // ----- Colonne de gauche : 6 = 5 + 1, …, Rien de spécial à voir.
  const titre1 = html('h2', 'phase-titre', textes.phase1.titre(cibleHtml));
  const liste = el('ul', 'ecritures');
  const choixDepuisListe = (choix: Choix) => (i: number) => {
    if (!choisir(choix)) return false;
    d.devoiler(i);
    return true;
  };
  for (const e of situation.ecritures) {
    const contenu = el('span', 'ecriture', [
      html('span', 'gauche', cibleHtml),
      html('span', 'signe', katex('{}={}')),
      html('span', 'droite', katex(versLatex(e))),
    ]);
    const r = d.element(contenu, choixDepuisListe({ type: 'ecriture', expression: e }));
    liste.append(el('li', '', [r.bouton]));
  }
  if (toutesLesEcritures(situation.cible, faits).length > situation.ecritures.length) {
    liste.append(el('li', 'suite', [textes.phase1.suite]));
  }
  const rien = d.element(el('span', 'rien', [textes.phase2.rienDeSpecial]), choixDepuisListe({ type: 'rien' }));
  const choixRien = el('p', 'choix-rien', [rien.bouton]);
  const phase1 = el('section', 'phase phase1', [titre1, liste, choixRien]);

  // ----- Colonne de droite : masquée au départ.
  const operation = situation.lignes[0]?.operation ?? '+';
  const titre2 = html('h2', 'phase-titre', textes.phase2.titre[operation](cibleHtml));
  const listeLignes = el('ol', 'lignes');
  const contenu2 = el('div', 'phase-contenu', [titre2, listeLignes]);
  const afficherSuite = el('button', 'afficher-suite', [textes.phase2.afficher]);
  afficherSuite.type = 'button';
  const phase2 = el('section', 'phase phase2', [afficherSuite, contenu2]);
  const basculerPhase2 = () => {
    if (d.estDevoile(groupePhase2)) d.masquerAPartirDe(groupePhase2);
    else d.basculer(groupePhase2);
  };
  const boutonSuite = bouton(textes.phase2.afficher, basculerPhase2);
  afficherSuite.addEventListener('click', basculerPhase2);
  groupePhase2 = d.zone((visible) => {
    contenu2.hidden = !visible;
    afficherSuite.hidden = visible;
    boutonSuite.textContent = visible ? textes.phase2.masquer : textes.phase2.afficher;
    boutonSuite.setAttribute('aria-expanded', String(visible));
    if (!visible) activer(null);
  });

  for (const ligne of situation.lignes) {
    const enonce = el('button', 'enonce');
    enonce.type = 'button';
    enonce.innerHTML = katex(versLatex(enonceLigne(situation.cible, ligne)));
    enonce.title = textes.phase2.choisirLigne;
    enonce.setAttribute('aria-pressed', 'false');
    const fleche = el('span', 'fleche', ['→']);
    fleche.setAttribute('aria-hidden', 'true');
    const reponse = el('div', 'reponse');
    reponse.setAttribute('aria-live', 'polite');
    const voir = bouton(textes.phase2.voirReponse, () => {}, undefined, 'voir-reponse');
    const li = el('li', 'ligne', [enonce, fleche, reponse, voir]);
    listeLignes.append(li);

    const etat: EtatLigne = {
      ligne,
      solutions: solutionsDeLigne(situation.cible, ligne, faits),
      choix: null,
      jugement: null,
      etape: 0,
      groupes: [0, 0],
      li,
      enonce,
      reponse,
      voir,
    };
    let pret = false;
    // Deux temps au fil des → : ce qu'on voit, puis le calcul.
    const g1 = d.zone((v) => {
      etat.etape = v ? (etat.etape === 2 ? 2 : 1) : 0;
      if (pret) rendreLigne(etat);
    });
    const g2 = d.zone((v) => {
      if (v) etat.etape = 2;
      else if (etat.etape === 2) etat.etape = d.estDevoile(g1) ? 1 : 0;
      if (pret) rendreLigne(etat);
    });
    etat.groupes = [g1, g2];
    enonce.addEventListener('click', () => activer(active === etat ? null : etat));
    voir.addEventListener('click', () => {
      if (etat.etape === 2) {
        d.masquer(g2);
        d.masquer(g1);
      } else {
        d.devoiler(g1);
        d.devoiler(g2);
      }
    });
    lignes.push(etat);
    pret = true;
    rendreLigne(etat);
  }

  const projection = el('main', 'projection', [phase1, phase2]);
  projection.id = 'contenu';
  let echelle = lireEchelle();
  const appliquerEchelle = (e: number) => {
    echelle = enregistrerEchelle(e);
    projection.style.setProperty('--echelle', String(echelle));
  };
  appliquerEchelle(echelle);

  // ----- Barre d'outils.
  let theme = lireTheme();
  const boutonTheme = bouton(textes.theme[theme], () => {
    theme = themeSuivant(theme);
    appliquerTheme(theme);
    boutonTheme.textContent = textes.theme[theme];
  });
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
    boutonSuite,
    bouton(textes.projeter.toutDevoiler, () => d.tout(true)),
    bouton(textes.projeter.toutMasquer, () => {
      d.tout(false);
      for (const l of lignes) {
        l.choix = null;
        l.jugement = null;
        rendreLigne(l);
      }
    }),
    bouton(textes.projeter.plusPetit, () => appliquerEchelle(echelle - PAS_ECHELLE), textes.projeter.plusPetitAide),
    bouton(textes.projeter.plusGrand, () => appliquerEchelle(echelle + PAS_ECHELLE), textes.projeter.plusGrandAide),
    ...(document.fullscreenEnabled ? [boutonPleinEcran] : []),
    boutonTheme,
  ]);
  outils.setAttribute('role', 'toolbar');
  outils.setAttribute('aria-label', 'Outils de projection');

  const entete = el('header', 'barre', [el('p', 'marque', [textes.titre]), outils]);
  const aide = el('p', 'aide', [textes.projeter.aide]);
  racine.replaceChildren(entete, projection, aide);

  // ----- Clavier : → / Espace dévoilent, ← masque, + / − règlent la taille, Échap désélectionne.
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
      case 'Escape':
        activer(null);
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
