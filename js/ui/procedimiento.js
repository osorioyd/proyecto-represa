// Paso a paso de una pregunta: lista plegable que aparece al cerrarla.

import { el, tex } from './dom.js';

/** Separa «texto con $fórmulas$ en medio» en tramos { esFormula, contenido }. */
export function partirFormulas(texto) {
  return texto.split('$')
    .map((contenido, i) => ({ esFormula: i % 2 === 1, contenido }))
    .filter(({ contenido }) => contenido !== '');
}

const conFormulas = (texto) => partirFormulas(texto).map(({ esFormula, contenido }) => (esFormula ? tex(contenido) : contenido));

/**
 * @param {{texto: string, formula?: string}[]} pasos  en `texto`, lo que va entre $…$ es LaTeX
 * @param {{abierto?: boolean}} [opciones]  abierto cuando la pregunta se falló
 */
export function crearProcedimiento(pasos, { abierto = false } = {}) {
  return el('details', { class: 'procedimiento', open: abierto },
    el('summary', {}, 'Ver el paso a paso'),
    el('ol', { class: 'procedimiento-lista' }, pasos.map(({ texto, formula }) => el('li', {},
      el('p', {}, conFormulas(texto)),
      formula ? tex(formula, { bloque: true }) : null,
    ))),
  );
}
