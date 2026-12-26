// Tablero del pueblo (fase 4): imprevistos contra el reloj y encargos de los habitantes, en el mapa de la obra.
// Las reglas viven en core/extras.js y lo jugado se guarda en el estado. Son opcionales: solo dan bonos.

import { el, tex, millones } from './dom.js';
import { icono } from './iconos.js';
import { crearVistaPrevia } from './vistaPrevia.js';
import { sonar, SONIDO } from './sonido.js';
import { verificarValor } from '../core/respuestas.js';
import { INTENTOS_EXTRA, RELOJ_IMPREVISTO, bonoDe, estadoDeExtra, extrasDesbloqueados, segundosRestantes } from '../core/extras.js';

const TIC_RELOJ_MS = 250;
const POCO_TIEMPO = 15; // segundos: desde aquí el reloj se pone en rojo
const MENSAJE_FORMATO = 'No entendí el número. Escribe, por ejemplo, 9, 8/3, 2.667 o 9*pi.';

const textoBono = ({ fondo, reputacion }) => `+${millones(fondo)} y +${reputacion} de reputación`;
const esImprevisto = (extra) => extra.tipo === 'imprevisto';
const quedanIntentos = (registro) => INTENTOS_EXTRA - (registro?.intentos ?? 0);

function formatoReloj(segundos) {
  const total = Math.ceil(segundos);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

const enunciado = (extra) => el('p', { class: 'extra-enunciado' },
  extra.enunciado.map((parte) => (typeof parte === 'string' ? parte : tex(parte.tex))));

function cabeceraDe(extra) {
  const etiqueta = esImprevisto(extra)
    ? [icono('reloj'), `Imprevisto · ${formatoReloj(RELOJ_IMPREVISTO)}`]
    : [icono('casa'), `Encargo · ${extra.quien}`];
  return [el('span', { class: 'extra-tipo' }, etiqueta), el('h3', {}, extra.titulo)];
}

function invitacion(extra) {
  const bono = textoBono(bonoDe(extra));
  return esImprevisto(extra)
    ? `Tienes ${formatoReloj(RELOJ_IMPREVISTO)} desde que lo atiendas, y el reloj sigue aunque salgas del mapa. Si aciertas: ${bono}. Si no alcanzas, no pierdes nada.`
    : `Sin reloj y con ${INTENTOS_EXTRA} intentos. Si aciertas: ${bono}. Si no, no pierdes nada.`;
}

/** Un extra sin bono se quedó sin intentos o, si es un imprevisto, sin tiempo (aún le quedaban intentos). */
const perdioPorTiempo = (registro) => quedanIntentos(registro) > 0;

/** Planteamiento y solución de un extra cerrado: plegados, para que las tarjetas resueltas no crezcan. */
function solucion(extra, { abierta }) {
  return el('details', { class: 'extra-solucion', open: abierta },
    el('summary', {}, 'Ver el planteamiento y la solución'),
    enunciado(extra),
    tex(extra.solucion, { bloque: true }));
}

/**
 * Tarjeta de un extra: se vuelve a pintar en cada cambio (nuevo → en curso → ganado o perdido).
 * @returns {{ nodo: HTMLElement, detener: () => void }}
 */
function crearTarjeta(extra, { estado, ctx, alTerminar }) {
  const nodo = el('li', { class: `extra extra-${extra.tipo}` });
  let reloj = null;
  const registro = () => estado.extras[extra.id];
  const situacion = () => estadoDeExtra(extra, registro(), Date.now());

  function detener() {
    clearInterval(reloj);
    reloj = null;
  }

  function cerrar(resultado) {
    if (!estado.cerrarExtra(extra.id, resultado)) {
      pintar(); // ya estaba cerrado: se muestra como quedó
      return;
    }
    if (resultado === 'ganado') estado.recibirBono(bonoDe(extra), `${esImprevisto(extra) ? 'Imprevisto' : 'Encargo'}: ${extra.titulo}`);
    sonar(resultado === 'ganado' ? SONIDO.ACIERTO : SONIDO.ERROR);
    // Si el reloj se vence mientras el jugador escribe en otra tarjeta, el foco se queda donde está.
    const enfocar = nodo.contains(document.activeElement) || document.activeElement === document.body;
    pintar({ recienCerrado: true, enfocar });
    alTerminar();
  }

  function cuerpoNuevo() {
    const boton = el('button', {
      type: 'button',
      class: 'btn btn-pri',
      onclick: () => {
        estado.empezarExtra(extra.id);
        pintar();
        nodo.querySelector('input')?.focus();
      },
    }, esImprevisto(extra) ? 'Atender el imprevisto' : 'Aceptar el encargo');
    return [el('p', { class: 'extra-ayuda' }, invitacion(extra)), el('div', { class: 'acciones' }, boton)];
  }

  function cuerpoEnCurso() {
    const campo = el('input', {
      type: 'text', class: 'campo', autocomplete: 'off', spellcheck: 'false',
      placeholder: 'Tu respuesta', 'aria-label': `Respuesta: ${extra.titulo}`,
    });
    const vistaPrevia = crearVistaPrevia(ctx.math);
    const retro = el('p', { class: 'retro', role: 'status' });
    const intentos = el('span', { class: 'intentos' });
    const marcarIntentos = () => { intentos.textContent = `Intentos: ${registro()?.intentos ?? 0}/${INTENTOS_EXTRA}`; };
    const avisar = (texto) => {
      retro.className = 'retro retro-error';
      retro.textContent = texto;
    };
    campo.addEventListener('input', () => vistaPrevia.actualizar(campo.value));
    marcarIntentos();

    const formulario = el('form', {
      class: 'extra-form',
      onsubmit: (evento) => {
        evento.preventDefault();
        if (situacion() !== 'en-curso') {
          cerrar('perdido'); // el reloj se venció mientras escribía
          return;
        }
        const revision = verificarValor(ctx.compilar, campo.value, extra.esperado);
        if (revision.ok) {
          cerrar('ganado');
          return;
        }
        if (revision.motivo === 'formato') {
          avisar(revision.mensaje ?? MENSAJE_FORMATO); // un número mal escrito no gasta intentos
          return;
        }
        estado.anotarIntentoExtra(extra.id);
        if (quedanIntentos(registro()) <= 0) {
          cerrar('perdido');
          return;
        }
        sonar(SONIDO.ERROR);
        marcarIntentos();
        avisar(`El cálculo no coincide. Te quedan ${quedanIntentos(registro())}.`);
      },
    },
    el('div', { class: 'fila-campo' }, extra.prefijo ? tex(extra.prefijo) : null, campo),
    vistaPrevia.nodo,
    el('div', { class: 'acciones' }, el('button', { type: 'submit', class: 'btn btn-pri' }, 'Comprobar'), intentos),
    retro);

    return [
      esImprevisto(extra) ? crearReloj() : null,
      enunciado(extra),
      formulario,
    ];
  }

  function crearReloj() {
    const texto = el('strong', {}, formatoReloj(segundosRestantes(extra, registro(), Date.now())));
    const nodoReloj = el('p', { class: 'extra-reloj', role: 'timer', 'aria-label': 'Tiempo que queda' }, icono('reloj'), texto);
    const tic = () => {
      const quedan = segundosRestantes(extra, registro(), Date.now());
      texto.textContent = formatoReloj(quedan);
      nodoReloj.classList.toggle('extra-reloj-urgente', quedan <= POCO_TIEMPO);
      if (quedan <= 0) cerrar('perdido');
    };
    reloj = setInterval(tic, TIC_RELOJ_MS);
    return nodoReloj;
  }

  function cuerpoCerrado(resultado, { recienCerrado, enfocar }) {
    const ganado = resultado === 'ganado';
    const agotoTiempo = !ganado && perdioPorTiempo(registro());
    const mensaje = el('p', { class: `retro ${ganado ? 'retro-ok' : 'retro-error'}`, tabindex: '-1' },
      ganado || agotoTiempo ? icono(ganado ? 'chulo' : 'reloj') : null,
      ganado
        ? `¡Resuelto! Bono cobrado: ${textoBono(bonoDe(extra))}.`
        : `${agotoTiempo ? 'Se acabó el tiempo.' : 'Se acabaron los intentos.'} Sin bono esta vez, y no se cobró nada del fondo.`);
    if (enfocar) queueMicrotask(() => mensaje.focus()); // el campo o el botón que tenía el foco desapareció
    return [mensaje, solucion(extra, { abierta: recienCerrado })];
  }

  function pintar({ recienCerrado = false, enfocar = false } = {}) {
    detener();
    const actual = situacion();
    nodo.dataset.estado = actual;
    const cuerpo = {
      nuevo: cuerpoNuevo,
      'en-curso': cuerpoEnCurso,
    }[actual]?.() ?? cuerpoCerrado(actual, { recienCerrado, enfocar });
    nodo.replaceChildren(...cabeceraDe(extra), ...cuerpo.filter(Boolean));
  }

  // Si el reloj se venció con el jugador fuera del mapa, el imprevisto se cierra al volver a mostrarlo.
  if (situacion() === 'perdido' && !registro()?.resultado) estado.cerrarExtra(extra.id, 'perdido');
  pintar();
  return { nodo, detener };
}

const resumenTablero = (extras, estado) => {
  const ganados = extras.filter((extra) => estado.extras[extra.id]?.resultado === 'ganado').length;
  return `Bonos cobrados: ${ganados} de ${extras.length}.`;
};

/**
 * Sección del mapa con los extras ya desbloqueados, o null si todavía no hay ninguno.
 * @param {object} estado   la partida real (los extras no existen en el modo práctica)
 * @param {object} ctx      { math, compilar }
 * @param {{ alTerminar?: () => void }} opciones   se llama cada vez que un extra se cierra
 * @returns {{ nodo: HTMLElement, detener: () => void } | null}  detener apaga los relojes al dejar el mapa
 */
export function crearTablero(estado, ctx, { alTerminar = () => {} } = {}) {
  const extras = extrasDesbloqueados(estado.capitulos)
    .sort((a, b) => a.tras.localeCompare(b.tras) || Number(!esImprevisto(a)) - Number(!esImprevisto(b)));
  if (extras.length === 0) return null;
  const resumen = el('p', { class: 'tablero-pueblo-resumen' });
  const actualizarResumen = () => { resumen.textContent = resumenTablero(extras, estado); };
  const tarjetas = extras.map((extra) => crearTarjeta(extra, {
    estado,
    ctx,
    alTerminar: () => {
      actualizarResumen();
      alTerminar();
    },
  }));
  actualizarResumen();
  const nodo = el('section', { class: 'tablero-pueblo', 'aria-labelledby': 'tablero-titulo' },
    el('div', { class: 'tablero-pueblo-cab' },
      el('h2', { id: 'tablero-titulo' }, icono('casa'), 'Tablero del pueblo'),
      el('p', {}, 'Al terminar cada fase llegan imprevistos de la obra y encargos de los vecinos. Son opcionales: si aciertas ganas un bono; si fallas, no pierdes nada.'),
      resumen),
    el('ul', { class: 'extras' }, tarjetas.map((t) => t.nodo)));
  return { nodo, detener: () => tarjetas.forEach((t) => t.detener()) };
}
