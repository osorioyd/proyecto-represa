// Piezas de interfaz comunes a todos los capítulos: encabezados de misión, reglas y objetivos,
// estrellas, preguntas encadenadas, el cierre de la fase y el sello de fase completada.

import { el, millones } from './dom.js';
import { icono } from './iconos.js';
import { crearPregunta, COSTO_ERROR, COSTO_PISTA, REP_PRIMER_INTENTO, REP_CON_REINTENTOS } from './pregunta.js';
import { enDecimas } from '../core/dinero.js';
import { ETAPAS, porcentajeObra } from '../core/obra.js';
import { OBJETIVOS, objetivosCumplidos, estrellasPorObjetivos } from '../core/recompensas.js';
import { sonar, SONIDO } from './sonido.js';
import { lanzarConfeti } from './celebracion.js';

const ESTRELLAS_MAX = OBJETIVOS.length;

export function encabezadoMision(numero, titulo, bajada) {
  return el('header', { class: 'mision-cab' },
    el('span', { class: 'mision-num' }, `Misión ${numero}`),
    el('h2', {}, titulo),
    bajada ? el('p', { class: 'bajada' }, bajada) : null,
  );
}

/**
 * Objetivos de la fase, una estrella cada uno. Sin `cumplidos` (al empezar) se muestran pendientes;
 * en el cierre, marcados según lo que se logró.
 */
export function objetivosNodo(cumplidos = null) {
  return el('ul', { class: 'objetivos', 'aria-label': 'Objetivos de la fase' },
    OBJETIVOS.map((o) => {
      const estado = cumplidos == null ? 'pendiente' : cumplidos[o.id] ? 'cumplido' : 'fallido';
      return el('li', { class: `objetivo objetivo-${estado}` },
        estado === 'cumplido' ? icono('chulo', { clase: 'objetivo-marca' }) : el('span', { class: 'objetivo-marca', 'aria-hidden': 'true' }, '★'),
        o.texto);
    }));
}

/** Reglas del juego y objetivos de la fase: van en el briefing de todos los capítulos. */
export function reglasGenerales() {
  return el('div', { class: 'reglas-fase' },
    el('h3', { class: 'reglas-titulo' }, 'Objetivos de la fase'),
    objetivosNodo(),
    el('ul', { class: 'reglas' },
      el('li', {}, `Respuesta incorrecta: revisión técnica de ${millones(COSTO_ERROR)}.`),
      el('li', {}, `Pista: ${millones(COSTO_PISTA)}. Formato o sintaxis inválidos no se cobran.`),
      el('li', {}, `Acierto al primer intento: +${REP_PRIMER_INTENTO} de reputación; con reintentos: +${REP_CON_REINTENTOS}.`),
      el('li', {}, 'Racha: 3 aciertos seguidos al primer intento y sin pista multiplican la reputación ×1,5; 6 seguidos, ×2.'),
    ),
  );
}

/**
 * Cierra la fase: calcula pérdidas y reputación del capítulo, cuenta las estrellas por objetivos,
 * guarda el resumen y lo celebra. Devuelve { perdidas, estrellas, reputacion, cumplidos }.
 */
export function cerrarFase(estado, capitulo, { fondoAlInicio, repAlInicio, aciertos, preguntas, decisionOptima }) {
  const perdidas = enDecimas(fondoAlInicio - estado.fondo);
  const cumplidos = objetivosCumplidos({ perdidas, decisionOptima });
  const estrellas = estrellasPorObjetivos(cumplidos);
  const reputacion = estado.reputacion - repAlInicio;
  estado.completarCapitulo(capitulo, { estrellas, perdidas, reputacion, aciertos, preguntas, decisionOptima: Boolean(decisionOptima) });
  sonar(SONIDO.ESTRELLA);
  if (estrellas === ESTRELLAS_MAX) lanzarConfeti();
  return { perdidas, estrellas, reputacion, cumplidos };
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
