// Saisie élève (texte) -> Expression, ou erreur lisible (code + détail ; le message affiché
// est dans ui/textes.ts).
//
// Accepte : entiers, décimaux (virgule ou point), espaces de milliers (« 1 572 »),
// + - − * × x · / : ÷, parenthèses, fractions a/b, pourcentages « 15 % »,
// durées « 1 h 20 », « 1 h 20 min », « 20 min », et « 20 » (minutes implicites si option duree).

import {
  contientDivisionParZero,
  difference,
  nombre,
  produit,
  quotient,
  somme,
  type Expression,
  type Nombre,
} from './expression';
import { ajouter, depuisDecimal, multiplier, rationnel, type Rationnel } from './rationnel';

export type CodeErreurSaisie =
  | 'vide'
  | 'caractere-inconnu'
  | 'nombre-mal-ecrit'
  | 'nombre-attendu'
  | 'signe-attendu'
  | 'parenthese-non-fermee'
  | 'parenthese-en-trop'
  | 'division-par-zero'
  | 'trop-grand';

/** `detail` : le caractère ou le signe en cause (absent si l'erreur est au début). */
export type ErreurSaisie = { code: CodeErreurSaisie; detail?: string };

export type ResultatAnalyse =
  | { ok: true; expression: Expression }
  | { ok: false; erreur: ErreurSaisie };

export type OptionsAnalyse = {
  /** La cible est une durée : un nombre sans unité compte en minutes. */
  duree?: boolean;
};

// --- Lexique ---------------------------------------------------------------------------------

type Signe = '+' | '-' | '×' | '/' | '÷';
type Jeton =
  | { type: 'nombre'; valeur: Rationnel; entier: boolean; texte: string }
  | { type: 'signe'; signe: Signe; texte: string }
  | { type: '(' | ')' | '%' | 'h' | 'min'; texte: string };

class Erreur extends Error {
  constructor(readonly erreur: ErreurSaisie) {
    super(erreur.code);
  }
}

const echouer = (code: CodeErreurSaisie, detail?: string): never => {
  throw new Erreur(detail === undefined ? { code } : { code, detail });
};

const SIGNES: Record<string, Signe> = {
  '+': '+',
  '-': '-',
  '−': '-',
  '–': '-',
  '*': '×',
  '×': '×',
  x: '×',
  X: '×',
  '·': '×',
  '⋅': '×',
  '/': '/',
  ':': '÷',
  '÷': '÷',
};

const estChiffre = (c: string | undefined): boolean => c !== undefined && c >= '0' && c <= '9';
const estEspace = (c: string | undefined): boolean => c !== undefined && /\s/.test(c);

function decouper(texte: string): Jeton[] {
  const jetons: Jeton[] = [];
  let i = 0;
  while (i < texte.length) {
    const c = texte[i] as string;
    if (estEspace(c)) {
      i++;
    } else if (estChiffre(c)) {
      const debut = i;
      let chiffres = '';
      while (estChiffre(texte[i])) chiffres += texte[i++];
      // Espaces de milliers : « 1 572 » (groupes d'exactement trois chiffres).
      for (;;) {
        let j = i;
        while (estEspace(texte[j])) j++;
        if (j === i) break;
        let k = j;
        while (estChiffre(texte[k])) k++;
        if (k - j !== 3) break;
        chiffres += texte.slice(j, k);
        i = k;
      }
      let decimales = '';
      if (texte[i] === ',' || texte[i] === '.') {
        i++;
        if (!estChiffre(texte[i])) echouer('nombre-mal-ecrit', texte.slice(debut, i));
        while (estChiffre(texte[i])) decimales += texte[i++];
        if (texte[i] === ',' || texte[i] === '.') echouer('nombre-mal-ecrit', texte.slice(debut, i + 1));
      }
      const valeur = depuisDecimal(decimales ? `${chiffres},${decimales}` : chiffres);
      if (valeur === null) echouer('trop-grand');
      jetons.push({
        type: 'nombre',
        valeur: valeur as Rationnel,
        entier: decimales === '',
        texte: texte.slice(debut, i).trim(),
      });
    } else if (c === ',' || c === '.') {
      echouer('nombre-mal-ecrit', c);
    } else if (c in SIGNES) {
      jetons.push({ type: 'signe', signe: SIGNES[c] as Signe, texte: c });
      i++;
    } else if (c === '(' || c === '[') {
      jetons.push({ type: '(', texte: c });
      i++;
    } else if (c === ')' || c === ']') {
      jetons.push({ type: ')', texte: c });
      i++;
    } else if (c === '%') {
      jetons.push({ type: '%', texte: c });
      i++;
    } else if (/^min/i.test(texte.slice(i))) {
      jetons.push({ type: 'min', texte: texte.slice(i, i + 3) });
      i += 3;
    } else if (/^mn/i.test(texte.slice(i))) {
      jetons.push({ type: 'min', texte: texte.slice(i, i + 2) });
      i += 2;
    } else if (c === 'h' || c === 'H') {
      jetons.push({ type: 'h', texte: c });
      i++;
    } else {
      echouer('caractere-inconnu', c);
    }
  }
  return jetons;
}

// --- Syntaxe ---------------------------------------------------------------------------------
// expression := terme (('+' | '-') terme)*
// terme      := facteur (('×' | '÷' | '/') facteur)*
// facteur    := '(' expression ')' | quantite
// quantite   := entier '/' entier            (fraction)
//             | nombre '%' | nombre 'h' [nombre ['min']] | nombre 'min' | nombre

class Analyseur {
  private i = 0;
  constructor(
    private readonly jetons: Jeton[],
    private readonly options: OptionsAnalyse,
  ) {}

  private courant(): Jeton | undefined {
    return this.jetons[this.i];
  }
  private precedent(): Jeton | undefined {
    return this.jetons[this.i - 1];
  }

  analyser(): Expression {
    if (this.jetons.length === 0) echouer('vide');
    const e = this.expression();
    const reste = this.courant();
    if (reste !== undefined) {
      if (reste.type === ')') echouer('parenthese-en-trop');
      echouer('signe-attendu', this.precedent()?.texte);
    }
    return e;
  }

  private expression(): Expression {
    let e = this.terme();
    let sommeOuverte = false; // e est une somme construite à ce niveau (à prolonger)
    for (;;) {
      const j = this.courant();
      if (j?.type !== 'signe' || (j.signe !== '+' && j.signe !== '-')) return e;
      this.i++;
      const t = this.terme();
      if (j.signe === '+') {
        if (sommeOuverte && e.type === 'somme') e = { type: 'somme', termes: [...e.termes, t] };
        else e = somme(e, t);
        sommeOuverte = true;
      } else {
        e = difference(e, t);
        sommeOuverte = false;
      }
    }
  }

  private terme(): Expression {
    let e = this.facteur();
    let produitOuvert = false;
    for (;;) {
      const j = this.courant();
      if (j?.type !== 'signe' || j.signe === '+' || j.signe === '-') return e;
      this.i++;
      const f = this.facteur();
      if (j.signe === '×') {
        if (produitOuvert && e.type === 'produit') e = { type: 'produit', facteurs: [...e.facteurs, f] };
        else e = produit(e, f);
        produitOuvert = true;
      } else {
        e = quotient(e, f);
        produitOuvert = false;
      }
    }
  }

  private facteur(): Expression {
    const j = this.courant();
    if (j === undefined) return echouer('nombre-attendu', this.precedent()?.texte);
    if (j.type === '(') {
      this.i++;
      if (this.courant()?.type === ')') echouer('nombre-attendu', '(');
      const e = this.expression();
      const fin = this.courant();
      if (fin === undefined) echouer('parenthese-non-fermee');
      if (fin?.type !== ')') echouer('signe-attendu', this.precedent()?.texte);
      this.i++;
      return e;
    }
    if (j.type === 'nombre') return { type: 'nombre', n: this.quantite(j) };
    if (j.type === ')') return echouer('nombre-attendu', this.precedent()?.texte ?? ')');
    // Signe, %, h ou min là où l'on attend un nombre.
    return echouer('nombre-attendu', this.precedent()?.texte);
  }

  private quantite(j: Jeton & { type: 'nombre' }): Nombre {
    this.i++;
    const suivant = this.courant();
    // Fraction : entier '/' entier.
    if (suivant?.type === 'signe' && suivant.signe === '/' && j.entier) {
      const d = this.jetons[this.i + 1];
      if (d?.type === 'nombre' && d.entier && this.jetons[this.i + 2]?.type !== '%') {
        this.i += 2;
        if (d.valeur.num === 0) echouer('division-par-zero');
        return nombre(rationnel(j.valeur.num, d.valeur.num), 'aucune', 'fraction');
      }
    }
    if (suivant?.type === '%') {
      this.i++;
      return nombre(multiplier(j.valeur, rationnel(1, 100)), 'pourcent');
    }
    if (suivant?.type === 'min') {
      this.i++;
      return nombre(j.valeur, 'minute');
    }
    if (suivant?.type === 'h') {
      this.i++;
      let minutes = multiplier(j.valeur, rationnel(60));
      const m = this.courant();
      if (m?.type === 'nombre') {
        this.i++;
        minutes = ajouter(minutes, m.valeur);
        if (this.courant()?.type === 'min') this.i++;
      }
      return nombre(minutes, 'minute');
    }
    const forme = j.entier ? undefined : 'decimal';
    return nombre(j.valeur, this.options.duree ? 'minute' : 'aucune', forme);
  }
}

export function analyser(texte: string, options: OptionsAnalyse = {}): ResultatAnalyse {
  try {
    const expression = new Analyseur(decouper(texte), options).analyser();
    if (contientDivisionParZero(expression)) echouer('division-par-zero');
    return { ok: true, expression };
  } catch (e) {
    if (e instanceof Erreur) return { ok: false, erreur: e.erreur };
    if (e instanceof RangeError) return { ok: false, erreur: { code: 'trop-grand' } };
    throw e;
  }
}
