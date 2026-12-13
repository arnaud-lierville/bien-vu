import { describe, expect, it } from 'vitest';
import { signature, type Nombre } from '../../src/core/expression';
import {
  estPiege,
  faitsActifs,
  generer,
  paramsParDefaut,
  paramsReference,
  solutionsDeLigne,
} from '../../src/core/generateur';
import { MAX_ECRITURES } from '../../src/core/ecritures';
import { versLatex } from '../../src/core/latex';
import type { Params, Situation } from '../../src/core/modele';

const val = (n: Nombre) => n.valeur.num;
const solutions = (s: Situation) => {
  const faits = faitsActifs(s.params);
  return s.lignes.map((l) => solutionsDeLigne(s.cible, l, faits));
};

describe('générateur — exemple de référence', () => {
  it('6 ; 7, 18, 15, 34 et la phase 1 dans l’ordre de l’exemple (graine 10)', () => {
    const s = generer(paramsReference, 10);
    expect(val(s.cible)).toBe(6);
    expect(s.lignes.map((l) => val(l.partenaire))).toEqual([7, 18, 15, 34]);
    expect(s.lignes.every((l) => l.operation === '+')).toBe(true);
    expect(s.ecritures.map(versLatex)).toEqual(['5 + 1', '4 + 2', '3 + 3']);
    const sols = solutions(s);
    expect(sols.map((x) => (x[0]?.decomposition ? versLatex(x[0].decomposition) : null))).toEqual([
      '3 + 3',
      '2 + 4',
      '5 + 1',
      null,
    ]);
  });
});

describe('générateur — règles', () => {
  const graines = Array.from({ length: 200 }, (_, i) => i * 7919 + 1);

  it('déterministe', () => {
    expect(generer(paramsParDefaut, 123)).toEqual(generer(paramsParDefaut, 123));
    expect(generer(paramsParDefaut, 123)).not.toEqual(generer(paramsParDefaut, 124));
  });

  it('nombre de lignes, exactement un piège, pas de partenaire répété, pas de ligne vide', () => {
    for (const nbLignes of [3, 4, 5, 6]) {
      for (const g of graines.slice(0, 50)) {
        const s = generer({ ...paramsParDefaut, nbLignes }, g);
        expect(s.lignes).toHaveLength(nbLignes);
        const sols = solutions(s);
        expect(sols.every((x) => x.length > 0)).toBe(true);
        expect(sols.filter(estPiege)).toHaveLength(1);
        const ps = s.lignes.map((l) => val(l.partenaire));
        expect(new Set(ps).size).toBe(ps.length);
      }
    }
  });

  it('sans piège : aucune ligne piège', () => {
    for (const g of graines.slice(0, 50)) {
      const s = generer({ ...paramsParDefaut, piege: false }, g);
      expect(solutions(s).filter(estPiege)).toHaveLength(0);
    }
  });

  it('le piège n’est pas systématiquement à la dernière place', () => {
    const positions = new Set<number>();
    for (const g of graines) {
      const s = generer(paramsParDefaut, g);
      positions.add(solutions(s).findIndex(estPiege));
    }
    expect(positions.size).toBeGreaterThan(2);
  });

  it('variété : décompositions différentes quand c’est possible', () => {
    // Cible 9 : 8 décompositions normalisées distinctes possibles (1+8 … 4+5) → 4 lignes variées.
    for (const g of graines.slice(0, 50)) {
      const s = generer({ ...paramsParDefaut, cible: 9, nbLignes: 5 }, g);
      const sigs = solutions(s)
        .filter((x) => !estPiege(x))
        .map((x) => signature(x[0]?.decomposition ?? { type: 'nombre', n: s.cible }));
      expect(new Set(sigs).size).toBe(sigs.length);
    }
  });

  it('variété relâchée si impossible (cible 6 : seulement 3 décompositions)', () => {
    const s = generer({ ...paramsParDefaut, cible: 6, nbLignes: 6 }, 5);
    expect(s.lignes).toHaveLength(6);
  });

  it('cible tirée : lignes toujours variées (pas de cible 2 ou 3 en C2 avec 4 lignes)', () => {
    for (const g of graines) {
      const s = generer(paramsParDefaut, g);
      const sigs = solutions(s)
        .filter((x) => !estPiege(x))
        .map((x) => signature(x[0]?.decomposition ?? { type: 'nombre', n: s.cible }));
      expect(new Set(sigs).size).toBe(sigs.length);
      expect(val(s.cible)).toBeGreaterThanOrEqual(5);
    }
  });

  it('cible tirée dans le champ du niveau', () => {
    for (const g of graines.slice(0, 50)) {
      const c = val(generer(paramsParDefaut, g).cible);
      expect(c).toBeGreaterThanOrEqual(2);
      expect(c).toBeLessThanOrEqual(9);
    }
    const c3: Params = { ...paramsParDefaut, niveau: 'C3' };
    const vues = graines.map((g) => val(generer(c3, g).cible));
    expect(Math.max(...vues)).toBeGreaterThan(9);
  });

  it('phase 1 : au plus 6 écritures, sans doublon', () => {
    for (const g of graines.slice(0, 50)) {
      const s = generer({ ...paramsParDefaut, niveau: 'C3' }, g);
      expect(s.ecritures.length).toBeLessThanOrEqual(MAX_ECRITURES);
      expect(new Set(s.ecritures.map(signature)).size).toBe(s.ecritures.length);
    }
  });

  it('aucun fait actif : erreur', () => {
    expect(() => generer({ ...paramsParDefaut, faits: [] }, 1)).toThrow();
  });
});
