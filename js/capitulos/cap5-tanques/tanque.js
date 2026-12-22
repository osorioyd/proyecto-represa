// El tanque hidroneumático en el torno libre (decisión del capítulo 5). El jugador parte del cilindro compacto y
// cambia el largo y los 9 puntos del perfil; el volumen y la lámina se ven en vivo. Solo se puede fabricar si guarda
// 36π m³ (±2 %), y la lámina se paga: jugando se descubre que, para un mismo volumen, la forma redonda gasta menos.

import { el, numero } from '../../ui/dom.js';
import { ajustarARejilla } from '../../core/rejilla.js';
import { TANQUE, revisarTanque } from './logica.js';
import { crearEditor } from './torno.js';
import { crearVista3D } from './torno3d.js';

const m3 = (v) => `${numero(v, 2)} m³`;
const m2 = (v) => `${numero(v, 2)} m²`;
const enPi = (v) => `${numero(v / Math.PI, 1)}π`;
const posiciones = (largo) => Array.from({ length: TANQUE.segmentos + 1 }, (_, k) => (k * largo) / TANQUE.segmentos);

/**
 * @param {object} cfg
 * @param {{largo:number, radios:number[]}|null} cfg.guardado  diseño ya fabricado (al retomar el capítulo)
 * @param {(tanque:{largo:number, radios:number[]}) => void} cfg.alFabricar
 * @returns {{ nodo: HTMLElement, fabricarGuardado(): void }}
 */
export function crearDisenoTanque({ guardado, alFabricar }) {
  const inicial = revisarTanque(guardado).estado === 'invalido' ? TANQUE.plantilla : guardado;
  let largo = inicial.largo;
  const perfil = { id: 'exterior', etiqueta: 'radio', fijos: [], radios: [...inicial.radios] };
  let bloqueado = false;

  const vista = crearVista3D();
  const editor = crearEditor({
    grafica: { dominio: [-0.3, TANQUE.largo.max + 0.3], rango: [-TANQUE.radio.max - 0.3, TANQUE.radio.max + 0.3], etiquetaX: 'x (m)', etiquetaY: 'r (m)', descripcion: 'Perfil del tanque: arrastra los puntos para darle forma' },
    rejilla: TANQUE.radio,
    xs: () => posiciones(largo),
    perfiles: [perfil],
    bloqueado: () => bloqueado,
    alCambiar: () => actualizar(),
  });
  const salidaLargo = el('output', { class: 'valor-n', for: 'cap5-largo' });
  const controlLargo = el('input', {
    type: 'range', id: 'cap5-largo', min: TANQUE.largo.min, max: TANQUE.largo.max, step: TANQUE.largo.paso, value: largo,
    'aria-label': 'Largo del tanque en metros',
    oninput: (e) => { largo = ajustarARejilla(Number(e.target.value), TANQUE.largo); editor.pintar(); actualizar(); },
  });
  const lecturas = { volumen: el('dd'), lamina: el('dd'), equivalente: el('dd') };
  const estadoVolumen = el('p', { class: 'tanque-estado', role: 'status' });
  const botonFabricar = el('button', { type: 'button', class: 'btn btn-pri', onclick: () => pedirConfirmacion() }, 'Fabricar este tanque');
  const botonReiniciar = el('button', { type: 'button', class: 'btn btn-sec', onclick: () => reiniciar() }, 'Volver al cilindro de partida');
  const confirmacion = el('div', { class: 'confirmacion', hidden: true });

  const nodo = el('div', { class: 'reto-torno tanque-torno' },
    el('div', { class: 'torno-mesa' }, editor.nodo, vista.nodo),
    el('div', { class: 'control' },
      el('label', { for: 'cap5-largo', class: 'control-etiqueta' }, 'Largo del tanque'),
      el('div', { class: 'fila-deslizador' }, controlLargo, salidaLargo),
    ),
    el('dl', { class: 'compuerta-lecturas tanque-lecturas' },
      el('dt', {}, `Volumen (se piden 36π ≈ ${m3(TANQUE.volumen)})`), lecturas.volumen,
      el('dt', {}, 'Lámina de acero'), lecturas.lamina,
      el('dt', {}, 'Esa lámina, llevada a 36π m³ exactos'), lecturas.equivalente,
    ),
    estadoVolumen,
    el('div', { class: 'acciones' }, botonFabricar, botonReiniciar),
    confirmacion,
  );

  const disenoActual = () => ({ largo, radios: [...perfil.radios] });

  function actualizar() {
    const revision = revisarTanque(disenoActual());
    salidaLargo.textContent = `${numero(largo, 1)} m`;
    lecturas.volumen.textContent = m3(revision.volumen);
    lecturas.lamina.textContent = `${m2(revision.superficie)} (${enPi(revision.superficie)})`;
    lecturas.equivalente.textContent = revision.laminaEquivalente ? enPi(revision.laminaEquivalente) : '—';
    const listo = revision.estado === 'listo';
    estadoVolumen.className = `tanque-estado ${listo ? 'retro-ok' : 'retro-aviso'}`;
    estadoVolumen.textContent = listo
      ? 'Guarda el volumen pedido: ya se puede fabricar. La lámina se compara llevándola a 36π m³ exactos, y cada m² se paga.'
      : `El volumen debe quedar a ±2 % de 36π (te ${revision.desvio < 0 ? 'falta' : 'sobra'} ${numero(Math.abs(revision.desvio) * 100, 1)} %).`;
    botonFabricar.disabled = bloqueado || !listo;
    confirmacion.hidden = true;
    vista.actualizar({ xs: posiciones(largo), exterior: perfil.radios });
  }

  function reiniciar() {
    if (bloqueado) return;
    largo = TANQUE.plantilla.largo;
    controlLargo.value = String(largo);
    perfil.radios.splice(0, perfil.radios.length, ...TANQUE.plantilla.radios);
    editor.pintar();
    actualizar();
  }

  function pedirConfirmacion() {
    if (revisarTanque(disenoActual()).estado !== 'listo') return;
    confirmacion.hidden = false;
    confirmacion.replaceChildren(
      el('p', {}, 'El taller corta la lámina con este perfil hoy: no se puede cambiar después.'),
      el('div', { class: 'acciones' },
        el('button', { type: 'button', class: 'btn btn-pri', onclick: () => fabricar({ restaurado: false }) }, 'Confirmar diseño'),
        el('button', { type: 'button', class: 'btn btn-sec', onclick: () => { confirmacion.hidden = true; } }, 'Seguir diseñando'),
      ),
    );
  }

  function fabricar({ restaurado }) {
    bloqueado = true;
    editor.bloquear();
    controlLargo.disabled = true;
    botonFabricar.disabled = true;
    botonReiniciar.disabled = true;
    confirmacion.hidden = false;
    confirmacion.replaceChildren(el('p', { class: 'retro retro-ok' }, 'Tanque fabricado. La interventoría medirá la lámina al cierre del capítulo.'));
    alFabricar(disenoActual(), { restaurado });
  }

  actualizar();
  return {
    nodo,
    /** Al retomar el capítulo con un tanque ya fabricado: se muestra bloqueado y se liquida sin volver a pedirlo. */
    fabricarGuardado() { fabricar({ restaurado: true }); },
  };
}
