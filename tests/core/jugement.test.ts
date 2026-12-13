import { describe, expect, it } from 'vitest';
import { feuille, nombre, somme, difference, type Expression, type Nombre } from '../../src/core/expression';
import { jugerEcriture, jugerLigne, jugerRienDeSpecial } from '../../src/core/jugement';
import type { Solution } from '../../src/core/modele';
import { rationnel } from '../../src/core/rationnel';

const six: Nombre = nombre(rationnel(6));
const sol = (decomposition: Expression | null, fait = 'dizaine-ajout'): Solution => ({
  decomposition,
  fait,
  chaine: [],
});

// 7 + 6 : passer la dizaine (3 + 3) et presque double (7 − 1).
const solutions7: Solution[] = [sol(somme(3, 3)), sol(difference(7, 1), 'presque-doubles')];
// 34 + 6 : piège.
const solutions34: Solution[] = [sol(null)];

const verdict = (j: ReturnType<typeof jugerLigne>): string =>
  j.type === 'verdict' ? j.verdict : `erreur:${j.erreur.code}`;

describe('jugerLigne', () => {
  it('judicieuse (à la normalisation près)', () => {
    expect(verdict(jugerLigne('3 + 3', six, solutions7))).toBe('judicieuse');
    expect(verdict(jugerLigne('7 - 1', six, solutions7))).toBe('judicieuse');
    const j = jugerLigne('7−1', six, solutions7);
    expect(j.type === 'verdict' && j.solutions.map((s) => s.fait)).toEqual(['presque-doubles']);
  });

  it('valide mais inutile', () => {
    expect(verdict(jugerLigne('5 + 1', six, solutions7))).toBe('valide-inutile');
    expect(verdict(jugerLigne('2 + 2 + 2', six, solutions7))).toBe('valide-inutile');
    const j = jugerLigne('4 + 2', six, solutions7);
    expect(j.type === 'verdict' && j.solutions).toHaveLength(2);
  });

  it('fausse', () => {
    expect(verdict(jugerLigne('3 + 4', six, solutions7))).toBe('fausse');
  });

  it('erreur de saisie : pas de verdict', () => {
    expect(verdict(jugerLigne('3 +', six, solutions7))).toBe('erreur:nombre-attendu');
  });

  it('sur une ligne piège, toute écriture juste est valide-inutile', () => {
    expect(verdict(jugerLigne('3 + 3', six, solutions34))).toBe('valide-inutile');
  });

  it('cible durée : minutes implicites', () => {
    const cible = nombre(rationnel(45), 'minute');
    const s = [sol(somme(feuille(nombre(rationnel(15), 'minute')), feuille(nombre(rationnel(30), 'minute'))), 'durees')];
    expect(verdict(jugerLigne('15 + 30', cible, s))).toBe('judicieuse');
    expect(verdict(jugerLigne('15 min + 30 min', cible, s))).toBe('judicieuse');
  });
});

describe('jugerRienDeSpecial', () => {
  it('ligne piège ⇒ judicieuse', () => {
    expect(verdict(jugerRienDeSpecial(solutions34))).toBe('judicieuse');
  });
  it('ligne non piège ⇒ valide-inutile avec les solutions attendues', () => {
    const j = jugerRienDeSpecial(solutions7);
    expect(verdict(j)).toBe('valide-inutile');
    expect(j.type === 'verdict' && j.solutions).toHaveLength(2);
  });
});

describe('jugerEcriture (phase 1)', () => {
  const attendues = [somme(5, 1), somme(4, 2), somme(3, 3)];

  it('attendue, à l’ordre près', () => {
    expect(jugerEcriture('2 + 4', six, attendues, [])).toMatchObject({ type: 'attendue', index: 1 });
  });
  it('doublon', () => {
    expect(jugerEcriture('2 + 4', six, attendues, [somme(4, 2)]).type).toBe('doublon');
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
