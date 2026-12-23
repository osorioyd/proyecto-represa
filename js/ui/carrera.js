// Carrera del jugador: insignias que se desbloquean jugando, ascensos de rango, la vitrina del mapa
// y el certificado final. Las reglas viven en core/recompensas.js; aquí solo se celebran y se muestran.

import { el } from './dom.js';
import { icono } from './iconos.js';
import { mostrarAviso } from './aviso.js';
import { sonar, SONIDO } from './sonido.js';
import { lanzarConfeti } from './celebracion.js';
import { descargarCertificado } from './certificado.js';
import { LOGROS, ESTRELLAS_MAXIMAS, logrosNuevos, rangoPorReputacion, estrellasTotales } from '../core/recompensas.js';

const CONFETI_INSIGNIA = 60;

const contextoDeLogros = (estado) => ({
  capitulos: estado.capitulos,
  bitacora: estado.bitacora,
  mejorRacha: estado.perfil.mejorRacha,
  reputacion: estado.reputacion,
});

const buscarLogro = (id) => LOGROS.find((l) => l.id === id);
const insigniasGanadas = (estado) => Object.keys(estado.perfil.logros).length;

function celebrarInsignias(ids) {
  const logros = ids.map(buscarLogro);
  mostrarAviso(logros.length === 1
    ? { titulo: `Insignia desbloqueada: ${logros[0].nombre}`, texto: logros[0].descripcion }
    : { titulo: `¡${logros.length} insignias nuevas!`, texto: logros.map((l) => l.nombre).join(' · ') });
  sonar(SONIDO.LOGRO);
  lanzarConfeti({ cantidad: CONFETI_INSIGNIA });
}

function celebrarAscenso(rango) {
  mostrarAviso({ titulo: '¡Subiste de rango!', texto: `Ahora eres ${rango.nombre}.` });
  sonar(SONIDO.RANGO);
  lanzarConfeti();
}

/**
 * Vigila la partida real: desbloquea insignias y celebra los ascensos de rango.
 * Lo que ya se cumplía al abrir el juego, al cambiar de jugador o al reiniciar (otra partida) se registra en silencio.
 */
export function iniciarCarrera(estado) {
  const desbloquear = () => estado.desbloquearLogros(logrosNuevos(contextoDeLogros(estado), estado.perfil.logros));
  desbloquear();
  let rangoAnterior = rangoPorReputacion(estado.reputacion).actual;
  let partidaAnterior = estado.partida;
  estado.suscribir(() => {
    const { actual } = rangoPorReputacion(estado.reputacion);
    const otraPartida = estado.partida !== partidaAnterior;
    const subio = !otraPartida && actual.desde > rangoAnterior.desde;
    // Se actualizan antes de desbloquear: desbloquear vuelve a avisar a los suscriptores.
    rangoAnterior = actual;
    partidaAnterior = estado.partida;
    if (subio) celebrarAscenso(actual);
    const nuevas = desbloquear();
    if (nuevas.length > 0 && !otraPartida) celebrarInsignias(nuevas);
  });
}

function dato(etiqueta, valor) {
  return el('div', {}, el('dt', {}, etiqueta), el('dd', { class: 'dato' }, String(valor)));
}

function insignia(logro, fecha) {
  const ganada = Boolean(fecha);
  return el('li', {
    class: ganada ? 'logro logro-ganado' : 'logro',
    title: ganada ? `${logro.descripcion} (${fecha})` : logro.descripcion,
  },
  icono(ganada ? 'medalla' : 'candado', { clase: 'logro-icono' }),
  el('span', { class: 'logro-nombre' }, logro.nombre),
  el('span', { class: 'logro-detalle' }, logro.descripcion));
}

/** Vitrina del mapa: rango con su progreso, estrellas, mejor racha e insignias. */
export function seccionCarrera(estado) {
  const { actual, siguiente, progreso, faltan } = rangoPorReputacion(estado.reputacion);
  const porcentaje = Math.round(progreso * 100);
  const { logros, mejorRacha } = estado.perfil;
  return el('section', { class: 'carrera', 'aria-labelledby': 'carrera-titulo' },
    el('div', { class: 'carrera-rango' },
      el('span', { class: 'etiqueta-vista', 'data-tipo': 'actual' }, 'Tu carrera'),
      el('h2', { id: 'carrera-titulo' }, actual.nombre),
      el('div', {
        class: 'carrera-barra', role: 'progressbar', 'aria-label': 'Progreso hacia el siguiente rango',
        'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': porcentaje,
      }, el('span', { style: `width: ${porcentaje}%` })),
      el('p', { class: 'carrera-meta' }, siguiente
        ? `Te faltan ${faltan.toLocaleString('es-CO')} de reputación para ${siguiente.nombre}.`
        : 'Llegaste al rango máximo de la obra.'),
      el('dl', { class: 'lecturas carrera-datos' },
        dato('Estrellas', `${estrellasTotales(estado)} de ${ESTRELLAS_MAXIMAS}`),
        dato('Mejor racha', mejorRacha),
        dato('Insignias', `${insigniasGanadas(estado)} de ${LOGROS.length}`)),
    ),
    el('ul', { class: 'logros', 'aria-label': 'Insignias' }, LOGROS.map((l) => insignia(l, logros[l.id]))),
  );
}

function datosCertificado(estado) {
  return {
    nombre: estado.perfil.nombre,
    rango: rangoPorReputacion(estado.reputacion).actual.nombre,
    estrellas: estrellasTotales(estado),
    estrellasMaximas: ESTRELLAS_MAXIMAS,
    reputacion: estado.reputacion,
    fondoFinal: estado.fondo,
    insignias: insigniasGanadas(estado),
    insigniasTotales: LOGROS.length,
    fecha: new Date(),
  };
}

/** Nombre del jugador y botón para descargar el certificado "Ingeniero(a) del Río" en PNG. */
export function bloqueCertificado(estado) {
  const campo = el('input', {
    type: 'text', class: 'campo', maxlength: 40, autocomplete: 'name', value: estado.perfil.nombre,
    placeholder: 'Tu nombre', 'aria-label': 'Nombre para el certificado',
  });
  const resultado = el('p', { class: 'retro', role: 'status' });
  const boton = el('button', {
    type: 'button', class: 'btn btn-pri',
    onclick: async () => {
      estado.ponerNombre(campo.value);
      campo.value = estado.perfil.nombre;
      boton.disabled = true;
      const listo = await descargarCertificado(datosCertificado(estado));
      boton.disabled = false;
      resultado.className = listo ? 'retro retro-ok' : 'retro retro-error';
      resultado.textContent = listo ? '¡Certificado descargado!' : 'Este navegador no pudo generar el certificado.';
    },
  }, 'Descargar certificado');
  return el('div', { class: 'certificado' },
    el('h3', {}, 'Tu certificado de Ingeniero(a) del Río'),
    el('p', {}, 'Escribe tu nombre como quieres que aparezca. Solo se guarda en este navegador.'),
    el('div', { class: 'fila-campo' }, campo, boton),
    resultado);
}
