import { describe, expect, it } from 'vitest';
import { signatureOrdonnee as signature, type Nombre } from '../../src/core/expression';
import {
  estPiege,
  faitsActifs,
  generer,
  paramsParDefaut,
  paramsReference,
  solutionsDeLigne,
  enonceLigne,
  substituer,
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
  it('6 ; 7, 18, 15, 9 et la phase 1 dans l’ordre de l’exemple (graine 178)', () => {
    const s = generer(paramsReference, 178);
    expect(val(s.cible)).toBe(6);
    expect(s.lignes.map((l) => val(l.partenaire))).toEqual([7, 18, 15, 9]);
    expect(s.lignes.every((l) => l.operation === '+')).toBe(true);
    expect(s.ecritures.map(versLatex)).toEqual(['5 + 1', '1 + 5', '4 + 2', '2 + 4', '3 + 3']);
    expect(s.lignes.map((l) => versLatex(enonceLigne(s.cible, l)))).toEqual([
      '6 + 7',
      '6 + 18',
      '6 + 15',
      '6 + 9',
    ]);
    const sols = solutions(s);
    expect(sols.map((x) => (x[0]?.decomposition ? versLatex(x[0].decomposition) : null))).toEqual([
      '3 + 3',
      '4 + 2',
      '1 + 5',
      '5 + 1',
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
        const s = generer({ ...paramsParDefaut, nbLignes, piege: true }, g);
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
      const s = generer({ ...paramsParDefaut, piege: true }, g);
      positions.add(solutions(s).findIndex(estPiege));
    }
    expect(positions.size).toBeGreaterThan(2);
  });

  it('variété : décompositions différentes quand c’est possible', () => {
    // Cible 9 : 8 décompositions ordonnées possibles (8 + 1 … 1 + 8).
    for (const g of graines.slice(0, 50)) {
      const s = generer({ ...paramsParDefaut, cible: 9, nbLignes: 5 }, g);
      const sigs = solutions(s)
        .filter((x) => !estPiege(x))
        .map((x) => signature(x[0]?.decomposition ?? { type: 'nombre', n: s.cible }));
      expect(new Set(sigs).size).toBe(sigs.length);
    }
  });

  it('variété relâchée si impossible (cible 3 : seulement 2 décompositions)', () => {
    const s = generer({ ...paramsParDefaut, cible: 3, nbLignes: 5 }, 5);
    expect(s.lignes).toHaveLength(5);
  });

  it('cible tirée : lignes toujours variées (pas de cible 2 ou 3 en C2 avec 4 lignes)', () => {
    for (const g of graines) {
      const s = generer(paramsParDefaut, g);
      const sigs = solutions(s)
        .filter((x) => !estPiege(x))
        .map((x) => signature(x[0]?.decomposition ?? { type: 'nombre', n: s.cible }));
      expect(new Set(sigs).size).toBe(sigs.length);
      expect(val(s.cible)).toBeGreaterThanOrEqual(4);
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

  it('phase 1 : au plus 8 écritures, sans doublon, contenant les décompositions des lignes', () => {
    expect(MAX_ECRITURES).toBe(8);
    for (const g of graines.slice(0, 50)) {
      const s = generer({ ...paramsParDefaut, niveau: 'C3' }, g);
      expect(s.ecritures.length).toBeLessThanOrEqual(MAX_ECRITURES);
      const sigs = new Set(s.ecritures.map(signature));
      expect(sigs.size).toBe(s.ecritures.length);
      for (const x of solutions(s)) {
        for (const sol of x) if (sol.decomposition) expect(sigs.has(signature(sol.decomposition))).toBe(true);
      }
    }
  });

  it('substituer : 6 + 9 -> 5 + 1 + 9', () => {
    const s = generer(paramsReference, 178);
    const ligne = s.lignes[0];
    if (!ligne) throw new Error();
    const sol = solutions(s)[0]?.[0];
    expect(versLatex(substituer(ligne, sol?.decomposition ?? s.ecritures[0]!))).toBe('3 + 3 + 7');
  });

  it('aucun fait actif : erreur', () => {
    expect(() => generer({ ...paramsParDefaut, faits: [] }, 1)).toThrow();
  });
});

describe('générateur — champ numérique modifié', () => {
  it('cible et partenaires restent dans le champ des réglages', () => {
    const champ = { cible: { min: 7, max: 8 }, partenaire: { min: 20, max: 40 } };
    for (let g = 1; g <= 100; g++) {
      const s = generer({ ...paramsParDefaut, champs: { 'dizaine-ajout': champ } }, g);
      expect([7, 8]).toContain(val(s.cible));
      for (const l of s.lignes) {
        expect(val(l.partenaire)).toBeGreaterThanOrEqual(20);
        expect(val(l.partenaire)).toBeLessThanOrEqual(40);
      }
    }
  });
});
