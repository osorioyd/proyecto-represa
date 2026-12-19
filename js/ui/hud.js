// HUD superior: fondo de contingencia, reputación, rango, racha y botones de sonido y tema.
// Cada gasto o ganancia aparece como una cifra flotante para que el jugador vea el efecto de sus decisiones.

import { FONDO_INICIAL } from '../core/estado.js';
import { rangoPorReputacion } from '../core/recompensas.js';
import { el, millones } from './dom.js';
import { alternarTema, temaActual, TEMA, EVENTO_TEMA } from './tema.js';
import { alternarSonido, sonidoActivo, EVENTO_SONIDO } from './sonido.js';
import { EVENTO_RACHA } from './racha.js';

const NIVEL_ALTO = 50; // % del fondo inicial
const NIVEL_MEDIO = 20;
const DURACION_DELTA_MS = 1600;
const CAMBIO_MINIMO = 0.005;

const nivelDelFondo = (porcentaje) => {
  if (porcentaje > NIVEL_ALTO) return 'alto';
  if (porcentaje > NIVEL_MEDIO) return 'medio';
  return 'bajo';
};

function mostrarDelta(item, texto, tipo) {
  const chip = el('span', { class: `delta delta-${tipo}`, 'aria-hidden': 'true' }, texto);
  item.append(chip);
  setTimeout(() => chip.remove(), DURACION_DELTA_MS);
}

function pulsar(nodo) {
  nodo.classList.remove('pulso');
  void nodo.offsetWidth; // reinicia la animación aunque ya estuviera corriendo
  nodo.classList.add('pulso');
}

/** Publica la altura del HUD en --alto-hud para que otros elementos fijos se ubiquen debajo. */
function publicarAltura(hud) {
  const actualizar = () => document.documentElement.style.setProperty('--alto-hud', `${hud.offsetHeight}px`);
  new ResizeObserver(actualizar).observe(hud);
  actualizar();
}

function conectarBotonTema(boton) {
  const sincronizar = () => {
    const oscuro = temaActual() === TEMA.OSCURO;
    boton.setAttribute('aria-pressed', String(oscuro));
    boton.setAttribute('aria-label', oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
    boton.title = boton.getAttribute('aria-label');
  };
  boton.addEventListener('click', alternarTema);
  document.addEventListener(EVENTO_TEMA, sincronizar);
  sincronizar();
}

function conectarBotonSonido(boton) {
  const sincronizar = () => {
    const activo = sonidoActivo();
    boton.dataset.activo = String(activo);
    boton.setAttribute('aria-pressed', String(activo));
    boton.setAttribute('aria-label', activo ? 'Silenciar los sonidos' : 'Activar los sonidos');
    boton.title = boton.getAttribute('aria-label');
  };
  boton.addEventListener('click', alternarSonido);
  document.addEventListener(EVENTO_SONIDO, sincronizar);
  sincronizar();
}

function nivelDeRacha(multiplicador) {
  if (multiplicador >= 2) return 'alto';
  return multiplicador > 1 ? 'medio' : 'base';
}

/** Chip de la racha: solo aparece dentro de un capítulo, con al menos un acierto limpio seguido. */
function conectarRacha(chip, texto) {
  document.addEventListener(EVENTO_RACHA, ({ detail: { racha, multiplicador } }) => {
    chip.hidden = !racha;
    if (!racha) return;
    const bono = multiplicador > 1 ? ` · ×${multiplicador.toLocaleString('es-CO')}` : '';
    texto.textContent = `Racha ${racha}${bono}`;
    chip.dataset.nivel = nivelDeRacha(multiplicador);
    pulsar(chip);
  });
}

function pintarRango(reputacion, { item, nombre, barra }) {
  const { actual, siguiente, progreso, faltan } = rangoPorReputacion(reputacion);
  nombre.textContent = actual.nombre;
  barra.style.width = `${Math.round(progreso * 100)}%`;
  item.title = siguiente
    ? `Faltan ${faltan.toLocaleString('es-CO')} de reputación para ${siguiente.nombre}`
    : 'Rango máximo alcanzado';
}

/**
 * @param {ReturnType<import('../core/estado.js').crearEstado>} estado
 * @param {{ alQuebrar: () => void }} opciones
 */
export function iniciarHud(estado, { alQuebrar }) {
  const hud = document.querySelector('.hud');
  const valorFondo = document.getElementById('hud-fondo');
  const barraFondo = document.getElementById('hud-barra');
  const valorReputacion = document.getElementById('hud-reputacion');
  const itemFondo = valorFondo.closest('.hud-item');
  const itemReputacion = valorReputacion.closest('.hud-item');
  const rango = {
    item: document.getElementById('hud-rango-item'),
    nombre: document.getElementById('hud-rango'),
    barra: document.getElementById('hud-rango-barra'),
  };
  let anterior = { fondo: estado.fondo, reputacion: estado.reputacion };

  function pintar() {
    const porcentaje = Math.max(0, Math.min(100, (estado.fondo / FONDO_INICIAL) * 100));
    valorFondo.textContent = millones(estado.fondo);
    barraFondo.style.width = `${porcentaje}%`;
    barraFondo.dataset.nivel = nivelDelFondo(porcentaje);
    valorReputacion.textContent = estado.reputacion.toLocaleString('es-CO');
    pintarRango(estado.reputacion, rango);

    const gasto = anterior.fondo - estado.fondo;
    const ganancia = estado.reputacion - anterior.reputacion;
    if (gasto > CAMBIO_MINIMO) {
      mostrarDelta(itemFondo, `−${millones(gasto)}`, 'baja');
      pulsar(itemFondo);
    }
    if (ganancia > 0) {
      mostrarDelta(itemReputacion, `+${ganancia.toLocaleString('es-CO')}`, 'sube');
      pulsar(itemReputacion);
    }
    anterior = { fondo: estado.fondo, reputacion: estado.reputacion };
    if (estado.enQuiebra) alQuebrar();
  }

  publicarAltura(hud);
  conectarBotonTema(document.getElementById('boton-tema'));
  conectarBotonSonido(document.getElementById('boton-sonido'));
  conectarRacha(document.getElementById('hud-racha'), document.getElementById('hud-racha-texto'));
  estado.suscribir(pintar);
  pintar();
}
