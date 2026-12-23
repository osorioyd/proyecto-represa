// Subir el agua y reforzar la compuerta (reto para crearPregunta con tipo 'reto'): misión 1 del capítulo 6.
// Vista de lado: arrastrando a la izquierda (o con su control) el agua sube y aparecen flechas de presión que crecen con
// la profundidad; a la derecha se arrastra la viga. Con el agua hasta el borde, se califica la viga que reparte la
// fuerza en dos partes iguales.

import { el, numero } from '../../ui/dom.js';
import { crearGrafica, svg } from '../../ui/grafica.js';
import { sonar, SONIDO } from '../../ui/sonido.js';
import { ajustarARejilla } from '../../core/rejilla.js';
import { permitirArrastre, crearBandeja, sacudir } from '../../ui/arrastre.js';
import { COMPUERTA, VIGA, revisarViga } from './logica.js';

const ALTO = COMPUERTA.alto;
const GROSOR_HOJA = 0.18;
const LARGO_POR_METRO = 0.6; // largo de la flecha por metro de profundidad
const ALTURAS_FLECHAS = Array.from({ length: 12 }, (_, k) => 0.125 + 0.25 * k);
const metros = (v) => `${numero(v, 2)} m`;

export function retoCompuerta({ id, enunciado, pista, solucion }) {
  return {
    id,
    tipo: 'reto',
    enunciado,
    montar: (zona, { alEditar }) => montarCompuerta(zona, { id, alEditar }),
    verificar: (valor) => {
      const revision = revisarViga(valor);
      if (revision.estado === 'correcta') return { ok: true, ...revision };
      if (revision.estado === 'incompleta') return { ok: false, noCobrar: true, mensaje: revision.mensaje };
      return { ok: false, ...revision };
    },
    pista,
    solucion,
  };
}

function rectangulo(grafica, x0, y0, x1, y1, clase) {
  const a = grafica.aSvg(x0, y1);
  const b = grafica.aSvg(x1, y0);
  return svg('rect', { x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y, class: clase });
}

function montarCompuerta(zona, { id, alEditar }) {
  let agua = 0;
  let viga = null;
  let bloqueada = false;
  let trazos = [];

  const grafica = crearGrafica({
    dominio: [-2.4, 1.6], rango: [0, 3.4], etiquetaX: 'empuje del agua →', etiquetaY: 'altura (m)', pasoX: 1, pasoY: 0.5,
    descripcion: 'Compuerta vista de lado: a la izquierda el agua, a la derecha la viga de refuerzo',
  });
  grafica.nodo.classList.add('grafica-arrastre');
  grafica.capa.append(rectangulo(grafica, 0, 0, GROSOR_HOJA, ALTO, 'compuerta-hoja'));

  const control = (sufijo, etiqueta, rejilla, alCambiar) => el('input', {
    type: 'range', id: `${id}-${sufijo}`, min: rejilla.min, max: rejilla.max, step: rejilla.paso, value: rejilla.min,
    'aria-label': etiqueta, oninput: (e) => alCambiar(Number(e.target.value)),
  });
  const salidaAgua = el('output', { class: 'valor-n' });
  const salidaViga = el('output', { class: 'valor-n' }, 'sin poner');
  const controlAgua = control('agua', 'Nivel del agua en metros', VIGA.agua, (v) => cambiarAgua(v));
  const controlViga = control('viga', 'Profundidad de la viga en metros', VIGA.profundidad, (v) => cambiarViga(v));
  const bandeja = crearBandeja('La viga reparte la fuerza en dos partes iguales');
  const escenario = el('div', { class: 'lienzo' }, grafica.nodo);

  zona.append(el('div', { class: 'reto-nivel' },
    escenario,
    el('div', { class: 'control' },
      el('label', { for: `${id}-agua`, class: 'control-etiqueta' }, 'Nivel del agua'),
      el('div', { class: 'fila-deslizador' }, controlAgua, salidaAgua),
    ),
    el('div', { class: 'control' },
      el('label', { for: `${id}-viga`, class: 'control-etiqueta' }, 'Profundidad de la viga (bajo el borde superior)'),
      el('div', { class: 'fila-deslizador' }, controlViga, salidaViga),
    ),
    bandeja.nodo,
  ));

  permitirArrastre(grafica.nodo, {
    bloqueado: () => bloqueada,
    alMover: (evento) => {
      const y = grafica.yDeEvento(evento);
      if (grafica.xDeEvento(evento) < 0) cambiarAgua(ajustarARejilla(y, VIGA.agua));
      else cambiarViga(ajustarARejilla(ALTO - y, VIGA.profundidad));
    },
  });

  function cambiarAgua(nivel) {
    if (bloqueada || nivel === agua) return;
    agua = nivel;
    controlAgua.value = String(nivel);
    editado();
  }

  function cambiarViga(profundidad) {
    if (bloqueada || profundidad === viga) return;
    viga = profundidad;
    controlViga.value = String(profundidad);
    editado();
  }

  function editado() {
    bandeja.ocultar();
    sonar(SONIDO.CLIC);
    pintar();
    alEditar();
  }

  /** El agua, las flechas de presión (más largas cuanto más hondo) y la viga. */
  function pintar() {
    trazos.forEach((trazo) => trazo.remove());
    trazos = [];
    if (agua > 0) trazos.push(rectangulo(grafica, -2.3, 0, 0, agua, 'compuerta-agua'));
    for (const y of ALTURAS_FLECHAS.filter((altura) => altura < agua)) {
      const inicio = grafica.aSvg(-LARGO_POR_METRO * (agua - y), y);
      const punta = grafica.aSvg(0, y);
      const flecha = svg('g', { class: 'flecha-presion' });
      flecha.append(
        svg('line', { x1: inicio.x, x2: punta.x - 6, y1: inicio.y, y2: punta.y }),
        svg('polygon', { points: `${punta.x},${punta.y} ${punta.x - 9},${punta.y - 5} ${punta.x - 9},${punta.y + 5}` }),
      );
      trazos.push(flecha);
    }
    if (viga != null) {
      const altura = ALTO - viga;
      trazos.push(rectangulo(grafica, GROSOR_HOJA, altura - 0.06, 0.9, altura + 0.06, 'viga'));
    }
    trazos.forEach((trazo) => grafica.capa.append(trazo));
    salidaAgua.textContent = metros(agua);
    if (viga != null) salidaViga.textContent = metros(viga);
  }

  pintar();
  return {
    valor: () => ({ agua, viga }),
    /** Retoma el agua y la viga guardadas (también las de una pista pedida sin comprobar): sin bandeja. */
    mostrar(guardado) {
      if (typeof guardado?.agua === 'number') { agua = ajustarARejilla(guardado.agua, VIGA.agua); controlAgua.value = String(agua); }
      if (typeof guardado?.viga === 'number') { viga = ajustarARejilla(guardado.viga, VIGA.profundidad); controlViga.value = String(viga); }
      pintar();
    },
    bloquear() {
      bloqueada = true;
      grafica.nodo.classList.add('grafica-bloqueada');
      const revision = revisarViga({ agua, viga });
      if (!bandeja.visible && revision.estado === 'correcta') bandeja.mostrar(revision);
    },
    alCalificar(resultado) {
      if (resultado.ok) bandeja.mostrar(resultado);
      else sacudir(escenario);
    },
  };
}
