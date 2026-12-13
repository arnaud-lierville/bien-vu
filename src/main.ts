import 'katex/dist/katex.min.css';
import './styles/themes.css';
import './styles/base.css';
import { textes } from './ui/textes';
import { rendreLatex } from './ui/katex';

const racine = document.querySelector<HTMLDivElement>('#app');
if (!racine) throw new Error('Élément #app introuvable');

const titre = document.createElement('h1');
titre.className = 'titre';
titre.textContent = textes.titre;

const sousTitre = document.createElement('p');
sousTitre.className = 'sous-titre';
sousTitre.textContent = textes.sousTitre;

// Témoin de rendu KaTeX (remplacé à l'étape 2).
const exemple = document.createElement('p');
exemple.className = 'exemple';
exemple.innerHTML = rendreLatex('7 + 6 = 7 + 3 + 3 = 10 + 3 = 13');

const entete = document.createElement('header');
entete.className = 'entete';
entete.append(titre, sousTitre);

const contenu = document.createElement('main');
contenu.className = 'contenu';
contenu.append(exemple);

racine.append(entete, contenu);
