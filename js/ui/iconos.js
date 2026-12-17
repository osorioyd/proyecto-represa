// Íconos SVG en línea (heredan el color del texto con currentColor).

import { el } from './dom.js';

const TRAZOS = {
  candado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  chulo: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  herramienta: '<path d="M14.5 6.5a4 4 0 0 0-5.3 5.3L4 17l3 3 5.2-5.2a4 4 0 0 0 5.3-5.3l-2.6 2.6-2.4-.6-.6-2.4z"/>',
};

/** @param {'candado'|'chulo'|'herramienta'} nombre */
export function icono(nombre, { clase = '' } = {}) {
  const svg = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[nombre]}</svg>`;
  return el('span', { class: `icono ${clase}`.trim(), html: svg });
}
