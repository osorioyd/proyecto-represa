// Capítulo 5 · Tanques y turbinas: sólidos y superficies de revolución.
// Misión 1: el cuenco del tanque de carga (método de discos).
// Misión 2: la tobera de la tubería (método de arandelas).
// Misión 3: la válvula esférica (superficie de revolución) y la decisión: la forma del tanque hidroneumático.
// Cierre: se liquida la lámina del tanque y se analiza la decisión.

import { el, tex, parrafo, millones, numero } from '../../ui/dom.js';
import { crearGrafica } from '../../ui/grafica.js';
import { verificarValor, verificarEquivalencia } from '../../core/respuestas.js';
import { estrellasPorPerdidas } from '../../core/estado.js';
import { encabezadoMision, reglasGenerales, estrellasNodo, faseCompletada, encadenarPreguntas } from '../../ui/mision.js';
import {
  CUENCO,
  TOBERA,
  VALVULA,
  DISENOS,
  COSTO_LAMINA,
  superficieDiseno,
  buscarDiseno,
  liquidarDiseno,
  reputacionDiseno,
} from './logica.js';

const CAP = 'cap5';
const ETAPA = 5;
const MISIONES = ['El tanque de carga', 'La tobera de la tubería', 'La válvula esférica'];
const MISION = Object.freeze({ TANQUE: 0, TOBERA: 1, VALVULA: 2 });
const CLAVE_DISENO = 'diseno';
const PUNTOS_CUENCO = [{ x: 0.7 }, { x: 2.1 }, { x: 3.6 }];
const PUNTOS_TOBERA = [{ x: 0.2 }, { x: 0.55 }, { x: 0.9 }];
const PUNTOS_VALVULA = [{ x: -0.6 }, { x: 0.2 }, { x: 0.7 }];
const m2 = (v) => `${numero(v, 2)} m²`;
const enPi = (v) => `${numero(v / Math.PI, 0)}π`;
const reflejo = (f) => (x) => -f(x);

/** Silueta del sólido: la región entre f y su reflejo, como se ve al cortar el sólido por su eje. */
function siluetaDeRevolucion(grafica, f, { desde, hasta, g = () => 0, clase = 'g-region' }) {
  grafica.region(f, { g, desde, hasta, clase });
  grafica.region(reflejo(g), { g: reflejo(f), desde, hasta, clase });
  grafica.curva(f, { desde, hasta });
  grafica.curva(reflejo(f), { desde, hasta, clase: 'g-curva g-curva-b' });
}

function medidasDiseno(d) {
  return d.forma === 'esfera' ? `Radio ${d.radio} m` : `Radio ${d.radio} m · altura ${d.altura} m`;
}

export default {
  misiones: MISIONES,

  montar(contenedor, ctx) {
    const { estado } = ctx;
    // Lo resuelto se guarda al momento: al volver al capítulo se retoma donde quedó, sin cobrar ni sumar dos veces.
    const memoria = estado.capituloEnCurso(CAP);
    const ctxCap = { ...ctx, capitulo: CAP, memoria };
    const { fondo: fondoAlInicio, reputacion: repAlInicio } = memoria.inicio;
    const completarMision = (indice, resultado) => ctx.completarMision?.(indice, { silencioso: Boolean(resultado?.restaurada) });
    let disenoElegido = null;
    let aciertos = 0;
    let preguntas = 0;

    const anotar = ({ acierto }) => {
      preguntas += 1;
      if (acierto) aciertos += 1;
    };
    const valor = (esperado) => (v) => verificarValor(ctx.compilar, v, esperado);
    const equivalente = (f, puntos) => (v) => verificarEquivalencia(ctx.compilar, v, ({ x }) => f(x), puntos);

    const pagina = el('div', { class: 'capitulo' });
    contenedor.replaceChildren(pagina);

    function nuevaMision(numeroMision, bajada, ...contenido) {
      const seccion = el('section', { class: 'mision', id: `cap5-mision-${numeroMision}` });
      const cola = el('div', { class: 'cola-preguntas' });
      seccion.append(encabezadoMision(numeroMision, MISIONES[numeroMision - 1], bajada), ...contenido, cola);
      pagina.append(seccion);
      if (numeroMision > 1) seccion.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return { seccion, cola };
    }

    // ---------- Briefing ----------
    pagina.append(
      el('section', { class: 'briefing' },
        el('span', { class: 'sello' }, 'Capítulo 5'),
        el('h1', {}, 'Tanques y turbinas'),
        parrafo(
          'El agua ya llega por el canal. Ahora hay que fabricar las piezas redondas de la central: el tanque de carga, ',
          'la tobera que dispara el chorro contra la turbina y la válvula que la protege.',
        ),
        parrafo(
          'Casi todo en una central es un sólido de revolución: una figura plana que gira alrededor de un eje. ',
          el('strong', {}, 'Sin hueco'), ' se usan discos (', tex('\\pi\\int [R(x)]^2\\,dx'), '), ',
          el('strong', {}, 'con hueco'), ' arandelas (', tex('\\pi\\int ([R(x)]^2 - [r(x)]^2)\\,dx'), ') y para la ',
          el('strong', {}, 'cáscara'), ' la superficie de revolución (', tex("2\\pi\\int f(x)\\sqrt{1 + [f'(x)]^2}\\,dx"), ').',
        ),
        reglasGenerales(),
      ),
    );

    // ---------- Misión 1: el cuenco del tanque de carga (discos) ----------
    const graficaCuenco = crearGrafica({ dominio: [0, 4.5], rango: [-2.5, 2.5], etiquetaX: 'x (m)', etiquetaY: 'y (m)', descripcion: 'Corte del cuenco desarenador' });
    siluetaDeRevolucion(graficaCuenco, CUENCO.R, { desde: CUENCO.a, hasta: CUENCO.b });
    const m1 = nuevaMision(1,
      'El fondo del tanque de carga es un cuenco donde se asienta la arena antes de que el agua baje a la turbina. Hay que saber cuánta agua cabe en él.',
      parrafo('El cuenco se forma al girar ', tex('y = \\sqrt{x}'), ', con ', tex('0 \\le x \\le 4'), ' metros, alrededor del eje ', tex('x'), '. El eje toca la región: no hay hueco, así que se usan discos.'),
      el('div', { class: 'lienzo lienzo-chico' }, graficaCuenco.nodo),
    );

    encadenarPreguntas(m1.cola, [
      {
        id: 'cap5-cuenco-integral',
        tipo: 'opcion',
        enunciado: parrafo('¿Qué integral da el volumen del cuenco?'),
        opciones: [
          { texto: 'V = \\pi\\int_0^4 \\sqrt{x}\\,dx' },
          { texto: 'V = \\pi\\int_0^4 \\left(\\sqrt{x}\\right)^2 dx', correcta: true },
          { texto: 'V = 2\\pi\\int_0^4 \\sqrt{x}\\,dx' },
          { texto: 'V = \\pi\\int_0^2 \\left(\\sqrt{x}\\right)^2 dx' },
        ],
        pista: parrafo('Cada rebanada es una moneda de radio ', tex('R(x) = \\sqrt{x}'), ': su área es ', tex('\\pi R^2'), '. Los límites son los de ', tex('x'), '.'),
        solucion: parrafo(tex('V = \\pi\\int_0^4 [R(x)]^2\\,dx = \\pi\\int_0^4 \\left(\\sqrt{x}\\right)^2 dx')),
      },
      {
        id: 'cap5-cuenco-disco',
        tipo: 'expresion',
        enunciado: parrafo('¿Cuál es el área del disco que se forma a la distancia ', tex('x'), '? Puedes escribir ', el('code', {}, 'pi'), '.'),
        prefijo: 'A(x) =',
        marcador: 'p. ej. pi*x^2',
        verificar: equivalente(CUENCO.area, PUNTOS_CUENCO),
        pista: parrafo(tex('A(x) = \\pi [R(x)]^2'), ' y ', tex('\\left(\\sqrt{x}\\right)^2 = x'), '.'),
        solucion: parrafo(tex('A(x) = \\pi\\left(\\sqrt{x}\\right)^2 = \\pi x')),
      },
      {
        id: 'cap5-cuenco-volumen',
        tipo: 'numero',
        enunciado: parrafo('¿Cuántos m³ caben en el cuenco, ', tex('\\pi\\int_0^4 x\\,dx'), '?'),
        prefijo: 'V =',
        marcador: 'p. ej. 3*pi o un decimal',
        verificar: valor(CUENCO.volumen),
        pista: parrafo('Una antiderivada de ', tex('x'), ' es ', tex('\\tfrac{x^2}{2}'), '. No olvides multiplicar por ', tex('\\pi'), '.'),
        solucion: parrafo(tex('V = \\pi\\left[\\tfrac{x^2}{2}\\right]_0^4 = 8\\pi \\approx 25.13\\ \\text{m}^3')),
      },
    ], ctxCap, anotar, (r) => { completarMision(MISION.TANQUE, r); mision2(); });

    // ---------- Misión 2: la tobera de la tubería (arandelas) ----------
    function mision2() {
      const grafica = crearGrafica({ dominio: [0, 1.25], rango: [-1.25, 1.25], etiquetaX: 'x (m)', etiquetaY: 'y (m)', descripcion: 'Corte de la tobera', pasoX: 0.25, pasoY: 0.5 });
      siluetaDeRevolucion(grafica, TOBERA.R, { desde: TOBERA.a, hasta: TOBERA.b, g: TOBERA.r, clase: 'g-corte' });
      grafica.curva(TOBERA.r, { desde: TOBERA.a, hasta: TOBERA.b, clase: 'g-curva g-curva-a' });
      const { cola } = nuevaMision(2,
        'Al final de la tubería, la tobera estrecha el agua en un chorro que golpea la turbina. Es una pieza de acero con un hueco por donde pasa el agua.',
        parrafo('La pieza se forma al girar alrededor del eje ', tex('x'), ' la región entre ', tex('y = x'), ' y ', tex('y = x^2'), ', con ', tex('0 \\le x \\le 1'), ' metros. Entre la región y el eje queda un vacío: se usan arandelas.'),
        el('div', { class: 'lienzo lienzo-chico' }, grafica.nodo),
      );

      encadenarPreguntas(cola, [
        {
          id: 'cap5-tobera-radios',
          tipo: 'opcion',
          enunciado: parrafo('¿Cuál es el radio exterior ', tex('R(x)'), ' y cuál el interior ', tex('r(x)'), '?'),
          opciones: [
            { texto: 'R = x^2,\\ r = x' },
            { texto: 'R = x - x^2,\\ r = 0' },
            { texto: 'R = 1,\\ r = x' },
            { texto: 'R = x,\\ r = x^2', correcta: true },
          ],
          pista: parrafo('Prueba con ', tex('x = 0.5'), ': ', tex('x = 0.5'), ' y ', tex('x^2 = 0.25'), '. El radio exterior es el que queda más lejos del eje.'),
          solucion: parrafo('Entre 0 y 1, ', tex('x \\ge x^2'), ': ', tex('R(x) = x'), ' (exterior) y ', tex('r(x) = x^2'), ' (el hueco).'),
        },
        {
          id: 'cap5-tobera-integrando',
          tipo: 'expresion',
          enunciado: parrafo('¿Qué va dentro de la integral, ', tex('[R(x)]^2 - [r(x)]^2'), '?'),
          prefijo: '[R]^2 - [r]^2 =',
          marcador: 'Escribe en términos de x',
          verificar: equivalente(TOBERA.integrando, PUNTOS_TOBERA),
          pista: parrafo('Eleva cada radio al cuadrado por separado: ', tex('[R(x)]^2 - [r(x)]^2 \\ne [R(x) - r(x)]^2'), '.'),
          solucion: parrafo(tex('x^2 - \\left(x^2\\right)^2 = x^2 - x^4')),
        },
        {
          id: 'cap5-tobera-volumen',
          tipo: 'numero',
          enunciado: parrafo('¿Cuántos m³ de acero lleva la tobera, ', tex('\\pi\\int_0^1 \\left(x^2 - x^4\\right)dx'), '?'),
          prefijo: 'V =',
          marcador: 'p. ej. pi/6 o un decimal',
          verificar: valor(TOBERA.volumen),
          pista: parrafo('Una antiderivada es ', tex('\\tfrac{x^3}{3} - \\tfrac{x^5}{5}'), '.'),
          solucion: parrafo(tex('V = \\pi\\left(\\tfrac13 - \\tfrac15\\right) = \\tfrac{2\\pi}{15} \\approx 0.419\\ \\text{m}^3')),
        },
      ], ctxCap, anotar, (r) => { completarMision(MISION.TOBERA, r); mision3(); });
    }

    // ---------- Misión 3: la válvula esférica (superficie de revolución) ----------
    function mision3() {
      const grafica = crearGrafica({ dominio: [-1.25, 1.25], rango: [-1.25, 1.25], etiquetaX: 'x (m)', etiquetaY: 'y (m)', descripcion: 'Corte de la válvula esférica', pasoX: 0.5, pasoY: 0.5 });
      siluetaDeRevolucion(grafica, VALVULA.f, { desde: VALVULA.a, hasta: VALVULA.b });
      const { seccion, cola } = nuevaMision(3,
        'Antes de la turbina va una válvula esférica que corta el agua en una emergencia. Su carcasa se pinta con anticorrosivo, y la pintura se compra por m².',
        parrafo('La carcasa se genera al girar el semicírculo ', tex('y = \\sqrt{1 - x^2}'), ', con ', tex('-1 \\le x \\le 1'), ' metros, alrededor del eje ', tex('x'), '. Aquí no importa lo de adentro sino la cáscara.'),
        el('div', { class: 'lienzo lienzo-chico' }, grafica.nodo),
      );

      encadenarPreguntas(cola, [
        {
          id: 'cap5-valvula-derivada',
          tipo: 'expresion',
          enunciado: parrafo('¿Cuánto vale ', tex("y'"), '?'),
          prefijo: "y' =",
          marcador: 'Usa sqrt(1 - x^2)',
          verificar: equivalente(VALVULA.derivada, PUNTOS_VALVULA),
          pista: parrafo('Regla de la cadena: ', tex('\\tfrac{d}{dx}\\sqrt{u} = \\tfrac{u\'}{2\\sqrt{u}}'), ' con ', tex('u = 1 - x^2'), '.'),
          solucion: parrafo(tex("y' = \\frac{-2x}{2\\sqrt{1 - x^2}} = -\\frac{x}{\\sqrt{1 - x^2}}")),
        },
        {
          id: 'cap5-valvula-arco',
          tipo: 'opcion',
          enunciado: parrafo('Simplifica el componente de arco ', tex("\\sqrt{1 + (y')^2}"), '.'),
          opciones: [
            { texto: '\\sqrt{1 - x^2}' },
            { texto: '\\frac{1}{\\sqrt{1 - x^2}}', correcta: true },
            { texto: '\\frac{x}{\\sqrt{1 - x^2}}' },
            { texto: '1 + \\frac{x}{\\sqrt{1 - x^2}}' },
          ],
          pista: parrafo(tex('1 + \\frac{x^2}{1 - x^2} = \\frac{1 - x^2 + x^2}{1 - x^2}'), '.'),
          solucion: parrafo(tex("\\sqrt{1 + \\frac{x^2}{1 - x^2}} = \\sqrt{\\frac{1}{1 - x^2}} = \\frac{1}{\\sqrt{1 - x^2}}")),
        },
        {
          id: 'cap5-valvula-superficie',
          tipo: 'numero',
          enunciado: parrafo('¿Cuántos m² hay que pintar, ', tex('S = 2\\pi\\int_{-1}^{1} \\sqrt{1 - x^2}\\cdot\\frac{1}{\\sqrt{1 - x^2}}\\,dx'), '?'),
          prefijo: 'S =',
          marcador: 'p. ej. 2*pi o un decimal',
          verificar: valor(VALVULA.superficie),
          pista: parrafo('Las raíces se cancelan y queda ', tex('2\\pi\\int_{-1}^{1} 1\\,dx'), '.'),
          solucion: parrafo(tex('S = 2\\pi\\left[x\\right]_{-1}^{1} = 4\\pi \\approx 12.57\\ \\text{m}^2'), '. En general, una esfera de radio ', tex('r'), ' tiene ', tex('S = 4\\pi r^2'), '.'),
        },
      ], ctxCap, anotar, () => decisionTanque(seccion));
    }

    // ---------- Decisión: ¿qué forma tiene el tanque hidroneumático? ----------
    function decisionTanque(m3) {
      const confirmacion = el('div', { class: 'confirmacion', hidden: true });
      const botones = [];
      const fichas = DISENOS.map((d) => {
        const boton = el('button', { type: 'button', class: 'btn btn-pri', onclick: () => pedirConfirmacion(d) }, 'Fabricar este tanque');
        botones.push(boton);
        return el('article', { class: 'tarjeta-decision', 'data-diseno': d.id },
          el('h3', {}, d.nombre),
          el('p', {}, medidasDiseno(d)),
          boton,
        );
      });

      function pedirConfirmacion(d) {
        confirmacion.hidden = false;
        confirmacion.replaceChildren(
          el('p', {}, `Vas a fabricar el tanque con forma de ${d.nombre.toLowerCase()} (${medidasDiseno(d).toLowerCase()}). El taller corta la lámina hoy: no se puede cambiar después.`),
          el('div', { class: 'acciones' },
            el('button', { type: 'button', class: 'btn btn-pri', onclick: () => fijar(d) }, 'Confirmar diseño'),
            el('button', { type: 'button', class: 'btn btn-sec', onclick: () => { confirmacion.hidden = true; } }, 'Seguir comparando'),
          ),
        );
      }

      function fijar(d, { restaurada = false } = {}) {
        disenoElegido = d.id;
        if (!restaurada) memoria.guardar(CLAVE_DISENO, d.id);
        botones.forEach((b) => { b.disabled = true; });
        fichas.forEach((f) => f.classList.toggle('tarjeta-elegida', f.dataset.diseno === d.id));
        confirmacion.hidden = false;
        confirmacion.replaceChildren(el('p', { class: 'retro retro-ok' },
          `Diseño aprobado: ${d.nombre.toLowerCase()}. La interventoría medirá la lámina al cierre del capítulo.`));
        completarMision(MISION.VALVULA, { restaurada });
        cierre();
      }

      const seccion = el('section', { class: 'decision', id: 'cap5-decision' },
        el('h3', {}, 'Decisión: ¿qué forma tiene el tanque hidroneumático?'),
        parrafo(
          'El regulador de la turbina necesita un tanque que guarde ', tex('36\\pi\\ \\text{m}^3'), ' de aire a presión. ',
          `Los tres diseños guardan exactamente ese volumen, pero la lámina de acero se paga: cada m² por encima del diseño con menos lámina cuesta ${millones(COSTO_LAMINA)}.`,
        ),
        el('div', { class: 'tarjetas-decision' }, fichas),
        parrafo('Pista de ingeniería: un cilindro tiene dos tapas (', tex('2\\pi r^2'), ') y una pared (', tex('2\\pi r h'), '); la esfera, lo que calculaste en la válvula, escalado a su radio.'),
        confirmacion,
      );
      m3.append(seccion);
      const disenoPrevio = memoria.leer(CLAVE_DISENO);
      if (disenoPrevio) fijar(buscarDiseno(disenoPrevio), { restaurada: true });
      else seccion.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // ---------- Cierre: interventoría de los tanques ----------
    function cierre() {
      const liq = liquidarDiseno(disenoElegido);
      if (liq.costo > 0) estado.gastar(liq.costo, `Lámina extra: tanque ${liq.diseno.nombre.toLowerCase()}`, CAP);
      const repDecision = reputacionDiseno(liq);
      if (repDecision > 0) estado.ganarReputacion(repDecision, 'Tanque con la mínima lámina', CAP);

      const perdidas = Math.round((fondoAlInicio - estado.fondo) * 100) / 100;
      const estrellas = estrellasPorPerdidas(perdidas);
      const repGanada = estado.reputacion - repAlInicio;
      estado.completarCapitulo(CAP, { estrellas, perdidas, reputacion: repGanada, aciertos, preguntas });

      const filasDisenos = DISENOS.map((d) => {
        const s = superficieDiseno(d);
        return el('tr', d.id === liq.diseno.id ? { class: 'fila-elegida' } : {},
          el('th', { scope: 'row' }, d.nombre), el('td', {}, `${enPi(s)} ≈ ${m2(s)}`));
      });

      const seccion = el('section', { class: 'mision liquidacion', id: 'cap5-cierre' },
        encabezadoMision('final', 'Interventoría de los tanques',
          liq.esOptimo ? 'El tanque se fabricó con la menor cantidad de lámina posible.' : `El tanque usó ${m2(liq.exceso)} de lámina de más.`),
        el('div', { class: 'mesa' },
          el('div', { class: 'panel-control' },
            el('table', { class: 'tabla-liq' },
              el('caption', {}, 'Lámina de cada diseño (36π m³ cada uno)'),
              el('tbody', {}, filasDisenos),
            ),
          ),
          el('div', { class: 'panel-control' },
            el('table', { class: 'tabla-liq' },
              el('tbody', {},
                el('tr', {}, el('th', { scope: 'row' }, 'Diseño elegido'), el('td', {}, liq.diseno.nombre)),
                el('tr', {}, el('th', { scope: 'row' }, `Lámina extra × ${millones(COSTO_LAMINA)}/m²`), el('td', {}, `−${millones(liq.costo)}`)),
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
            'Con el mismo volumen, la esfera necesita ', tex('4\\pi(3)^2 = 36\\pi'), ' m² de lámina; el cilindro compacto, ',
            tex('2\\pi(3)^2 + 2\\pi(3)(4) = 42\\pi'), ' m², y el esbelto, ', tex('2\\pi(2)^2 + 2\\pi(2)(9) = 44\\pi'), ' m².',
          ),
          parrafo(liq.esOptimo
            ? '¡Es la decisión óptima! De todas las formas con el mismo volumen, la esfera es la que tiene menos superficie.'
            : `Elegiste el ${liq.diseno.nombre.toLowerCase()}: ${enPi(liq.exceso)} ≈ ${m2(liq.exceso)} de lámina de más, que costaron ${millones(liq.costo)}.`),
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
