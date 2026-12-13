import { describe, expect, it } from 'vitest';
import {
  difference,
  feuille,
  nombre,
  produit,
  quotient,
  somme,
} from '../../src/core/expression';
import { chaineLatex, nombreLatex, versLatex } from '../../src/core/latex';
import { depuisDecimal, rationnel, type Rationnel } from '../../src/core/rationnel';

const d = (t: string): Rationnel => depuisDecimal(t) as Rationnel;

describe('latex', () => {
  it('nombres : virgule, milliers, fractions', () => {
    expect(nombreLatex(nombre(d('0,3')))).toBe('0{,}3');
    expect(nombreLatex(nombre(rationnel(1572)))).toBe('1\\,572');
    expect(nombreLatex(nombre(rationnel(999)))).toBe('999');
    expect(nombreLatex(nombre(d('12345,67')))).toBe('12\\,345{,}67');
    expect(nombreLatex(nombre(rationnel(3, 4), 'aucune', 'fraction'))).toBe('\\frac{3}{4}');
    expect(nombreLatex(nombre(rationnel(1, 3)))).toBe('\\frac{1}{3}');
    expect(nombreLatex(nombre(rationnel(3, 4)))).toBe('0{,}75');
  });

  it('pourcentages', () => {
    expect(nombreLatex(nombre(rationnel(15, 100), 'pourcent'))).toBe('15\\,\\%');
    expect(nombreLatex(nombre(rationnel(25, 1000), 'pourcent'))).toBe('2{,}5\\,\\%');
  });

  it('durées', () => {
    expect(nombreLatex(nombre(rationnel(80), 'minute'))).toBe('1\\,\\text{h}\\,20\\,\\text{min}');
    expect(nombreLatex(nombre(rationnel(45), 'minute'))).toBe('45\\,\\text{min}');
    expect(nombreLatex(nombre(rationnel(120), 'minute'))).toBe('2\\,\\text{h}');
    expect(nombreLatex(nombre(rationnel(0), 'minute'))).toBe('0\\,\\text{min}');
  });

  it('opérations et parenthèses', () => {
    expect(versLatex(somme(7, 3, 3))).toBe('7 + 3 + 3');
    expect(versLatex(difference(20, 1))).toBe('20 - 1');
    expect(versLatex(produit(25, 4))).toBe('25 \\times 4');
    expect(versLatex(quotient(156, 12))).toBe('156 \\div 12');
    expect(versLatex(produit(7, somme(10, 2)))).toBe('7 \\times \\left(10 + 2\\right)');
    expect(versLatex(difference(43, somme(3, 3)))).toBe('43 - \\left(3 + 3\\right)');
    expect(versLatex(difference(difference(43, 3), 3))).toBe('43 - 3 - 3');
    expect(versLatex(quotient(somme(120, 36), 12))).toBe('\\left(120 + 36\\right) \\div 12');
    expect(versLatex(quotient(60, produit(2, 3)))).toBe('60 \\div \\left(2 \\times 3\\right)');
    expect(versLatex(somme(produit(7, 10), produit(7, 2)))).toBe('7 \\times 10 + 7 \\times 2');
    expect(versLatex(somme(feuille(d('0,1')), feuille(d('0,2'))))).toBe('0{,}1 + 0{,}2');
  });

  it("chaîne de l'exemple de référence", () => {
    expect(chaineLatex([somme(7, 3, 3), somme(10, 3), feuille(13)])).toBe('7 + 3 + 3 = 10 + 3 = 13');
  });
});

describe('partiesBinaires', () => {
  it('découpe sur le signe principal', async () => {
    const { partiesBinaires } = await import('../../src/core/latex');
    expect(partiesBinaires(somme(5, 1))).toEqual(['5', '+', '1']);
    expect(partiesBinaires(difference(20, 1))).toEqual(['20', '-', '1']);
    expect(partiesBinaires(produit(4, somme(1, 2)))).toEqual(['4', '\\times', '\\left(1 + 2\\right)']);
    expect(partiesBinaires(somme(2, 2, 2))).toBeNull();
    expect(partiesBinaires(feuille(6))).toBeNull();
  });
});
