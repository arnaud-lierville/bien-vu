import { describe, expect, it } from 'vitest';
import { generer, paramsReference } from '../../src/core/generateur';
import type { Params } from '../../src/core/modele';
import { hashPour, lireRoute } from '../../src/ui/routeur';

const route = (params: Params | null, graine: number | null) => ({ vue: 'projeter' as const, params, graine });

describe('routeur — état complet dans l’URL', () => {
  it('l’exemple de référence a une URL lisible', () => {
    expect(hashPour(route(paramsReference, 178))).toBe(
      '#/projeter?niveau=C2&faits=dizaine-ajout&cible=6&partenaires=7,18,15,9&lignes=4&graine=178',
    );
  });

  it('aller-retour : même réglages, même graine, même situation', () => {
    const cas: Params[] = [
      paramsReference,
      { niveau: 'C3', faits: ['dizaine-ajout'], cible: null, nbLignes: 6, piege: true, variante: 'partenaires' },
      {
        niveau: 'C2',
        faits: ['dizaine-ajout'],
        cible: 7,
        nbLignes: 3,
        piege: false,
        variante: 'partenaires',
        champs: { 'dizaine-ajout': { cible: { min: 2, max: 9 }, partenaire: { min: 10, max: 50 } } },
      },
    ];
    for (const params of cas) {
      const lue = lireRoute(hashPour(route(params, 4242)));
      expect(lue.graine).toBe(4242);
      expect(lue.params).toEqual(params);
      expect(generer(lue.params as Params, 4242)).toEqual(generer(params, 4242));
    }
  });

  it('un champ égal au défaut du niveau n’est pas écrit', () => {
    const params: Params = {
      ...paramsReference,
      champs: { 'dizaine-ajout': { cible: { min: 2, max: 9 }, partenaire: { min: 2, max: 99 } } },
    };
    expect(hashPour(route(params, 1))).not.toContain('champ');
  });

  it('sans réglages : exemple de référence ; sans graine : graine à tirer', () => {
    expect(lireRoute('')).toEqual(route(null, null));
    expect(lireRoute('#/projeter')).toEqual(route(null, null));
    expect(lireRoute('#/projeter?niveau=C3').graine).toBeNull();
  });

  it('valeurs invalides : remplacées par des valeurs sûres', () => {
    const lue = lireRoute(
      '#/projeter?niveau=C9&faits=inconnu&cible=abc&lignes=42&variante=xyz&champ.dizaine-ajout=9-2,1-5&graine=-3',
    );
    expect(lue.params).toEqual({
      niveau: 'C2',
      faits: ['dizaine-ajout'],
      cible: null,
      nbLignes: 4,
      piege: false,
      variante: 'partenaires',
    });
    expect(lue.graine).toBeNull();
  });

  it('nombres trop grands refusés', () => {
    const lue = lireRoute('#/projeter?cible=999999&champ.dizaine-ajout=2-9,1-999999');
    expect(lue.params?.cible).toBeNull();
    expect(lue.params?.champs).toBeUndefined();
  });

  it('partenaires imposés ignorés sans cible imposée', () => {
    expect(lireRoute('#/projeter?partenaires=7,18').params?.partenaires).toBeUndefined();
  });
});
