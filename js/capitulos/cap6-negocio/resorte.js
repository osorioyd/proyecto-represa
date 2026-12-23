// Comprimir el resorte arrastrando (reto para crearPregunta con tipo 'reto'): misión 2 del capítulo 6.
// El resorte del vertedero ya está comprimido 0,2 m; el jugador lo comprime más arrastrando sobre la gráfica de
// F(x) = kx (o con el control). El área bajo F desde 0,2 m se sombrea y una barra acumula el trabajo, sin cifras:
// cada cuadro de la gráfica vale 100 J. Se califica hasta dónde llega con los 500 J de una creciente pequeña.

import { el, numero } from '../../ui/dom.js';
import { crearGrafica, svg } from '../../ui/grafica.js';
import { sonar, SONIDO } from '../../ui/sonido.js';
import { ajustarARejilla } from '../../core/rejilla.js';
import { permitirArrastre, crearBandeja, sacudir } from '../../ui/arrastre.js';
import { RESORTE, RETO_RESORTE, trabajoEntre, revisarResorte } from './logica.js';

const { compresion } = RETO_RESORTE;
const fuerzaKN = (x) => (RESORTE.k * x) / 1000;
const VUELTAS = 9;

export function retoResorte({ id, enunciado, pista, solucion }) {
  return {
    id,
    tipo: 'reto',
    enunciado,
    montar: (zona, { alEditar }) => montarResorte(zona, { id, alEditar }),
    verificar: (valor) => {
      const revision = revisarResorte(valor);
      if (revision.estado === 'correcta') return { ok: true, ...revision };
      if (revision.estado === 'incompleta') return { ok: false, noCobrar: true, mensaje: revision.mensaje };
      return { ok: false, ...revision };
    },
    pista,
    solucion,
  };
}

/** Resorte visto de lado entre la pared y la placa de la compuerta: más corto cuanto más comprimido. */
function crearDibujoResorte() {
  const nodo = svg('svg', { viewBox: '0 0 320 70', class: 'resorte-dibujo', 'aria-hidden': 'true' });
  const espiral = svg('polyline', { class: 'resorte-espiral' });
  const placa = svg('rect', { y: 8, width: 10, height: 54, class: 'resorte-placa' });
  nodo.append(svg('rect', { x: 0, y: 4, width: 12, height: 62, class: 'resorte-pared' }), espiral, placa);
  return {
    nodo,
    comprimir(x) {
      const fin = 290 - (x - compresion.min) * 600;
      const paso = (fin - 12) / (VUELTAS * 2);
      const puntos = [[12, 35]];
      for (let i = 1; i < VUELTAS * 2; i += 1) puntos.push([12 + i * paso, i % 2 ? 12 : 58]);
      puntos.push([fin, 35]);
      espiral.setAttribute('points', puntos.map(([a, b]) => `${a.toFixed(1)},${b}`).join(' '));
      placa.setAttribute('x', fin.toFixed(1));
    },
  };
}

function montarResorte(zona, { id, alEditar }) {
  let x = null;
  let bloqueada = false;
  let trazos = [];

  const grafica = crearGrafica({
    dominio: [0, 0.47], rango: [0, 10], etiquetaX: 'x (m)', etiquetaY: 'F (kN)', pasoX: 0.1, pasoY: 1,
    descripcion: 'Fuerza del resorte según la compresión: arrastra para comprimirlo',
  });
  grafica.nodo.classList.add('grafica-arrastre-x');
  grafica.curva(fuerzaKN, { desde: 0, hasta: 0.47 });
  const resorte = crearDibujoResorte();
  const idControl = `${id}-control`;
  const salida = el('output', { class: 'valor-n', for: idControl }, 'x = 0,20 m');
  const control = el('input', {
    type: 'range', id: idControl, min: compresion.min, max: compresion.max, step: compresion.paso, value: compresion.min,
    'aria-label': 'Compresión del resorte en metros', oninput: (e) => cambiar(Number(e.target.value)),
  });
  const relleno = el('span', { class: 'reserva-relleno trabajo-relleno' });
  const bandeja = crearBandeja('El área bajo F(x) da el trabajo');
  const escenario = el('div', { class: 'lienzo' }, grafica.nodo);

  zona.append(el('div', { class: 'reto-nivel' },
    resorte.nodo,
    escenario,
    el('div', { class: 'control' },
      el('label', { for: idControl, class: 'control-etiqueta' }, 'Compresión del resorte'),
      el('div', { class: 'fila-deslizador' }, control, salida),
    ),
    el('div', { class: 'reserva' }, el('span', { class: 'reserva-etiqueta' }, 'Trabajo acumulado'), el('span', { class: 'reserva-barra' }, relleno)),
    bandeja.nodo,
  ));

  permitirArrastre(grafica.nodo, {
    bloqueado: () => bloqueada,
    alMover: (evento) => cambiar(ajustarARejilla(grafica.xDeEvento(evento), compresion)),
  });

  function cambiar(valor) {
    if (bloqueada || valor === x) return;
    x = valor;
    control.value = String(valor);
    bandeja.ocultar();
    sonar(SONIDO.CLIC);
    pintar();
    alEditar();
  }

  /** Área bajo F de 0,2 m a x, la línea de la compresión, el resorte y la barra del trabajo. */
  function pintar() {
    trazos.forEach((trazo) => trazo.remove());
    trazos = [];
    const actual = x ?? compresion.min;
    if (actual > compresion.min) trazos.push(grafica.region(fuerzaKN, { desde: compresion.min, hasta: actual, clase: 'g-corte' }));
    const arriba = grafica.aSvg(actual, fuerzaKN(actual));
    const abajo = grafica.aSvg(actual, 0);
    const marca = svg('line', { x1: abajo.x, x2: arriba.x, y1: abajo.y, y2: arriba.y, class: 'g-cierre' });
    const manija = svg('circle', { cx: arriba.x, cy: arriba.y, r: 8, class: 'nivel-manija' });
    grafica.capa.append(marca, manija);
    trazos.push(marca, manija);
    resorte.comprimir(actual);
    relleno.style.width = `${(100 * trabajoEntre(compresion.min, actual)) / trabajoEntre(compresion.min, compresion.max)}%`;
    salida.textContent = `x = ${numero(actual, 2)} m`;
  }

  pintar();
  return {
    valor: () => ({ x }),
    /** Retoma la compresión guardada (también la de una pista pedida sin comprobar): sin bandeja. */
    mostrar(guardado) {
      if (typeof guardado?.x !== 'number') return;
      x = ajustarARejilla(guardado.x, compresion);
      control.value = String(x);
      pintar();
    },
    bloquear() {
      bloqueada = true;
      grafica.nodo.classList.add('grafica-bloqueada');
      const revision = revisarResorte({ x });
      if (!bandeja.visible && revision.estado === 'correcta') bandeja.mostrar(revision);
    },
    alCalificar(resultado) {
      if (resultado.ok) bandeja.mostrar(resultado);
      else sacudir(escenario);
    },
  };
}
