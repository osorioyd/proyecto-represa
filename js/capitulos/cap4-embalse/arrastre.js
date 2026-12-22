// Piezas comunes de los retos del capítulo 4 que se juegan sobre una gráfica: el arrastre con el puntero, la bandeja
// del reto resuelto y la sacudida de error.

import { el, tex } from '../../ui/dom.js';

/** Arrastre con ratón, dedo o lápiz: `alMover(evento)` se llama al tocar y mientras se arrastra sobre el nodo. */
export function permitirArrastre(nodo, { alMover, bloqueado }) {
  let activo = false;
  nodo.addEventListener('pointerdown', (evento) => {
    if (bloqueado()) return;
    activo = true;
    nodo.setPointerCapture(evento.pointerId);
    alMover(evento);
  });
  nodo.addEventListener('pointermove', (evento) => {
    if (activo) alMover(evento);
  });
  const soltar = () => { activo = false; };
  nodo.addEventListener('pointerup', soltar);
  nodo.addEventListener('pointercancel', soltar);
}

/** Bandeja verde que aparece cuando el reto queda resuelto: un título, la integral y una nota. */
export function crearBandeja(titulo) {
  const nodo = el('div', { class: 'reto-bandeja', hidden: true });
  return {
    nodo,
    get visible() { return !nodo.hidden; },
    mostrar({ tex: codigo, nota }) {
      nodo.hidden = false;
      nodo.replaceChildren(
        el('p', { class: 'bandeja-titulo' }, titulo),
        tex(codigo, { bloque: true }),
        el('p', { class: 'bandeja-nota' }, tex(nota)),
      );
    },
    ocultar() { nodo.hidden = true; },
  };
}

/** Sacude la escena después de un intento errado (también si se equivoca dos veces seguidas). */
export function sacudir(nodo) {
  nodo.classList.remove('reto-sacudida');
  void nodo.offsetWidth;
  nodo.classList.add('reto-sacudida');
}
