// Capítulo 5 · Tanques y turbinas: sólidos y superficies de revolución, en el torno.
// Misión 1: el cuenco del tanque de carga: se fabrica en el torno (discos) y se firma su volumen.
// Misión 2: la tobera: radio exterior e interior en el torno (arandelas) y la firma del acero.
// Misión 3: la válvula esférica: su perfil en el torno, la firma de la pintura (superficie) y la decisión: el tanque
// hidroneumático se diseña libre en el torno (36π m³ con la menor lámina).
// Cada misión cierra con una respuesta escrita ("firma del ingeniero").
// Cierre: se liquida la lámina del tanque y se analiza la decisión.

import { el, tex, parrafo, millones, numero } from '../../ui/dom.js';
import { verificarValor } from '../../core/respuestas.js';
import { encabezadoMision, reglasGenerales, estrellasNodo, faseCompletada, encadenarPreguntas, cerrarFase, objetivosNodo } from '../../ui/mision.js';
import { retoTorno } from './torno.js';
import { crearDisenoTanque } from './tanque.js';
import {
  CUENCO,
  TOBERA,
  VALVULA,
  DISENOS,
  COSTO_LAMINA,
  PIEZAS,
  TANQUE,
  superficieDiseno,
  revisarTanque,
  liquidarTanque,
  reputacionTanque,
} from './logica.js';
import { PROCEDIMIENTOS } from './procedimientos.js';

const CAP = 'cap5';
const ETAPA = 5;
const MISIONES = ['El tanque de carga', 'La tobera de la tubería', 'La válvula esférica'];
const MISION = Object.freeze({ TANQUE: 0, TOBERA: 1, VALVULA: 2 });
const CLAVE_TANQUE = 'tanque';
const m2 = (v) => `${numero(v, 2)} m²`;
const enPi = (v) => `${numero(v / Math.PI, 1)}π`;

const graficaDePieza = (descripcion, dominio, rango, paso) => ({
  dominio, rango, etiquetaX: 'x (m)', etiquetaY: 'y (m)', descripcion, pasoX: paso, pasoY: paso,
});

export default {
  misiones: MISIONES,

  montar(contenedor, ctx) {
    const { estado } = ctx;
    // Lo resuelto se guarda al momento: al volver al capítulo se retoma donde quedó, sin cobrar ni sumar dos veces.
    const memoria = estado.capituloEnCurso(CAP);
    const ctxCap = { ...ctx, capitulo: CAP, memoria, procedimientos: PROCEDIMIENTOS };
    const { fondo: fondoAlInicio, reputacion: repAlInicio } = memoria.inicio;
    const completarMision = (indice, resultado) => ctx.completarMision?.(indice, { silencioso: Boolean(resultado?.restaurada) });
    let tanqueElegido = null;
    let aciertos = 0;
    let preguntas = 0;

    const anotar = ({ acierto }) => {
      preguntas += 1;
      if (acierto) aciertos += 1;
    };
    const valor = (esperado) => (v) => verificarValor(ctx.compilar, v, esperado);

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
        parrafo(
          'Todo se hace en el torno: arrastras los puntos del perfil y la pieza gira en 3D, armada con discos. ',
          'Cada misión cierra con una respuesta escrita, la firma del ingeniero.',
        ),
        reglasGenerales(),
      ),
    );

    // ---------- Misión 1: el cuenco del tanque de carga (discos) ----------
    const m1 = nuevaMision(1,
      'El fondo del tanque de carga es un cuenco donde se asienta la arena antes de que el agua baje a la turbina. Hay que fabricarlo y saber cuánta agua cabe en él.',
      parrafo('El cuenco se forma al girar ', tex('y = \\sqrt{x}'), ', con ', tex('0 \\le x \\le 4'), ' metros, alrededor del eje ', tex('x'), '. El eje toca la región: no hay hueco, así que se usan discos.'),
    );

    encadenarPreguntas(m1.cola, [
      retoTorno({
        id: 'cap5-torno-cuenco',
        pieza: PIEZAS.cuenco,
        grafica: graficaDePieza('Perfil del cuenco: arrastra los puntos hasta y = √x', [-0.2, 4.4], [-2.7, 2.7], 1),
        enunciado: parrafo('Fabrica el cuenco en el torno: arrastra los puntos del perfil hasta ', tex('y = \\sqrt{x}'), '. La pieza gira y se arma con discos.'),
        pista: parrafo('Evalúa ', tex('\\sqrt{x}'), ' en cada punto. Los radios van de 0,05 en 0,05: redondea al más cercano (', tex('\\sqrt{2} \\approx 1{,}41'), ').'),
        solucion: parrafo('Radios ', tex('0;\\ 1;\\ 1{,}40;\\ 1{,}75;\\ 2'), ': ', tex('\\sqrt{x}'), ' redondeado a 0,05.'),
      }),
      {
        id: 'cap5-cuenco-volumen',
        tipo: 'numero',
        enunciado: parrafo('Firma del cuenco: ¿cuántos m³ caben, ', tex('V = \\pi\\int_0^4 \\left(\\sqrt{x}\\right)^2 dx'), '?'),
        prefijo: 'V =',
        marcador: 'p. ej. 3*pi o un decimal',
        verificar: valor(CUENCO.volumen),
        pista: parrafo(tex('\\left(\\sqrt{x}\\right)^2 = x'), ' y una antiderivada de ', tex('x'), ' es ', tex('\\tfrac{x^2}{2}'), '. No olvides multiplicar por ', tex('\\pi'), '.'),
        solucion: parrafo(tex('V = \\pi\\int_0^4 x\\,dx = \\pi\\left[\\tfrac{x^2}{2}\\right]_0^4 = 8\\pi \\approx 25.13\\ \\text{m}^3')),
      },
    ], ctxCap, anotar, (r) => { completarMision(MISION.TANQUE, r); mision2(); });

    // ---------- Misión 2: la tobera de la tubería (arandelas) ----------
    function mision2() {
      const { cola } = nuevaMision(2,
        'Al final de la tubería, la tobera estrecha el agua en un chorro que golpea la turbina. Es una pieza de acero con un hueco por donde pasa el agua.',
        parrafo('La pieza se forma al girar alrededor del eje ', tex('x'), ' la región entre ', tex('y = x'), ' y ', tex('y = x^2'), ', con ', tex('0 \\le x \\le 1'), ' metros. Entre la región y el eje queda un vacío: se usan arandelas.'),
      );

      encadenarPreguntas(cola, [
        retoTorno({
          id: 'cap5-torno-tobera',
          pieza: PIEZAS.tobera,
          grafica: graficaDePieza('Perfiles de la tobera: arrastra el radio exterior y el interior', [-0.05, 1.15], [-1.3, 1.3], 0.25),
          enunciado: parrafo(
            'Fabrica la tobera: el radio exterior sigue ', tex('y = x'), ' y el interior (el hueco por donde pasa el agua) sigue ', tex('y = x^2'),
            '. Arrastra los puntos de los dos perfiles; la pieza se arma con arandelas.',
          ),
          pista: parrafo('El exterior es el que queda más lejos del eje: entre 0 y 1, ', tex('x \\ge x^2'), '. Evalúa cada fórmula en cada punto y redondea a 0,05.'),
          solucion: parrafo('Exterior ', tex('0{,}25;\\ 0{,}5;\\ 0{,}75'), ' e interior ', tex('0{,}05;\\ 0{,}25;\\ 0{,}55'), ' (', tex('x^2'), ' redondeado a 0,05).'),
        }),
        {
          id: 'cap5-tobera-volumen',
          tipo: 'numero',
          enunciado: parrafo('Firma del acero: ¿cuántos m³ de acero lleva la tobera, ', tex('V = \\pi\\int_0^1 \\left([R(x)]^2 - [r(x)]^2\\right)dx'), '?'),
          prefijo: 'V =',
          marcador: 'p. ej. pi/6 o un decimal',
          verificar: valor(TOBERA.volumen),
          pista: parrafo(tex('[R(x)]^2 - [r(x)]^2 = x^2 - x^4'), ' (no es ', tex('(x - x^2)^2'), '). Una antiderivada es ', tex('\\tfrac{x^3}{3} - \\tfrac{x^5}{5}'), '.'),
          solucion: parrafo(tex('V = \\pi\\left(\\tfrac13 - \\tfrac15\\right) = \\tfrac{2\\pi}{15} \\approx 0.419\\ \\text{m}^3')),
        },
      ], ctxCap, anotar, (r) => { completarMision(MISION.TOBERA, r); mision3(); });
    }

    // ---------- Misión 3: la válvula esférica (superficie de revolución) ----------
    function mision3() {
      const { seccion, cola } = nuevaMision(3,
        'Antes de la turbina va una válvula esférica que corta el agua en una emergencia. Su carcasa se pinta con anticorrosivo, y la pintura se compra por m².',
        parrafo('La carcasa se genera al girar el semicírculo ', tex('y = \\sqrt{1 - x^2}'), ', con ', tex('-1 \\le x \\le 1'), ' metros, alrededor del eje ', tex('x'), '. Aquí no importa lo de adentro sino la cáscara.'),
      );

      encadenarPreguntas(cola, [
        retoTorno({
          id: 'cap5-torno-valvula',
          pieza: PIEZAS.valvula,
          grafica: graficaDePieza('Perfil de la válvula: arrastra los puntos hasta el semicírculo', [-1.2, 1.2], [-1.3, 1.3], 0.5),
          enunciado: parrafo('Fabrica la carcasa de la válvula: arrastra los puntos hasta el semicírculo ', tex('y = \\sqrt{1 - x^2}'), '.'),
          pista: parrafo(tex('\\sqrt{1 - 0{,}25} = \\sqrt{0{,}75} \\approx 0{,}87'), ': redondea a 0,05.'),
          solucion: parrafo('Radios ', tex('0{,}85;\\ 1;\\ 0{,}85'), ' en ', tex('x = -0{,}5;\\ 0;\\ 0{,}5'), '.'),
        }),
        {
          id: 'cap5-valvula-superficie',
          tipo: 'numero',
          enunciado: parrafo('Firma de la pintura: ¿cuántos m² hay que pintar, ', tex("S = 2\\pi\\int_{-1}^{1} f(x)\\sqrt{1 + [f'(x)]^2}\\,dx"), '?'),
          prefijo: 'S =',
          marcador: 'p. ej. 2*pi o un decimal',
          verificar: valor(VALVULA.superficie),
          pista: parrafo(tex("f'(x) = -\\frac{x}{\\sqrt{1 - x^2}}"), ' y ', tex("\\sqrt{1 + [f'(x)]^2} = \\frac{1}{\\sqrt{1 - x^2}}"), ': las raíces se cancelan y queda ', tex('2\\pi\\int_{-1}^{1} 1\\,dx'), '.'),
          solucion: parrafo(tex('S = 2\\pi\\left[x\\right]_{-1}^{1} = 4\\pi \\approx 12.57\\ \\text{m}^2'), '. En general, una esfera de radio ', tex('r'), ' tiene ', tex('S = 4\\pi r^2'), '.'),
        },
      ], ctxCap, anotar, () => decisionTanque(seccion));
    }

    // ---------- Decisión: el tanque hidroneumático, diseñado en el torno ----------
    function decisionTanque(m3) {
      const guardado = memoria.leer(CLAVE_TANQUE);
      const yaFabricado = revisarTanque(guardado).estado === 'listo';
      const diseno = crearDisenoTanque({
        guardado: yaFabricado ? guardado : null,
        alFabricar: (tanque, { restaurado }) => {
          tanqueElegido = tanque;
          if (!restaurado) memoria.guardar(CLAVE_TANQUE, tanque);
          completarMision(MISION.VALVULA, { restaurada: restaurado });
          cierre();
        },
      });
      const seccion = el('section', { class: 'decision', id: 'cap5-decision' },
        el('h3', {}, 'Decisión: diseña el tanque hidroneumático en el torno'),
        parrafo(
          'El regulador de la turbina necesita un tanque que guarde ', tex('36\\pi\\ \\text{m}^3'), ' de aire a presión. ',
          'Parte del cilindro compacto (radio 3 m, largo 4 m) y dale la forma que quieras con el largo y los puntos del perfil. ',
          `La lámina de acero se paga: cada m² por encima de la menor posible para ese volumen cuesta ${millones(COSTO_LAMINA)}.`,
        ),
        diseno.nodo,
        parrafo('Pista de ingeniería: con el mismo volumen, unas formas necesitan más lámina que otras. Mira cómo cambia la lámina mientras le das forma.'),
      );
      m3.append(seccion);
      if (yaFabricado) diseno.fabricarGuardado();
      else seccion.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // ---------- Cierre: interventoría de los tanques ----------
    function cierre() {
      const liq = liquidarTanque(tanqueElegido);
      if (liq.costo > 0) estado.gastar(liq.costo, 'Lámina extra del tanque hidroneumático', CAP);
      const repDecision = reputacionTanque(liq);
      if (repDecision > 0) estado.ganarReputacion(repDecision, 'Tanque con la mínima lámina', CAP);

      const { perdidas, estrellas, reputacion: repGanada, cumplidos } = cerrarFase(estado, CAP, {
        fondoAlInicio, repAlInicio, aciertos, preguntas, decisionOptima: liq.esOptimo,
      });

      const filaLamina = (nombre, superficie, atributos = {}) => el('tr', atributos,
        el('th', { scope: 'row' }, nombre), el('td', {}, `${enPi(superficie)} ≈ ${m2(superficie)}`));
      const referencias = DISENOS.map((d) => filaLamina(`${d.nombre} (${d.forma === 'esfera' ? `r = ${d.radio}` : `r = ${d.radio}, h = ${d.altura}`})`, superficieDiseno(d)));

      const seccion = el('section', { class: 'mision liquidacion', id: 'cap5-cierre' },
        encabezadoMision('final', 'Interventoría de los tanques',
          liq.esOptimo ? 'El tanque se fabricó casi con la menor lámina posible.' : `El tanque gastó ${m2(liq.exceso)} de lámina por encima de la esfera.`),
        el('div', { class: 'mesa' },
          el('div', { class: 'panel-control' },
            el('table', { class: 'tabla-liq' },
              el('caption', {}, 'Lámina para guardar 36π m³'),
              el('tbody', {}, ...referencias, filaLamina('Tu diseño (llevado a 36π m³)', liq.laminaEquivalente, { class: 'fila-elegida' })),
            ),
          ),
          el('div', { class: 'panel-control' },
            el('table', { class: 'tabla-liq' },
              el('tbody', {},
                el('tr', {}, el('th', { scope: 'row' }, 'Volumen de tu tanque'), el('td', {}, `${numero(liq.volumen, 2)} m³`)),
                el('tr', {}, el('th', { scope: 'row' }, 'Lámina de tu tanque'), el('td', {}, m2(liq.superficie))),
                el('tr', {}, el('th', { scope: 'row' }, liq.esOptimo ? 'Lámina extra (dentro del 3 %)' : `Lámina extra × ${millones(COSTO_LAMINA)}/m²`),
                  el('td', {}, `−${millones(liq.costo)}`)),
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
            'Con el mismo volumen, la esfera de radio 3 m necesita ', tex('4\\pi(3)^2 = 36\\pi'), ' m² de lámina; el cilindro compacto, ',
            tex('2\\pi(3)^2 + 2\\pi(3)(4) = 42\\pi'), ' m², y el esbelto, ', tex('2\\pi(2)^2 + 2\\pi(2)(9) = 44\\pi'), ` m². Tu tanque, llevado a 36π m³ exactos, usaría ${enPi(liq.laminaEquivalente)} m² (así se compara sin que el ±2 % de volumen favorezca a nadie).`,
          ),
          parrafo(liq.esOptimo
            ? `¡Es la decisión óptima! Le diste al tanque una forma casi esférica (a menos del ${numero(TANQUE.holguraOptima * 100, 0)} % de la esfera): de todas las formas con el mismo volumen, la esfera es la que tiene menos superficie.`
            : `Tu tanque gastó ${m2(liq.exceso)} de lámina más que la esfera, que costaron ${millones(liq.costo)}. Cuanto más redondo, menos lámina: para un volumen dado, la esfera es la forma con menos superficie.`),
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
