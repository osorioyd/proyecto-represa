// Arrastrar el nivel del agua (reto para crearPregunta con tipo 'reto'): misiones 1 y 2 del capítulo 4.
// El jugador sube o baja el agua arrastrando sobre la gráfica (o con el control). El agua llena la región entre el
// nivel y el fondo, sus orillas marcan los límites de la integral y, si pasa el límite (la primera casa del pueblo,
// el borde del revestimiento), se desborda a la vista. Al comprobar se califica el nivel más alto que no desborda.

import { el, tex, numero, numeroTex } from '../../ui/dom.js';
import { crearGrafica, svg } from '../../ui/grafica.js';
import { sonar, SONIDO } from '../../ui/sonido.js';
import { ajustarARejilla, desborda, revisarNivel } from './logica.js';
import { permitirArrastre, crearBandeja, sacudir } from '../../ui/arrastre.js';

const metros = (v) => `${numero(v, 2)} m`;

/**
 * @param {object} cfg
 * @param {object} cfg.config  nivel de logica.js (NIVELES.vaso o NIVELES.canal)
 * @param {object} cfg.escena  lo que se dibuja: { grafica, fondo(grafica), aviso, integral?(h, a), tituloBandeja }
 */
export function retoNivel({ id, config, escena, enunciado, pista, solucion }) {
  return {
    id,
    tipo: 'reto',
    enunciado,
    montar: (zona, { alEditar }) => montarNivel(zona, { id, config, escena, alEditar }),
    verificar: (valor) => verificarNivel(config, valor),
    pista,
    solucion,
  };
}

function verificarNivel(config, valor) {
  const revision = revisarNivel(config, valor?.nivel);
  if (revision.estado === 'correcta') return { ok: true, ...revision };
  if (revision.estado === 'incompleta') return { ok: false, noCobrar: true, mensaje: revision.mensaje };
  return { ok: false, ...revision };
}

function montarNivel(zona, { id, config, escena, alEditar }) {
  const { min, max, paso } = config.nivel;
  let h = null;
  let bloqueada = false;
  let trazos = [];

  const grafica = crearGrafica(escena.grafica);
  grafica.nodo.classList.add('grafica-arrastre');
  escena.fondo(grafica);
  const idControl = `${id}-control`;
  const salida = el('output', { class: 'valor-n', for: idControl }, 'sin mover');
  const control = el('input', {
    type: 'range', id: idControl, min, max, step: paso, value: min, 'aria-label': 'Nivel del agua en metros',
    oninput: (e) => fijar(Number(e.target.value)),
  });
  const lectura = el('div', { class: 'nivel-lectura' });
  const aviso = el('p', { class: 'nivel-aviso', role: 'status' });
  const relleno = el('span', { class: 'reserva-relleno' });
  const reserva = config.reserva
    ? el('div', { class: 'reserva' }, el('span', { class: 'reserva-etiqueta' }, 'Reserva'), el('span', { class: 'reserva-barra' }, relleno))
    : null;
  const bandeja = crearBandeja(escena.tituloBandeja);
  const escenario = el('div', { class: 'lienzo' }, grafica.nodo);

  zona.append(el('div', { class: 'reto-nivel' },
    escenario,
    el('div', { class: 'control' },
      el('label', { for: idControl, class: 'control-etiqueta' }, 'Nivel del agua ', el('em', {}, 'h')),
      el('div', { class: 'fila-deslizador' }, control, salida),
    ),
    reserva,
    lectura,
    aviso,
    bandeja.nodo,
  ));

  permitirArrastre(grafica.nodo, {
    bloqueado: () => bloqueada,
    alMover: (evento) => {
      const nuevo = ajustarARejilla(grafica.yDeEvento(evento), config.nivel);
      if (nuevo !== h) fijar(nuevo);
    },
  });

  function fijar(nivel) {
    if (bloqueada) return;
    h = nivel;
    control.value = String(nivel);
    bandeja.ocultar();
    sonar(SONIDO.CLIC);
    pintar();
    alEditar();
  }

  /** Agua entre el nivel y el fondo, sus orillas y lo que pasa con el límite (casas, borde del revestimiento). */
  function pintar() {
    trazos.forEach((trazo) => trazo.remove());
    trazos = [];
    if (h == null) {
      lectura.replaceChildren(el('p', {}, 'Arrastra sobre la gráfica para subir o bajar el agua.'));
      return;
    }
    const a = config.ancho(h);
    const desbordada = desborda(config, h);
    trazos.push(
      grafica.region(() => h, { g: config.piso, desde: -a, hasta: a, clase: 'g-agua' }),
      grafica.curva(() => h, { desde: -a, hasta: a, clase: 'g-superficie', pasos: 1 }),
    );
    for (const x of [-a, a]) {
      const arriba = grafica.aSvg(x, h);
      const abajo = grafica.aSvg(x, 0);
      const orilla = svg('line', { x1: arriba.x, x2: abajo.x, y1: arriba.y, y2: abajo.y, class: 'g-orilla' });
      grafica.capa.append(orilla);
      trazos.push(orilla);
    }
    const manija = grafica.aSvg(-a, h); // a la izquierda, para no tapar las casas de la ladera derecha
    const punto = svg('circle', { cx: manija.x, cy: manija.y, r: 8, class: 'nivel-manija' });
    grafica.capa.append(punto);
    trazos.push(punto);

    grafica.nodo.classList.toggle('nivel-desborda', desbordada);
    escena.alCambiar?.(h);
    salida.textContent = metros(h);
    aviso.textContent = desbordada ? escena.aviso : '';
    if (reserva) relleno.style.width = `${(100 * config.reserva(h)) / config.reserva(max)}%`;
    lectura.replaceChildren(
      el('p', {}, 'El agua llega de ', tex(`x = -${numeroTex(a, 2)}`), ' a ', tex(`x = ${numeroTex(a, 2)}`), '.'),
      ...(escena.integral ? [tex(escena.integral(h, a), { bloque: true })] : []),
    );
  }

  pintar();
  return {
    valor: () => ({ nivel: h }),
    /** Retoma el nivel guardado (también el de una pista pedida sin comprobar): sin bandeja. */
    mostrar(guardado) {
      const nivel = guardado?.nivel;
      if (revisarNivel(config, nivel).estado === 'incompleta') return;
      h = nivel;
      control.value = String(nivel);
      pintar();
    },
    bloquear() {
      bloqueada = true;
      grafica.nodo.classList.add('grafica-bloqueada');
      const revision = revisarNivel(config, h);
      if (!bandeja.visible && revision.estado === 'correcta') bandeja.mostrar(revision);
    },
    alCalificar(resultado) {
      if (resultado.ok) bandeja.mostrar(resultado);
      else sacudir(escenario);
    },
  };
}
