// Capítulo 1 · Topografía del terreno (Tema 1).
// Misión 1: estimar el área con rectángulos de Riemann (decisión: método y n).
// Misión 2: demostrar un área con el límite de la suma (notación sigma).
// Misión 3: escriturar el área exacta con antiderivada + TFC.
// Liquidación: la notaría cobra la diferencia entre lo declarado y el área exacta.

import { el, tex, parrafo, millones, numero, numeroTex } from '../../ui/dom.js';
import { crearGrafica } from '../../ui/grafica.js';
import { crearPregunta } from '../../ui/pregunta.js';
import { METODOS, rectangulos, sumaRiemann, paso } from '../../core/riemann.js';
import { verificarNumero, verificarEquivalencia, verificarAntiderivada } from '../../core/respuestas.js';
import { estrellasPorPerdidas } from '../../core/estado.js';
import { encabezadoMision, reglasGenerales, estrellasNodo, faseCompletada } from '../../ui/mision.js';
import {
  TERRENO,
  SECTOR,
  COSTO_MEDICION,
  PRECIO_HECTAREA,
  N_MAX,
  liquidarMedicion,
  puntoDeMuestraTex,
  reputacionMedicion,
} from './logica.js';

const NOMBRE_METODO = { izquierda: 'Extremo izquierdo', derecha: 'Extremo derecho', medio: 'Punto medio' };
const CAP = 'cap1';
const ETAPA = 1;
const MISIONES = ['Vuelo de reconocimiento', 'El abogado del vecino', 'La escritura oficial'];
const MISION = Object.freeze({ VUELO: 0, ABOGADO: 1, ESCRITURA: 2 });
const CLAVE_DECLARACION = 'declaracion';

export default {
  misiones: MISIONES,

  montar(contenedor, ctx) {
    const { estado } = ctx;
    // Lo resuelto se guarda al momento: al volver al capítulo se retoma donde quedó, sin cobrar ni sumar dos veces.
    const memoria = estado.capituloEnCurso(CAP);
    const ctxCap = { ...ctx, capitulo: CAP, memoria };
    const { fondo: fondoAlInicio, reputacion: repAlInicio } = memoria.inicio;
    const completarMision = (indice, resultado) => ctx.completarMision?.(indice, { silencioso: Boolean(resultado?.restaurada) });
    const declaracion = { n: null, metodo: null, estimado: null };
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

    // ---------- Misión 1: Riemann interactivo ----------
    const m1 = el('section', { class: 'mision', id: 'mision-1' });
    pagina.append(m1);
    m1.append(encabezadoMision(1, MISIONES[MISION.VUELO],
      'Elige cuántas franjas medir y en qué punto toma el dron la altura de cada una. La suma de los rectángulos es tu estimación.'));

    const grafica = crearGrafica({
      dominio: [0, 4.25],
      rango: [0, 7],
      etiquetaX: 'x (hm)',
      etiquetaY: 'y (hm)',
      descripcion: 'Perfil de la ladera con rectángulos de Riemann',
    });
    grafica.curva(TERRENO.f, { desde: 0, hasta: 4 });

    let n = 4;
    let metodo = 'derecha';

    const salidaN = el('output', { class: 'valor-n', for: 'cap1-n' }, String(n));
    const deslizador = el('input', {
      type: 'range', id: 'cap1-n', min: 1, max: N_MAX, step: 1, value: n,
      'aria-label': 'Número de franjas n',
      oninput: (e) => { n = Number(e.target.value); actualizar(); },
    });
    const botonesMetodo = METODOS.map((m) =>
      el('button', {
        type: 'button',
        class: 'seg',
        'data-metodo': m,
        'aria-pressed': String(m === metodo),
        onclick: () => { metodo = m; actualizar(); },
      }, NOMBRE_METODO[m]));

    const lecturaDx = el('span', { class: 'dato' });
    const lecturaEstimado = el('span', { class: 'dato dato-grande' });
    const lecturaCosto = el('span', { class: 'dato' });
    const formula = el('div', { class: 'formula-viva' });

    const botonDeclarar = el('button', { type: 'button', class: 'btn btn-pri', onclick: () => pedirConfirmacion() }, 'Declarar esta área');
    const confirmacion = el('div', { class: 'confirmacion', hidden: true });

    const panel = el('div', { class: 'panel-control' },
      el('div', { class: 'control' },
        el('label', { for: 'cap1-n', class: 'control-etiqueta' }, 'Número de franjas ', tex('n')),
        el('div', { class: 'fila-deslizador' }, deslizador, salidaN),
      ),
      el('div', { class: 'control' },
        el('span', { class: 'control-etiqueta' }, 'Punto de muestra'),
        el('div', { class: 'segmentado', role: 'group', 'aria-label': 'Método' }, botonesMetodo),
      ),
      el('dl', { class: 'lecturas' },
        el('div', {}, el('dt', {}, 'Ancho de franja ', tex('\\Delta x')), el('dd', {}, lecturaDx)),
        el('div', {}, el('dt', {}, 'Costo del vuelo'), el('dd', {}, lecturaCosto)),
        el('div', { class: 'lectura-principal' }, el('dt', {}, 'Área estimada'), el('dd', {}, lecturaEstimado)),
      ),
      formula,
      el('div', { class: 'acciones' }, botonDeclarar),
      confirmacion,
    );

    m1.append(el('div', { class: 'mesa' }, el('div', { class: 'lienzo' }, grafica.nodo), panel));

    function actualizar() {
      salidaN.textContent = String(n);
      botonesMetodo.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.metodo === metodo)));
      grafica.rectangulos(rectangulos(TERRENO.f, TERRENO.a, TERRENO.b, n, metodo));
      const est = sumaRiemann(TERRENO.f, TERRENO.a, TERRENO.b, n, metodo);
      lecturaDx.textContent = `${numero(paso(TERRENO.a, TERRENO.b, n))} hm`;
      lecturaEstimado.textContent = `${numero(est)} ha`;
      lecturaCosto.textContent = millones(n * COSTO_MEDICION);
      formula.replaceChildren(tex(`A \\approx \\sum_{i=1}^{${n}} f(${puntoDeMuestraTex(metodo)})\\,\\Delta x = ${numeroTex(est)}\\ \\text{ha}`, { bloque: true }));
    }

    function pedirConfirmacion() {
      const est = sumaRiemann(TERRENO.f, TERRENO.a, TERRENO.b, n, metodo);
      confirmacion.hidden = false;
      confirmacion.replaceChildren(
        el('p', {}, `Vas a pagar ${millones(n * COSTO_MEDICION)} por ${n} franjas (${NOMBRE_METODO[metodo].toLowerCase()}) y declarar ${numero(est)} ha. No se puede cambiar después.`),
        el('div', { class: 'acciones' },
          el('button', { type: 'button', class: 'btn btn-pri', onclick: () => declarar(est) }, 'Confirmar declaración'),
          el('button', { type: 'button', class: 'btn btn-sec', onclick: () => { confirmacion.hidden = true; } }, 'Seguir midiendo'),
        ),
      );
    }

    function declarar(est, { restaurada = false } = {}) {
      Object.assign(declaracion, { n, metodo, estimado: est });
      if (!restaurada) memoria.guardar(CLAVE_DECLARACION, { ...declaracion });
      deslizador.disabled = true;
      botonesMetodo.forEach((b) => { b.disabled = true; });
      botonDeclarar.disabled = true;
      confirmacion.replaceChildren(
        el('p', { class: 'retro retro-ok' },
          `Declaraste ${numero(est)} ha. La notaría verificará el área exacta al cierre del capítulo.`),
      );
      completarMision(MISION.VUELO, { restaurada });
      mision2();
    }

    actualizar();
    const declaracionPrevia = memoria.leer(CLAVE_DECLARACION);
    if (declaracionPrevia) {
      ({ n, metodo } = declaracionPrevia);
      deslizador.value = n;
      actualizar();
      declarar(declaracionPrevia.estimado, { restaurada: true });
    }

    // ---------- Misión 2: el límite de la suma ----------
    function mision2() {
      const m2 = el('section', { class: 'mision', id: 'mision-2' });
      pagina.append(m2);
      m2.append(
        encabezadoMision(2, MISIONES[MISION.ABOGADO],
          'El dueño del predio vecino impugna la medición del sector de la cantera. Demuestra su área exacta con el límite de la suma de Riemann.'),
        parrafo('Sector de la cantera: ', tex('y = x^2'), ' entre ', tex('x = 0'), ' y ', tex('x = 2'), ', con ', tex('n'), ' franjas y extremos derechos.'),
      );
      const g = crearGrafica({ dominio: [0, 2.2], rango: [0, 4.4], etiquetaX: 'x (hm)', etiquetaY: 'y (hm)', descripcion: 'Sector y = x² en [0, 2]' });
      g.region(SECTOR.f, { desde: 0, hasta: 2, clase: 'g-region' });
      g.curva(SECTOR.f, { desde: 0, hasta: 2 });
      m2.append(el('div', { class: 'lienzo lienzo-chico' }, g.nodo));

      const cola = el('div', { class: 'cola-preguntas' });
      m2.append(cola);

      const p1 = crearPregunta({
        id: 'cap1-dx',
        tipo: 'expresion',
        enunciado: parrafo('¿Cuánto mide el ancho de cada franja ', tex('\\Delta x'), ' en función de ', tex('n'), '?'),
        prefijo: '\\Delta x =',
        marcador: 'Escribe en términos de n, p. ej. 3/n',
        verificar: (v) => verificarEquivalencia(ctx.compilar, v, ({ n: k }) => 2 / k, [{ n: 3 }, { n: 7 }, { n: 11.5 }]),
        pista: parrafo('Usa ', tex('\\Delta x = \\frac{b-a}{n}'), '.'),
        solucion: parrafo(tex('\\Delta x = \\frac{2-0}{n} = \\frac{2}{n}')),
      }, ctxCap, (r) => { anotar(r); cola.append(p2); if (!r.restaurada) p2.scrollIntoView({ behavior: 'smooth', block: 'center' }); });

      const p2 = crearPregunta({
        id: 'cap1-termino',
        tipo: 'opcion',
        enunciado: parrafo('Con ', tex('x_i = \\frac{2i}{n}'), ', ¿cuál es el término ', tex('f(x_i)\\,\\Delta x'), '?'),
        opciones: [
          { texto: '\\frac{4i^2}{n^2}' },
          { texto: '\\frac{8i^2}{n^3}', correcta: true },
          { texto: '\\frac{2i^2}{n^3}' },
          { texto: '\\frac{8i}{n^2}' },
        ],
        pista: parrafo('Primero eleva ', tex('x_i'), ' al cuadrado y luego multiplica por ', tex('\\Delta x = \\frac{2}{n}'), '.'),
        solucion: parrafo(tex('f(x_i)\\Delta x = \\left(\\frac{2i}{n}\\right)^2 \\cdot \\frac{2}{n} = \\frac{4i^2}{n^2}\\cdot\\frac{2}{n} = \\frac{8i^2}{n^3}')),
      }, ctxCap, (r) => { anotar(r); cola.append(p3); if (!r.restaurada) p3.scrollIntoView({ behavior: 'smooth', block: 'center' }); });

      const p3 = crearPregunta({
        id: 'cap1-limite',
        tipo: 'numero',
        enunciado: [
          parrafo('Con la fórmula ', tex('\\sum_{i=1}^{n} i^2 = \\frac{n(n+1)(2n+1)}{6}'), ' la suma queda'),
          tex('R_n = \\frac{8}{n^3}\\cdot\\frac{n(n+1)(2n+1)}{6}', { bloque: true }),
          parrafo('¿Cuál es el área exacta del sector, ', tex('\\lim_{n\\to\\infty} R_n'), ', en hectáreas?'),
        ],
        prefijo: 'A =',
        marcador: 'Fracción o decimal, p. ej. 5/4',
        verificar: (v) => verificarNumero(v, SECTOR.areaExacta),
        pista: parrafo('Cuando ', tex('n'), ' es muy grande, ', tex('n(n+1)(2n+1) \\approx 2n^3'), '.'),
        solucion: parrafo(tex('\\lim_{n\\to\\infty} \\frac{8}{6}\\cdot\\frac{2n^3 + 3n^2 + n}{n^3} = \\frac{8}{6}\\cdot 2 = \\frac{8}{3} \\approx 2.667\\ \\text{ha}')),
      }, ctxCap, (r) => { anotar(r); completarMision(MISION.ABOGADO, r); mision3(); });

      cola.append(p1);
      m2.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // ---------- Misión 3: escritura con TFC ----------
    function mision3() {
      const m3 = el('section', { class: 'mision', id: 'mision-3' });
      pagina.append(m3);
      m3.append(
        encabezadoMision(3, MISIONES[MISION.ESCRITURA],
          'La notaría no acepta aproximaciones: necesita el área exacta del lote completo, calculada con el Teorema Fundamental del Cálculo.'),
        tex(`${TERRENO.tex}, \\quad x \\in [0, 4]`, { bloque: true }),
      );
      const cola = el('div', { class: 'cola-preguntas' });
      m3.append(cola);

      const q1 = crearPregunta({
        id: 'cap1-antiderivada',
        tipo: 'expresion',
        enunciado: parrafo('Encuentra una antiderivada ', tex('F(x)'), ' de ', tex('f(x)'), '. Puedes escribir el ', tex('+C'), ' o no.'),
        prefijo: 'F(x) =',
        marcador: 'p. ej. -x^4/16 + ...  (usa ^ para potencias)',
        verificar: (v) => verificarAntiderivada(ctx.compilar, v, TERRENO.f),
        pista: parrafo('Regla de la potencia término a término: ', tex('\\int x^k\\,dx = \\frac{x^{k+1}}{k+1} + C'), '.'),
        solucion: parrafo(tex(TERRENO.texF)),
      }, ctxCap, (r) => { anotar(r); cola.append(q2); if (!r.restaurada) q2.scrollIntoView({ behavior: 'smooth', block: 'center' }); });

      const q2 = crearPregunta({
        id: 'cap1-area-exacta',
        tipo: 'numero',
        enunciado: parrafo('Aplica el TFC: ', tex('A = \\int_0^4 f(x)\\,dx = F(4) - F(0)'), '. ¿Cuántas hectáreas tiene el lote?'),
        prefijo: 'A =',
        marcador: 'Fracción o decimal',
        verificar: (v) => verificarNumero(v, TERRENO.areaExacta),
        pista: parrafo(tex('F(4) = -\\frac{256}{16} + \\frac{64}{3} + \\frac{16}{2} + 4'), ' y ', tex('F(0) = 0'), '.'),
        solucion: parrafo(tex('A = -16 + \\frac{64}{3} + 8 + 4 = \\frac{52}{3} \\approx 17.333\\ \\text{ha}')),
      }, ctxCap, (r) => { anotar(r); completarMision(MISION.ESCRITURA, r); liquidacion(); });

      cola.append(q1);
      m3.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // ---------- Liquidación y análisis de la decisión ----------
    function liquidacion() {
      const liq = liquidarMedicion({ estimado: declaracion.estimado, n: declaracion.n });
      estado.gastar(liq.costoMediciones, `Vuelo de dron: ${declaracion.n} franjas`, CAP);
      if (liq.penalizacion > 0) {
        estado.gastar(liq.penalizacion,
          liq.tipo === 'subestimado' ? 'Multa por área subdeclarada' : 'Sobrecosto por área sobredeclarada', CAP);
      }
      const repMision1 = reputacionMedicion(liq.total);
      estado.ganarReputacion(repMision1, 'Precisión de la medición', CAP);

      // Mejor decisión posible, para el análisis de resultados.
      let mejor = { total: Infinity };
      for (const m of METODOS) {
        for (let k = 1; k <= N_MAX; k += 1) {
          const r = liquidarMedicion({ estimado: sumaRiemann(TERRENO.f, TERRENO.a, TERRENO.b, k, m), n: k });
          if (r.total < mejor.total) mejor = { ...r, n: k, metodo: m };
        }
      }

      const perdidas = Math.round((fondoAlInicio - estado.fondo) * 100) / 100;
      const estrellas = estrellasPorPerdidas(perdidas);
      const repGanada = estado.reputacion - repAlInicio;
      estado.completarCapitulo(CAP, { estrellas, perdidas, reputacion: repGanada, aciertos, preguntas });

      const g = crearGrafica({ dominio: [0, 4.25], rango: [0, 7], etiquetaX: 'x (hm)', etiquetaY: 'y (hm)', descripcion: 'Comparación entre lo declarado y el área exacta' });
      g.rectangulos(rectangulos(TERRENO.f, TERRENO.a, TERRENO.b, declaracion.n, declaracion.metodo), { clase: 'g-rect g-rect-tenue' });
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
                el('tr', {}, el('th', { scope: 'row' }, `Vuelo (${declaracion.n} franjas)`), el('td', {}, `−${millones(liq.costoMediciones)}`)),
                el('tr', {}, el('th', { scope: 'row' }, 'Diferencia × $12 M/ha'), el('td', {}, `−${millones(liq.penalizacion)}`)),
                el('tr', { class: 'fila-total' }, el('th', { scope: 'row' }, 'Pérdidas del capítulo'), el('td', {}, `−${millones(perdidas)}`)),
                el('tr', {}, el('th', { scope: 'row' }, 'Reputación ganada'), el('td', {}, `+${repGanada}`)),
                el('tr', {}, el('th', { scope: 'row' }, 'Preguntas acertadas'), el('td', {}, `${aciertos} de ${preguntas}`)),
              ),
            ),
            estrellasNodo(estrellas, { animar: true }),
          ),
        ),
        el('div', { class: 'analisis' },
          el('h3', {}, 'Análisis de la decisión'),
          parrafo(
            `Elegiste ${NOMBRE_METODO[declaracion.metodo].toLowerCase()} con n = ${declaracion.n}: costo total de ${millones(liq.total)}. `,
            declaracion.metodo === mejor.metodo && declaracion.n === mejor.n
              ? '¡Es la decisión óptima! Ninguna otra combinación de método y franjas cuesta menos.'
              : `La decisión óptima era ${NOMBRE_METODO[mejor.metodo].toLowerCase()} con n = ${mejor.n}, que cuesta ${millones(mejor.total)}.`,
          ),
          parrafo(
            'Más franjas reducen el error, pero cada una cuesta. El punto medio compensa la curvatura de la ladera, ',
            'así que con pocas franjas ya se acerca al área exacta. Por eso el método importa tanto como el número de franjas.',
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
