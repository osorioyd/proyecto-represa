// Engranajes de límites (reto para crearPregunta con tipo 'reto'). Cada límite de la integral es un par de engranajes:
// el fijo lleva el límite original y el del jugador, la variable nueva. Se gira (arrastrando, con un clic, con los
// botones o con las flechas del teclado) hasta el valor que debe encajar, y la integral se rearma en vivo con los
// límites elegidos. Al comprobar, si
// todos encajan los engranajes giran juntos y la bandeja muestra la integral nueva; si no, los que no encajan rechinan.

import { el, tex } from '../../ui/dom.js';
import { svg } from '../../ui/grafica.js';
import { sonar, SONIDO } from '../../ui/sonido.js';
import { revisarEngranajes, dienteElegido } from './logica.js';

const SIN_GIRAR = '?';
const TEX_SIN_GIRAR = '\\square';
const FIJO = Object.freeze({ x: 46, y: 60, radio: 32, dientes: 9 });
const MOVIL = Object.freeze({ x: 120, y: 60, radio: 40, dientes: 11 });
const RADIO_ETIQUETAS = 27;
const ALTO_DIENTE = 4;
const UMBRAL_CLIC_GRADOS = 4;
/** Flechas del teclado con el foco en los botones de un engranaje: derecha o arriba avanzan, izquierda o abajo retroceden. */
const TECLAS_GIRO = new Map([['ArrowRight', 1], ['ArrowUp', 1], ['ArrowLeft', -1], ['ArrowDown', -1]]);

/** Configuración completa de una pregunta-reto con engranajes de límites. */
export function retoEngranajes({ id, config, enunciado, pista, solucion }) {
  return {
    id,
    tipo: 'reto',
    enunciado,
    montar: (zona, { alEditar }) => montarEngranajes(zona, config, alEditar),
    verificar: (valor) => verificarEngranajes(config, valor),
    pista,
    solucion,
  };
}

/** Traduce la revisión al contrato de crearPregunta: un engranaje sin girar no se cobra; uno que rechina sí. */
function verificarEngranajes(config, valor) {
  const revision = revisarEngranajes(config, valor);
  if (revision.estado === 'correcta') return { ok: true, ...revision };
  if (revision.estado === 'incompleta') return { ok: false, noCobrar: true, mensaje: revision.mensaje };
  return { ok: false, ...revision };
}

/** Contorno de un engranaje con dientes trapezoidales alrededor del círculo de radio `radio`. */
function contornoEngranaje({ x, y, radio, dientes }) {
  const puntos = [];
  const medioDiente = Math.PI / dientes;
  for (let k = 0; k < dientes; k += 1) {
    const centro = (2 * Math.PI * k) / dientes;
    for (const [desfase, r] of [[-0.5, radio - ALTO_DIENTE], [-0.25, radio + ALTO_DIENTE], [0.25, radio + ALTO_DIENTE], [0.5, radio - ALTO_DIENTE]]) {
      const angulo = centro + desfase * medioDiente;
      puntos.push(`${(x + r * Math.sin(angulo)).toFixed(1)},${(y - r * Math.cos(angulo)).toFixed(1)}`);
    }
  }
  return `M${puntos.join('L')}Z`;
}

/**
 * Engranaje dibujado: el grupo exterior gira con la elección; el interior, en la animación de encaje o de rechinar.
 * El fijo no lleva eje visible porque en su centro va escrito el límite original.
 */
function crearEngranaje(centro, clase, { conEje }) {
  const exterior = svg('g', { class: clase });
  const interior = svg('g', { class: 'engranaje-giro' });
  interior.append(svg('path', { d: contornoEngranaje(centro), class: 'engranaje-cuerpo' }));
  if (conEje) interior.append(svg('circle', { cx: centro.x, cy: centro.y, r: 5, class: 'engranaje-eje' }));
  exterior.append(interior);
  for (const grupo of [exterior, interior]) grupo.style.transformOrigin = `${centro.x}px ${centro.y}px`;
  return { exterior, interior };
}

/** Un límite: engranaje fijo con el valor original y engranaje del jugador con los valores posibles. */
function crearPar(par, { alGirar, bloqueado }) {
  const etiquetas = [SIN_GIRAR, ...par.dientes.map((d) => d.texto)];
  const paso = 360 / etiquetas.length;
  let indice = 0;
  let angulo = 0;

  const fijo = crearEngranaje(FIJO, 'engranaje-fijo', { conEje: false });
  const movil = crearEngranaje(MOVIL, 'engranaje-movil', { conEje: true });
  etiquetas.forEach((texto, i) => {
    const nodo = svg('text', {
      x: MOVIL.x, y: MOVIL.y - RADIO_ETIQUETAS + 4, 'text-anchor': 'middle', class: 'engranaje-etiqueta',
      transform: `rotate(${i * paso} ${MOVIL.x} ${MOVIL.y})`,
    });
    nodo.textContent = texto;
    movil.interior.append(nodo);
  });
  const origen = svg('text', { x: FIJO.x, y: FIJO.y + 4, 'text-anchor': 'middle', class: 'engranaje-origen' });
  origen.textContent = par.origen;
  const ventana = svg('rect', { x: MOVIL.x - 16, y: MOVIL.y - RADIO_ETIQUETAS - 11, width: 32, height: 19, rx: 4, class: 'engranaje-ventana' });
  const dibujo = svg('svg', { viewBox: '0 0 170 120', class: 'engranajes-dibujo', 'aria-hidden': 'true' });
  dibujo.append(fijo.exterior, movil.exterior, origen, ventana);

  const salida = el('output', { class: 'engranaje-valor', 'aria-live': 'polite' });
  const boton = (direccion, simbolo, texto, atajos) => el('button', {
    type: 'button', class: 'btn btn-sec girar', 'aria-label': `${texto}: ${par.etiqueta}`, 'aria-keyshortcuts': atajos,
    onclick: () => girar(direccion),
  }, simbolo);
  const alTeclear = (evento) => {
    if (!TECLAS_GIRO.has(evento.key)) return;
    evento.preventDefault(); // las flechas no desplazan la página mientras se gira
    girar(TECLAS_GIRO.get(evento.key));
  };
  const nodo = el('div', { class: 'par-engranajes', 'data-par': par.id },
    el('p', { class: 'par-titulo' }, par.etiqueta, el('span', {}, ` · ${par.origen}`)),
    dibujo,
    el('div', { class: 'par-controles', onkeydown: alTeclear },
      boton(-1, '◀', 'Girar hacia atrás', 'ArrowLeft ArrowDown'), salida, boton(1, '▶', 'Girar hacia adelante', 'ArrowRight ArrowUp')),
  );

  function pintar() {
    movil.exterior.style.transform = `rotate(${angulo}deg)`;
    fijo.exterior.style.transform = `rotate(${(-angulo * MOVIL.radio) / FIJO.radio}deg)`;
    salida.textContent = `${par.variable} = ${etiquetas[indice]}`;
  }

  function girar(pasos) {
    if (bloqueado() || pasos === 0) return;
    indice = (((indice + pasos) % etiquetas.length) + etiquetas.length) % etiquetas.length;
    angulo -= pasos * paso; // el ángulo se acumula para que el engranaje no se devuelva al dar la vuelta
    nodo.classList.remove('par-errado');
    sonar(SONIDO.CLIC);
    pintar();
    alGirar();
  }

  // Arrastre circular: cada `paso` grados de giro cambia un valor; un toque sin girar avanza uno. El centro se toma al
  // empezar: si la página se reacomoda a mitad del arrastre (al quitar un aviso, por ejemplo), el giro no salta.
  let arrastre = null;
  const centroEnPantalla = () => {
    const centro = dibujo.createSVGPoint();
    centro.x = MOVIL.x;
    centro.y = MOVIL.y;
    return centro.matrixTransform(dibujo.getScreenCTM());
  };
  const anguloDelPuntero = (evento, centro) => (Math.atan2(evento.clientX - centro.x, centro.y - evento.clientY) * 180) / Math.PI;
  movil.exterior.addEventListener('pointerdown', (evento) => {
    if (bloqueado()) return;
    const centro = centroEnPantalla();
    arrastre = { centro, ultimo: anguloDelPuntero(evento, centro), acumulado: 0, aplicados: 0 };
    movil.exterior.setPointerCapture(evento.pointerId);
  });
  movil.exterior.addEventListener('pointermove', (evento) => {
    if (!arrastre) return;
    const actual = anguloDelPuntero(evento, arrastre.centro);
    arrastre.acumulado += ((actual - arrastre.ultimo + 540) % 360) - 180;
    arrastre.ultimo = actual;
    const objetivo = Math.round(arrastre.acumulado / paso); // girar a la derecha trae el valor anterior a la ventana
    if (objetivo !== arrastre.aplicados) {
      girar(arrastre.aplicados - objetivo);
      arrastre.aplicados = objetivo;
    }
  });
  const soltar = () => {
    if (arrastre && arrastre.aplicados === 0 && Math.abs(arrastre.acumulado) < UMBRAL_CLIC_GRADOS) girar(1);
    arrastre = null;
  };
  movil.exterior.addEventListener('pointerup', soltar);
  movil.exterior.addEventListener('pointercancel', () => { arrastre = null; });

  pintar();
  return {
    nodo,
    elegido: () => (indice === 0 ? null : par.dientes[indice - 1]),
    /** Pone el engranaje en el diente guardado sin contarlo como edición. */
    fijar(diente) {
      indice = diente ? par.dientes.indexOf(diente) + 1 : 0;
      angulo = -indice * paso;
      pintar();
    },
    marcarErrado() {
      nodo.classList.remove('par-errado');
      void nodo.offsetWidth; // repite la animación si vuelve a rechinar
      nodo.classList.add('par-errado');
    },
  };
}

function montarEngranajes(zona, config, alEditar) {
  let bloqueada = false;
  const zonaIntegral = el('div', { class: 'engranajes-integral' });
  const bandeja = el('div', { class: 'engranajes-bandeja', hidden: true });
  const pares = config.pares.map((par) => ({
    par,
    vista: crearPar(par, { alGirar: alCambiar, bloqueado: () => bloqueada }),
  }));
  const raiz = el('div', { class: 'engranajes' },
    el('p', { class: 'engranajes-cambio' }, `${config.rotulo}: `, tex(config.cambio)),
    zonaIntegral,
    el('div', { class: 'engranajes-pares' }, ...pares.map(({ vista }) => vista.nodo)),
    bandeja,
  );
  zona.append(raiz);

  const valor = () => Object.fromEntries(pares.map(({ par, vista }) => [par.id, vista.elegido()?.id ?? null]));

  function pintarIntegral() {
    const limites = Object.fromEntries(pares.map(({ par, vista }) => [par.id, vista.elegido()?.tex ?? TEX_SIN_GIRAR]));
    zonaIntegral.replaceChildren(tex(config.integral(limites), { bloque: true }));
  }

  function alCambiar() {
    raiz.classList.remove('engranajes-encajados');
    bandeja.hidden = true;
    pintarIntegral();
    alEditar();
  }

  function mostrarEncaje({ animar }) {
    const revision = revisarEngranajes(config, valor());
    raiz.classList.toggle('engranajes-girando', animar);
    raiz.classList.add('engranajes-encajados');
    bandeja.hidden = false;
    bandeja.replaceChildren(
      el('p', { class: 'bandeja-titulo' }, 'Los engranajes encajaron: la integral nueva'),
      tex(revision.tex, { bloque: true }),
      el('p', { class: 'bandeja-nota' }, tex(revision.nota)),
    );
  }

  pintarIntegral();
  return {
    valor,
    /** Retoma los engranajes guardados (también los de una pista pedida sin comprobar): sin bandeja ni encaje. */
    mostrar(guardado) {
      for (const { par, vista } of pares) vista.fijar(dienteElegido(par, guardado));
      pintarIntegral();
    },
    bloquear() {
      bloqueada = true;
      raiz.classList.add('engranajes-bloqueados');
      if (bandeja.hidden && revisarEngranajes(config, valor()).estado === 'correcta') mostrarEncaje({ animar: false });
    },
    alCalificar(resultado) {
      if (resultado.ok) {
        mostrarEncaje({ animar: true });
        return;
      }
      const errados = new Set(resultado.errados ?? []);
      for (const { par, vista } of pares) if (errados.has(par.id)) vista.marcarErrado();
    },
  };
}
