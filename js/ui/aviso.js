// Avisos flotantes (toasts) para celebrar avances sin interrumpir el juego.

import { el } from './dom.js';

const DURACION_MS = 5200;
const PANTALLA_ANGOSTA = '(max-width: 700px)';
let region = null;

function regionAvisos() {
  if (!region?.isConnected) {
    region = el('div', { class: 'avisos', role: 'status', 'aria-live': 'polite' });
    document.body.append(region);
  }
  return region;
}

/**
 * @param {{ titulo: string, texto?: string, accion?: { texto: string, alHacer: () => void } }} aviso
 */
export function mostrarAviso({ titulo, texto, accion }) {
  const cerrar = () => tarjeta.remove();
  const boton = accion
    ? el('button', { type: 'button', class: 'btn btn-texto', onclick: () => { accion.alHacer(); cerrar(); } }, accion.texto)
    : null;
  const tarjeta = el('div', { class: 'aviso' },
    el('span', { class: 'aviso-icono', 'aria-hidden': 'true' }, '✓'),
    el('div', { class: 'aviso-cuerpo' }, el('strong', {}, titulo), texto ? el('span', {}, texto) : null),
    boton,
  );
  const avisos = regionAvisos();
  // En el celular los avisos apilados tapan el ejercicio: queda solo el más reciente.
  if (window.matchMedia?.(PANTALLA_ANGOSTA).matches) avisos.replaceChildren(tarjeta);
  else avisos.append(tarjeta);
  setTimeout(cerrar, DURACION_MS);
}
