// La máquina del tiempo (capítulo 6, decisión de la venta). Cada oferta tiene sus pagos sobre una línea de tiempo, uno
// por año. Al arrastrar un pago hacia «Hoy» se encoge por e^(−rt) mientras avanza; al soltarlo en «Hoy» se suma a lo
// que la oferta vale hoy (también con «Traer el siguiente» o «Traer todos», para el teclado). Así se ve por qué la
// suma de los pagos engaña: un peso de dentro de diez años vale mucho menos que uno de hoy.

import { el, millones } from '../../ui/dom.js';
import { crearGrafica, svg } from '../../ui/grafica.js';
import { sonar, SONIDO } from '../../ui/sonido.js';
import { CONTRATOS, OFERTAS, pagosAnuales, valorHoy, valorNominal } from './logica.js';

const MEDIO_ANCHO = 0.38; // medio año: el ancho de cada barra de pago
const FIN_HOY = -0.15; // soltar a la izquierda de esto es traer el pago a hoy
const ESCALA_BARRA = 100; // M COP que llenan la barra de «Vale hoy»
const encogido = ({ t, monto }, posicion) => monto * Math.exp(-CONTRATOS.tasa * (t - Math.max(0, posicion)));

/** @returns {{ nodo: HTMLElement }} */
export function crearMaquinaTiempo() {
  const estados = new Map(OFERTAS.map((o) => [o.id, pagosAnuales(o).map((pago) => ({ ...pago, traido: o.tipo === 'unico' }))]));
  let activa = OFERTAS[1].id;
  let arrastre = null; // { pago, posicion }
  let trazos = [];

  const grafica = crearGrafica({
    dominio: [-1.3, 10.3], rango: [0, 18], etiquetaX: 'años desde hoy', etiquetaY: 'M COP', pasoX: 1, pasoY: 2,
    descripcion: 'Línea de tiempo de los pagos: arrastra cada pago hacia «Hoy» para traerlo al presente',
  });
  grafica.nodo.classList.add('grafica-tiempo');
  const zonaHoy = (() => {
    const a = grafica.aSvg(-1.3, 18);
    const b = grafica.aSvg(FIN_HOY, 0);
    return svg('rect', { x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y, class: 'tiempo-hoy' });
  })();
  const posicionRotulo = grafica.aSvg(-0.72, 16.5);
  const rotuloHoy = svg('text', { x: posicionRotulo.x, y: posicionRotulo.y, 'text-anchor': 'middle', class: 'tiempo-rotulo' });
  rotuloHoy.textContent = 'Hoy';
  grafica.capa.append(zonaHoy, rotuloHoy);

  const pestanas = OFERTAS.map((o) => el('button', {
    type: 'button', class: 'pestana', role: 'tab', 'data-oferta': o.id, onclick: () => elegir(o.id),
  }, o.nombre));
  const lecturas = { traidos: el('dd'), hoy: el('dd'), suma: el('dd') };
  const segmentos = el('span', { class: 'tiempo-segmentos' });
  const nodo = el('div', { class: 'maquina-tiempo' },
    el('div', { class: 'pestanas', role: 'tablist', 'aria-label': 'Ofertas' }, ...pestanas),
    el('div', { class: 'lienzo' }, grafica.nodo),
    el('div', { class: 'acciones' },
      el('button', { type: 'button', class: 'btn btn-sec', onclick: () => traerSiguiente() }, 'Traer el siguiente'),
      el('button', { type: 'button', class: 'btn btn-sec', onclick: () => traerTodos() }, 'Traer todos'),
      el('button', { type: 'button', class: 'btn btn-sec', onclick: () => devolver() }, 'Devolver los pagos'),
    ),
    el('div', { class: 'reserva tiempo-barra' }, el('span', { class: 'reserva-etiqueta' }, 'Vale hoy'), el('span', { class: 'reserva-barra' }, segmentos)),
    el('dl', { class: 'compuerta-lecturas' },
      el('dt', {}, 'Pagos traídos a hoy'), lecturas.traidos,
      el('dt', {}, 'Lo que valen hoy'), lecturas.hoy,
      el('dt', {}, 'Suma de los pagos sin descontar'), lecturas.suma,
    ),
  );

  const pagos = () => estados.get(activa);

  grafica.nodo.addEventListener('pointerdown', (evento) => {
    const x = grafica.xDeEvento(evento);
    const pago = pagos().find((p) => !p.traido && Math.abs(p.t - x) <= MEDIO_ANCHO);
    if (!pago) return;
    arrastre = { pago, posicion: pago.t };
    grafica.nodo.setPointerCapture(evento.pointerId);
    pintar();
  });
  grafica.nodo.addEventListener('pointermove', (evento) => {
    if (!arrastre) return;
    arrastre.posicion = Math.min(arrastre.pago.t, Math.max(-0.9, grafica.xDeEvento(evento)));
    pintar();
  });
  const soltar = () => {
    if (!arrastre) return;
    if (arrastre.posicion < FIN_HOY) traer(arrastre.pago);
    arrastre = null;
    pintar();
  };
  grafica.nodo.addEventListener('pointerup', soltar);
  grafica.nodo.addEventListener('pointercancel', () => { arrastre = null; pintar(); });

  function traer(pago) {
    pago.traido = true;
    sonar(SONIDO.MEDIDA);
  }

  function traerSiguiente() {
    const siguiente = pagos().find((p) => !p.traido);
    if (siguiente) traer(siguiente);
    pintar();
  }

  function traerTodos() {
    pagos().filter((p) => !p.traido).forEach(traer);
    pintar();
  }

  function devolver() {
    const oferta = OFERTAS.find((o) => o.id === activa);
    for (const pago of pagos()) pago.traido = oferta.tipo === 'unico';
    pintar();
  }

  function elegir(id) {
    activa = id;
    arrastre = null;
    pintar();
  }

  const barra = (x0, x1, alto, clase) => {
    const a = grafica.aSvg(x0, alto);
    const b = grafica.aSvg(x1, 0);
    return svg('rect', { x: a.x, y: a.y, width: Math.max(1, b.x - a.x), height: Math.max(0, b.y - a.y), class: clase });
  };

  /** Pagos por traer (el que se arrastra, encogido según su posición), lecturas y la barra de lo que vale hoy. */
  function pintar() {
    trazos.forEach((trazo) => trazo.remove());
    trazos = [];
    for (const pago of pagos().filter((p) => !p.traido)) {
      const posicion = arrastre?.pago === pago ? arrastre.posicion : pago.t;
      trazos.push(barra(posicion - MEDIO_ANCHO, posicion + MEDIO_ANCHO, encogido(pago, posicion), arrastre?.pago === pago ? 'tiempo-pago tiempo-pago-arrastrado' : 'tiempo-pago'));
    }
    trazos.forEach((trazo) => grafica.capa.append(trazo));
    const traidos = pagos().filter((p) => p.traido);
    const hoy = traidos.reduce((suma, p) => suma + valorHoy(p), 0);
    const oferta = OFERTAS.find((o) => o.id === activa);
    lecturas.traidos.textContent = `${traidos.length} de ${pagos().length}`;
    lecturas.hoy.textContent = `≈ ${millones(hoy)}`;
    lecturas.suma.textContent = millones(valorNominal(oferta));
    segmentos.replaceChildren(...traidos.map((p, i) => el('span', {
      class: `tiempo-segmento${i % 2 ? ' tiempo-segmento-par' : ''}`, style: `width: ${(100 * valorHoy(p)) / ESCALA_BARRA}%`,
    })));
    pestanas.forEach((p) => { p.setAttribute('aria-selected', String(p.dataset.oferta === activa)); });
  }

  pintar();
  return { nodo };
}
