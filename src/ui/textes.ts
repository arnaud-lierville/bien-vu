// Tous les textes d'interface sont centralisés ici.
// On parle de « voir » ce qu'il y a dans un nombre, jamais de « décomposer ».
// Les fonctions qui reçoivent `c` (cible) ou `a` (partenaire) attendent du HTML déjà rendu (KaTeX).

import type { CodeErreurSaisie, ErreurSaisie } from '../core/analyseur';
import type { Operation } from '../core/modele';

export const textes = {
  titre: 'Bien vu !',
  sousTitre: "Ce que l'on peut voir dans un nombre",
  modes: {
    projeter: 'Projeter',
    entrainer: "M'entraîner",
    imprimer: 'Imprimer',
  },
  phase1: {
    titre: (c: string) => `Ce que l'on peut voir dans ${c}`,
    suite: '…',
    pasUnCalcul: 'Écris un calcul, pas seulement le nombre',
    doublon: 'Tu as déjà vu cette écriture',
    autreEcriture: 'Autre écriture',
  },
  phase2: {
    titre: {
      '+': () => '… si on lui ajoute',
      '-': () => "… si on l'enlève à",
      '×': () => '… si on le multiplie par',
      '÷': () => '… si on le divise par',
      de: (c: string) => `… pour calculer ${c} de`,
    } satisfies Record<Operation, (c: string) => string>,
    afficher: 'Afficher la suite',
    masquer: 'Masquer la suite',
    rienDeSpecial: 'Rien de spécial à voir',
    voirReponse: 'Voir la réponse',
    masquerReponse: 'Masquer la réponse',
    choisirLigne: 'Choisir cette ligne, puis une écriture à gauche',
  },
  suggestions: {
    ordre: "Presque ! Essaie dans l'autre ordre.",
    piege: "Regarde bien le calcul : il n'y a peut-être rien à changer.",
    /** Indices par fait ; `a` = partenaire (HTML). */
    indices: {
      'dizaine-ajout': (a: string) => `Cherche ce qui manque à ${a} pour arriver à la dizaine.`,
    } as Record<string, (a: string) => string>,
    parDefaut: 'Cherche une autre façon de voir ce nombre.',
  },
  verdicts: {
    judicieuse: '✓ Bien vu !',
    valideInutile: (cible: string) => `On voit bien ${cible}, mais ça n'aide pas ici`,
    fausse: (cible: string) => `Ce n'est pas ${cible}`,
  },
  projeter: {
    relancer: 'Relancer',
    exemple: 'Exemple',
    toutDevoiler: 'Tout dévoiler',
    toutMasquer: 'Tout masquer',
    plusGrand: 'A+',
    plusGrandAide: 'Agrandir le texte (touche +)',
    plusPetit: 'A−',
    plusPetitAide: 'Réduire le texte (touche −)',
    pleinEcran: 'Plein écran',
    quitterPleinEcran: 'Quitter le plein écran',
    devoiler: 'Dévoiler',
    surligner: 'Surligner',
    aide: '→ ou Espace : dévoiler · ← : masquer · clic : dévoiler puis surligner · une ligne puis une écriture : essayer',
  },
  theme: {
    auto: 'Thème : auto',
    clair: 'Thème : clair',
    sombre: 'Thème : sombre',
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
