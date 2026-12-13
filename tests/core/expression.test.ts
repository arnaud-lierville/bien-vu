import { describe, expect, it } from 'vitest';
import {
  difference,
  egales,
  evaluer,
  feuille,
  nombre,
  produit,
  quotient,
  signature,
  somme,
} from '../../src/core/expression';
import { rationnel } from '../../src/core/rationnel';

describe('expression', () => {
  it('évalue', () => {
    expect(evaluer(somme(7, 3, 3))).toEqual(rationnel(13));
    expect(evaluer(difference(20, 1))).toEqual(rationnel(19));
    expect(evaluer(produit(25, 4, 3))).toEqual(rationnel(300));
    expect(evaluer(quotient(156, 12))).toEqual(rationnel(13));
    expect(evaluer(somme(feuille(rationnel(1, 2)), feuille(rationnel(1, 4))))).toEqual(rationnel(3, 4));
    expect(() => evaluer(quotient(1, 0))).toThrow();
  });

  it('normalise : ordre des termes et des facteurs', () => {
    expect(egales(somme(2, 4), somme(4, 2))).toBe(true);
    expect(egales(produit(4, 3), produit(3, 4))).toBe(true);
    expect(egales(somme(somme(1, 2), 3), somme(3, 1, 2))).toBe(true);
    expect(egales(produit(produit(25, 4), 3), produit(3, 25, 4))).toBe(true);
  });

  it('différences et quotients gardent leur ordre', () => {
    expect(egales(difference(7, 1), difference(1, 7))).toBe(false);
    expect(egales(quotient(12, 4), quotient(4, 12))).toBe(false);
    expect(egales(difference(somme(2, 5), 1), difference(somme(5, 2), 1))).toBe(true);
  });

  it('ne confond pas des écritures différentes de même valeur', () => {
    expect(egales(somme(3, 3), somme(5, 1))).toBe(false);
    expect(egales(somme(2, 2, 2), somme(4, 2))).toBe(false);
    expect(egales(somme(3, 3), produit(2, 3))).toBe(false);
  });

  it('compare les nombres par leur valeur (½ = 0,5 = 50 %)', () => {
    const demi = feuille(nombre(rationnel(1, 2), 'aucune', 'fraction'));
    const zeroCinq = feuille(nombre(rationnel(5, 10), 'aucune', 'decimal'));
    const cinquantePourcent = feuille(nombre(rationnel(1, 2), 'pourcent'));
    expect(egales(demi, zeroCinq)).toBe(true);
    expect(egales(demi, cinquantePourcent)).toBe(true);
  });

  it('signature stable', () => {
    expect(signature(somme(4, 2))).toBe(signature(somme(2, 4)));
  });
});

describe('égalité ordonnée', () => {
  it('l’ordre compte, pas les parenthèses d’une somme', async () => {
    const { egalesOrdonnees } = await import('../../src/core/expression');
    expect(egalesOrdonnees(somme(5, 1), somme(1, 5))).toBe(false);
    expect(egalesOrdonnees(somme(5, 1), somme(5, 1))).toBe(true);
    expect(egalesOrdonnees(somme(somme(5, 1), 9), somme(5, 1, 9))).toBe(true);
    expect(egalesOrdonnees(produit(4, 3), produit(3, 4))).toBe(false);
  });
});
