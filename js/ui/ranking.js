// Sección «Mejores obras» del mapa (fase 4): el ranking común de los jugadores de este navegador (core/ranking.js).
// No hay servidor: cada computador de la sala ve las suyas, y los datos de los estudiantes nunca salen de aquí.

import { el, millones } from './dom.js';
import { icono } from './iconos.js';
import { MAX_RANKING } from '../core/ranking.js';
import { ESTRELLAS_MAXIMAS } from '../core/recompensas.js';

const SIN_NOMBRE = 'Sin nombre';

/** '2026-12-22' → '22 dic 2026' (al mediodía, para que la zona horaria no la corra un día). */
const fechaCorta = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });

function filaRanking(fila, puesto, { esActual }) {
  return el('li', { class: esActual ? 'ranking-fila ranking-actual' : 'ranking-fila', 'aria-current': esActual ? 'true' : null },
    el('span', { class: 'ranking-puesto', 'aria-hidden': 'true' }, String(puesto)),
    el('span', { class: 'ranking-nombre' }, fila.nombre || SIN_NOMBRE, esActual ? el('span', { class: 'insignia' }, 'Tu partida') : null),
    el('span', { class: 'ranking-datos' },
      `${fila.reputacion.toLocaleString('es-CO')} de reputación · ${millones(fila.fondo)} · ${fila.estrellas} de ${ESTRELLAS_MAXIMAS} estrellas · ${fechaCorta(fila.fecha)}`));
}

/**
 * Sección «Mejores obras»: oculta mientras no haya ninguna obra terminada en este navegador.
 * @returns {{ nodo: HTMLElement, pintar: (ranking: object[], partidaActual: string) => void }}
 */
export function crearSeccionRanking() {
  const lista = el('ol', { class: 'ranking-lista' });
  const pista = el('p', { class: 'ranking-ayuda', hidden: true }, 'Escribe tu nombre en el certificado para que aparezca en tu fila.');
  const nodo = el('section', { class: 'ranking', 'aria-labelledby': 'ranking-titulo', hidden: true },
    el('h2', { id: 'ranking-titulo' }, icono('medalla'), 'Mejores obras en este navegador'),
    el('p', { class: 'ranking-ayuda' },
      `Las ${MAX_RANKING} partidas que inauguraron la represa con más reputación (a igual reputación, gana el fondo más alto). Reiniciar la partida no las borra.`),
    lista,
    pista);

  function pintar(ranking, partidaActual) {
    nodo.hidden = ranking.length === 0;
    lista.replaceChildren(...ranking.map((fila, i) => filaRanking(fila, i + 1, { esActual: fila.partida === partidaActual })));
    pista.hidden = !ranking.some((fila) => fila.partida === partidaActual && !fila.nombre);
  }

  return { nodo, pintar };
}
