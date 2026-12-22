// Tender el cable (reto para crearPregunta con tipo 'reto'): misión 4 del capítulo 4.
// El cable cuelga entre dos torres; el jugador arrastra su centro hacia abajo (o usa el control) y el cable toma la
// forma colgante con esa flecha. Al comprobar se califica si la flecha es la del cable de diseño, f(20) − f(0).

import { el, numero } from '../../ui/dom.js';
import { crearGrafica, svg } from '../../ui/grafica.js';
import { sonar, SONIDO } from '../../ui/sonido.js';
import { CABLE, TENDIDO, ajustarARejilla, catenariaConFlecha, revisarTendido } from './logica.js';
import { permitirArrastre, crearBandeja, sacudir } from '../../ui/arrastre.js';

const metros = (v) => `${numero(v, 1)} m`;

export function retoTendido({ id, enunciado, pista, solucion }) {
  return {
    id,
    tipo: 'reto',
    enunciado,
    montar: (zona, { alEditar }) => montarTendido(zona, { id, alEditar }),
    verificar: verificarTendido,
    pista,
    solucion,
  };
}

function verificarTendido(valor) {
  const revision = revisarTendido(valor?.flecha);
  if (revision.estado === 'correcta') return { ok: true, ...revision };
  if (revision.estado === 'incompleta') return { ok: false, noCobrar: true, mensaje: revision.mensaje };
  return { ok: false, ...revision };
}

function montarTendido(zona, { id, alEditar }) {
  const { min, max, paso } = TENDIDO.flecha;
  const { desde, hasta } = CABLE;
  const cima = TENDIDO.alturaTorre;
  let flecha = null;
  let bloqueada = false;
  let trazos = [];

  const grafica = crearGrafica({
    dominio: [-24, 24], rango: [0, 34], etiquetaX: 'x (m)', etiquetaY: 'y (m)', pasoX: 5, pasoY: 5,
    descripcion: 'Dos torres y el cable entre ellas: arrastra el centro del cable hacia abajo para tenderlo',
  });
  grafica.nodo.classList.add('grafica-arrastre');
  for (const x of [desde, hasta]) {
    const pie = grafica.aSvg(x, 0);
    const tope = grafica.aSvg(x, cima);
    grafica.capa.append(svg('line', { x1: pie.x, x2: tope.x, y1: pie.y, y2: tope.y, class: 'torre' }));
  }
  grafica.curva(() => cima, { desde, hasta, clase: 'g-cuerda', pasos: 1 });

  const idControl = `${id}-control`;
  const salida = el('output', { class: 'valor-n', for: idControl }, 'sin tender');
  const control = el('input', {
    type: 'range', id: idControl, min, max, step: paso, value: min, 'aria-label': 'Flecha del cable en metros',
    oninput: (e) => fijar(Number(e.target.value)),
  });
  const bandeja = crearBandeja('Cable tendido: sigue la forma de diseño');
  const escenario = el('div', { class: 'lienzo' }, grafica.nodo);

  zona.append(el('div', { class: 'reto-tendido' },
    escenario,
    el('div', { class: 'control' },
      el('label', { for: idControl, class: 'control-etiqueta' }, 'Flecha del cable (cuánto baja en el centro)'),
      el('div', { class: 'fila-deslizador' }, control, salida),
    ),
    bandeja.nodo,
  ));

  permitirArrastre(grafica.nodo, {
    bloqueado: () => bloqueada,
    alMover: (evento) => {
      const nueva = ajustarARejilla(cima - grafica.yDeEvento(evento), TENDIDO.flecha);
      if (nueva !== flecha) fijar(nueva);
    },
  });

  function fijar(valor) {
    if (bloqueada) return;
    flecha = valor;
    control.value = String(valor);
    bandeja.ocultar();
    sonar(SONIDO.CLIC);
    pintar();
    alEditar();
  }

  /** El cable con la flecha elegida (recto si aún no se tiende) y la cota de la flecha en el centro. */
  function pintar() {
    trazos.forEach((trazo) => trazo.remove());
    trazos = [];
    if (flecha == null) {
      trazos.push(grafica.curva(() => cima, { desde, hasta, clase: 'cable cable-suelto', pasos: 1 }));
      return;
    }
    const { y } = catenariaConFlecha(flecha);
    trazos.push(grafica.curva(y, { desde, hasta, clase: 'cable' }));
    const arriba = grafica.aSvg(0, cima);
    const abajo = grafica.aSvg(0, cima - flecha);
    const cota = svg('line', { x1: arriba.x, x2: abajo.x, y1: arriba.y, y2: abajo.y, class: 'cota-flecha' });
    const manija = svg('circle', { cx: abajo.x, cy: abajo.y, r: 8, class: 'nivel-manija' });
    grafica.capa.append(cota, manija);
    trazos.push(cota, manija);
    salida.textContent = metros(flecha);
  }

  pintar();
  return {
    valor: () => ({ flecha }),
    /** Retoma la flecha guardada (también la de una pista pedida sin comprobar): sin bandeja. */
    mostrar(guardado) {
      const valor = guardado?.flecha;
      if (revisarTendido(valor).estado === 'incompleta') return;
      flecha = valor;
      control.value = String(valor);
      pintar();
    },
    bloquear() {
      bloqueada = true;
      grafica.nodo.classList.add('grafica-bloqueada');
      const revision = revisarTendido(flecha);
      if (!bandeja.visible && revision.estado === 'correcta') bandeja.mostrar(revision);
    },
    alCalificar(resultado) {
      if (resultado.ok) bandeja.mostrar(resultado);
      else sacudir(escenario);
    },
  };
}
