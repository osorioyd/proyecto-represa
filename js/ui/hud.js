// HUD superior: fondo de contingencia, reputación y botón de tema.
// Cada gasto o ganancia aparece como una cifra flotante para que el jugador vea el efecto de sus decisiones.

import { FONDO_INICIAL } from '../core/estado.js';
import { el, millones } from './dom.js';
import { alternarTema, temaActual, TEMA, EVENTO_TEMA } from './tema.js';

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
  let anterior = { fondo: estado.fondo, reputacion: estado.reputacion };

  function pintar() {
    const porcentaje = Math.max(0, Math.min(100, (estado.fondo / FONDO_INICIAL) * 100));
    valorFondo.textContent = millones(estado.fondo);
    barraFondo.style.width = `${porcentaje}%`;
    barraFondo.dataset.nivel = nivelDelFondo(porcentaje);
    valorReputacion.textContent = estado.reputacion.toLocaleString('es-CO');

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
  estado.suscribir(pintar);
  pintar();
}
