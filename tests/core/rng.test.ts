import { describe, expect, it } from 'vitest';
import { choix, creerRng, entier, melange } from '../../src/core/rng';

describe('rng', () => {
  it('même graine ⇒ même suite', () => {
    const a = creerRng(42);
    const b = creerRng(42);
    const sa = Array.from({ length: 20 }, () => a.suivant());
    const sb = Array.from({ length: 20 }, () => b.suivant());
    expect(sa).toEqual(sb);
    const c = creerRng(43);
    expect(Array.from({ length: 20 }, () => c.suivant())).not.toEqual(sa);
  });

  it('valeurs dans [0, 1[', () => {
    const r = creerRng(1);
    for (let i = 0; i < 1000; i++) {
      const x = r.suivant();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });

  it('entier couvre exactement [min, max]', () => {
    const r = creerRng(7);
    const vus = new Set<number>();
    for (let i = 0; i < 1000; i++) vus.add(entier(r, 2, 9));
    expect([...vus].sort()).toEqual([2, 3, 4, 5, 6, 7, 8, 9]);
    expect(() => entier(r, 5, 2)).toThrow();
  });

  it('choix et melange', () => {
    const r = creerRng(3);
    expect([1, 2, 3]).toContain(choix(r, [1, 2, 3]));
    expect(() => choix(r, [])).toThrow();
    const l = [1, 2, 3, 4, 5, 6];
    const m = melange(r, l);
    expect([...m].sort()).toEqual(l);
    expect(l).toEqual([1, 2, 3, 4, 5, 6]);
    expect(melange(creerRng(9), l)).toEqual(melange(creerRng(9), l));
  });
});
