// Tous les textes d'interface sont centralisés ici.
// On parle de « voir » ce qu'il y a dans un nombre, jamais de « décomposer ».

import type { CodeErreurSaisie, ErreurSaisie } from '../core/analyseur';

export const textes = {
  titre: 'Bien vu !',
  sousTitre: "Ce que l'on peut voir dans un nombre",
  modes: {
    projeter: 'Projeter',
    entrainer: "M'entraîner",
    imprimer: 'Imprimer',
  },
  verdicts: {
    judicieuse: '✓ Bien vu !',
    valideInutile: (cible: string) => `On voit bien ${cible}, mais ça n'aide pas ici`,
    fausse: (cible: string) => `Ce n'est pas ${cible}`,
  },
  phase1: {
    pasUnCalcul: 'Écris un calcul, pas seulement le nombre',
    doublon: 'Tu as déjà vu cette écriture',
    autreEcriture: 'Autre écriture',
  },
} as const;

const messagesErreur: Record<CodeErreurSaisie, (detail?: string) => string> = {
  vide: () => 'Écris un calcul',
  'caractere-inconnu': (d) => `Je ne comprends pas « ${d ?? ''} »`,
  'nombre-mal-ecrit': (d) => `Ce nombre est mal écrit : « ${d ?? ''} »`,
  'nombre-attendu': (d) => (d ? `Il manque un nombre après « ${d} »` : 'Commence par un nombre'),
  'signe-attendu': (d) => (d ? `Il manque un signe après « ${d} »` : 'Il manque un signe'),
  'parenthese-non-fermee': () => 'Il manque une parenthèse fermante',
  'parenthese-en-trop': () => 'Il y a une parenthèse fermante en trop',
  'division-par-zero': () => 'On ne peut pas diviser par zéro',
  'trop-grand': () => 'Ce nombre est trop grand',
};

export function messageErreurSaisie(erreur: ErreurSaisie): string {
  return messagesErreur[erreur.code](erreur.detail);
}
