// La compuerta del tanque de prueba (reto para crearPregunta con tipo 'reto'). El limnímetro aún no está calibrado, así
// que la única referencia es el reloj: el jugador programa la hora T de cierre. Al comprobar, la compuerta se abre, el
// caudalímetro marca V′(t) y el área bajo esa curva crece a la par con el agua del tanque (TFC: lo acumulado es la
// integral de la rapidez). A la hora T la compuerta se cierra y se ve si el tanque quedó con el volumen pedido.

import { el, numero } from '../../ui/dom.js';
import { crearGrafica, svg } from '../../ui/grafica.js';
import { CALIBRACION, COMPUERTA, revisarCompuerta } from './logica.js';

const MS_POR_HORA = 1100;
const TANQUE = Object.freeze({ x: 34, y: 34, ancho: 92, alto: 190 });
const prefiereMenosMovimiento = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
const horas = (t) => `${numero(t, 2)} h`;
const miles = (v) => `${numero(v, 3)} mil m³`;

/** Configuración completa de la pregunta-reto de la compuerta. */
export function retoCompuerta({ id, enunciado, pista, solucion }) {
  return {
    id,
    tipo: 'reto',
    enunciado,
    montar: (zona, { alEditar }) => montarCompuerta(zona, alEditar),
    verificar: verificarCompuerta,
    pista,
    solucion,
  };
}

function verificarCompuerta(valor) {
  const T = valor?.T;
  const revision = revisarCompuerta(T);
  if (revision.estado === 'incompleta') {
    return { ok: false, noCobrar: true, mensaje: 'Mueve el reloj para programar la hora de cierre antes de abrir la compuerta.' };
  }
  if (revision.estado === 'correcta') return { ok: true, ...revision };
  const cuanto = miles(Math.abs(revision.diferencia));
  const desenlace = revision.estado === 'falta' ? `faltaron ${cuanto}` : `sobraron ${cuanto}`;
  return { ok: false, ...revision, mensaje: `La compuerta se cerró a las ${horas(T)} con ${miles(revision.volumen)}: ${desenlace}.` };
}

/** Altura del agua en el tanque (coordenada y del SVG) para un volumen dado. */
const nivelDelAgua = (volumen) => TANQUE.y + TANQUE.alto * (1 - volumen / COMPUERTA.capacidad);

function crearTanque() {
  const agua = svg('rect', { x: TANQUE.x, y: nivelDelAgua(0), width: TANQUE.ancho, height: 0, class: 'tanque-agua' });
  const chorro = svg('rect', { x: TANQUE.x + 8, y: 18, width: 7, height: TANQUE.alto + 16, class: 'tanque-chorro' });
  const yObjetivo = nivelDelAgua(COMPUERTA.objetivo);
  const etiqueta = svg('text', { x: TANQUE.x + TANQUE.ancho + 4, y: yObjetivo + 4, class: 'tanque-etiqueta' });
  etiqueta.textContent = 'pedido';
  const nodo = svg('svg', { viewBox: '0 0 175 240', class: 'tanque', role: 'img', 'aria-label': 'Tanque de prueba con la marca del volumen pedido' });
  nodo.append(
    svg('rect', { x: 0, y: 8, width: TANQUE.x + 22, height: 10, class: 'tanque-tubo' }),
    svg('rect', { x: TANQUE.x + 4, y: 4, width: 15, height: 18, rx: 2, class: 'tanque-compuerta' }),
    chorro,
    agua,
    svg('rect', { x: TANQUE.x, y: TANQUE.y, width: TANQUE.ancho, height: TANQUE.alto, class: 'tanque-pared' }),
    svg('line', { x1: TANQUE.x - 4, x2: TANQUE.x + TANQUE.ancho + 2, y1: yObjetivo, y2: yObjetivo, class: 'tanque-objetivo' }),
    etiqueta,
  );
  return {
    nodo,
    llenar(volumen, { abierta }) {
      const y = nivelDelAgua(volumen);
      agua.setAttribute('y', y.toFixed(1));
      agua.setAttribute('height', (TANQUE.y + TANQUE.alto - y).toFixed(1));
      nodo.classList.toggle('tanque-abierto', abierta);
    },
  };
}

function montarCompuerta(zona, alEditar) {
  const { min, max, paso } = COMPUERTA.cierre;
  let T = null;
  let bloqueada = false;
  let animacion = 0;
  let resultadoVisible = false;

  const grafica = crearGrafica({
    dominio: [0, max], rango: [0, 3], etiquetaX: 't (h)', etiquetaY: "V′(t) (mil m³/h)",
    descripcion: 'Caudal de llenado V′(t): el área bajo la curva es el agua que entra al tanque',
  });
  grafica.curva(CALIBRACION.caudal);
  const tanque = crearTanque();
  const lecturas = { reloj: el('dd'), caudal: el('dd'), tanque: el('dd') };
  const salida = el('output', { class: 'valor-n', for: 'cap3-hora-cierre' }, 'sin programar');
  const reloj = el('input', {
    type: 'range', id: 'cap3-hora-cierre', min, max, step: paso, value: min,
    'aria-label': 'Hora de cierre de la compuerta, en horas',
    oninput: (e) => programar(Number(e.target.value)),
  });
  let trazos = [];

  zona.append(el('div', { class: 'compuerta' },
    el('div', { class: 'compuerta-escena' },
      el('div', { class: 'lienzo' }, grafica.nodo),
      el('div', { class: 'compuerta-tanque' }, tanque.nodo,
        el('dl', { class: 'compuerta-lecturas' },
          el('dt', {}, 'Reloj'), lecturas.reloj,
          el('dt', {}, 'Caudalímetro'), lecturas.caudal,
          el('dt', {}, 'En el tanque'), lecturas.tanque,
        ),
      ),
    ),
    el('div', { class: 'control' },
      el('label', { for: 'cap3-hora-cierre', class: 'control-etiqueta' }, 'Hora de cierre ', el('em', {}, 'T')),
      el('div', { class: 'fila-deslizador' }, reloj, salida),
      el('p', { class: 'compuerta-nota' }, `Volumen pedido: ${miles(COMPUERTA.objetivo)}. Al comprobar, la compuerta se abre y se cierra sola a la hora programada.`),
    ),
  ));

  /** Escena en el instante t: área acumulada bajo V′, punto sobre la curva, agua del tanque y lecturas. */
  function dibujar(t, { abierta }) {
    trazos.forEach((trazo) => trazo.remove());
    trazos = [];
    if (T != null) {
      const arriba = grafica.aSvg(T, 3);
      const abajo = grafica.aSvg(T, 0);
      const cierre = svg('line', { x1: abajo.x, x2: arriba.x, y1: abajo.y, y2: arriba.y, class: 'g-cierre' });
      grafica.capa.append(cierre);
      trazos.push(cierre);
    }
    if (t == null) {
      tanque.llenar(0, { abierta: false });
      Object.values(lecturas).forEach((celda) => { celda.textContent = '—'; });
      return;
    }
    const punto = grafica.aSvg(t, CALIBRACION.caudal(t));
    const marcador = svg('circle', { cx: punto.x, cy: punto.y, r: 6, class: 'g-muestra' });
    grafica.capa.append(marcador);
    trazos.push(grafica.region(CALIBRACION.caudal, { desde: 0, hasta: t, clase: 'g-acumulado' }), marcador);
    tanque.llenar(CALIBRACION.V(t), { abierta });
    lecturas.reloj.textContent = horas(t);
    lecturas.caudal.textContent = `${numero(abierta ? CALIBRACION.caudal(t) : 0, 2)} mil m³/h`;
    lecturas.tanque.textContent = miles(CALIBRACION.V(t));
  }

  function detener() {
    cancelAnimationFrame(animacion);
    animacion = 0;
  }

  function programar(hora) {
    if (bloqueada) return;
    detener();
    T = hora;
    resultadoVisible = false;
    salida.textContent = horas(T);
    dibujar(null, { abierta: false });
    alEditar();
  }

  /** Abre la compuerta y la cierra a la hora T; sin animación, muestra de una vez cómo quedó. */
  function abrir({ animar }) {
    detener();
    resultadoVisible = true;
    const cierre = T;
    if (!animar || prefiereMenosMovimiento()) {
      dibujar(cierre, { abierta: false });
      return;
    }
    const inicio = performance.now();
    const cuadro = (ahora) => {
      const t = Math.min(cierre, ((ahora - inicio) / MS_POR_HORA));
      const cerrada = t >= cierre;
      dibujar(t, { abierta: !cerrada });
      animacion = cerrada ? 0 : requestAnimationFrame(cuadro);
    };
    animacion = requestAnimationFrame(cuadro);
  }

  dibujar(null, { abierta: false });
  return {
    valor: () => ({ T }),
    /** Retoma la hora programada (también la de una pista pedida sin comprobar): la compuerta sigue cerrada. */
    mostrar(guardado) {
      const hora = guardado?.T;
      if (typeof hora !== 'number' || !(hora >= min && hora <= max)) return;
      T = hora;
      reloj.value = String(hora);
      salida.textContent = horas(hora);
      dibujar(null, { abierta: false });
    },
    bloquear() {
      bloqueada = true;
      reloj.disabled = true;
      if (!resultadoVisible && revisarCompuerta(T).estado === 'correcta') abrir({ animar: false });
    },
    alCalificar() {
      abrir({ animar: true });
    },
  };
}
