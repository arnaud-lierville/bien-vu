import { describe, expect, it } from 'vitest';
import { analyser, type ResultatAnalyse } from '../../src/core/analyseur';
import {
  difference,
  egales,
  evaluer,
  feuille,
  nombre,
  produit,
  quotient,
  somme,
  type Expression,
} from '../../src/core/expression';
import { depuisDecimal, rationnel, type Rationnel } from '../../src/core/rationnel';

const ok = (r: ResultatAnalyse): Expression => {
  if (!r.ok) throw new Error(`Échec : ${JSON.stringify(r.erreur)}`);
  return r.expression;
};
const val = (texte: string, duree = false): Rationnel => evaluer(ok(analyser(texte, { duree })));
const code = (texte: string): string | undefined => {
  const r = analyser(texte);
  return r.ok ? undefined : r.erreur.code;
};
const d = (t: string): Rationnel => depuisDecimal(t) as Rationnel;

describe('analyseur — saisies de la vérification', () => {
  it('4x3', () => {
    expect(ok(analyser('4x3'))).toEqual(produit(4, 3));
  });

  it('0,3+2,3', () => {
    const e = ok(analyser('0,3+2,3'));
    expect(e.type).toBe('somme');
    expect(val('0,3+2,3')).toEqual(d('2,6'));
    expect(val('0.3 + 2.3')).toEqual(d('2,6'));
  });

  it('1/2+1/4 : fractions', () => {
    const e = ok(analyser('1/2+1/4'));
    expect(e).toEqual(
      somme(
        feuille(nombre(rationnel(1, 2), 'aucune', 'fraction')),
        feuille(nombre(rationnel(1, 4), 'aucune', 'fraction')),
      ),
    );
    expect(evaluer(e)).toEqual(rationnel(3, 4));
  });

  it('30-1', () => {
    expect(ok(analyser('30-1'))).toEqual(difference(30, 1));
  });

  it('15 %', () => {
    expect(ok(analyser('15 %'))).toEqual(feuille(nombre(rationnel(15, 100), 'pourcent')));
    expect(val('10 % + 5 %')).toEqual(rationnel(15, 100));
  });

  it('1 h 20', () => {
    expect(ok(analyser('1 h 20'))).toEqual(feuille(nombre(rationnel(80), 'minute')));
  });
});

describe('analyseur — autres saisies', () => {
  it('signes acceptés', () => {
    for (const s of ['4*3', '4×3', '4 x 3', '4X3', '4·3']) expect(val(s)).toEqual(rationnel(12));
    for (const s of ['12:4', '12÷4']) expect(ok(analyser(s))).toEqual(quotient(12, 4));
    for (const s of ['7−1', '7–1', '7 - 1']) expect(ok(analyser(s))).toEqual(difference(7, 1));
  });

  it('sommes et produits à plusieurs termes, priorités', () => {
    expect(ok(analyser('7 + 3 + 3'))).toEqual(somme(7, 3, 3));
    expect(ok(analyser('2 × 3 × 4'))).toEqual(produit(2, 3, 4));
    expect(ok(analyser('7 × 10 + 7 × 2'))).toEqual(somme(produit(7, 10), produit(7, 2)));
    expect(ok(analyser('43 - 3 - 3'))).toEqual(difference(difference(43, 3), 3));
    expect(ok(analyser('10 + 9 - 1'))).toEqual(difference(somme(10, 9), 1));
    expect(ok(analyser('20 - 1 + 5'))).toEqual(somme(difference(20, 1), 5));
  });

  it('parenthèses', () => {
    expect(ok(analyser('7 × (10 + 2)'))).toEqual(produit(7, somme(10, 2)));
    expect(ok(analyser('(120 + 36) : 12'))).toEqual(quotient(somme(120, 36), 12));
    expect(val('[2 + 3] × 2')).toEqual(rationnel(10));
  });

  it('fraction suivie d’une division, division d’un calcul', () => {
    expect(val('6/2/3')).toEqual(rationnel(1));
    expect(ok(analyser('(6 + 2)/2'))).toEqual(quotient(somme(6, 2), 2));
    expect(ok(analyser('3/4')).type).toBe('nombre');
  });

  it('espaces libres et espaces de milliers', () => {
    expect(val('  5+1  ')).toEqual(rationnel(6));
    expect(val('1 572')).toEqual(rationnel(1572));
    expect(val('1 200 + 360')).toEqual(rationnel(1560));
    expect(val('12 345,5')).toEqual(d('12345,5'));
  });

  it('durées', () => {
    expect(val('1 h 20 min')).toEqual(rationnel(80));
    expect(val('1h20')).toEqual(rationnel(80));
    expect(val('2 h')).toEqual(rationnel(120));
    expect(val('20 min')).toEqual(rationnel(20));
    expect(val('20 mn')).toEqual(rationnel(20));
    expect(val('15 min + 30 min')).toEqual(rationnel(45));
    const e = ok(analyser('15 + 30', { duree: true }));
    expect(e).toEqual(
      somme(feuille(nombre(rationnel(15), 'minute')), feuille(nombre(rationnel(30), 'minute'))),
    );
    expect(ok(analyser('20', { duree: false }))).toEqual(feuille(20));
  });

  it('décimaux : forme conservée', () => {
    expect(ok(analyser('0,5'))).toEqual(feuille(nombre(rationnel(1, 2), 'aucune', 'decimal')));
    expect(egales(ok(analyser('0,5 + 0,25')), ok(analyser('1/4 + 1/2')))).toBe(true);
  });
});

describe('analyseur — erreurs lisibles', () => {
  it('codes', () => {
    expect(code('')).toBe('vide');
    expect(code('   ')).toBe('vide');
    expect(code('5 + a')).toBe('caractere-inconnu');
    expect(code('3,')).toBe('nombre-mal-ecrit');
    expect(code('3,4,5')).toBe('nombre-mal-ecrit');
    expect(code(',5')).toBe('nombre-mal-ecrit');
    expect(code('5 +')).toBe('nombre-attendu');
    expect(code('+ 5')).toBe('nombre-attendu');
    expect(code('5 + × 2')).toBe('nombre-attendu');
    expect(code('()')).toBe('nombre-attendu');
    expect(code('3 4')).toBe('signe-attendu');
    expect(code('2 (3 + 1)')).toBe('signe-attendu');
    expect(code('(3 + 1')).toBe('parenthese-non-fermee');
    expect(code('3 + 1)')).toBe('parenthese-en-trop');
    expect(code('5 : 0')).toBe('division-par-zero');
    expect(code('5 : (2 - 2)')).toBe('division-par-zero');
    expect(code('1/0')).toBe('division-par-zero');
    expect(code('99999999999999999999')).toBe('trop-grand');
  });

  it('détails', () => {
    const r = analyser('5 +');
    expect(r.ok ? null : r.erreur).toEqual({ code: 'nombre-attendu', detail: '+' });
    const r2 = analyser('5 + a');
    expect(r2.ok ? null : r2.erreur).toEqual({ code: 'caractere-inconnu', detail: 'a' });
  });
});
