// Capítulo 1 · Topografía del terreno (Tema 1).
// Misión 1: pilotear el dron: el jugador elige dónde mide cada franja y arma la suma de Riemann a mano.
// Misión 2: armar con fichas la sumatoria del abogado y llevarla al límite (notación sigma).
// Misión 3: emparejar cada término con su antiderivada y escriturar el área exacta con el TFC.
// Cada misión cierra con una respuesta escrita ("firma del ingeniero").
// Liquidación: la notaría cobra la diferencia entre lo declarado y el área exacta.

import { el, tex, parrafo, millones, numero, numeroTex } from '../../ui/dom.js';
import { crearGrafica } from '../../ui/grafica.js';
import { crearPregunta } from '../../ui/pregunta.js';
import { METODOS, sumaRiemann, sumaEnPuntos, rectangulosEnPuntos, metodoDePuntos, puntosMuestra, paso } from '../../core/riemann.js';
import { verificarNumero } from '../../core/respuestas.js';
import { encabezadoMision, reglasGenerales, estrellasNodo, faseCompletada, encadenarPreguntas, cerrarFase, objetivosNodo } from '../../ui/mision.js';
import { crearVuelo } from './vuelo.js';
import { crearFichasSigma, crearCartas } from './retos.js';
import {
  TERRENO,
  SECTOR,
  COSTO_MEDICION,
  PRECIO_HECTAREA,
  N_MAX,
  N_ABOGADO,
  CIFRA_ABOGADO,
  liquidarMedicion,
  puntoDeMuestraTex,
  esMedicionOptima,
  esDeclaracionValida,
  reputacionMedicion,
  revisarSumatoria,
  revisarParejas,
} from './logica.js';
import { PROCEDIMIENTOS, procedimientoDx } from './procedimientos.js';

const NOMBRE_METODO = {
  izquierda: 'Extremo izquierdo',
  derecha: 'Extremo derecho',
  medio: 'Punto medio',
  libre: 'Puntos elegidos a mano',
};
const CAP = 'cap1';
const ETAPA = 1;
const MISIONES = ['Vuelo de reconocimiento', 'El abogado del vecino', 'La escritura oficial'];
const MISION = Object.freeze({ VUELO: 0, ABOGADO: 1, ESCRITURA: 2 });
const CLAVE_DECLARACION = 'declaracion';
const PASADAS_INICIALES = 4;

const puntoTex = (metodo) => (metodo === 'libre' ? 'x_i^{*}' : puntoDeMuestraTex(metodo));
const franjasTexto = (k) => `${k} franja${k === 1 ? '' : 's'}`;

/** Una declaración guardada antes de esta versión no traía los puntos: se reconstruyen con su método. */
const puntosDeDeclaracion = ({ puntos, n, metodo }) => puntos ?? puntosMuestra(TERRENO.a, TERRENO.b, n, metodo);

function verificarSumatoria(eleccion) {
  const revision = revisarSumatoria(eleccion);
  if (revision.estado === 'correcta') return { ok: true };
  if (revision.estado === 'incompleta') return { ok: false, noCobrar: true, mensaje: 'Completa los tres espacios de la sumatoria.' };
  if (revision.estado === 'terminos-de-mas') {
    return {
      ok: false, noCobrar: true,
      mensaje: `Tu suma da ${numero(CIFRA_ABOGADO, 2)} ha, pero tiene ${N_ABOGADO + 1} términos y el abogado midió ${N_ABOGADO} franjas: revisa desde dónde empieza i.`,
    };
  }
  return { ok: false, mensaje: `Tu sumatoria da ${numero(revision.valor, 2)} ha y el abogado presentó ${numero(CIFRA_ABOGADO, 2)} ha.` };
}

function verificarParejas(parejas) {
  const { estado, erradas } = revisarParejas(parejas);
  if (estado === 'correcta') return { ok: true, erradas };
  if (estado === 'incompleta') return { ok: false, noCobrar: true, mensaje: 'Empareja los cuatro términos de f(x).', erradas };
  const mensaje = erradas.length === 1 ? 'Una pareja no coincide (está marcada).' : `${erradas.length} parejas no coinciden (están marcadas).`;
  return { ok: false, mensaje, erradas };
}

export default {
  misiones: MISIONES,

  montar(contenedor, ctx) {
    const { estado } = ctx;
    // Lo resuelto se guarda al momento: al volver al capítulo se retoma donde quedó, sin cobrar ni sumar dos veces.
    const memoria = estado.capituloEnCurso(CAP);
    const ctxCap = { ...ctx, capitulo: CAP, memoria, procedimientos: PROCEDIMIENTOS };
    const { fondo: fondoAlInicio, reputacion: repAlInicio } = memoria.inicio;
    const completarMision = (indice, resultado) => ctx.completarMision?.(indice, { silencioso: Boolean(resultado?.restaurada) });
    const declaracion = { n: null, puntos: null, metodo: null, estimado: null };
    let aciertos = 0;
    let preguntas = 0;

    const pagina = el('div', { class: 'capitulo' });
    contenedor.replaceChildren(pagina);

    const anotar = ({ acierto }) => {
      preguntas += 1;
      if (acierto) aciertos += 1;
    };

    // ---------- Briefing ----------
    pagina.append(
      el('section', { class: 'briefing' },
        el('span', { class: 'sello' }, 'Capítulo 1'),
        el('h1', {}, 'Topografía del terreno'),
        parrafo(
          'La alcaldía de San Rafael del Río aprobó comprar el lote donde irá la represa. ',
          'El lote está entre el río (eje ', tex('x'), ') y el perfil de la ladera ',
          tex(TERRENO.tex), ', desde ', tex('x = 0'), ' hasta ', tex('x = 4'), ' hectómetros.',
        ),
        parrafo(
          'Tu trabajo: declarar ante la notaría cuántas hectáreas tiene el lote. ',
          'Cada franja medida con el dron cuesta ', el('strong', {}, millones(COSTO_MEDICION)),
          '. Cada hectárea de diferencia frente al área real cuesta ', el('strong', {}, millones(PRECIO_HECTAREA)),
          ': si declaras de más, pagas tierra que no existe; si declaras de menos, pagas multa.',
        ),
        reglasGenerales(),
      ),
    );

    // ---------- Misión 1: pilotear el dron ----------
    const m1 = el('section', { class: 'mision', id: 'mision-1' });
    pagina.append(m1);
    m1.append(encabezadoMision(1, MISIONES[MISION.VUELO],
      'Tú pilotas el dron. Elige cuántas pasadas hace y, en cada franja, toca o haz clic donde debe medir la altura. La suma de los rectángulos es tu estimación del área.'));

    const salidaN = el('output', { class: 'valor-n', for: 'cap1-n' }, String(PASADAS_INICIALES));
    const deslizador = el('input', {
      type: 'range', id: 'cap1-n', min: 1, max: N_MAX, step: 1, value: PASADAS_INICIALES,
      'aria-label': 'Número de pasadas del dron (franjas)',
      oninput: (e) => cambiarPasadas(Number(e.target.value)),
    });
    const botonesMetodo = METODOS.map((m) => el('button', {
      type: 'button', class: 'seg', 'data-metodo': m, 'aria-pressed': 'false',
      onclick: () => vuelo.medirTodoCon(m),
    }, NOMBRE_METODO[m]));

    const lecturaDx = el('span', { class: 'dato' });
    const lecturaMedidas = el('span', { class: 'dato' });
    const lecturaEstimado = el('span', { class: 'dato dato-grande' });
    const lecturaCosto = el('span', { class: 'dato' });
    const formula = el('div', { class: 'formula-viva' });
    const botonDeclarar = el('button', { type: 'button', class: 'btn btn-pri', onclick: () => pedirConfirmacion() }, 'Declarar esta área');
    const confirmacion = el('div', { class: 'confirmacion', hidden: true });
    const colaVuelo = el('div', { class: 'cola-preguntas' });

    const vuelo = crearVuelo(TERRENO, actualizar);

    const panel = el('div', { class: 'panel-control' },
      el('div', { class: 'control' },
        el('label', { for: 'cap1-n', class: 'control-etiqueta' }, 'Pasadas del dron ', tex('n')),
        el('div', { class: 'fila-deslizador' }, deslizador, salidaN),
      ),
      el('div', { class: 'control' },
        el('span', { class: 'control-etiqueta' }, 'Medir todas las franjas en'),
        el('div', { class: 'segmentado', role: 'group', 'aria-label': 'Medir todas las franjas en el mismo punto' }, botonesMetodo),
      ),
      el('dl', { class: 'lecturas' },
        el('div', {}, el('dt', {}, 'Ancho de franja ', tex('\\Delta x')), el('dd', {}, lecturaDx)),
        el('div', {}, el('dt', {}, 'Franjas medidas'), el('dd', {}, lecturaMedidas)),
        el('div', {}, el('dt', {}, 'Costo del vuelo'), el('dd', {}, lecturaCosto)),
        el('div', { class: 'lectura-principal' }, el('dt', {}, 'Área estimada'), el('dd', {}, lecturaEstimado)),
      ),
      formula,
      el('div', { class: 'acciones' }, botonDeclarar),
      confirmacion,
    );

    m1.append(el('div', { class: 'mesa' }, el('div', { class: 'lienzo lienzo-vuelo' }, vuelo.nodo), panel), colaVuelo);

    /** Lectura del vuelo actual: puntos, franjas medidas, método reconocido y estimación si ya está completo. */
    function lecturaDelVuelo() {
      const puntos = vuelo.puntos;
      const medidas = puntos.filter((x) => x != null).length;
      const completo = puntos.length > 0 && medidas === puntos.length;
      const metodo = completo ? metodoDePuntos(TERRENO.a, TERRENO.b, puntos) : null;
      const estimado = completo ? sumaEnPuntos(TERRENO.f, TERRENO.a, TERRENO.b, puntos) : null;
      return { puntos, n: puntos.length, medidas, completo, metodo, estimado };
    }

    function actualizar() {
      const { n, medidas, completo, metodo, estimado } = lecturaDelVuelo();
      salidaN.textContent = String(n);
      botonesMetodo.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.metodo === metodo)));
      lecturaDx.textContent = `${numero(paso(TERRENO.a, TERRENO.b, n))} hm`;
      lecturaMedidas.textContent = `${medidas} de ${n}`;
      lecturaCosto.textContent = millones(n * COSTO_MEDICION);
      lecturaEstimado.textContent = completo ? `${numero(estimado)} ha` : `Faltan ${franjasTexto(n - medidas)}`;
      formula.replaceChildren(completo
        ? tex(`A \\approx \\sum_{i=1}^{${n}} f(${puntoTex(metodo)})\\,\\Delta x = ${numeroTex(estimado)}\\ \\text{ha}`, { bloque: true })
        : parrafo('Toca o haz clic en cada franja de la gráfica para que el dron la mida.'));
      botonDeclarar.disabled = !completo || declaracion.estimado != null;
      if (declaracion.estimado == null) confirmacion.hidden = true; // si cambian las mediciones, la confirmación pendiente ya no aplica
    }

    /** Con todas las franjas medidas con un mismo método, el nuevo número de pasadas conserva ese método. */
    function cambiarPasadas(n) {
      const { completo, metodo } = lecturaDelVuelo();
      vuelo.cambiarFranjas(n);
      if (completo && metodo !== 'libre') vuelo.medirTodoCon(metodo);
    }

    function pedirConfirmacion() {
      const { n, metodo, estimado } = lecturaDelVuelo();
      confirmacion.hidden = false;
      confirmacion.replaceChildren(
        el('p', {}, `Vas a pagar ${millones(n * COSTO_MEDICION)} por ${franjasTexto(n)} (${NOMBRE_METODO[metodo].toLowerCase()}) y declarar ${numero(estimado)} ha. No se puede cambiar después.`),
        el('div', { class: 'acciones' },
          el('button', { type: 'button', class: 'btn btn-pri', onclick: () => declarar() }, 'Confirmar declaración'),
          el('button', { type: 'button', class: 'btn btn-sec', onclick: () => { confirmacion.hidden = true; } }, 'Seguir midiendo'),
        ),
      );
    }

    function declarar({ restaurada = false } = {}) {
      const { completo, n, puntos, metodo, estimado } = lecturaDelVuelo();
      if (!completo) return; // solo se declara con todas las franjas medidas
      Object.assign(declaracion, { n, puntos, metodo, estimado });
      if (!restaurada) memoria.guardar(CLAVE_DECLARACION, { ...declaracion });
      deslizador.disabled = true;
      botonesMetodo.forEach((b) => { b.disabled = true; });
      botonDeclarar.disabled = true;
      vuelo.bloquear();
      confirmacion.hidden = false;
      confirmacion.replaceChildren(el('p', { class: 'retro retro-ok' },
        `Declaraste ${numero(estimado)} ha. La notaría verificará el área exacta al cierre del capítulo.`));
      firmaDelVuelo(n);
    }

    /** Respuesta escrita que cierra la misión 1: el ancho de las franjas que voló el dron. */
    function firmaDelVuelo(n) {
      const dx = paso(TERRENO.a, TERRENO.b, n);
      colaVuelo.append(crearPregunta({
        id: 'cap1-dx-vuelo',
        tipo: 'numero',
        enunciado: parrafo('Firma del vuelo: con tus ', tex(`n = ${n}`), ' pasadas sobre ', tex('[0, 4]'), ', ¿cuánto mide el ancho ', tex('\\Delta x'), ' de cada franja, en hm?'),
        prefijo: '\\Delta x =',
        marcador: 'Fracción o decimal, p. ej. 7/2 o 3,5',
        verificar: (v) => verificarNumero(v, dx),
        pista: parrafo('Usa ', tex('\\Delta x = \\frac{b - a}{n}'), '.'),
        solucion: parrafo(tex(`\\Delta x = \\frac{4 - 0}{${n}} = ${numeroTex(dx)}\\ \\text{hm}`)),
        pasos: procedimientoDx(n),
      }, ctxCap, (r) => { anotar(r); completarMision(MISION.VUELO, r); mision2(); }));
    }

    vuelo.cambiarFranjas(PASADAS_INICIALES);
    const declaracionPrevia = memoria.leer(CLAVE_DECLARACION);
    if (esDeclaracionValida(declaracionPrevia)) {
      deslizador.value = declaracionPrevia.n;
      vuelo.poner(puntosDeDeclaracion(declaracionPrevia));
      declarar({ restaurada: true });
    }

    // ---------- Misión 2: la sumatoria del abogado ----------
    function mision2() {
      const m2 = el('section', { class: 'mision', id: 'mision-2' });
      const cola = el('div', { class: 'cola-preguntas' });
      pagina.append(m2);
      m2.append(
        encabezadoMision(2, MISIONES[MISION.ABOGADO],
          'El dueño del predio vecino impugna la medición del sector de la cantera. Descubre cómo calculó su abogado y demuestra el área exacta con el límite de la suma.'),
        parrafo('Sector de la cantera: ', tex('y = x^2'), ' entre ', tex('x = 0'), ' y ', tex('x = 2'), ', medido con ', tex('n'), ' franjas.'),
        cola,
      );
      m2.scrollIntoView({ behavior: 'smooth', block: 'start' });

      encadenarPreguntas(cola, [
        {
          id: 'cap1-sumatoria',
          tipo: 'reto',
          enunciado: parrafo(
            'El abogado presentó al juez ', tex(`R_{${N_ABOGADO}} = ${numeroTex(CIFRA_ABOGADO, 2)}\\ \\text{ha}`),
            ', pero no mostró su fórmula. Arma su sumatoria tocando las fichas: cuando tu suma con ',
            tex(`n = ${N_ABOGADO}`), ' dé su cifra, habrás descubierto cómo la calculó.',
          ),
          montar: crearFichasSigma,
          verificar: verificarSumatoria,
          pista: parrafo('Cada término es ', tex('f(x_i)\\,\\Delta x'), ' con ', tex('\\Delta x = \\frac{2}{n}'), ' y ', tex('x_i = \\frac{2i}{n}'), '. ¿El abogado usó el extremo izquierdo o el derecho de cada franja?'),
          solucion: parrafo(
            tex('R_n = \\sum_{i=1}^{n} \\left(\\frac{2i}{n}\\right)^2 \\frac{2}{n} = \\sum_{i=1}^{n} \\frac{8i^2}{n^3}'),
            ': extremos derechos. Como ', tex('y = x^2'), ' crece, ese método sobreestima el área.',
          ),
        },
        {
          id: 'cap1-limite',
          tipo: 'numero',
          enunciado: [
            parrafo('Firma de la demostración: con la fórmula ', tex('\\sum_{i=1}^{n} i^2 = \\frac{n(n+1)(2n+1)}{6}'), ' la suma queda'),
            tex('R_n = \\frac{8}{n^3}\\cdot\\frac{n(n+1)(2n+1)}{6}', { bloque: true }),
            parrafo('¿Cuál es el área exacta del sector, ', tex('\\lim_{n\\to\\infty} R_n'), ', en hectáreas?'),
          ],
          prefijo: 'A =',
          marcador: 'Fracción o decimal, p. ej. 7/2 o 3,5',
          verificar: (v) => verificarNumero(v, SECTOR.areaExacta),
          pista: parrafo('Cuando ', tex('n'), ' es muy grande, ', tex('n(n+1)(2n+1) \\approx 2n^3'), '.'),
          solucion: parrafo(tex('\\lim_{n\\to\\infty} \\frac{8}{6}\\cdot\\frac{2n^3 + 3n^2 + n}{n^3} = \\frac{8}{6}\\cdot 2 = \\frac{8}{3} \\approx 2.667\\ \\text{ha}')),
        },
      ], ctxCap, anotar, (r) => { completarMision(MISION.ABOGADO, r); mision3(); });
    }

    // ---------- Misión 3: la escritura con el TFC ----------
    function mision3() {
      const m3 = el('section', { class: 'mision', id: 'mision-3' });
      const cola = el('div', { class: 'cola-preguntas' });
      pagina.append(m3);
      m3.append(
        encabezadoMision(3, MISIONES[MISION.ESCRITURA],
          'La notaría no acepta aproximaciones: necesita el área exacta del lote completo, calculada con el Teorema Fundamental del Cálculo.'),
        tex(`${TERRENO.tex}, \\quad x \\in [0, 4]`, { bloque: true }),
        cola,
      );
      m3.scrollIntoView({ behavior: 'smooth', block: 'start' });

      encadenarPreguntas(cola, [
        {
          id: 'cap1-cartas',
          tipo: 'reto',
          enunciado: parrafo('Arma la antiderivada ', tex('F(x)'), ': toca un término de ', tex('f(x)'), ' y luego la carta con su antiderivada. Hay cartas de más.'),
          montar: crearCartas,
          verificar: verificarParejas,
          pista: parrafo('Regla de la potencia: ', tex('\\int x^k\\,dx = \\frac{x^{k+1}}{k+1}'), '. La constante 1 se convierte en ', tex('x'), '.'),
          solucion: parrafo(tex(TERRENO.texF)),
        },
        {
          id: 'cap1-area-exacta',
          tipo: 'numero',
          enunciado: parrafo('Sella la escritura: ', tex('A = \\int_0^4 f(x)\\,dx = F(4) - F(0)'), '. ¿Cuántas hectáreas tiene el lote?'),
          prefijo: 'A =',
          marcador: 'Fracción o decimal',
          verificar: (v) => verificarNumero(v, TERRENO.areaExacta),
          pista: parrafo(tex('F(4) = -\\frac{256}{16} + \\frac{64}{3} + \\frac{16}{2} + 4'), ' y ', tex('F(0) = 0'), '.'),
          solucion: parrafo(tex('A = -16 + \\frac{64}{3} + 8 + 4 = \\frac{52}{3} \\approx 17.333\\ \\text{ha}')),
        },
      ], ctxCap, anotar, (r) => { completarMision(MISION.ESCRITURA, r); liquidacion(); });
    }

    // ---------- Liquidación y análisis de la decisión ----------
    function liquidacion() {
      const liq = liquidarMedicion({ estimado: declaracion.estimado, n: declaracion.n });
      estado.gastar(liq.costoMediciones, `Vuelo de dron: ${franjasTexto(declaracion.n)}`, CAP);
      if (liq.penalizacion > 0) {
        estado.gastar(liq.penalizacion,
          liq.tipo === 'subestimado' ? 'Multa por área subdeclarada' : 'Sobrecosto por área sobredeclarada', CAP);
      }
      const repMision1 = reputacionMedicion(liq.total);
      estado.ganarReputacion(repMision1, 'Precisión de la medición', CAP);

      // Mejor medición posible con un método fijo, para el análisis de resultados.
      let mejor = { total: Infinity };
      for (const m of METODOS) {
        for (let k = 1; k <= N_MAX; k += 1) {
          const r = liquidarMedicion({ estimado: sumaRiemann(TERRENO.f, TERRENO.a, TERRENO.b, k, m), n: k });
          if (r.total < mejor.total) mejor = { ...r, n: k, metodo: m };
        }
      }
      const decisionOptima = esMedicionOptima(liq, mejor);

      const { perdidas, estrellas, reputacion: repGanada, cumplidos } = cerrarFase(estado, CAP, {
        fondoAlInicio, repAlInicio, aciertos, preguntas, decisionOptima,
      });

      const g = crearGrafica({ dominio: [0, 4.25], rango: [0, 7], etiquetaX: 'x (hm)', etiquetaY: 'y (hm)', descripcion: 'Comparación entre lo declarado y el área exacta' });
      g.rectangulos(rectangulosEnPuntos(TERRENO.f, TERRENO.a, TERRENO.b, declaracion.puntos), { clase: 'g-rect g-rect-tenue' });
      g.curva(TERRENO.f, { desde: 0, hasta: 4 });

      const textoTipo = {
        sobreestimado: 'Declaraste más área de la real: pagaste tierra que no existe.',
        subestimado: 'Declaraste menos área de la real: la notaría cobró multa por subdeclarar.',
        exacto: 'Tu declaración coincidió con el área exacta.',
      }[liq.tipo];

      const seccion = el('section', { class: 'mision liquidacion', id: 'liquidacion' },
        encabezadoMision('final', 'Liquidación en la notaría', textoTipo),
        el('div', { class: 'mesa' },
          el('div', { class: 'lienzo' }, g.nodo),
          el('div', { class: 'panel-control' },
            el('table', { class: 'tabla-liq' },
              el('tbody', {},
                el('tr', {}, el('th', { scope: 'row' }, 'Área declarada'), el('td', {}, `${numero(declaracion.estimado)} ha`)),
                el('tr', {}, el('th', { scope: 'row' }, 'Área exacta (TFC)'), el('td', {}, `${numero(TERRENO.areaExacta)} ha`)),
                el('tr', {}, el('th', { scope: 'row' }, 'Diferencia'), el('td', {}, `${numero(liq.errorHa)} ha`)),
                el('tr', {}, el('th', { scope: 'row' }, `Vuelo (${franjasTexto(declaracion.n)})`), el('td', {}, `−${millones(liq.costoMediciones)}`)),
                el('tr', {}, el('th', { scope: 'row' }, 'Diferencia × $12 M/ha'), el('td', {}, `−${millones(liq.penalizacion)}`)),
                el('tr', { class: 'fila-total' }, el('th', { scope: 'row' }, 'Pérdidas del capítulo'), el('td', {}, `−${millones(perdidas)}`)),
                el('tr', {}, el('th', { scope: 'row' }, 'Reputación ganada'), el('td', {}, `+${repGanada}`)),
                el('tr', {}, el('th', { scope: 'row' }, 'Retos y preguntas acertados'), el('td', {}, `${aciertos} de ${preguntas}`)),
              ),
            ),
            estrellasNodo(estrellas, { animar: true }),
            objetivosNodo(cumplidos),
          ),
        ),
        el('div', { class: 'analisis' },
          el('h3', {}, 'Análisis de la decisión'),
          parrafo(
            `Mediste con ${NOMBRE_METODO[declaracion.metodo].toLowerCase()} y n = ${declaracion.n}: costo total de ${millones(liq.total)}. `,
            decisionOptima
              ? '¡Es una decisión óptima! Ningún método fijo con otro número de franjas te habría ahorrado más de $1 M.'
              : `La mejor medición con un método fijo era ${NOMBRE_METODO[mejor.metodo].toLowerCase()} con n = ${mejor.n}, que cuesta ${millones(mejor.total)}.`,
          ),
          parrafo(
            'Más franjas reducen el error, pero cada una cuesta. El punto medio compensa la curvatura de la ladera, ',
            'así que con pocas franjas ya se acerca al área exacta. Por eso el lugar donde mide el dron importa tanto como el número de franjas.',
          ),
        ),
        faseCompletada(ETAPA),
        el('div', { class: 'acciones' },
          el('button', { type: 'button', class: 'btn btn-pri', onclick: () => ctx.alSalir() }, 'Volver al mapa de la obra'),
        ),
      );
      pagina.append(seccion);
      seccion.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  },
};
