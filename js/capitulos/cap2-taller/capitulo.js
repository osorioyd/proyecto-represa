// Capítulo 2 · Taller de herramientas (Temas 2, 3 y 4).
// Misión 1: sustitución para comparar dos plantas de concreto (decisión del contrato).
// Misión 2: integración por partes (ILATE) e integral cíclica.
// Misión 3: potencias trigonométricas y sustitución trigonométrica.
// Misión 4: fracciones parciales.
// Cierre: se cobra el sobrecosto del contrato y se analiza la decisión.

import { el, tex, parrafo, millones, numero } from '../../ui/dom.js';
import { crearGrafica } from '../../ui/grafica.js';
import { verificarNumero, verificarValor, verificarAntiderivada } from '../../core/respuestas.js';
import { estrellasPorPerdidas } from '../../core/estado.js';
import { encabezadoMision, reglasGenerales, estrellasNodo, faseCompletada, encadenarPreguntas } from '../../ui/mision.js';
import {
  PLANTAS,
  TURNO_H,
  NECESIDAD_M3,
  planta,
  costoPorM3,
  costoNecesidad,
  liquidarContrato,
  reputacionContrato,
  INTEGRALES,
} from './logica.js';

const CAP = 'cap2';
const ETAPA = 2;
const MISIONES = ['El concreto del campamento', 'La grúa torre', 'Vibradora y compuerta', 'La dosis de aditivo'];
const MISION = Object.freeze({ CONCRETO: 0, GRUA: 1, TRIGONOMETRICAS: 2, ADITIVO: 3 });
const CLAVE_CONTRATO = 'contrato';
const m3 = (v) => `${numero(v)} m³`;
const porM3 = (v) => `$${numero(v)} M/m³`;

export default {
  misiones: MISIONES,

  montar(contenedor, ctx) {
    const { estado } = ctx;
    // Lo resuelto se guarda al momento: al volver al capítulo se retoma donde quedó, sin cobrar ni sumar dos veces.
    const memoria = estado.capituloEnCurso(CAP);
    const ctxCap = { ...ctx, capitulo: CAP, memoria };
    const { fondo: fondoAlInicio, reputacion: repAlInicio } = memoria.inicio;
    const completarMision = (indice, resultado) => ctx.completarMision?.(indice, { silencioso: Boolean(resultado?.restaurada) });
    let eleccion = null;
    let aciertos = 0;
    let preguntas = 0;

    const anotar = ({ acierto }) => {
      preguntas += 1;
      if (acierto) aciertos += 1;
    };
    const antiderivada = (f) => (v) => verificarAntiderivada(ctx.compilar, v, f);
    const valor = (esperado) => (v) => verificarValor(ctx.compilar, v, esperado);

    const pagina = el('div', { class: 'capitulo' });
    contenedor.replaceChildren(pagina);

    // ---------- Briefing ----------
    pagina.append(
      el('section', { class: 'briefing' },
        el('span', { class: 'sello' }, 'Capítulo 2'),
        el('h1', {}, 'Taller de herramientas'),
        parrafo(
          'El lote ya es de la alcaldía. Ahora hay que montar el campamento de obra: taller, bodegas y la grúa torre. ',
          'Antes de mover un solo bulto de cemento, el equipo técnico debe resolver las integrales que piden los proveedores.',
        ),
        parrafo(
          'En este taller cada técnica de integración es una herramienta: ',
          el('strong', {}, 'sustitución, por partes, trigonométricas y fracciones parciales'),
          '. Escoger la herramienta correcta ahorra tiempo y dinero; escoger mal cuesta revisiones técnicas.',
        ),
        reglasGenerales(),
      ),
    );

    // ---------- Misión 1: sustitución y contrato de concreto ----------
    const m1 = el('section', { class: 'mision', id: 'cap2-mision-1' });
    pagina.append(m1);
    m1.append(
      encabezadoMision(1, MISIONES[MISION.CONCRETO],
        `Las placas del taller y la base de la grúa necesitan ${NECESIDAD_M3} m³ de concreto. Dos plantas ofrecen turnos de ${TURNO_H} horas, pero entregan a ritmos distintos: el volumen de un turno es la integral del caudal.`),
    );

    const grafica = crearGrafica({
      dominio: [0, 3.2],
      rango: [0, 17],
      etiquetaX: 't (h)',
      etiquetaY: 'q (m³/h)',
      descripcion: 'Caudal de entrega de concreto de las dos plantas durante el turno',
    });
    const [rio, andes] = PLANTAS;
    grafica.curva(rio.q, { desde: 0, hasta: TURNO_H, clase: 'g-curva g-curva-a' });
    grafica.curva(andes.q, { desde: 0, hasta: TURNO_H, clase: 'g-curva g-curva-b' });

    const tarjetaPlanta = (p, clase) => el('div', { class: 'ficha-planta' },
      el('span', { class: `muestra-curva ${clase}`, 'aria-hidden': 'true' }),
      el('div', {},
        el('strong', {}, p.nombre),
        el('div', {}, tex(p.tex)),
        el('div', { class: 'fase-meta' }, `Precio por turno: ${millones(p.precioTurno)}`),
      ));

    m1.append(el('div', { class: 'mesa' },
      el('div', { class: 'lienzo' }, grafica.nodo),
      el('div', { class: 'panel-control' },
        tarjetaPlanta(rio, 'curva-a'),
        tarjetaPlanta(andes, 'curva-b'),
        parrafo('Volumen de un turno: ', tex(`V = \\int_0^{${TURNO_H}} q(t)\\,dt`), ' (m³).'),
      ),
    ));

    const cola1 = el('div', { class: 'cola-preguntas' });
    m1.append(cola1);

    encadenarPreguntas(cola1, [
      {
        id: 'cap2-u',
        tipo: 'opcion',
        enunciado: parrafo('Para el volumen de Concretos Los Andes, ', tex('V_B = \\int_0^3 t\\sqrt{t^2+16}\\,dt'), ', ¿qué sustitución conviene?'),
        opciones: [
          { texto: 'u = \\sqrt{t^2+16}' },
          { texto: 'u = t' },
          { texto: 'u = t^2 + 16', correcta: true },
          { texto: 'u = t\\sqrt{t^2+16}' },
        ],
        pista: parrafo('Busca una expresión cuya derivada aparezca multiplicando: la derivada de ', tex('t^2+16'), ' es ', tex('2t'), '.'),
        solucion: parrafo(tex('u = t^2+16,\\ du = 2t\\,dt \\;\\Rightarrow\\; \\int t\\sqrt{t^2+16}\\,dt = \\tfrac12\\int u^{1/2}\\,du = \\tfrac13\\,(t^2+16)^{3/2} + C')),
      },
      {
        id: 'cap2-vol-andes',
        tipo: 'numero',
        enunciado: parrafo('¿Cuántos m³ entrega Los Andes en un turno? ', tex('V_B = \\int_0^3 t\\sqrt{t^2+16}\\,dt')),
        prefijo: 'V_B =',
        marcador: 'Fracción, decimal o expresión',
        verificar: valor(andes.volumen),
        pista: parrafo('Cambia los límites: si ', tex('t=0'), ', ', tex('u=16'), '; si ', tex('t=3'), ', ', tex('u=25'), '. Queda ', tex('V_B = \\tfrac13\\left[u^{3/2}\\right]_{16}^{25}'), '.'),
        solucion: parrafo(tex('V_B = \\tfrac13\\,(125 - 64) = \\tfrac{61}{3} \\approx 20.333\\ \\text{m}^3')),
      },
      {
        id: 'cap2-vol-rio',
        tipo: 'numero',
        enunciado: parrafo('¿Y Planta El Río? ', tex('V_A = \\int_0^3 \\frac{30t}{t^2+1}\\,dt'), '. Puedes escribir el valor exacto con ', el('code', {}, 'ln'), ' o en decimal.'),
        prefijo: 'V_A =',
        marcador: 'p. ej. 4*ln(3) o un decimal',
        verificar: valor(rio.volumen),
        pista: parrafo(tex('u = t^2+1,\\ du = 2t\\,dt'), ', con límites de 1 a 10: ', tex('V_A = 15\\int_1^{10} \\frac{du}{u}'), '.'),
        solucion: parrafo(tex('V_A = 15\\left[\\ln u\\right]_1^{10} = 15\\ln 10 \\approx 34.539\\ \\text{m}^3')),
      },
    ], ctxCap, anotar, () => decisionContrato());

    // ---------- Decisión: ¿qué planta contratar? ----------
    function decisionContrato() {
      const confirmacion = el('div', { class: 'confirmacion', hidden: true });
      const botones = [];
      const fichas = PLANTAS.map((p, i) => {
        const boton = el('button', { type: 'button', class: 'btn btn-pri', onclick: () => pedirConfirmacion(p) }, 'Contratar esta planta');
        botones.push(boton);
        return el('article', { class: 'tarjeta-decision', 'data-planta': p.id },
          el('span', { class: `muestra-curva ${i === 0 ? 'curva-a' : 'curva-b'}`, 'aria-hidden': 'true' }),
          el('h3', {}, p.nombre),
          el('dl', { class: 'lecturas' },
            el('div', {}, el('dt', {}, 'Precio por turno'), el('dd', { class: 'dato' }, millones(p.precioTurno))),
            el('div', {}, el('dt', {}, 'Volumen por turno'), el('dd', { class: 'dato' }, m3(p.volumen))),
          ),
          boton,
        );
      });

      function pedirConfirmacion(p) {
        confirmacion.hidden = false;
        confirmacion.replaceChildren(
          el('p', {}, `Vas a contratar a ${p.nombre} para los ${NECESIDAD_M3} m³. El contrato no se puede cambiar después.`),
          el('div', { class: 'acciones' },
            el('button', { type: 'button', class: 'btn btn-pri', onclick: () => firmar(p) }, 'Firmar contrato'),
            el('button', { type: 'button', class: 'btn btn-sec', onclick: () => { confirmacion.hidden = true; } }, 'Seguir comparando'),
          ),
        );
      }

      function firmar(p, { restaurada = false } = {}) {
        eleccion = p.id;
        if (!restaurada) memoria.guardar(CLAVE_CONTRATO, p.id);
        botones.forEach((b) => { b.disabled = true; });
        fichas.forEach((f) => f.classList.toggle('tarjeta-elegida', f.dataset.planta === p.id));
        confirmacion.replaceChildren(el('p', { class: 'retro retro-ok' },
          `Contrato firmado con ${p.nombre}. La interventoría revisará el costo al cierre del capítulo.`));
        completarMision(MISION.CONCRETO, { restaurada });
        mision2();
      }

      const seccion = el('section', { class: 'decision', id: 'cap2-decision' },
        el('h3', {}, 'Decisión: firma el contrato de concreto'),
        parrafo(`El campamento necesita ${NECESIDAD_M3} m³. El presupuesto base cubre el concreto al mejor precio posible; `,
          'cualquier sobrecosto sale del fondo de contingencia. ¿Con cuál planta firmas?'),
        el('div', { class: 'tarjetas-decision' }, fichas),
        confirmacion,
      );
      m1.append(seccion);
      const contratoPrevio = memoria.leer(CLAVE_CONTRATO);
      if (contratoPrevio) firmar(planta(contratoPrevio), { restaurada: true });
      else seccion.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // ---------- Misión 2: integración por partes ----------
    function mision2() {
      const m2 = el('section', { class: 'mision', id: 'cap2-mision-2' });
      const cola = el('div', { class: 'cola-preguntas' });
      m2.append(
        encabezadoMision(2, MISIONES[MISION.GRUA],
          'El fabricante de la grúa pide dos cálculos para certificar el motor y el amortiguador del cable. Ambos se resuelven por partes.'),
        parrafo(tex('\\int u\\,dv = uv - \\int v\\,du'), ' · Regla ILATE para escoger ', tex('u'), ': Inversas, Logarítmicas, Algebraicas, Trigonométricas, Exponenciales.'),
        cola,
      );
      pagina.append(m2);
      m2.scrollIntoView({ behavior: 'smooth', block: 'start' });

      encadenarPreguntas(cola, [
        {
          id: 'cap2-ilate',
          tipo: 'opcion',
          enunciado: parrafo('El calentamiento del motor se modela con ', tex('\\int x\\,e^{2x}\\,dx'), '. ¿Cómo eliges ', tex('u'), ' y ', tex('dv'), '?'),
          opciones: [
            { texto: 'u = e^{2x},\\ dv = x\\,dx' },
            { texto: 'u = x,\\ dv = e^{2x}dx', correcta: true },
            { texto: 'u = xe^{2x},\\ dv = dx' },
            { texto: 'u = 1,\\ dv = xe^{2x}dx' },
          ],
          pista: parrafo('En ILATE, la función que aparece primero en la lista es ', tex('u'), '. ¿Qué va antes: algebraica o exponencial?'),
          solucion: parrafo(tex('u = x\\ (\\text{algebraica}),\\ dv = e^{2x}dx \\;\\Rightarrow\\; du = dx,\\ v = \\tfrac12 e^{2x}')),
        },
        {
          id: 'cap2-partes',
          tipo: 'expresion',
          enunciado: parrafo('Termina la integral ', tex('\\int x\\,e^{2x}\\,dx'), '. Puedes escribir el ', tex('+C'), ' o no.'),
          prefijo: '\\int x e^{2x}dx =',
          marcador: 'usa e^(2x) y * para multiplicar',
          verificar: antiderivada(INTEGRALES.partes.f),
          pista: parrafo(tex('uv - \\int v\\,du = \\tfrac{x}{2}e^{2x} - \\tfrac12\\int e^{2x}\\,dx')),
          solucion: parrafo(tex('\\int x\\,e^{2x}\\,dx = \\tfrac{x}{2}e^{2x} - \\tfrac14 e^{2x} + C')),
        },
        {
          id: 'cap2-ciclica',
          tipo: 'expresion',
          enunciado: parrafo('El amortiguador hace que la oscilación del cable decaiga como ', tex('e^{-x}\\sin x'), '. Encuentra la integral cíclica ', tex('\\int e^{-x}\\sin x\\,dx'), '.'),
          prefijo: '\\int e^{-x}\\sin x\\,dx =',
          marcador: 'usa e^(-x), sin(x) y cos(x)',
          verificar: antiderivada(INTEGRALES.ciclica.f),
          pista: parrafo('Aplica partes dos veces. La integral original vuelve a aparecer: pásala al otro lado de la igualdad y despéjala.'),
          solucion: parrafo(tex('I = -e^{-x}\\sin x - e^{-x}\\cos x - I \\;\\Rightarrow\\; I = -\\tfrac{e^{-x}}{2}(\\sin x + \\cos x) + C')),
        },
      ], ctxCap, anotar, (r) => { completarMision(MISION.GRUA, r); mision3(); });
    }

    // ---------- Misión 3: integrales trigonométricas ----------
    function mision3() {
      const m3s = el('section', { class: 'mision', id: 'cap2-mision-3' });
      const cola = el('div', { class: 'cola-preguntas' });
      m3s.append(
        encabezadoMision(3, MISIONES[MISION.TRIGONOMETRICAS],
          'La vibradora que compacta el concreto y la compuerta de limpieza del taller piden integrales trigonométricas.'),
        cola,
      );
      pagina.append(m3s);
      m3s.scrollIntoView({ behavior: 'smooth', block: 'start' });

      encadenarPreguntas(cola, [
        {
          id: 'cap2-trig-pot',
          tipo: 'expresion',
          enunciado: parrafo('La energía de la vibradora sigue ', tex('\\int \\sin^3 x\\,\\cos^2 x\\,dx'), '. Resuélvela.'),
          prefijo: '\\int \\sin^3 x\\cos^2 x\\,dx =',
          marcador: 'escribe cos(x)^3, no cos^3(x)',
          verificar: antiderivada(INTEGRALES.potenciaTrig.f),
          pista: parrafo('Guarda un ', tex('\\sin x'), ': ', tex('\\sin^3 x = (1-\\cos^2 x)\\sin x'), ' y usa ', tex('u = \\cos x'), '.'),
          solucion: parrafo(tex('\\int (1-u^2)\\,u^2\\,(-du) = -\\tfrac{\\cos^3 x}{3} + \\tfrac{\\cos^5 x}{5} + C')),
        },
        {
          id: 'cap2-trig-sust',
          tipo: 'opcion',
          enunciado: parrafo('La compuerta de limpieza es un cuarto de círculo de radio 3 dm. Su área es ', tex('\\int_0^3 \\sqrt{9-x^2}\\,dx'), '. ¿Qué sustitución usas?'),
          opciones: [
            { texto: 'x = 3\\tan\\theta' },
            { texto: 'u = 9 - x^2' },
            { texto: 'x = 3\\sec\\theta' },
            { texto: 'x = 3\\sin\\theta', correcta: true },
          ],
          pista: parrafo(tex('\\sqrt{a^2-x^2} \\to x = a\\sin\\theta;\\quad \\sqrt{a^2+x^2} \\to x = a\\tan\\theta;\\quad \\sqrt{x^2-a^2} \\to x = a\\sec\\theta')),
          solucion: parrafo(tex('x = 3\\sin\\theta \\;\\Rightarrow\\; \\sqrt{9-x^2} = 3\\cos\\theta,\\ dx = 3\\cos\\theta\\,d\\theta')),
        },
        {
          id: 'cap2-cuarto',
          tipo: 'numero',
          enunciado: parrafo('Calcula el área de lámina de la compuerta en dm². Puedes escribir ', el('code', {}, 'pi'), '.'),
          prefijo: 'A =',
          marcador: 'p. ej. 5*pi/2 o un decimal',
          verificar: valor(INTEGRALES.cuartoCirculo.valor),
          pista: parrafo('Límites: ', tex('x=0 \\to \\theta=0'), ', ', tex('x=3 \\to \\theta=\\tfrac{\\pi}{2}'), '. Queda ', tex('9\\int_0^{\\pi/2}\\cos^2\\theta\\,d\\theta'), ' y ', tex('\\cos^2\\theta = \\tfrac{1+\\cos 2\\theta}{2}'), '.'),
          solucion: parrafo(tex('9\\int_0^{\\pi/2}\\tfrac{1+\\cos 2\\theta}{2}\\,d\\theta = 9\\cdot\\tfrac{\\pi}{4} = \\tfrac{9\\pi}{4} \\approx 7.069\\ \\text{dm}^2')),
        },
      ], ctxCap, anotar, (r) => { completarMision(MISION.TRIGONOMETRICAS, r); mision4(); });
    }

    // ---------- Misión 4: fracciones parciales ----------
    function mision4() {
      const m4 = el('section', { class: 'mision', id: 'cap2-mision-4' });
      const cola = el('div', { class: 'cola-preguntas' });
      m4.append(
        encabezadoMision(4, MISIONES[MISION.ADITIVO],
          'El aditivo acelerante del concreto se dosifica con una tasa racional. Para integrarla, primero descomponla en fracciones parciales.'),
        tex('\\frac{5x+7}{(x+1)(x+2)} = \\frac{A}{x+1} + \\frac{B}{x+2}', { bloque: true }),
        cola,
      );
      pagina.append(m4);
      m4.scrollIntoView({ behavior: 'smooth', block: 'start' });

      encadenarPreguntas(cola, [
        {
          id: 'cap2-fp-a',
          tipo: 'numero',
          enunciado: parrafo('¿Cuánto vale ', tex('A'), '?'),
          prefijo: 'A =',
          marcador: 'Un número',
          verificar: (v) => verificarNumero(v, INTEGRALES.fracciones.A),
          pista: parrafo('Multiplica todo por ', tex('(x+1)(x+2)'), ': ', tex('5x+7 = A(x+2) + B(x+1)'), '. Luego reemplaza ', tex('x = -1'), '.'),
          solucion: parrafo(tex('x=-1:\\ 2 = A \\;\\Rightarrow\\; A = 2;\\qquad x=-2:\\ -3 = -B \\;\\Rightarrow\\; B = 3')),
        },
        {
          id: 'cap2-fp-int',
          tipo: 'expresion',
          enunciado: parrafo('Ahora integra la dosis: ', tex('\\int \\frac{5x+7}{(x+1)(x+2)}\\,dx'), '.'),
          prefijo: '\\int \\frac{5x+7}{(x+1)(x+2)}dx =',
          marcador: 'usa ln(...)',
          verificar: antiderivada(INTEGRALES.fracciones.f),
          pista: parrafo('Con ', tex('x = -2'), ' obtienes ', tex('B'), '. Después, ', tex('\\int \\frac{A}{x+1}\\,dx = A\\ln|x+1|'), '.'),
          solucion: parrafo(tex('\\int \\left(\\frac{2}{x+1} + \\frac{3}{x+2}\\right)dx = 2\\ln|x+1| + 3\\ln|x+2| + C')),
        },
      ], ctxCap, anotar, (r) => { completarMision(MISION.ADITIVO, r); cierre(); });
    }

    // ---------- Cierre: interventoría del contrato ----------
    function cierre() {
      const liq = liquidarContrato(eleccion);
      if (liq.sobrecosto > 0) estado.gastar(liq.sobrecosto, `Sobrecosto del concreto: ${liq.elegida.nombre}`, CAP);
      const repDecision = reputacionContrato(liq);
      if (repDecision > 0) estado.ganarReputacion(repDecision, 'Contrato de concreto óptimo', CAP);

      const perdidas = Math.round((fondoAlInicio - estado.fondo) * 100) / 100;
      const estrellas = estrellasPorPerdidas(perdidas);
      const repGanada = estado.reputacion - repAlInicio;
      estado.completarCapitulo(CAP, { estrellas, perdidas, reputacion: repGanada, aciertos, preguntas });

      const comparativo = el('table', { class: 'tabla-liq tabla-comparativa' },
        el('thead', {},
          el('tr', {}, el('th', { scope: 'col' }, 'Planta'), el('th', { scope: 'col' }, 'Por turno'), el('th', { scope: 'col' }, 'Volumen'), el('th', { scope: 'col' }, 'Por m³'), el('th', { scope: 'col' }, `${NECESIDAD_M3} m³`))),
        el('tbody', {}, PLANTAS.map((p) => el('tr', { class: p.id === liq.optima.id ? 'fila-optima' : '' },
          el('th', { scope: 'row' }, p.nombre),
          el('td', {}, millones(p.precioTurno)),
          el('td', {}, m3(p.volumen)),
          el('td', {}, porM3(costoPorM3(p))),
          el('td', {}, millones(costoNecesidad(p))),
        ))),
      );

      const barata = PLANTAS.reduce((a, b) => (a.precioTurno < b.precioTurno ? a : b));
      const seccion = el('section', { class: 'mision liquidacion', id: 'cap2-cierre' },
        encabezadoMision('final', 'Interventoría del campamento',
          liq.esOptima ? 'Contrataste la planta con el mejor precio por metro cúbico.' : 'El contrato salió más caro de lo necesario: el sobrecosto sale del fondo.'),
        el('div', { class: 'mesa' },
          el('div', { class: 'panel-control' },
            el('h3', {}, 'Comparación de las plantas'),
            el('div', { class: 'tabla-desplazable' }, comparativo),
          ),
          el('div', { class: 'panel-control' },
            el('table', { class: 'tabla-liq' },
              el('tbody', {},
                el('tr', {}, el('th', { scope: 'row' }, 'Planta contratada'), el('td', {}, liq.elegida.nombre)),
                el('tr', {}, el('th', { scope: 'row' }, `Costo de ${NECESIDAD_M3} m³`), el('td', {}, millones(liq.costo))),
                el('tr', {}, el('th', { scope: 'row' }, 'Con la mejor planta'), el('td', {}, millones(liq.costoOptimo))),
                el('tr', {}, el('th', { scope: 'row' }, 'Sobrecosto del contrato'), el('td', {}, `−${millones(liq.sobrecosto)}`)),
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
            `${barata.nombre} cobra menos por turno (${millones(barata.precioTurno)}), pero entrega solo ${m3(barata.volumen)}. `,
            `Lo que importa es el precio por metro cúbico: ${liq.optima.nombre} sale a ${porM3(costoPorM3(liq.optima))}, `,
            `así que los ${NECESIDAD_M3} m³ cuestan ${millones(liq.costoOptimo)}.`,
          ),
          parrafo(liq.esOptima
            ? '¡Es la decisión óptima! La integral del caudal mostró que el turno más caro rinde más.'
            : `Elegiste ${liq.elegida.nombre}: ${millones(liq.sobrecosto)} de sobrecosto por comparar el precio del turno y no el volumen entregado.`),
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
