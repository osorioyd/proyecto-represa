// Piezas de interfaz comunes a todos los capítulos: encabezados de misión, reglas,
// estrellas, preguntas encadenadas y el sello de fase completada.

import { el, millones } from './dom.js';
import { crearPregunta, COSTO_ERROR, COSTO_PISTA, REP_PRIMER_INTENTO, REP_CON_REINTENTOS } from './pregunta.js';
import { ETAPAS, porcentajeObra } from '../core/obra.js';

const ESTRELLAS_MAX = 3;

export function encabezadoMision(numero, titulo, bajada) {
  return el('header', { class: 'mision-cab' },
    el('span', { class: 'mision-num' }, `Misión ${numero}`),
    el('h2', {}, titulo),
    bajada ? el('p', { class: 'bajada' }, bajada) : null,
  );
}

export function reglasGenerales() {
  return el('ul', { class: 'reglas' },
    el('li', {}, `Respuesta incorrecta: revisión técnica de ${millones(COSTO_ERROR)}.`),
    el('li', {}, `Pista: ${millones(COSTO_PISTA)}. Formato o sintaxis inválidos no se cobran.`),
    el('li', {}, `Acierto al primer intento: +${REP_PRIMER_INTENTO} de reputación; con reintentos: +${REP_CON_REINTENTOS}.`),
  );
}

/** Estrellas ganadas; con `animar`, aparecen una por una. */
export function estrellasNodo(estrellas, { animar = false } = {}) {
  const estrella = (ganada, i) => el('span', {
    class: ganada ? 'estrella' : 'estrella apagadas',
    style: `--orden: ${i}`,
  }, '★');
  return el('p', {
    class: animar ? 'estrellas estrellas-animadas' : 'estrellas',
    'aria-label': `${estrellas} de ${ESTRELLAS_MAX} estrellas`,
  }, Array.from({ length: ESTRELLAS_MAX }, (_, i) => estrella(i < estrellas, i)));
}

/**
 * Muestra las preguntas de una misión una tras otra: la siguiente aparece cuando se resuelve
 * (o se agotan los intentos de) la anterior. Al terminar todas llama a alFinal(últimoResultado).
 * Las preguntas que ya estaban resueltas (restauradas) no desplazan la página.
 */
export function encadenarPreguntas(cola, configuraciones, ctx, alResponder, alFinal) {
  const siguiente = (i, anterior) => {
    if (i >= configuraciones.length) {
      alFinal(anterior);
      return;
    }
    const nodo = crearPregunta(configuraciones[i], ctx, (r) => {
      alResponder(r);
      siguiente(i + 1, r);
    });
    cola.append(nodo);
    if (i > 0 && !anterior?.restaurada) nodo.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  siguiente(0);
}

/** Sello del cierre: qué se construyó en la fase y cuánto va la obra. */
export function faseCompletada(etapa) {
  return el('div', { class: 'fase-completada' },
    el('span', { class: 'sello-fase', 'aria-hidden': 'true' }, 'Fase completada'),
    el('div', {},
      el('span', { class: 'etiqueta-vista', 'data-tipo': 'actual' }, `La obra va al ${Math.round(porcentajeObra(etapa))} %`),
      el('h3', {}, ETAPAS[etapa].titulo),
      el('p', {}, ETAPAS[etapa].construye),
    ),
  );
}
