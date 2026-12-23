// El deslizador de la tarifa (reto para crearPregunta con tipo 'reto'): misión 3 del capítulo 6.
// El jugador sube o baja el precio arrastrando sobre la gráfica (o con el control). Se vende lo menor entre lo que pide
// el pueblo y lo que ofrece la central: las áreas EC y EP cambian, una zona gris muestra lo que se pierde para todos, y
// el alcalde y la empresa reaccionan con su cara. Se califica la tarifa justa: la del equilibrio.

import { el, numero } from '../../ui/dom.js';
import { crearGrafica, svg } from '../../ui/grafica.js';
import { sonar, SONIDO } from '../../ui/sonido.js';
import { ajustarARejilla } from '../../core/rejilla.js';
import { permitirArrastre, crearBandeja, sacudir } from '../../ui/arrastre.js';
import { MERCADO, TARIFA, mercadoConPrecio, revisarTarifa, satisfaccion } from './logica.js';

const ANIMO = Object.freeze(['Molesto', 'Inconforme', 'Contento', 'Feliz']);
const SONRISA = Object.freeze([-9, -4, 4, 10]); // curvatura de la boca según el ánimo

export function retoTarifa({ id, enunciado, pista, solucion }) {
  return {
    id,
    tipo: 'reto',
    enunciado,
    montar: (zona, { alEditar }) => montarTarifa(zona, { id, alEditar }),
    verificar: (valor) => {
      const revision = revisarTarifa(valor);
      if (revision.estado === 'correcta') return { ok: true, ...revision };
      if (revision.estado === 'incompleta') return { ok: false, noCobrar: true, mensaje: revision.mensaje };
      return { ok: false, ...revision };
    },
    pista,
    solucion,
  };
}

/** Cara que cambia de gesto: la boca sonríe más cuanto más gana su dueño. */
function crearCara(titulo) {
  const boca = svg('path', { class: 'cara-boca' });
  const dibujo = svg('svg', { viewBox: '0 0 60 60', class: 'cara', 'aria-hidden': 'true' });
  dibujo.append(
    svg('circle', { cx: 30, cy: 30, r: 26, class: 'cara-fondo' }),
    svg('circle', { cx: 21, cy: 24, r: 3, class: 'cara-ojo' }),
    svg('circle', { cx: 39, cy: 24, r: 3, class: 'cara-ojo' }),
    boca,
  );
  const animo = el('span', { class: 'cara-animo' });
  const nodo = el('figure', { class: 'cara-tarjeta' }, dibujo, el('figcaption', {}, el('strong', {}, titulo), animo));
  return {
    nodo,
    mostrar(nivel) {
      boca.setAttribute('d', `M18 40 Q30 ${40 + (nivel == null ? 0 : SONRISA[nivel])} 42 40`); // sin tarifa, gesto neutro
      nodo.dataset.animo = String(nivel ?? '');
      animo.textContent = nivel == null ? '' : ANIMO[nivel];
    },
  };
}

function montarTarifa(zona, { id, alEditar }) {
  const { precio: rejilla } = TARIFA;
  const { demanda, oferta, cantidad, excedenteConsumidor, excedenteProductor } = MERCADO;
  let precio = null;
  let bloqueada = false;
  let trazos = [];

  const grafica = crearGrafica({
    dominio: [0, 32], rango: [0, 55], etiquetaX: 'q (MWh/mes)', etiquetaY: 'P', pasoX: 5, pasoY: 5,
    descripcion: 'Oferta y demanda de energía: arrastra para mover la tarifa',
  });
  grafica.nodo.classList.add('grafica-arrastre');
  grafica.curva(demanda, { desde: 0, hasta: 32, clase: 'g-curva g-curva-a' });
  grafica.curva(oferta, { desde: 0, hasta: 32, clase: 'g-curva g-curva-b' });
  const alcalde = crearCara('El alcalde (el pueblo)');
  const empresa = crearCara('La empresa (la central)');
  const idControl = `${id}-control`;
  const salida = el('output', { class: 'valor-n', for: idControl }, 'sin fijar');
  const control = el('input', {
    type: 'range', id: idControl, min: rejilla.min, max: rejilla.max, step: rejilla.paso, value: rejilla.min,
    'aria-label': 'Tarifa en miles de pesos por MWh', oninput: (e) => cambiar(Number(e.target.value)),
  });
  const venta = el('p', { class: 'tarifa-venta' });
  const bandeja = crearBandeja('La tarifa justa: el mercado en equilibrio');
  const escenario = el('div', { class: 'lienzo' }, grafica.nodo);

  zona.append(el('div', { class: 'reto-nivel' },
    el('div', { class: 'tarifa-mesa' }, escenario, el('div', { class: 'tarifa-caras' }, alcalde.nodo, empresa.nodo)),
    el('div', { class: 'control' },
      el('label', { for: idControl, class: 'control-etiqueta' }, 'Tarifa (miles de pesos por MWh)'),
      el('div', { class: 'fila-deslizador' }, control, salida),
    ),
    el('ul', { class: 'leyenda-nivel' },
      el('li', {}, el('span', { class: 'muestra-area muestra-relleno', 'aria-hidden': 'true' }), 'Lo que ahorra el pueblo (EC)'),
      el('li', {}, el('span', { class: 'muestra-area muestra-corte', 'aria-hidden': 'true' }), 'Lo que gana de más la central (EP)'),
      el('li', {}, el('span', { class: 'muestra-area muestra-perdida', 'aria-hidden': 'true' }), 'Lo que se pierde para todos'),
    ),
    venta,
    bandeja.nodo,
  ));

  permitirArrastre(grafica.nodo, {
    bloqueado: () => bloqueada,
    alMover: (evento) => cambiar(ajustarARejilla(grafica.yDeEvento(evento), rejilla)),
  });

  function cambiar(valor) {
    if (bloqueada || valor === precio) return;
    precio = valor;
    control.value = String(valor);
    bandeja.ocultar();
    sonar(SONIDO.CLIC);
    pintar();
    alEditar();
  }

  /** Áreas EC, EP y la pérdida con la tarifa actual, la línea del precio y las caras. */
  function pintar() {
    trazos.forEach((trazo) => trazo.remove());
    trazos = [];
    if (precio == null) {
      alcalde.mostrar(null);
      empresa.mostrar(null);
      venta.textContent = 'Arrastra sobre la gráfica para fijar la tarifa.';
      return;
    }
    const { q, ec, ep } = mercadoConPrecio(precio);
    trazos.push(
      grafica.region(demanda, { g: () => precio, desde: 0, hasta: q, clase: 'g-relleno' }),
      grafica.region(() => precio, { g: oferta, desde: 0, hasta: q, clase: 'g-corte' }),
    );
    if (q < cantidad - 1e-9) trazos.push(grafica.region(demanda, { g: oferta, desde: q, hasta: cantidad, clase: 'g-perdida' }));
    trazos.push(grafica.curva(() => precio, { desde: 0, hasta: 32, clase: 'g-nivel', pasos: 1 }));
    const manija = grafica.aSvg(31, precio);
    const punto = svg('circle', { cx: manija.x, cy: manija.y, r: 8, class: 'nivel-manija' });
    grafica.capa.append(punto);
    trazos.push(punto);
    alcalde.mostrar(satisfaccion(ec, excedenteConsumidor));
    empresa.mostrar(satisfaccion(ep, excedenteProductor));
    salida.textContent = numero(precio, 1);
    venta.textContent = `Con esta tarifa se venden ${numero(q, 1)} MWh al mes.`;
  }

  pintar();
  return {
    valor: () => ({ precio }),
    /** Retoma la tarifa guardada (también la de una pista pedida sin comprobar): sin bandeja. */
    mostrar(guardado) {
      if (typeof guardado?.precio !== 'number') return;
      precio = ajustarARejilla(guardado.precio, rejilla);
      control.value = String(precio);
      pintar();
    },
    bloquear() {
      bloqueada = true;
      grafica.nodo.classList.add('grafica-bloqueada');
      const revision = revisarTarifa({ precio });
      if (!bandeja.visible && revision.estado === 'correcta') bandeja.mostrar(revision);
    },
    alCalificar(resultado) {
      if (resultado.ok) bandeja.mostrar(resultado);
      else sacudir(escenario);
    },
  };
}
