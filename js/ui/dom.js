// Utilidades de DOM y fórmulas (KaTeX se carga como script global en index.html).

import { enDecimas } from '../core/dinero.js';

/** Crea un elemento: el('div', { class: 'x', onclick: fn }, hijo1, 'texto', …) */
export function el(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(atributos ?? {})) {
    if (valor === false || valor == null) continue;
    if (clave.startsWith('on') && typeof valor === 'function') {
      nodo.addEventListener(clave.slice(2), valor);
    } else if (clave === 'html') {
      nodo.innerHTML = valor;
    } else {
      nodo.setAttribute(clave, valor === true ? '' : String(valor));
    }
  }
  for (const hijo of hijos.flat()) {
    if (hijo == null || hijo === false) continue;
    nodo.append(hijo instanceof Node ? hijo : document.createTextNode(String(hijo)));
  }
  return nodo;
}

/** Notación del curso en español: \sin se muestra como "sen" (también en la vista previa de math.js). */
const MACROS_ESPANOL = Object.freeze({ '\\sin': '\\operatorname{sen}' });

/** Con `piezas`, KaTeX acepta solo \htmlData: marca las partes de una fórmula que el jugador puede señalar. */
const OPCIONES_PIEZAS = Object.freeze({ trust: ({ command }) => command === '\\htmlData', strict: 'ignore' });

/** Fórmula renderizada con KaTeX; si KaTeX no cargó, muestra el código LaTeX. */
export function tex(codigo, { bloque = false, piezas = false } = {}) {
  const nodo = el(bloque ? 'div' : 'span', { class: bloque ? 'tex tex-bloque' : 'tex' });
  if (window.katex) {
    window.katex.render(codigo, nodo, {
      displayMode: bloque, throwOnError: false, macros: { ...MACROS_ESPANOL }, ...(piezas ? OPCIONES_PIEZAS : {}),
    });
  } else {
    nodo.textContent = codigo;
  }
  return nodo;
}

/** Párrafo con fragmentos de texto y fórmulas: parrafo('El área ', tex('A'), ' es…') */
export function parrafo(...partes) {
  return el('p', {}, ...partes);
}

/** Formato de dinero en millones de pesos colombianos. */
export function millones(valor) {
  return `$${enDecimas(valor).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} M`;
}

export function numero(valor, decimales = 3) {
  return valor.toLocaleString('es-CO', { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
}

/** Número con coma decimal para usar dentro de LaTeX: {,} evita que KaTeX la separe como puntuación. */
export const numeroTex = (valor, decimales = 3) => numero(valor, decimales).replace(',', '{,}');
