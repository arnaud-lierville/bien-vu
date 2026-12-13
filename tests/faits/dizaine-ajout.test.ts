import { describe, expect, it } from 'vitest';
import { evaluer, nombre, type Expression } from '../../src/core/expression';
import { chaineLatex, versLatex } from '../../src/core/latex';
import { egal, rationnel } from '../../src/core/rationnel';
import { creerRng, entier } from '../../src/core/rng';
import { dizaineAjout } from '../../src/faits/dizaine-ajout';

const n = (x: number) => nombre(rationnel(x));
const sols = (cible: number, a: number) => dizaineAjout.solutions(n(cible), '+', n(a));
const latex = (e: Expression | null) => (e === null ? null : versLatex(e));

describe('dizaine-ajout — exemple de référence (cible 6)', () => {
  it('7 → 3 + 3 (7 + 3 + 3 = 10 + 3 = 13)', () => {
    const [s] = sols(6, 7);
    expect(latex(s?.decomposition ?? null)).toBe('3 + 3');
    expect(chaineLatex(s?.chaine ?? [])).toBe('7 + 3 + 3 = 10 + 3 = 13');
  });
  it('18 → 2 + 4 (18 + 2 + 4 = 20 + 4 = 24)', () => {
    const [s] = sols(6, 18);
    expect(latex(s?.decomposition ?? null)).toBe('2 + 4');
    expect(chaineLatex(s?.chaine ?? [])).toBe('18 + 2 + 4 = 20 + 4 = 24');
  });
  it('15 → 5 + 1 (15 + 5 + 1 = 20 + 1 = 21)', () => {
    const [s] = sols(6, 15);
    expect(latex(s?.decomposition ?? null)).toBe('5 + 1');
    expect(chaineLatex(s?.chaine ?? [])).toBe('15 + 5 + 1 = 20 + 1 = 21');
  });
  it('34 → piège : 34 + 6 = 40', () => {
    const [s] = sols(6, 34);
    expect(s?.decomposition).toBeNull();
    expect(chaineLatex(s?.chaine ?? [])).toBe('34 + 6 = 40');
  });
  it('écritures de la phase 1 : 5 + 1, 4 + 2, 3 + 3', () => {
    expect(dizaineAjout.ecritures(n(6)).map(versLatex)).toEqual(['5 + 1', '4 + 2', '3 + 3']);
    expect(dizaineAjout.ecritures(n(7)).map(versLatex)).toEqual(['6 + 1', '5 + 2', '4 + 3']);
  });
});

describe('dizaine-ajout — cas limites', () => {
  it('ne s’applique pas si le complément dépasse la cible (6 + 33 : p = 7)', () => {
    expect(sols(6, 33)).toEqual([]);
  });
  it('partenaire déjà rond : p = 10 > cible', () => {
    expect(sols(6, 30)).toEqual([]);
    expect(sols(10, 30)).toHaveLength(1); // 30 + 10 = 40 : piège
    expect(sols(10, 30)[0]?.decomposition).toBeNull();
    expect(latex(sols(12, 30)[0]?.decomposition ?? null)).toBe('10 + 2');
  });
  it('p = 1', () => {
    expect(latex(sols(6, 9)[0]?.decomposition ?? null)).toBe('1 + 5');
  });
  it('autres opérations, décimaux, unités : ne s’applique pas', () => {
    expect(dizaineAjout.solutions(n(6), '×', n(7))).toEqual([]);
    expect(dizaineAjout.solutions(nombre(rationnel(13, 2)), '+', n(7))).toEqual([]);
    expect(dizaineAjout.solutions(nombre(rationnel(6), 'minute'), '+', n(7))).toEqual([]);
  });
  it('partenaires favorables : solution ou piège, dans le champ', () => {
    const champ = { cible: { min: 2, max: 9 }, partenaire: { min: 2, max: 99 } };
    const ps = dizaineAjout.partenairesFavorables(n(6), '+', champ, creerRng(1));
    const valeurs = ps.map((p) => p.valeur.num);
    expect(valeurs).toContain(7);
    expect(valeurs).toContain(34);
    expect(valeurs).not.toContain(33);
    expect(valeurs.every((v) => v >= 2 && v <= 99)).toBe(true);
  });
});

describe('dizaine-ajout — propriété', () => {
  it('toute solution a la même valeur que la cible (1000 tirages)', () => {
    const rng = creerRng(2024);
    let verifiees = 0;
    for (let i = 0; i < 1000; i++) {
      const cible = entier(rng, 2, 99);
      const a = entier(rng, 2, 999);
      for (const s of sols(cible, a)) {
        const fin = s.chaine[s.chaine.length - 1] as Expression;
        expect(evaluer(fin)).toEqual(rationnel(a + cible));
        for (const etape of s.chaine) expect(egal(evaluer(etape), rationnel(a + cible))).toBe(true);
        if (s.decomposition) {
          expect(evaluer(s.decomposition)).toEqual(rationnel(cible));
          verifiees++;
        }
      }
    }
    expect(verifiees).toBeGreaterThan(100);
  });
});
