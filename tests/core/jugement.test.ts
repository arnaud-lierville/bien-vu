import { describe, expect, it } from 'vitest';
import { feuille, nombre, somme, difference, type Expression, type Nombre } from '../../src/core/expression';
import {
  jugerChoix,
  jugerEcriture,
  jugerLigne,
  jugerRienDeSpecial,
  type JugementLigne,
} from '../../src/core/jugement';
import type { Solution } from '../../src/core/modele';
import { rationnel } from '../../src/core/rationnel';

const six: Nombre = nombre(rationnel(6));
const sol = (decomposition: Expression | null, fait = 'dizaine-ajout'): Solution => ({
  decomposition,
  fait,
  chaine: [],
});

// 6 + 9 : passer la dizaine (5 + 1, le 1 collé au 9).
const solutions9: Solution[] = [sol(somme(5, 1))];
// 6 + 7 : passer la dizaine (3 + 3) et presque double (7 − 1).
const solutions7: Solution[] = [sol(somme(3, 3)), sol(difference(7, 1), 'presque-doubles')];
// 6 + 34 : piège.
const solutions34: Solution[] = [sol(null)];

const verdict = (j: JugementLigne): string =>
  j.type === 'verdict' ? j.verdict : `erreur:${j.erreur.code}`;
const suggestion = (j: JugementLigne) => (j.type === 'verdict' ? j.suggestion : undefined);

describe('jugerLigne — l’ordre compte', () => {
  it('6 + 9 : 5 + 1 est judicieux, 1 + 5 ne l’est pas (suggestion : l’autre ordre)', () => {
    expect(verdict(jugerLigne('5 + 1', six, solutions9))).toBe('judicieuse');
    const j = jugerLigne('1 + 5', six, solutions9);
    expect(verdict(j)).toBe('valide-inutile');
    expect(suggestion(j)).toEqual({ type: 'ordre' });
  });

  it('autre écriture juste : indice du fait', () => {
    const j = jugerLigne('4 + 2', six, solutions9);
    expect(verdict(j)).toBe('valide-inutile');
    expect(suggestion(j)).toEqual({ type: 'indice', fait: 'dizaine-ajout' });
    expect(verdict(jugerLigne('2 + 2 + 2', six, solutions9))).toBe('valide-inutile');
  });

  it('solutions multiples : chacune est reconnue', () => {
    expect(verdict(jugerLigne('3 + 3', six, solutions7))).toBe('judicieuse');
    const j = jugerLigne('7−1', six, solutions7);
    expect(j.type === 'verdict' && j.solutions.map((s) => s.fait)).toEqual(['presque-doubles']);
  });

  it('fausse, erreur de saisie', () => {
    expect(verdict(jugerLigne('3 + 4', six, solutions9))).toBe('fausse');
    expect(verdict(jugerLigne('3 +', six, solutions9))).toBe('erreur:nombre-attendu');
  });

  it('ligne piège : une écriture juste n’aide pas (suggestion piège)', () => {
    const j = jugerLigne('3 + 3', six, solutions34);
    expect(verdict(j)).toBe('valide-inutile');
    expect(suggestion(j)).toEqual({ type: 'piege' });
  });

  it('cible durée : minutes implicites', () => {
    const cible = nombre(rationnel(45), 'minute');
    const m = (x: number) => feuille(nombre(rationnel(x), 'minute'));
    const s = [sol(somme(m(15), m(30)), 'durees')];
    expect(verdict(jugerLigne('15 + 30', cible, s))).toBe('judicieuse');
    expect(verdict(jugerLigne('15 min + 30 min', cible, s))).toBe('judicieuse');
  });
});

describe('jugerChoix / Rien de spécial à voir', () => {
  it('choix d’une écriture de la liste', () => {
    expect(jugerChoix({ type: 'ecriture', expression: somme(5, 1) }, six, solutions9).verdict).toBe(
      'judicieuse',
    );
  });
  it('ligne piège ⇒ judicieuse', () => {
    expect(verdict(jugerRienDeSpecial(solutions34, six))).toBe('judicieuse');
  });
  it('ligne non piège ⇒ valide-inutile, avec les solutions attendues et un indice', () => {
    const j = jugerRienDeSpecial(solutions7, six);
    expect(verdict(j)).toBe('valide-inutile');
    expect(j.solutions).toHaveLength(2);
    expect(j.suggestion).toEqual({ type: 'indice', fait: 'dizaine-ajout' });
  });
});

describe('jugerEcriture (phase 1) — l’ordre compte', () => {
  const attendues = [somme(5, 1), somme(1, 5), somme(4, 2), somme(2, 4), somme(3, 3)];

  it('attendue, dans le même ordre', () => {
    expect(jugerEcriture('2 + 4', six, attendues, [])).toMatchObject({ type: 'attendue', index: 3 });
    expect(jugerEcriture('4 + 2', six, attendues, [])).toMatchObject({ type: 'attendue', index: 2 });
  });
  it('doublon seulement dans le même ordre', () => {
    expect(jugerEcriture('2 + 4', six, attendues, [somme(2, 4)]).type).toBe('doublon');
    expect(jugerEcriture('2 + 4', six, attendues, [somme(4, 2)]).type).toBe('attendue');
  });
  it('autre écriture', () => {
    expect(jugerEcriture('2 + 2 + 2', six, attendues, []).type).toBe('autre-ecriture');
    expect(jugerEcriture('2 × 3', six, attendues, []).type).toBe('autre-ecriture');
  });
  it('fausse, pas un calcul, erreur', () => {
    expect(jugerEcriture('2 + 5', six, attendues, []).type).toBe('fausse');
    expect(jugerEcriture('6', six, attendues, []).type).toBe('pas-un-calcul');
    expect(jugerEcriture('2 +', six, attendues, []).type).toBe('erreur-saisie');
  });
});
