// Mode Projeter : les deux parties de la phrase, les écritures de la cible (à gauche), puis les
// calculs un par un (à droite), le suivant dès que le précédent est terminé. On glisse (ou on touche) une écriture pour la mettre dans la case
// du calcul en cours : si elle aide, le calcul se déroule jusqu'au bout, sinon un message s'affiche.

import { feuille, type Expression } from '../core/expression';
import { chaineLatex, versLatex } from '../core/latex';
import { enonceLigne, faitsActifs, solutionsDeLigne } from '../core/generateur';
import { jugerChoix, type JugementVerdict } from '../core/jugement';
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

type Actions = { relancer(): void; exemple(): void; reglages(): void };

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

// --- Rendu d'une ligne -----------------------------------------------------------------------

/** Ce qui suit la cible dans l'énoncé : 6 + 9 -> « + 9 ». */
function apresCible(ligne: Ligne): string {
  const a = versLatex(feuille(ligne.partenaire));
  switch (ligne.operation) {
    case '+':
      return `{}+ ${a}`;
    default:
      return '';
  }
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

/** État d'un calcul affiché. */
type EtatLigne = {
  ligne: Ligne;
  solutions: Solution[];
  /** Dernier essai (l'écriture mise dans la case) et son verdict. */
  essai: { expression: Expression; jugement: JugementVerdict } | null;
  /** Terminé : réussi par l'élève, ou réponse montrée. */
  fini: 'reussi' | 'montre' | null;
  li: HTMLLIElement;
};

// --- Vue complète ----------------------------------------------------------------------------

/** Affiche la situation dans `racine`. Renvoie une fonction de nettoyage. */
export function afficherProjeter(racine: HTMLElement, situation: Situation, actions: Actions): () => void {
  const faits = faitsActifs(situation.params);
  const avecLibelle = faits.length > 1;
  const cibleHtml = katex(versLatex(feuille(situation.cible)));
  const lignes: EtatLigne[] = [];
  let ecrituresVisibles = false;
  let fantome: HTMLElement | null = null;

  /** Le calcul en cours : le dernier affiché, s'il n'est pas terminé. */
  const enCours = (): EtatLigne | null => {
    const l = lignes.at(-1);
    return l && !l.fini ? l : null;
  };
  const exerciceFini = () => lignes.length === situation.lignes.length && lignes.every((l) => l.fini);

  // ----- Colonne de gauche : « Ce que l'on peut voir dans 6 », puis 6 = 5 + 1, …
  const titre1 = html('h2', 'phase-titre', textes.phase1.titre(cibleHtml));
  const liste = el('ul', 'ecritures');
  liste.hidden = true;
  liste.setAttribute('aria-label', textes.projeter.aideEcriture);
  const boutonEcritures = bouton(textes.projeter.afficherEcritures, () => montrerEcritures(), undefined, 'action');
  const phase1 = el('section', 'phase phase1', [titre1, boutonEcritures, liste]);

  // ----- Colonne de droite : « … si on lui ajoute », puis les calculs un par un.
  const operation = situation.lignes[0]?.operation ?? '+';
  const titre2 = html('h2', 'phase-titre', textes.phase2.titre[operation](cibleHtml));
  const listeLignes = el('ol', 'lignes');
  const fin = el('div', 'fin');
  fin.setAttribute('aria-live', 'polite');
  const phase2 = el('section', 'phase phase2', [titre2, listeLignes, fin]);

  const projection = el('main', 'projection', [phase1, phase2]);
  projection.id = 'contenu';

  for (const e of situation.ecritures) {
    const b = el('button', 'ecriture', [
      html('span', 'gauche', cibleHtml),
      html('span', 'signe', katex('{}={}')),
      html('span', 'droite', katex(versLatex(e))),
    ]);
    b.type = 'button';
    b.title = textes.projeter.aideEcriture;
    brancherGlisser(b, e);
    liste.append(el('li', '', [b]));
  }

  function montrerEcritures(): void {
    ecrituresVisibles = true;
    liste.hidden = false;
    boutonEcritures.hidden = true;
    afficherCalcul();
  }

  /** Affiche le calcul suivant (le premier dès que les écritures sont là, puis après chaque réussite). */
  function afficherCalcul(): void {
    if (!ecrituresVisibles || enCours()) return;
    const ligne = situation.lignes[lignes.length];
    if (!ligne) {
      if (lignes.length === 0) fin.replaceChildren(el('p', 'message', [textes.projeter.aucunCalcul]));
      else majFin();
      return;
    }
    const li = el('li', 'ligne');
    const etat: EtatLigne = {
      ligne,
      solutions: solutionsDeLigne(situation.cible, ligne, faits),
      essai: null,
      fini: null,
      li,
    };
    lignes.push(etat);
    listeLignes.append(li);
    rendreLigne(etat);
    majFin();
  }

  /** Met une écriture dans la case du calcul en cours. */
  function poser(expression: Expression): void {
    const l = enCours();
    if (!l) return;
    const jugement = jugerChoix({ type: 'ecriture', expression }, situation.cible, l.solutions);
    l.essai = { expression, jugement };
    if (jugement.verdict === 'judicieuse') l.fini = 'reussi';
    rendreLigne(l);
    afficherCalcul();
  }

  function montrerReponse(l: EtatLigne): void {
    l.fini = 'montre';
    rendreLigne(l);
    afficherCalcul();
  }

  function rendreLigne(l: EtatLigne): void {
    const enonce = () =>
      html('span', 'enonce', katex(`${versLatex(enonceLigne(situation.cible, l.ligne))} =`));
    const apres = apresCible(l.ligne);
    /** « [5 + 1] + 9 » : ce qu'on voit, à la place de la cible. */
    const avecVue = (vue: HTMLElement) => {
      const e = el('span', 'avec-vue', [vue]);
      if (apres) e.append(html('span', '', katex(apres)));
      return e;
    };
    const vueDe = (expr: Expression) => html('span', 'vue', katex(versLatex(expr)));
    const morceaux: HTMLElement[] = [];

    if (l.fini) {
      // Réussi : le calcul de l'élève jusqu'au bout. Montré : toutes les solutions.
      const sols = l.fini === 'reussi' && l.essai ? l.essai.jugement.solutions.slice(0, 1) : l.solutions;
      for (const s of sols) {
        if (!s.decomposition) continue;
        const calcul = el('div', 'calcul', [
          enonce(),
          avecVue(vueDe(s.decomposition)),
          html('span', 'chaine', suiteChaine(s)),
        ]);
        if (avecLibelle) calcul.append(el('span', 'libelle', [trouverFait(s.fait)?.libelle ?? s.fait]));
        morceaux.push(calcul);
      }
      if (l.fini === 'reussi') {
        morceaux.push(el('p', 'verdict verdict-judicieuse', [textes.verdicts.judicieuse]));
      }
    } else {
      // En cours : une case à remplir (avec le dernier essai s'il n'a pas aidé).
      const case_ = l.essai ? vueDe(l.essai.expression) : el('span', 'vue vide');
      case_.classList.add('case');
      if (l.essai) case_.classList.add('essai-rate');
      case_.setAttribute('aria-label', textes.projeter.case);
      morceaux.push(el('div', 'calcul', [enonce(), avecVue(case_)]));
      if (l.essai) {
        const j = l.essai.jugement;
        const verdict = el('p', `verdict verdict-${j.verdict}`);
        verdict.innerHTML =
          j.verdict === 'fausse' ? textes.verdicts.fausse(cibleHtml) : textes.verdicts.valideInutile(cibleHtml);
        const suggestion = texteSuggestion(j, l.ligne);
        if (suggestion) verdict.append(el('br'), html('span', 'suggestion', suggestion));
        morceaux.push(verdict);
      }
    }

    const corps = el('div', 'corps', morceaux);
    corps.setAttribute('aria-live', 'polite');
    l.li.replaceChildren(corps);
    if (!l.fini) {
      l.li.append(bouton(textes.projeter.voirReponse, () => montrerReponse(l), undefined, 'voir-reponse'));
    }
    l.li.classList.toggle('en-cours', !l.fini);
  }

  function majFin(): void {
    if (lignes.length > 0 && exerciceFini()) {
      fin.replaceChildren(
        el('p', 'bravo', [textes.projeter.termine]),
        bouton(textes.projeter.nouvelExercice, actions.relancer, undefined, 'action'),
      );
    } else {
      fin.replaceChildren();
    }
  }

  // ----- Glisser une écriture (souris, doigt, stylet) ; un simple clic la pose aussi.
  // Un seul glisser à la fois, suivi au niveau de la fenêtre : la fin du geste n'est jamais perdue.
  type Glisser = { bouton: HTMLButtonElement; expression: Expression; id: number; x: number; y: number; actif: boolean };
  let glisser: Glisser | null = null;
  /** Vrai juste après un glisser : le clic qui suit est ignoré. */
  let clicAIgnorer = false;

  /** La ligne en cours, si le point (x, y) est dessus. */
  const sousLePoint = (x: number, y: number) => {
    const l = enCours();
    const sous = document.elementFromPoint(x, y);
    return l && sous && l.li.contains(sous) ? l : null;
  };

  function arreterGlisser(): void {
    fantome?.remove();
    fantome = null;
    glisser?.bouton.classList.remove('saisie');
    for (const l of lignes) l.li.classList.remove('survol');
    glisser = null;
  }

  const bouger = (ev: PointerEvent) => {
    const g = glisser;
    if (!g || ev.pointerId !== g.id) return;
    if (!g.actif && Math.hypot(ev.clientX - g.x, ev.clientY - g.y) > 6) {
      g.actif = true;
      fantome?.remove();
      fantome = html('div', 'fantome', katex(versLatex(g.expression)));
      fantome.setAttribute('aria-hidden', 'true');
      projection.append(fantome);
      g.bouton.classList.add('saisie');
    }
    if (g.actif && fantome) {
      ev.preventDefault();
      fantome.style.translate = `${ev.clientX}px ${ev.clientY}px`;
      enCours()?.li.classList.toggle('survol', sousLePoint(ev.clientX, ev.clientY) !== null);
    }
  };
  /** Le clic que le navigateur envoie à la fin d'un geste est ignoré. */
  const ignorerClicDuGeste = () => {
    clicAIgnorer = true;
    setTimeout(() => (clicAIgnorer = false), 0);
  };
  /** Glisser annulé (Échap) : le geste n'est pas fini, on ignore le clic qui le terminera. */
  let annule = false;
  const lacher = (ev: PointerEvent) => {
    if (annule) {
      annule = false;
      ignorerClicDuGeste();
    }
    const g = glisser;
    if (!g || ev.pointerId !== g.id) return;
    arreterGlisser();
    if (!g.actif) return;
    ignorerClicDuGeste();
    if (sousLePoint(ev.clientX, ev.clientY)) poser(g.expression);
  };
  const annulerGlisser = () => {
    if (glisser?.actif) annule = true;
    if (glisser) arreterGlisser();
  };
  window.addEventListener('pointermove', bouger);
  window.addEventListener('pointerup', lacher);
  window.addEventListener('pointercancel', annulerGlisser);
  window.addEventListener('blur', annulerGlisser);

  function brancherGlisser(b: HTMLButtonElement, e: Expression): void {
    // Pas de glisser natif du navigateur (texte, image) : il avalerait la fin du geste.
    b.draggable = false;
    b.addEventListener('dragstart', (ev) => ev.preventDefault());
    b.addEventListener('pointerdown', (ev) => {
      if (!ev.isPrimary || ev.button !== 0) return;
      arreterGlisser();
      annule = false;
      glisser = { bouton: b, expression: e, id: ev.pointerId, x: ev.clientX, y: ev.clientY, actif: false };
    });
    b.addEventListener('click', () => {
      if (clicAIgnorer) return;
      poser(e);
    });
  }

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

  const recommencer = () => {
    lignes.length = 0;
    listeLignes.replaceChildren();
    ecrituresVisibles = false;
    liste.hidden = true;
    boutonEcritures.hidden = false;
    majFin();
  };

  const outils = el('div', 'outils', [
    bouton(textes.reglages.ouvrir, actions.reglages),
    bouton(textes.projeter.relancer, actions.relancer),
    bouton(textes.projeter.recommencer, recommencer),
    bouton(textes.projeter.exemple, actions.exemple),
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

  // ----- Clavier : → affiche les écritures, + / − règlent la taille.
  const estSaisie = (t: EventTarget | null) =>
    t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement;
  const touche = (ev: KeyboardEvent) => {
    if (ev.altKey || ev.ctrlKey || ev.metaKey || estSaisie(ev.target)) return;
    switch (ev.key) {
      case 'Escape':
        annulerGlisser();
        break;
      case 'ArrowRight':
        ev.preventDefault();
        if (!ecrituresVisibles) montrerEcritures();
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
  document.addEventListener('keydown', touche);

  return () => {
    document.removeEventListener('keydown', touche);
    document.removeEventListener('fullscreenchange', majPleinEcran);
    window.removeEventListener('pointermove', bouger);
    window.removeEventListener('pointerup', lacher);
    window.removeEventListener('pointercancel', annulerGlisser);
    window.removeEventListener('blur', annulerGlisser);
    arreterGlisser();
  };
}
