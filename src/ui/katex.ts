import katex from 'katex';

/** Rend une chaîne LaTeX en HTML (mode en ligne). Ne lève jamais d'exception. */
export function rendreLatex(source: string, affichage = false): string {
  return katex.renderToString(source, { displayMode: affichage, throwOnError: false });
}
