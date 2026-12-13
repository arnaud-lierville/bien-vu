import { describe, expect, it } from 'vitest';
import {
  ajouter,
  comparer,
  depuisDecimal,
  diviser,
  egal,
  estDecimal,
  modulo,
  multiplier,
  nombreDecimales,
  plafond,
  plancher,
  rationnel,
  soustraire,
  versDecimal,
  type Rationnel,
} from '../../src/core/rationnel';

const d = (t: string): Rationnel => {
  const r = depuisDecimal(t);
  if (r === null) throw new Error(t);
  return r;
};

describe('rationnel', () => {
  it('normalise (irréductible, dénominateur positif, pas de -0)', () => {
    expect(rationnel(6, 4)).toEqual({ num: 3, den: 2 });
    expect(rationnel(3, -6)).toEqual({ num: -1, den: 2 });
    expect(Object.is(rationnel(0, -5).num, -0)).toBe(false);
    expect(rationnel(0, 7)).toEqual({ num: 0, den: 1 });
    expect(() => rationnel(1, 0)).toThrow();
  });

  it('0,1 + 0,2 = 0,3 exactement', () => {
    expect(egal(ajouter(d('0,1'), d('0,2')), d('0,3'))).toBe(true);
    expect(versDecimal(ajouter(d('0,1'), d('0,2')))).toBe('0,3');
  });

  it('opérations', () => {
    expect(soustraire(d('2,3'), d('0,3'))).toEqual(rationnel(2));
    expect(multiplier(rationnel(25), rationnel(4))).toEqual(rationnel(100));
    expect(diviser(rationnel(156), rationnel(12))).toEqual(rationnel(13));
    expect(diviser(rationnel(1), rationnel(3))).toEqual(rationnel(1, 3));
    expect(() => diviser(rationnel(1), rationnel(0))).toThrow();
    expect(ajouter(rationnel(1, 2), rationnel(1, 4))).toEqual(rationnel(3, 4));
  });

  it('comparaison', () => {
    expect(comparer(rationnel(1, 3), d('0,33'))).toBe(1);
    expect(comparer(d('0,5'), rationnel(1, 2))).toBe(0);
    expect(comparer(rationnel(-2), rationnel(1))).toBe(-1);
  });

  it('parties entières et modulo', () => {
    expect(plancher(d('3,75'))).toEqual(rationnel(3));
    expect(plafond(d('3,75'))).toEqual(rationnel(4));
    expect(plafond(rationnel(4))).toEqual(rationnel(4));
    expect(plancher(d('-1,5'))).toEqual(rationnel(-2));
    expect(modulo(rationnel(18), rationnel(10))).toEqual(rationnel(8));
    expect(modulo(rationnel(-3), rationnel(10))).toEqual(rationnel(7));
    expect(modulo(rationnel(135), rationnel(60))).toEqual(rationnel(15));
  });

  it('écriture décimale française', () => {
    expect(versDecimal(rationnel(7))).toBe('7');
    expect(versDecimal(d('0,05'))).toBe('0,05');
    expect(versDecimal(d('-12,25'))).toBe('-12,25');
    expect(versDecimal(rationnel(3, 4))).toBe('0,75');
    expect(versDecimal(rationnel(1, 3))).toBeNull();
    expect(versDecimal(d('2,50'))).toBe('2,5');
    expect(estDecimal(rationnel(1, 8))).toBe(true);
    expect(estDecimal(rationnel(1, 6))).toBe(false);
    expect(nombreDecimales(d('1,25'))).toBe(2);
  });

  it('lecture décimale', () => {
    expect(depuisDecimal('12.5')).toEqual(rationnel(25, 2));
    expect(depuisDecimal('0,3')).toEqual(rationnel(3, 10));
    expect(depuisDecimal('1,')).toBeNull();
    expect(depuisDecimal('abc')).toBeNull();
  });
});
