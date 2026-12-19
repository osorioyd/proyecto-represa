// Confeti para celebrar logros, estrellas y ascensos sin interrumpir el juego.
// Cada pieza recibe sus valores al azar en variables CSS; la caída la anima css/estilos.css.
// Se omite si el jugador pidió reducir el movimiento.

import { el } from './dom.js';

const COLORES_CONFETI = Object.freeze(['#e0a526', '#2f7fa8', '#6f9450', '#c0472f', '#f4f1ea', '#7fb8d6']);
const DERIVA_MAX_VW = 12; // desplazamiento lateral máximo durante la caída, a cada lado
const GIRO_MAX_GRADOS = 900;
const TAMANO_MIN_PX = 6;
const TAMANO_MAX_PX = 11;
const CAIDA_MIN = 0.55; // fracción de la duración total que tarda en caer una pieza
const CAIDA_MAX = 0.75;

let capa = null;

const azar = (minimo, maximo) => minimo + Math.random() * (maximo - minimo);
const colorAlAzar = () => COLORES_CONFETI[Math.floor(Math.random() * COLORES_CONFETI.length)];

const prefiereMenosMovimiento = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

function capaConfeti() {
  if (!capa?.isConnected) {
    capa = el('div', { class: 'confeti-capa', 'aria-hidden': 'true' });
    document.body.append(capa);
  }
  return capa;
}

/** Una pieza que cae y termina antes de duracionMs (retraso + caída nunca la superan). */
function piezaConfeti(duracionMs) {
  const caidaMs = duracionMs * azar(CAIDA_MIN, CAIDA_MAX);
  const retrasoMs = azar(0, duracionMs - caidaMs);
  const variables = {
    '--x': `${azar(0, 100).toFixed(1)}vw`,
    '--deriva': `${azar(-DERIVA_MAX_VW, DERIVA_MAX_VW).toFixed(1)}vw`,
    '--giro': `${Math.round(azar(-GIRO_MAX_GRADOS, GIRO_MAX_GRADOS))}deg`,
    '--tamano': `${azar(TAMANO_MIN_PX, TAMANO_MAX_PX).toFixed(1)}px`,
    '--retraso': `${Math.round(retrasoMs)}ms`,
    '--caida': `${Math.round(caidaMs)}ms`,
    '--color': colorAlAzar(),
  };
  const estilo = Object.entries(variables).map(([nombre, valor]) => `${nombre}: ${valor}`).join('; ');
  return el('span', { class: 'confeti', style: estilo });
}

/** Lanza una lluvia de confeti sobre la pantalla y la retira al terminar. */
export function lanzarConfeti({ cantidad = 90, duracionMs = 2600 } = {}) {
  try {
    if (typeof document === 'undefined' || !document.body || prefiereMenosMovimiento()) return;
    const piezas = Array.from({ length: cantidad }, () => piezaConfeti(duracionMs));
    const destino = capaConfeti();
    destino.append(...piezas);
    setTimeout(() => {
      piezas.forEach((pieza) => pieza.remove());
      if (!destino.childElementCount) destino.remove();
    }, duracionMs);
  } catch {
    // La celebración es decorativa: si falla, el juego sigue igual.
  }
}
