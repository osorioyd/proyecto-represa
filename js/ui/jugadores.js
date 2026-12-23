// Portada: «¿Quién juega?». Lista los jugadores de este navegador con su avance, deja crear uno nuevo y borrar uno.
// Las reglas del nombre viven en core/jugadores.js; main.js decide qué pasa al elegir, crear o borrar.

import { el } from './dom.js';
import { validarNombreJugador } from '../core/jugadores.js';

export const SIN_NOMBRE = 'Jugador sin nombre';

function filaJugador(jugador, { totalFases, elegir, borrar }) {
  const nombre = jugador.nombre || SIN_NOMBRE;
  const confirmacion = el('div', { class: 'confirmacion', hidden: true });
  const botonBorrar = el('button', { type: 'button', class: 'btn btn-sec', 'aria-label': `Borrar a ${nombre}` }, 'Borrar');

  function pedirBorrado() {
    const cancelar = el('button', {
      type: 'button',
      class: 'btn btn-sec',
      onclick: () => {
        confirmacion.hidden = true;
        botonBorrar.focus();
      },
    }, 'Cancelar');
    confirmacion.hidden = false;
    confirmacion.replaceChildren(
      el('p', {}, `Se borrará la partida de ${nombre} en este navegador: fondo, estrellas e insignias. Su fila en las mejores obras se conserva.`),
      el('div', { class: 'acciones' },
        el('button', { type: 'button', class: 'btn btn-peligro', onclick: () => borrar(jugador.id) }, 'Sí, borrar'),
        cancelar));
    cancelar.focus(); // la opción segura queda a mano
  }
  botonBorrar.addEventListener('click', pedirBorrado);

  return el('li', { class: jugador.activo ? 'jugador jugador-activo' : 'jugador' },
    el('div', { class: 'jugador-datos' },
      el('strong', { class: 'jugador-nombre' }, nombre, jugador.activo ? el('span', { class: 'insignia' }, 'Jugando ahora') : null),
      el('span', { class: 'jugador-avance' },
        `${jugador.fases} de ${totalFases} fases · ${jugador.reputacion.toLocaleString('es-CO')} de reputación`)),
    el('div', { class: 'acciones' },
      el('button', { type: 'button', class: 'btn btn-pri', 'aria-label': `Jugar como ${nombre}`, onclick: () => elegir(jugador.id) }, 'Jugar'),
      botonBorrar),
    confirmacion);
}

function formularioNuevo(nombresUsados, crear, { primero }) {
  const campo = el('input', {
    type: 'text', class: 'campo', maxlength: 40, autocomplete: 'off', spellcheck: 'false',
    placeholder: 'Tu nombre', 'aria-label': 'Nombre del jugador nuevo',
  });
  const aviso = el('p', { class: 'retro', role: 'status' });
  const formulario = el('form', {
    class: 'jugador-nuevo',
    onsubmit: (evento) => {
      evento.preventDefault();
      const revision = validarNombreJugador(campo.value, nombresUsados);
      if (!revision.ok) {
        aviso.className = 'retro retro-error';
        aviso.textContent = revision.motivo;
        campo.focus();
        return;
      }
      crear(revision.nombre);
    },
  },
  el('h3', {}, primero ? '¿Cómo te llamas?' : 'Nuevo jugador'),
  el('div', { class: 'fila-campo' }, campo, el('button', { type: 'submit', class: 'btn btn-pri' }, primero ? 'Empezar' : 'Crear y jugar')),
  aviso);
  return { nodo: formulario, campo };
}

/**
 * Selector de jugador de la portada.
 * @param {{ id: string, nombre: string, fases: number, reputacion: number, activo: boolean }[]} jugadores
 * @param {{ totalFases: number, elegir: (id: string) => void, crear: (nombre: string) => void,
 *   borrar: (id: string) => void, cancelar?: (() => void) | null }} acciones
 * @returns {{ nodo: HTMLElement, enfocar: () => void }}
 */
export function crearSelectorJugador(jugadores, { totalFases, elegir, crear, borrar, cancelar = null }) {
  const hayJugadores = jugadores.length > 0;
  const nuevo = formularioNuevo(jugadores.map((j) => j.nombre).filter(Boolean), crear, { primero: !hayJugadores });
  const lista = hayJugadores
    ? el('ul', { class: 'jugadores', 'aria-label': 'Jugadores de este navegador' },
      jugadores.map((jugador) => filaJugador(jugador, { totalFases, elegir, borrar })))
    : null;
  const nodo = el('section', { class: 'selector-jugador', 'aria-labelledby': 'quien-juega-titulo' },
    el('h2', { id: 'quien-juega-titulo' }, '¿Quién juega?'),
    el('p', { class: 'selector-ayuda' }, hayJugadores
      ? 'Cada jugador tiene su propia partida, sus insignias y su racha. Las mejores obras son de todos.'
      : 'Tu partida se guarda en este navegador con tu nombre. Si otro compañero quiere jugar aquí, crea su propio jugador.'),
    lista,
    nuevo.nodo,
    cancelar ? el('div', { class: 'acciones' }, el('button', { type: 'button', class: 'btn btn-texto', onclick: cancelar }, 'Cancelar')) : null);

  /** Sin jugadores, el foco va al nombre; con jugadores, al botón «Jugar» del primero. */
  const enfocar = () => (lista?.querySelector('.btn-pri') ?? nuevo.campo).focus();
  return { nodo, enfocar };
}
