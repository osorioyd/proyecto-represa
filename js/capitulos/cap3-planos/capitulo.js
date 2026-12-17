// Capítulo 3 · Planos calibrados: integral definida, Teorema Fundamental del Cálculo y cambio de límites.
// Misión 1: área del perfil del lecho (TFC) y decisión del nivel de la plataforma (corte = relleno).
// Misión 2: el limnímetro: TFC parte 1 y sustitución con nuevos límites.
// Misión 3: los pernos de anclaje: por partes con límites.
// Misión 4: el drenaje: fracciones parciales con límites y una integral que combina técnicas.
// Cierre: se cobra el acarreo de tierra del nivel elegido y se analiza la decisión.

import { el, tex, parrafo, millones, numero, numeroTex } from '../../ui/dom.js';
import { crearGrafica } from '../../ui/grafica.js';
import { verificarValor, verificarAntiderivada, verificarEquivalencia } from '../../core/respuestas.js';
import { estrellasPorPerdidas } from '../../core/estado.js';
import { encabezadoMision, reglasGenerales, estrellasNodo, faseCompletada, encadenarPreguntas } from '../../ui/mision.js';
import {
  PERFIL,
  NIVEL,
  COSTO_DESBALANCE,
  nivelEquilibrio,
  liquidarNivel,
  reputacionNivel,
  CALIBRACION,
  ANCLAJE,
  DRENAJE,
  SINTESIS,
} from './logica.js';

const CAP = 'cap3';
const ETAPA = 3;
const MISIONES = ['Nivel de la fundación', 'Calibración del limnímetro', 'Los pernos de anclaje', 'El drenaje de la cimentación'];
const MISION = Object.freeze({ NIVEL: 0, CALIBRACION: 1, ANCLAJE: 2, DRENAJE: 3 });
const CLAVE_NIVEL = 'nivel';
const NIVEL_INICIAL = 3;
const PUNTOS_PRUEBA_T = [{ t: 0.4 }, { t: 1.1 }, { t: 1.9 }];
const metros = (v) => `${numero(v, 2)} m`;
const metros2 = (v) => `${numero(Math.abs(v), 2)} m²`;

function graficaDelPerfil(descripcion) {
  return crearGrafica({ dominio: [0, 6.3], rango: [0, 4.6], etiquetaX: 'x (m)', etiquetaY: 'y (m)', descripcion });
}

/** Dibuja el nivel h sobre el perfil: corte (lecho por encima) y relleno (lecho por debajo). Devuelve los trazos. */
function dibujarNivel(grafica, h) {
  const { f, a, b } = PERFIL;
  return [
    grafica.region((x) => Math.max(f(x), h), { g: () => h, desde: a, hasta: b, clase: 'g-corte' }),
    grafica.region(() => h, { g: (x) => Math.min(f(x), h), desde: a, hasta: b, clase: 'g-relleno' }),
    grafica.curva(() => h, { desde: a, hasta: b, clase: 'g-nivel', pasos: 1 }),
  ];
}

const textoDesbalance = (liq) => ({
  equilibrio: 'El corte y el relleno se compensan: no hay que botar ni traer tierra.',
  sobra: `Sobran ${metros2(liq.desbalance)} de tierra por metro de muro: hay que botarlos fuera de la obra.`,
  falta: `Faltan ${metros2(liq.desbalance)} de tierra por metro de muro: hay que traerlos de una cantera.`,
}[liq.tipo]);

export default {
  misiones: MISIONES,

  montar(contenedor, ctx) {
    const { estado } = ctx;
    // Lo resuelto se guarda al momento: al volver al capítulo se retoma donde quedó, sin cobrar ni sumar dos veces.
    const memoria = estado.capituloEnCurso(CAP);
    const ctxCap = { ...ctx, capitulo: CAP, memoria };
    const { fondo: fondoAlInicio, reputacion: repAlInicio } = memoria.inicio;
    const completarMision = (indice, resultado) => ctx.completarMision?.(indice, { silencioso: Boolean(resultado?.restaurada) });
    let nivelElegido = null;
    let aciertos = 0;
    let preguntas = 0;

    const anotar = ({ acierto }) => {
      preguntas += 1;
      if (acierto) aciertos += 1;
    };
    const valor = (esperado) => (v) => verificarValor(ctx.compilar, v, esperado);

    const pagina = el('div', { class: 'capitulo' });
    contenedor.replaceChildren(pagina);

    // ---------- Briefing ----------
    pagina.append(
      el('section', { class: 'briefing' },
        el('span', { class: 'sello' }, 'Capítulo 3'),
        el('h1', {}, 'Planos calibrados'),
        parrafo(
          'El campamento está listo. Antes de vaciar un solo metro de concreto en el cauce, los planos de la cimentación ',
          'deben quedar calibrados: niveles, instrumentos, anclajes y drenajes, todo con integrales definidas.',
        ),
        parrafo(
          'Tres principios guían esta fase: ', el('strong', {}, 'el TFC es la ley'), ' (siempre ', tex('F(b) - F(a)'), '), ',
          el('strong', {}, 'nueva variable = nuevos límites'), ' y ', el('strong', {}, 'la evaluación lo abarca todo'), '.',
        ),
        reglasGenerales(),
      ),
    );

    // ---------- Misión 1: el perfil del lecho y el nivel de la plataforma ----------
    const m1 = el('section', { class: 'mision', id: 'cap3-mision-1' });
    pagina.append(m1);
    m1.append(
      encabezadoMision(1, MISIONES[MISION.NIVEL],
        'Bajo el muro, el lecho del río es irregular. Los cimientos necesitan una plataforma pareja: donde el lecho sobresale se corta y donde queda bajo se rellena.'),
      parrafo('Perfil del lecho en el eje del muro: ', tex(PERFIL.tex), ', con ', tex('0 \\le x \\le 6'), ' metros.'),
    );
    const graficaArea = graficaDelPerfil('Perfil del lecho del río bajo el muro');
    graficaArea.region(PERFIL.f, { desde: PERFIL.a, hasta: PERFIL.b });
    graficaArea.curva(PERFIL.f, { desde: PERFIL.a, hasta: PERFIL.b });
    const cola1 = el('div', { class: 'cola-preguntas' });
    m1.append(el('div', { class: 'lienzo lienzo-chico' }, graficaArea.nodo), cola1);

    encadenarPreguntas(cola1, [
      {
        id: 'cap3-antiderivada',
        tipo: 'expresion',
        enunciado: parrafo('Encuentra una antiderivada ', tex('P(x)'), ' del perfil ', tex('p(x)'), '. Puedes escribir el ', tex('+C'), ' o no.'),
        prefijo: 'P(x) =',
        marcador: 'usa ^ para potencias, p. ej. x^4/32 + ...',
        verificar: (v) => verificarAntiderivada(ctx.compilar, v, PERFIL.f, { desde: 0.3, hasta: 5.7 }),
        pista: parrafo('Desarrolla: ', tex('p(x) = 1 + \\tfrac{11x}{4} - \\tfrac{9x^2}{8} + \\tfrac{x^3}{8}'), ' y aplica la regla de la potencia término a término.'),
        solucion: parrafo(tex(PERFIL.texF)),
      },
      {
        id: 'cap3-area',
        tipo: 'numero',
        enunciado: parrafo('Con el TFC, ¿cuánto mide el área del perfil, ', tex('\\int_0^6 p(x)\\,dx'), ', en m²?'),
        prefijo: 'A =',
        marcador: 'Fracción, decimal o expresión',
        verificar: valor(PERFIL.area),
        pista: parrafo(tex('A = P(6) - P(0)'), '. Cuidado con los signos al evaluar: ', tex('P(6) = 6 + \\tfrac{99}{2} - 81 + \\tfrac{81}{2}'), '.'),
        solucion: parrafo(tex('A = P(6) - P(0) = 6 + 49.5 - 81 + 40.5 - 0 = 15\\ \\text{m}^2')),
      },
    ], ctxCap, anotar, () => decisionNivel());

    // ---------- Decisión: ¿a qué nivel se deja la plataforma? ----------
    function decisionNivel() {
      let h = NIVEL_INICIAL;
      let trazos = [];
      const grafica = graficaDelPerfil('Nivel de la plataforma: corte y relleno');
      grafica.curva(PERFIL.f, { desde: PERFIL.a, hasta: PERFIL.b });
      const salida = el('output', { class: 'valor-n valor-nivel', for: 'cap3-nivel' });
      const deslizador = el('input', {
        type: 'range', id: 'cap3-nivel', min: NIVEL.min, max: NIVEL.max, step: NIVEL.paso, value: h,
        'aria-label': 'Nivel de la plataforma en metros',
        oninput: (e) => { h = Number(e.target.value); pintar(); },
      });
      const botonFijar = el('button', { type: 'button', class: 'btn btn-pri', onclick: () => pedirConfirmacion() }, 'Fijar este nivel');
      const confirmacion = el('div', { class: 'confirmacion', hidden: true });

      function pintar() {
        salida.textContent = metros(h);
        trazos.forEach((t) => t.remove());
        trazos = dibujarNivel(grafica, h);
      }

      function pedirConfirmacion() {
        confirmacion.hidden = false;
        confirmacion.replaceChildren(
          el('p', {}, `Vas a dejar la plataforma a ${metros(h)}. La excavadora empieza de inmediato: no se puede cambiar después.`),
          el('div', { class: 'acciones' },
            el('button', { type: 'button', class: 'btn btn-pri', onclick: () => fijar(h) }, 'Confirmar nivel'),
            el('button', { type: 'button', class: 'btn btn-sec', onclick: () => { confirmacion.hidden = true; } }, 'Seguir revisando'),
          ),
        );
      }

      function fijar(nivel, { restaurada = false } = {}) {
        nivelElegido = nivel;
        if (!restaurada) memoria.guardar(CLAVE_NIVEL, nivel);
        h = nivel;
        deslizador.value = nivel;
        pintar();
        deslizador.disabled = true;
        botonFijar.disabled = true;
        confirmacion.hidden = false;
        confirmacion.replaceChildren(el('p', { class: 'retro retro-ok' },
          `Plataforma fijada a ${metros(nivel)}. La interventoría medirá el movimiento de tierras al cierre del capítulo.`));
        completarMision(MISION.NIVEL, { restaurada });
        mision2();
      }

      const seccion = el('section', { class: 'decision', id: 'cap3-decision' },
        el('h3', {}, 'Decisión: fija el nivel de la plataforma'),
        parrafo(
          'Lo que se corta (naranja) sirve para rellenar (azul). Si no se compensan, la tierra que sobra hay que botarla ',
          `y la que falta hay que traerla: cada m² de diferencia cuesta ${millones(COSTO_DESBALANCE)} en acarreo.`,
        ),
        el('div', { class: 'mesa' },
          el('div', { class: 'lienzo' }, grafica.nodo),
          el('div', { class: 'panel-control' },
            el('div', { class: 'control' },
              el('label', { for: 'cap3-nivel', class: 'control-etiqueta' }, 'Nivel de la plataforma ', tex('h')),
              el('div', { class: 'fila-deslizador' }, deslizador, salida),
            ),
            el('ul', { class: 'leyenda-nivel' },
              el('li', {}, el('span', { class: 'muestra-area muestra-corte', 'aria-hidden': 'true' }), 'Corte: el lecho está por encima de ', tex('h')),
              el('li', {}, el('span', { class: 'muestra-area muestra-relleno', 'aria-hidden': 'true' }), 'Relleno: el lecho está por debajo de ', tex('h')),
            ),
            parrafo('Pista de ingeniería: el corte y el relleno se compensan cuando ', tex('\\int_0^6 \\big(p(x) - h\\big)\\,dx = 0'), '.'),
            el('div', { class: 'acciones' }, botonFijar),
            confirmacion,
          ),
        ),
      );
      m1.append(seccion);
      pintar();
      const nivelPrevio = memoria.leer(CLAVE_NIVEL);
      if (nivelPrevio != null) fijar(nivelPrevio, { restaurada: true });
      else seccion.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // ---------- Misión 2: el limnímetro ----------
    function mision2() {
      const m2 = el('section', { class: 'mision', id: 'cap3-mision-2' });
      const cola = el('div', { class: 'cola-preguntas' });
      m2.append(
        encabezadoMision(2, MISIONES[MISION.CALIBRACION],
          'El limnímetro registra cuánta agua ha pasado durante la prueba de una creciente. Hay que calibrarlo antes de confiar en sus lecturas.'),
        tex('V(t) = \\int_0^t 6s\\,e^{-s^2}\\,ds \\quad (\\text{miles de m}^3,\\ t \\text{ en horas})', { bloque: true }),
        cola,
      );
      pagina.append(m2);
      m2.scrollIntoView({ behavior: 'smooth', block: 'start' });

      encadenarPreguntas(cola, [
        {
          id: 'cap3-tfc',
          tipo: 'expresion',
          enunciado: parrafo('El sensor de caudal marca la rapidez con que crece ', tex('V'), '. ¿Qué caudal marca en el instante ', tex('t'), '?'),
          prefijo: "V'(t) =",
          marcador: 'Escribe en términos de t',
          verificar: (v) => verificarEquivalencia(ctx.compilar, v, ({ t }) => CALIBRACION.caudal(t), PUNTOS_PRUEBA_T),
          pista: parrafo('TFC, primera parte: ', tex('\\frac{d}{dt}\\int_a^t f(s)\\,ds = f(t)'), '. La derivada de la integral recupera la función.'),
          solucion: parrafo(tex("V'(t) = 6t\\,e^{-t^2}")),
        },
        {
          id: 'cap3-limites',
          tipo: 'opcion',
          enunciado: parrafo('Para calcular ', tex('V(2)'), ' usas ', tex('u = s^2'), '. Si ', tex('s'), ' va de 0 a 2, ¿entre qué valores va ', tex('u'), '?'),
          opciones: [
            { texto: '0 \\le u \\le 2' },
            { texto: '1 \\le u \\le 4' },
            { texto: '0 \\le u \\le 4', correcta: true },
            { texto: '0 \\le u \\le 16' },
          ],
          pista: parrafo('Nueva variable = nuevos límites: evalúa ', tex('u = s^2'), ' en ', tex('s = 0'), ' y en ', tex('s = 2'), '.'),
          solucion: parrafo(tex('s = 0 \\Rightarrow u = 0;\\quad s = 2 \\Rightarrow u = 4')),
        },
        {
          id: 'cap3-volumen',
          tipo: 'numero',
          enunciado: parrafo('¿Cuántos miles de m³ pasaron en las dos primeras horas, ', tex('V(2)'), '? Puedes escribir el valor exacto con ', el('code', {}, 'e'), '.'),
          prefijo: 'V(2) =',
          marcador: 'p. ej. 2*(1-e^(-3)) o un decimal',
          verificar: valor(CALIBRACION.volumen),
          pista: parrafo(tex('du = 2s\\,ds \\Rightarrow 6s\\,e^{-s^2}ds = 3e^{-u}du'), ', así que ', tex('V(2) = 3\\int_0^4 e^{-u}\\,du'), '.'),
          solucion: parrafo(tex('V(2) = 3\\left[-e^{-u}\\right]_0^4 = 3\\left(1 - e^{-4}\\right) \\approx 2.945\\ \\text{miles de m}^3')),
        },
      ], ctxCap, anotar, (r) => { completarMision(MISION.CALIBRACION, r); mision3(); });
    }

    // ---------- Misión 3: los pernos de anclaje ----------
    function mision3() {
      const m3s = el('section', { class: 'mision', id: 'cap3-mision-3' });
      const cola = el('div', { class: 'cola-preguntas' });
      m3s.append(
        encabezadoMision(3, MISIONES[MISION.ANCLAJE],
          'Los pernos que amarran el muro a la roca van de 1 m a e m de profundidad. La carga que reparten se modela con x·ln x.'),
        tex('\\int_1^e x\\ln x\\,dx \\qquad \\int_a^b u\\,dv = \\big[u\\,v\\big]_a^b - \\int_a^b v\\,du', { bloque: true }),
        parrafo('Con ', tex('u = \\ln x'), ' y ', tex('dv = x\\,dx'), ': ', tex('du = \\tfrac{1}{x}dx'), ', ', tex('v = \\tfrac{x^2}{2}'), '.'),
        cola,
      );
      pagina.append(m3s);
      m3s.scrollIntoView({ behavior: 'smooth', block: 'start' });

      encadenarPreguntas(cola, [
        {
          id: 'cap3-partes-limites',
          tipo: 'opcion',
          enunciado: parrafo('La integral que queda, ', tex('\\int v\\,du = \\int \\tfrac{x}{2}\\,dx'), ', ¿entre qué límites se evalúa?'),
          opciones: [
            { texto: '\\text{de } 0 \\text{ a } 1' },
            { texto: '\\text{de } 0 \\text{ a } e' },
            { texto: '\\text{de } e \\text{ a } e^2' },
            { texto: '\\text{de } 1 \\text{ a } e', correcta: true },
          ],
          pista: parrafo('La evaluación lo abarca todo: en por partes la variable no cambia, así que los límites tampoco.'),
          solucion: parrafo('Los mismos límites originales: ', tex('\\int_1^e \\tfrac{x}{2}\\,dx'), '.'),
        },
        {
          id: 'cap3-uv',
          tipo: 'numero',
          enunciado: parrafo('Evalúa el término ya integrado: ', tex('\\left[\\tfrac{x^2}{2}\\ln x\\right]_1^e'), '.'),
          prefijo: '[uv]_1^e =',
          marcador: 'p. ej. e^3/4 o un decimal',
          verificar: valor(ANCLAJE.terminoUV),
          pista: parrafo('Recuerda que ', tex('\\ln e = 1'), ' y ', tex('\\ln 1 = 0'), '.'),
          solucion: parrafo(tex('\\tfrac{e^2}{2}\\cdot 1 - \\tfrac{1}{2}\\cdot 0 = \\tfrac{e^2}{2} \\approx 3.695')),
        },
        {
          id: 'cap3-anclaje',
          tipo: 'numero',
          enunciado: parrafo('¿Cuál es la carga total, ', tex('\\int_1^e x\\ln x\\,dx'), '?'),
          prefijo: '\\int_1^e x\\ln x\\,dx =',
          marcador: 'Valor exacto o decimal',
          verificar: valor(ANCLAJE.valor),
          pista: parrafo(tex('\\int_1^e \\tfrac{x}{2}\\,dx = \\left[\\tfrac{x^2}{4}\\right]_1^e = \\tfrac{e^2 - 1}{4}'), '. Réstalo del término ', tex('[uv]'), '.'),
          solucion: parrafo(tex('\\tfrac{e^2}{2} - \\tfrac{e^2 - 1}{4} = \\tfrac{e^2 + 1}{4} \\approx 2.097')),
        },
      ], ctxCap, anotar, (r) => { completarMision(MISION.ANCLAJE, r); mision4(); });
    }

    // ---------- Misión 4: el drenaje ----------
    function mision4() {
      const m4 = el('section', { class: 'mision', id: 'cap3-mision-4' });
      const cola = el('div', { class: 'cola-preguntas' });
      m4.append(
        encabezadoMision(4, MISIONES[MISION.DRENAJE],
          'Bajo la losa van tubos de drenaje para que el agua no levante los cimientos. El último cálculo combina varias herramientas.'),
        cola,
      );
      pagina.append(m4);
      m4.scrollIntoView({ behavior: 'smooth', block: 'start' });

      encadenarPreguntas(cola, [
        {
          id: 'cap3-drenaje',
          tipo: 'numero',
          enunciado: parrafo('La pérdida de presión en el dren es ', tex('\\int_2^3 \\frac{dx}{x^2 - 1}'), '. Calcúlala con fracciones parciales.'),
          prefijo: '\\int_2^3 \\frac{dx}{x^2-1} =',
          marcador: 'p. ej. ln(2)/3 o un decimal',
          verificar: valor(DRENAJE.valor),
          pista: parrafo(tex('\\frac{1}{x^2-1} = \\frac{1/2}{x-1} - \\frac{1/2}{x+1}'), '. La variable no cambia: los límites siguen siendo 2 y 3 hasta el final.'),
          solucion: parrafo(tex('\\left[\\tfrac12\\ln|x-1| - \\tfrac12\\ln|x+1|\\right]_2^3 = \\tfrac12\\ln\\tfrac{3}{2} \\approx 0.2027')),
        },
        {
          id: 'cap3-sintesis-limites',
          tipo: 'opcion',
          enunciado: parrafo('El concreto del dado de anclaje se calcula con ', tex('\\int_1^4 e^{\\sqrt{x}}\\,dx'), '. Con ', tex('u = \\sqrt{x}'), ', ¿cuáles son los nuevos límites?'),
          opciones: [
            { texto: '1 \\le u \\le 4' },
            { texto: '1 \\le u \\le 2', correcta: true },
            { texto: '0 \\le u \\le 2' },
            { texto: '1 \\le u \\le 16' },
          ],
          pista: parrafo('Evalúa ', tex('u = \\sqrt{x}'), ' en ', tex('x = 1'), ' y en ', tex('x = 4'), '.'),
          solucion: parrafo(tex('x = 1 \\Rightarrow u = 1;\\quad x = 4 \\Rightarrow u = 2')),
        },
        {
          id: 'cap3-sintesis',
          tipo: 'numero',
          enunciado: parrafo('Calcula ', tex('\\int_1^4 e^{\\sqrt{x}}\\,dx'), '. Primero sustitución, luego por partes.'),
          prefijo: '\\int_1^4 e^{\\sqrt{x}}dx =',
          marcador: 'Valor exacto o decimal',
          verificar: valor(SINTESIS.valor),
          pista: parrafo(tex('u = \\sqrt{x},\\ dx = 2u\\,du \\Rightarrow \\int_1^2 2u\\,e^u\\,du = \\big[2u\\,e^u\\big]_1^2 - \\int_1^2 2e^u\\,du')),
          solucion: parrafo(tex('\\big(4e^2 - 2e\\big) - \\big(2e^2 - 2e\\big) = 2e^2 \\approx 14.778')),
        },
      ], ctxCap, anotar, (r) => { completarMision(MISION.DRENAJE, r); cierre(); });
    }

    // ---------- Cierre: interventoría de los cimientos ----------
    function cierre() {
      const liq = liquidarNivel(nivelElegido);
      if (liq.costo > 0) estado.gastar(liq.costo, `Acarreo de tierra: plataforma a ${metros(liq.nivel)}`, CAP);
      const repDecision = reputacionNivel(liq);
      if (repDecision > 0) estado.ganarReputacion(repDecision, 'Nivel de plataforma en equilibrio', CAP);

      const perdidas = Math.round((fondoAlInicio - estado.fondo) * 100) / 100;
      const estrellas = estrellasPorPerdidas(perdidas);
      const repGanada = estado.reputacion - repAlInicio;
      estado.completarCapitulo(CAP, { estrellas, perdidas, reputacion: repGanada, aciertos, preguntas });

      const equilibrio = nivelEquilibrio();
      const grafica = graficaDelPerfil('Nivel elegido sobre el perfil del lecho');
      dibujarNivel(grafica, liq.nivel);
      grafica.curva(PERFIL.f, { desde: PERFIL.a, hasta: PERFIL.b });

      const seccion = el('section', { class: 'mision liquidacion', id: 'cap3-cierre' },
        encabezadoMision('final', 'Interventoría de los cimientos', textoDesbalance(liq)),
        el('div', { class: 'mesa' },
          el('div', { class: 'lienzo' }, grafica.nodo),
          el('div', { class: 'panel-control' },
            el('table', { class: 'tabla-liq' },
              el('tbody', {},
                el('tr', {}, el('th', { scope: 'row' }, 'Nivel elegido'), el('td', {}, metros(liq.nivel))),
                el('tr', {}, el('th', { scope: 'row' }, 'Nivel de equilibrio'), el('td', {}, metros(equilibrio))),
                el('tr', {}, el('th', { scope: 'row' }, 'Tierra sin compensar'), el('td', {}, metros2(liq.desbalance))),
                el('tr', {}, el('th', { scope: 'row' }, `Acarreo × ${millones(COSTO_DESBALANCE)}/m²`), el('td', {}, `−${millones(liq.costo)}`)),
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
            'El corte y el relleno se compensan cuando ', tex('\\int_0^6 \\big(p(x) - h\\big)\\,dx = 0'), ', es decir ',
            tex(`${PERFIL.area} - 6h = 0`), ', así que ', tex(`h = ${numeroTex(equilibrio, 1)}\\ \\text{m}`), '.',
          ),
          parrafo(liq.esOptimo
            ? '¡Es la decisión óptima! La integral definida mostró el nivel exacto en el que no sobra ni falta tierra.'
            : `Elegiste ${metros(liq.nivel)}: ${textoDesbalance(liq).toLowerCase()} Eso costó ${millones(liq.costo)} de acarreo.`),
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
