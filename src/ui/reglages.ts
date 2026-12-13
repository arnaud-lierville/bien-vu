// Réglages de l'enseignant : niveau, faits, cible, nombre de calculs, champ numérique.
// Une fenêtre (<dialog>) ; « Générer » renvoie des Params valides, vérifiés par un tirage d'essai.

import { generer } from '../core/generateur';
import type { ChampNumerique, Niveau, Operation, Params } from '../core/modele';
import { faitsDuNiveau, trouverFait } from '../faits/index';
import { LIGNES_MAX, LIGNES_MIN, NOMBRE_MAX } from './routeur';
import { textes } from './textes';

const NIVEAUX: readonly Niveau[] = ['C2', 'C3', 'C4'];
const OPERATIONS: readonly Operation[] = ['+', '-', '×', '÷', 'de'];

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

let compteur = 0;
const nouvelId = () => `reglage-${++compteur}`;

/** Case à cocher ou bouton radio avec son étiquette. */
function choix(type: 'radio' | 'checkbox', nom: string, valeur: string, libelle: string, coche: boolean) {
  const input = el('input');
  input.type = type;
  input.name = nom;
  input.value = valeur;
  input.checked = coche;
  input.id = nouvelId();
  const label = el('label', 'choix', [input, ` ${libelle}`]);
  label.htmlFor = input.id;
  return { input, label };
}

function champNombre(valeur: number, aide: string): HTMLInputElement {
  const input = el('input', 'nombre');
  input.type = 'number';
  input.inputMode = 'numeric';
  input.min = '1';
  input.step = '1';
  input.value = String(valeur);
  input.setAttribute('aria-label', aide);
  return input;
}

const lireEntier = (input: HTMLInputElement): number | null =>
  /^\d+$/.test(input.value.trim()) ? Number(input.value.trim()) : null;

type Entrees = [HTMLInputElement, HTMLInputElement, HTMLInputElement, HTMLInputElement];

/** Champ saisi (entiers ≥ 1), ou null si une case est vide ou invalide. */
function lireChampSaisi([a, b, c, d]: Entrees): ChampNumerique | null {
  const [cMin, cMax, pMin, pMax] = [lireEntier(a), lireEntier(b), lireEntier(c), lireEntier(d)];
  if (cMin === null || cMax === null || pMin === null || pMax === null) return null;
  if (cMin < 1 || pMin < 1) return null;
  return { cible: { min: cMin, max: cMax }, partenaire: { min: pMin, max: pMax } };
}

/** Ouvre la fenêtre des réglages, préremplie avec `params`. */
export function ouvrirReglages(params: Params, valider: (params: Params) => void): void {
  const t = textes.reglages;
  let niveau = params.niveau;
  let faitsCoches = new Set(params.faits);
  /** Champs saisis, conservés quand on change de niveau ou de faits. */
  const champs = new Map<string, ChampNumerique>(Object.entries(params.champs ?? {}));

  const dialogue = el('dialog', 'reglages');
  dialogue.setAttribute('aria-labelledby', 'reglages-titre');
  const formulaire = el('form');
  formulaire.method = 'dialog';
  formulaire.noValidate = true;
  const titre = el('h2', '', [t.titre]);
  titre.id = 'reglages-titre';

  // ----- Niveau.
  const blocNiveau = el('fieldset', 'groupe', [el('legend', '', [t.niveau])]);
  const ligneNiveau = el('div', 'segments');
  for (const n of NIVEAUX) {
    const { input, label } = choix('radio', 'niveau', n, t.niveaux[n], n === niveau);
    input.addEventListener('change', () => {
      niveau = n;
      majFaits();
    });
    ligneNiveau.append(label);
  }
  blocNiveau.append(ligneNiveau);

  // ----- Faits, regroupés par opération (selon le niveau).
  const blocFaits = el('fieldset', 'groupe', [el('legend', '', [t.faits])]);
  const listeFaits = el('div', 'faits');
  blocFaits.append(listeFaits);

  // ----- Cible.
  const blocCible = el('fieldset', 'groupe', [el('legend', '', [t.cible])]);
  const hasard = choix('radio', 'cible', 'hasard', t.cibleHasard, params.cible === null);
  const imposee = choix('radio', 'cible', 'imposee', t.cibleImposee, params.cible !== null);
  const valeurCible = champNombre(params.cible ?? 6, t.cibleValeur);
  // Toucher ou remplir le nombre suffit à choisir « Imposé ».
  imposee.input.addEventListener('change', () => valeurCible.focus());
  for (const evenement of ['focus', 'input']) {
    valeurCible.addEventListener(evenement, () => (imposee.input.checked = true));
  }
  blocCible.append(el('div', 'segments', [hasard.label, el('span', 'imposee', [imposee.label, valeurCible])]));

  // ----- Nombre de calculs.
  const nbLignes = el('select');
  nbLignes.id = nouvelId();
  for (let n = LIGNES_MIN; n <= LIGNES_MAX; n++) {
    const o = el('option', '', [String(n)]);
    o.value = String(n);
    o.selected = n === params.nbLignes;
    nbLignes.append(o);
  }
  const etiquetteLignes = el('label', '', [t.nbLignes]);
  etiquetteLignes.htmlFor = nbLignes.id;
  const blocLignes = el('div', 'groupe en-ligne', [etiquetteLignes, nbLignes]);

  // ----- Champ numérique (avancé, replié).
  const blocChamp = el('details', 'groupe avance');
  const corpsChamp = el('div', 'champs');
  blocChamp.append(el('summary', '', [t.champ]), corpsChamp);
  if (params.champs && Object.keys(params.champs).length > 0) blocChamp.open = true;

  const message = el('p', 'message');
  message.setAttribute('role', 'alert');

  const annuler = el('button', 'outil', [t.annuler]);
  annuler.type = 'button';
  annuler.addEventListener('click', () => dialogue.close());
  const generer_ = el('button', 'action', [t.generer]);
  generer_.type = 'submit';
  const boutons = el('div', 'boutons', [annuler, generer_]);

  formulaire.append(titre, blocNiveau, blocFaits, blocCible, blocLignes, blocChamp, message, boutons);
  dialogue.append(formulaire);

  /** Champs numériques des faits cochés : ce qui est saisi, sinon le champ par défaut. */
  type Saisie = {
    id: string;
    defaut: ChampNumerique;
    entrees: Entrees;
  };
  const memeChamp = (a: ChampNumerique, b: ChampNumerique) =>
    a.cible.min === b.cible.min &&
    a.cible.max === b.cible.max &&
    a.partenaire.min === b.partenaire.min &&
    a.partenaire.max === b.partenaire.max;
  let saisies: Saisie[] = [];

  /** Garde les champs modifiés (seulement s'ils diffèrent du défaut du niveau affiché). */
  function retenirChamps(): void {
    for (const s of saisies) {
      const champ = lireChampSaisi(s.entrees);
      if (!champ) continue;
      if (memeChamp(champ, s.defaut)) champs.delete(s.id);
      else champs.set(s.id, champ);
    }
  }

  function majChamps(): void {
    retenirChamps();
    saisies = [];
    corpsChamp.replaceChildren();
    for (const id of faitsCoches) {
      const fait = trouverFait(id);
      if (!fait) continue;
      const defaut = fait.champParDefaut[niveau];
      if (!defaut) continue;
      const c = champs.get(id) ?? defaut;
      const entrees: Entrees = [
        champNombre(c.cible.min, t.cibleMin),
        champNombre(c.cible.max, t.cibleMax),
        champNombre(c.partenaire.min, t.partenaireMin),
        champNombre(c.partenaire.max, t.partenaireMax),
      ];
      saisies.push({ id, defaut, entrees });
      const [a, b, cc, d] = entrees;
      const defautBouton = el('button', 'outil petit', [t.parDefaut]);
      defautBouton.type = 'button';
      defautBouton.addEventListener('click', () => {
        champs.delete(id);
        a.value = String(defaut.cible.min);
        b.value = String(defaut.cible.max);
        cc.value = String(defaut.partenaire.min);
        d.value = String(defaut.partenaire.max);
      });
      corpsChamp.append(
        el('div', 'champ', [
          el('p', 'champ-titre', [fait.libelle]),
          el('p', 'intervalle', [t.cibleDe, a, t.a, b]),
          el('p', 'intervalle', [t.partenaireDe, cc, t.a, d]),
          defautBouton,
        ]),
      );
    }
  }

  function majFaits(): void {
    const disponibles = faitsDuNiveau(niveau);
    faitsCoches = new Set([...faitsCoches].filter((id) => disponibles.some((f) => f.id === id)));
    if (faitsCoches.size === 0 && disponibles[0]) faitsCoches.add(disponibles[0].id);
    listeFaits.replaceChildren();
    for (const op of OPERATIONS) {
      const faits = disponibles.filter((f) => f.operations[0] === op);
      if (faits.length === 0) continue;
      const groupe = el('div', 'operation', [el('p', 'operation-titre', [t.operations[op]])]);
      for (const f of faits) {
        const { input, label } = choix('checkbox', 'faits', f.id, f.libelle, faitsCoches.has(f.id));
        input.addEventListener('change', () => {
          if (input.checked) faitsCoches.add(f.id);
          else faitsCoches.delete(f.id);
          majChamps();
        });
        groupe.append(label);
      }
      listeFaits.append(groupe);
    }
    majChamps();
  }
  majFaits();

  /** Réglages saisis, ou un message d'erreur. */
  function lire(): Params | string {
    if (faitsCoches.size === 0) return t.erreurs.aucunFait;
    let cible: number | null = null;
    if (imposee.input.checked) {
      cible = lireEntier(valeurCible);
      if (cible === null || cible < 1) return t.erreurs.cible;
      if (cible > NOMBRE_MAX) return t.erreurs.tropGrand;
    }
    const nouveauxChamps: Record<string, ChampNumerique> = {};
    for (const s of saisies) {
      const champ = lireChampSaisi(s.entrees);
      if (!champ) return t.erreurs.champ;
      if (champ.cible.max > NOMBRE_MAX || champ.partenaire.max > NOMBRE_MAX) return t.erreurs.tropGrand;
      if (champ.cible.min > champ.cible.max || champ.partenaire.min > champ.partenaire.max) {
        return t.erreurs.champOrdre;
      }
      if (!memeChamp(champ, s.defaut)) nouveauxChamps[s.id] = champ;
    }
    const resultat: Params = {
      niveau,
      faits: [...faitsCoches],
      cible,
      nbLignes: Number(nbLignes.value),
      piege: params.piege,
      variante: params.variante,
      ...(Object.keys(nouveauxChamps).length > 0 ? { champs: nouveauxChamps } : {}),
    };
    // Tirage d'essai : il faut au moins un calcul possible.
    try {
      if (generer(resultat, 1).lignes.length === 0) return t.erreurs.aucunCalcul;
    } catch {
      return t.erreurs.aucunCalcul;
    }
    return resultat;
  }

  formulaire.addEventListener('submit', (ev) => {
    const r = lire();
    if (typeof r === 'string') {
      ev.preventDefault();
      message.textContent = r;
      return;
    }
    valider(r);
  });
  dialogue.addEventListener('close', () => dialogue.remove());
  document.body.append(dialogue);
  dialogue.showModal();
}
