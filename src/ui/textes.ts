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
    rienDeSpecial: 'Rien de spécial à voir',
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
    recommencer: 'Recommencer',
    exemple: 'Exemple',
    afficherEcritures: 'Affiche les écritures',
    afficherCalcul: 'Affiche un calcul',
    afficherCalculReste: (n: number) => `Affiche un calcul (${n})`,
    dabordEcritures: "Affiche d'abord les écritures",
    dabordCalcul: "Termine d'abord le calcul en cours",
    aideEcriture: 'Glisse cette écriture dans la case du calcul (ou touche-la)',
    case: 'Case à remplir avec une écriture',
    voirReponse: 'Voir la réponse',
    termine: 'Bien vu ! Exercice terminé.',
    nouvelExercice: 'Nouvel exercice',
    plusGrand: 'A+',
    plusGrandAide: 'Agrandir le texte (touche +)',
    plusPetit: 'A−',
    plusPetitAide: 'Réduire le texte (touche −)',
    pleinEcran: 'Plein écran',
    quitterPleinEcran: 'Quitter le plein écran',
    aide: '→ : étape suivante · glisse (ou touche) une écriture dans la case · + / − : taille du texte',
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
