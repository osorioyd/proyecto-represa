// Capítulo 6 · Muro, compuertas y negocio: las integrales en la física y en la economía de la represa.
// Misión 1: las compuertas (fuerza hidrostática).
// Misión 2: la compuerta del vertedero (trabajo, ley de Hooke).
// Misión 3: la tarifa del pueblo (excedentes del consumidor y del productor).
// Misión 4: el valor presente de la energía y la decisión: a quién se le vende.
// Cierre: se liquida la venta, se inaugura la represa y se hace el balance de toda la obra.

import { el, tex, parrafo, millones, numero } from '../../ui/dom.js';
import { crearGrafica } from '../../ui/grafica.js';
import { verificarValor } from '../../core/respuestas.js';
import { FONDO_INICIAL } from '../../core/estado.js';
import { encabezadoMision, reglasGenerales, estrellasNodo, faseCompletada, encadenarPreguntas, cerrarFase, objetivosNodo } from '../../ui/mision.js';
import { ETAPA_FINAL } from '../../core/obra.js';
import { bloqueCertificado } from '../../ui/carrera.js';
import {
  COMPUERTA,
  RESORTE,
  MERCADO,
  CONTRATOS,
  OFERTAS,
  valorPresente,
  valorNominal,
  buscarOferta,
  liquidarOferta,
  reputacionOferta,
} from './logica.js';

const CAP = 'cap6';
const ETAPA = 6;
const MISIONES = ['Las compuertas', 'La compuerta del vertedero', 'La tarifa del pueblo', 'El valor de la energía'];
const MISION = Object.freeze({ COMPUERTAS: 0, VERTEDERO: 1, TARIFA: 2, VALOR: 3 });
const CLAVE_OFERTA = 'oferta';
const ESTRELLAS_POR_CAPITULO = 3;
const newtons = (v) => `${numero(v, 0)} N`;

function describirOferta(o) {
  if (o.tipo === 'unico') return `${millones(o.monto)} hoy, de una sola vez.`;
  if (!o.crecimiento) return `${millones(o.base)} al año, en flujo continuo durante ${CONTRATOS.plazo} años.`;
  return `Empieza en ${millones(o.base)} al año y crece ${millones(o.crecimiento)} cada año, durante ${CONTRATOS.plazo} años.`;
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
    let ofertaElegida = null;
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
      const seccion = el('section', { class: 'mision', id: `cap6-mision-${numeroMision}` });
      const cola = el('div', { class: 'cola-preguntas' });
      seccion.append(encabezadoMision(numeroMision, MISIONES[numeroMision - 1], bajada), ...contenido, cola);
      pagina.append(seccion);
      if (numeroMision > 1) seccion.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return { seccion, cola };
    }

    // ---------- Briefing ----------
    pagina.append(
      el('section', { class: 'briefing' },
        el('span', { class: 'sello' }, 'Capítulo 6'),
        el('h1', {}, 'Muro, compuertas y negocio'),
        parrafo(
          'La central está casi lista. Falta lo que decide si la represa funciona y si el proyecto vale la pena: ',
          'que las compuertas aguanten el agua, que el vertedero abra a tiempo, una tarifa justa para el pueblo y un buen contrato por la energía.',
        ),
        parrafo(
          'La integral es la misma en la física y en la economía; solo cambia lo que se acumula: ',
          el('strong', {}, 'presión'), ' por franjas, ', el('strong', {}, 'fuerza'), ' por desplazamiento, ',
          el('strong', {}, 'ahorro'), ' por unidad vendida y ', el('strong', {}, 'dinero'), ' por instante de tiempo.',
        ),
        reglasGenerales(),
      ),
    );

    // ---------- Misión 1: las compuertas (fuerza hidrostática) ----------
    const graficaPresion = crearGrafica({ dominio: [0, 3.3], rango: [0, 32], etiquetaX: 'profundidad y (m)', etiquetaY: 'kPa', descripcion: 'Presión del agua según la profundidad', pasoX: 0.5, pasoY: 5 });
    const presionKPa = (y) => 9.8 * y;
    graficaPresion.region(presionKPa, { desde: 0, hasta: COMPUERTA.alto });
    graficaPresion.curva(presionKPa, { desde: 0, hasta: COMPUERTA.alto });
    const m1 = nuevaMision(1,
      'Cada compuerta del muro mide 5 m de ancho y 3 m de alto, con el borde superior justo al nivel del agua. Hay que saber qué fuerza aguanta.',
      parrafo(
        'La presión crece con la profundidad: ', tex('P = \\rho g y'), ', con ', tex('\\rho = 1000\\ \\text{kg/m}^3'), ' y ',
        tex('g = 9.8\\ \\text{m/s}^2'), '. Por eso se corta la compuerta en franjas horizontales: en cada franja la presión es la misma.',
      ),
      el('div', { class: 'lienzo lienzo-chico' }, graficaPresion.nodo),
    );

    encadenarPreguntas(m1.cola, [
      {
        id: 'cap6-compuerta-integral',
        tipo: 'opcion',
        enunciado: parrafo('¿Qué integral da la fuerza total sobre la compuerta? (', tex('y'), ' es la profundidad, hacia abajo)'),
        opciones: [
          { texto: 'F = \\int_0^3 (1000)(9.8)(3)(5)\\,dy' },
          { texto: 'F = \\int_0^5 (1000)(9.8)\\,y\\,(3)\\,dy' },
          { texto: 'F = \\int_0^3 (1000)(9.8)\\,y\\,(5)\\,dy', correcta: true },
          { texto: 'F = \\int_0^3 (1000)(9.8)\\,y\\,dy' },
        ],
        pista: parrafo(tex('F = \\int \\rho g\\, h(y)\\, L(y)\\,dy'), ': la profundidad es ', tex('h(y) = y'), ', el ancho de cada franja es ', tex('L = 5'), ' y la compuerta va de 0 a 3 m.'),
        solucion: parrafo(tex('F = \\int_0^3 (1000)(9.8)\\,y\\,(5)\\,dy = 49000\\int_0^3 y\\,dy')),
      },
      {
        id: 'cap6-compuerta-fuerza',
        tipo: 'numero',
        enunciado: parrafo('¿Cuántos newtons empuja el agua sobre la compuerta?'),
        prefijo: 'F =',
        marcador: 'Sin puntos de miles, p. ej. 98000',
        verificar: valor(COMPUERTA.fuerza),
        pista: parrafo(tex('49000\\left[\\tfrac{y^2}{2}\\right]_0^3'), '.'),
        solucion: parrafo(tex('F = 49000\\cdot\\tfrac{9}{2} = 220\\,500\\ \\text{N}'), ' (unas 22 toneladas).'),
      },
      {
        id: 'cap6-compuerta-mitad',
        tipo: 'numero',
        enunciado: parrafo('El refuerzo va en la mitad de abajo. ¿Cuánta fuerza recibe la franja de ', tex('y = 1.5'), ' a ', tex('y = 3'), '?'),
        prefijo: 'F =',
        marcador: 'Sin puntos de miles',
        verificar: valor(COMPUERTA.fuerzaMitadInferior),
        pista: parrafo('Es la misma integral con otros límites: ', tex('49000\\left[\\tfrac{y^2}{2}\\right]_{1.5}^{3}'), '.'),
        solucion: parrafo(tex('24500\\,(9 - 2.25) = 165\\,375\\ \\text{N}'), ': la mitad de abajo soporta tres cuartos de toda la fuerza.'),
      },
    ], ctxCap, anotar, (r) => { completarMision(MISION.COMPUERTAS, r); mision2(); });

    // ---------- Misión 2: el resorte del vertedero (trabajo) ----------
    function mision2() {
      const fuerzaKN = (x) => (RESORTE.k * x) / 1000;
      const grafica = crearGrafica({ dominio: [0, 0.45], rango: [0, 9], etiquetaX: 'x (m)', etiquetaY: 'kN', descripcion: 'Fuerza del resorte según la compresión', pasoX: 0.1, pasoY: 1 });
      grafica.region(fuerzaKN, { desde: RESORTE.desde, hasta: RESORTE.hasta, clase: 'g-corte' });
      grafica.curva(fuerzaKN, { desde: 0, hasta: 0.45 });
      const { cola } = nuevaMision(2,
        'El vertedero tiene una compuerta basculante que se abre sola en una creciente. Un resorte la mantiene cerrada; el agua tiene que vencerlo.',
        parrafo('Se necesitan ', tex('4000\\ \\text{N}'), ' para mantener el resorte comprimido ', tex('0.2\\ \\text{m}'), '. Ley de Hooke: ', tex('F(x) = kx'), '.'),
        el('div', { class: 'lienzo lienzo-chico' }, grafica.nodo),
      );

      encadenarPreguntas(cola, [
        {
          id: 'cap6-resorte-k',
          tipo: 'numero',
          enunciado: parrafo('¿Cuánto vale la constante del resorte ', tex('k'), ', en N/m?'),
          prefijo: 'k =',
          marcador: 'Sin puntos de miles',
          verificar: valor(RESORTE.k),
          pista: parrafo(tex('4000 = k\\,(0.2)'), '.'),
          solucion: parrafo(tex('k = \\tfrac{4000}{0.2} = 20\\,000\\ \\text{N/m}'), ', así que ', tex('F(x) = 20000x'), '.'),
        },
        {
          id: 'cap6-resorte-integral',
          tipo: 'opcion',
          enunciado: parrafo('Para abrir, el agua debe comprimir el resorte de 0,2 m a 0,4 m. ¿Qué integral da ese trabajo?'),
          opciones: [
            { texto: 'W = 20000\\,(0.4 - 0.2)' },
            { texto: 'W = \\int_{0.2}^{0.4} 20000x\\,dx', correcta: true },
            { texto: 'W = \\int_{0}^{0.4} 20000x\\,dx' },
            { texto: 'W = \\int_{0.2}^{0.4} 20000\\,dx' },
          ],
          pista: parrafo('La fuerza cambia en cada milímetro: no es fuerza por distancia. Se acumula desde donde empieza hasta donde termina.'),
          solucion: parrafo(tex('W = \\int_{0.2}^{0.4} F(x)\\,dx = \\int_{0.2}^{0.4} 20000x\\,dx')),
        },
        {
          id: 'cap6-resorte-trabajo',
          tipo: 'numero',
          enunciado: parrafo('¿Cuántos julios de trabajo hace el agua?'),
          prefijo: 'W =',
          marcador: 'Sin puntos de miles',
          verificar: valor(RESORTE.trabajo),
          pista: parrafo(tex('\\left[10000x^2\\right]_{0.2}^{0.4}'), '.'),
          solucion: parrafo(tex('W = 10000(0.16) - 10000(0.04) = 1600 - 400 = 1200\\ \\text{J}')),
        },
      ], ctxCap, anotar, (r) => { completarMision(MISION.VERTEDERO, r); mision3(); });
    }

    // ---------- Misión 3: la tarifa del pueblo (excedentes) ----------
    function mision3() {
      const { demanda, oferta, cantidad, precio } = MERCADO;
      const grafica = crearGrafica({ dominio: [0, 30], rango: [0, 55], etiquetaX: 'q (MWh/mes)', etiquetaY: 'P', descripcion: 'Oferta y demanda de energía en el pueblo', pasoX: 5, pasoY: 5 });
      grafica.region(demanda, { g: () => precio, desde: 0, hasta: cantidad, clase: 'g-relleno' });
      grafica.region(() => precio, { g: oferta, desde: 0, hasta: cantidad, clase: 'g-corte' });
      grafica.curva(demanda, { desde: 0, hasta: 30, clase: 'g-curva g-curva-a' });
      grafica.curva(oferta, { desde: 0, hasta: 30, clase: 'g-curva g-curva-b' });
      const { cola } = nuevaMision(3,
        'La energía se le vende al pueblo. Una tarifa de mercado deja ganancias a los dos lados: a quien compra y a quien vende.',
        parrafo('Demanda: ', tex('D(q) = 50 - 0.05q^2'), '. Oferta: ', tex('S(q) = 14 + 0.04q^2'), ' (', tex('q'), ' en MWh al mes; precios en miles de pesos por MWh).'),
        el('div', { class: 'lienzo lienzo-chico' }, grafica.nodo),
        el('ul', { class: 'leyenda-nivel' },
          el('li', {}, el('span', { class: 'muestra-area muestra-relleno', 'aria-hidden': 'true' }), 'Excedente del consumidor'),
          el('li', {}, el('span', { class: 'muestra-area muestra-corte', 'aria-hidden': 'true' }), 'Excedente del productor'),
        ),
      );

      encadenarPreguntas(cola, [
        {
          id: 'cap6-mercado-equilibrio',
          tipo: 'numero',
          enunciado: parrafo('¿Cuál es la cantidad de equilibrio ', tex('Q_0'), ', donde ', tex('D(q) = S(q)'), '?'),
          prefijo: 'Q_0 =',
          marcador: 'Un número',
          verificar: valor(cantidad),
          pista: parrafo(tex('50 - 0.05q^2 = 14 + 0.04q^2 \\Rightarrow 36 = 0.09q^2'), '.'),
          solucion: parrafo(tex('q^2 = 400 \\Rightarrow Q_0 = 20'), ' y el precio de equilibrio es ', tex('P_0 = D(20) = 30'), '.'),
        },
        {
          id: 'cap6-mercado-consumidor',
          tipo: 'numero',
          enunciado: parrafo('Con ', tex('P_0 = 30'), ', ¿cuánto ahorra el pueblo? ', tex('EC = \\int_0^{20} \\left[D(q) - 30\\right]dq'), '.'),
          prefijo: 'EC =',
          marcador: 'Fracción, decimal o expresión',
          verificar: valor(MERCADO.excedenteConsumidor),
          pista: parrafo(tex('\\int_0^{20} \\left(20 - 0.05q^2\\right)dq = \\left[20q - \\tfrac{0.05q^3}{3}\\right]_0^{20}'), '.'),
          solucion: parrafo(tex('EC = 400 - \\tfrac{400}{3} = \\tfrac{800}{3} \\approx 266.67'), ' miles de pesos al mes.'),
        },
        {
          id: 'cap6-mercado-productor',
          tipo: 'numero',
          enunciado: parrafo('¿Y cuánto gana de más la central? ', tex('EP = \\int_0^{20} \\left[30 - S(q)\\right]dq'), '.'),
          prefijo: 'EP =',
          marcador: 'Fracción, decimal o expresión',
          verificar: valor(MERCADO.excedenteProductor),
          pista: parrafo(tex('\\int_0^{20} \\left(16 - 0.04q^2\\right)dq = \\left[16q - \\tfrac{0.04q^3}{3}\\right]_0^{20}'), '.'),
          solucion: parrafo(tex('EP = 320 - \\tfrac{320}{3} = \\tfrac{640}{3} \\approx 213.33'), ' miles de pesos al mes.'),
        },
      ], ctxCap, anotar, (r) => { completarMision(MISION.TARIFA, r); mision4(); });
    }

    // ---------- Misión 4: el valor de la energía (valor presente) ----------
    function mision4() {
      const { seccion, cola } = nuevaMision(4,
        'Una empresa de energía quiere comprar la producción de la represa. Un peso de dentro de 10 años vale menos que uno de hoy: hay que traer cada pago al presente.',
        parrafo(
          'Con una tasa continua ', tex('r = 0.1'), ' (10 % anual), un flujo ', tex('f(t)'), ' durante 10 años vale hoy ',
          tex('VP = \\int_0^{10} f(t)\\,e^{-0.1t}\\,dt'), ' (millones de pesos).',
        ),
      );

      encadenarPreguntas(cola, [
        {
          id: 'cap6-vp-fijo',
          tipo: 'numero',
          enunciado: parrafo('Un contrato paga ', tex('f(t) = 10'), ' millones al año. ¿Cuánto vale hoy, ', tex('\\int_0^{10} 10\\,e^{-0.1t}\\,dt'), '?'),
          prefijo: 'VP =',
          marcador: 'Valor exacto con e o decimal',
          verificar: valor(valorPresente(buscarOferta('contrato-fijo'))),
          pista: parrafo('Una antiderivada de ', tex('e^{-0.1t}'), ' es ', tex('\\tfrac{e^{-0.1t}}{-0.1} = -10e^{-0.1t}'), '.'),
          solucion: parrafo(tex('VP = 10\\left[-10e^{-0.1t}\\right]_0^{10} = 100\\left(1 - e^{-1}\\right) \\approx 63.21'), ' millones (aunque paga 100 en total).'),
        },
        {
          id: 'cap6-vp-tecnica',
          tipo: 'opcion',
          enunciado: parrafo('Otro contrato crece: ', tex('f(t) = 4 + 1.2t'), '. Para la parte ', tex('\\int_0^{10} t\\,e^{-0.1t}\\,dt'), ', ¿qué técnica sirve?'),
          opciones: [
            { texto: '\\text{Sustitución } u = -0.1t' },
            { texto: '\\text{Fracciones parciales}' },
            { texto: '\\text{Por partes: } u = e^{-0.1t},\\ dv = t\\,dt' },
            { texto: '\\text{Por partes: } u = t,\\ dv = e^{-0.1t}\\,dt', correcta: true },
          ],
          pista: parrafo('Es un producto de un polinomio por una exponencial: el polinomio se deriva hasta desaparecer.'),
          solucion: parrafo(tex('\\int t\\,e^{-0.1t}dt = -10t\\,e^{-0.1t} - 100e^{-0.1t} + C')),
        },
        {
          id: 'cap6-vp-creciente',
          tipo: 'numero',
          enunciado: parrafo('¿Cuánto vale hoy el contrato creciente, ', tex('\\int_0^{10} (4 + 1.2t)\\,e^{-0.1t}\\,dt'), '?'),
          prefijo: 'VP =',
          marcador: 'Valor exacto con e o decimal',
          verificar: valor(valorPresente(buscarOferta('contrato-creciente'))),
          pista: parrafo(
            tex('\\int_0^{10} e^{-0.1t}dt = 10\\left(1 - e^{-1}\\right)'), ' y ',
            tex('\\int_0^{10} t\\,e^{-0.1t}dt = 100 - 200e^{-1}'), '. Combínalas: ', tex('4(\\ldots) + 1.2(\\ldots)'), '.',
          ),
          solucion: parrafo(tex('40\\left(1 - e^{-1}\\right) + 1.2\\left(100 - 200e^{-1}\\right) = 160 - 280e^{-1} \\approx 56.99'), ' millones (también paga 100 en total).'),
        },
      ], ctxCap, anotar, () => decisionOferta(seccion));
    }

    // ---------- Decisión: ¿a quién se le vende la energía? ----------
    function decisionOferta(m4) {
      const confirmacion = el('div', { class: 'confirmacion', hidden: true });
      const botones = [];
      const fichas = OFERTAS.map((o) => {
        const boton = el('button', { type: 'button', class: 'btn btn-pri', onclick: () => pedirConfirmacion(o) }, 'Firmar esta oferta');
        botones.push(boton);
        return el('article', { class: 'tarjeta-decision', 'data-oferta': o.id },
          el('h3', {}, o.nombre),
          el('p', {}, describirOferta(o)),
          el('dl', { class: 'lecturas' },
            el('div', {}, el('dt', {}, 'Suma de los pagos'), el('dd', { class: 'dato' }, millones(valorNominal(o)))),
          ),
          boton,
        );
      });

      function pedirConfirmacion(o) {
        confirmacion.hidden = false;
        confirmacion.replaceChildren(
          el('p', {}, `Vas a firmar la oferta «${o.nombre}». Es el contrato con el que se inaugura la represa: no se puede cambiar después.`),
          el('div', { class: 'acciones' },
            el('button', { type: 'button', class: 'btn btn-pri', onclick: () => fijar(o) }, 'Confirmar y firmar'),
            el('button', { type: 'button', class: 'btn btn-sec', onclick: () => { confirmacion.hidden = true; } }, 'Seguir comparando'),
          ),
        );
      }

      function fijar(o, { restaurada = false } = {}) {
        ofertaElegida = o.id;
        if (!restaurada) memoria.guardar(CLAVE_OFERTA, o.id);
        botones.forEach((b) => { b.disabled = true; });
        fichas.forEach((f) => f.classList.toggle('tarjeta-elegida', f.dataset.oferta === o.id));
        confirmacion.hidden = false;
        confirmacion.replaceChildren(el('p', { class: 'retro retro-ok' },
          `Contrato firmado: ${o.nombre.toLowerCase()}. La interventoría lo evaluará al cierre.`));
        completarMision(MISION.VALOR, { restaurada });
        cierre();
      }

      const seccion = el('section', { class: 'decision', id: 'cap6-decision' },
        el('h3', {}, 'Decisión: ¿a quién le vendes la energía?'),
        parrafo('Las tres ofertas son serias. Lo que pierdas frente a la mejor, en pesos de hoy, sale del proyecto.'),
        el('div', { class: 'tarjetas-decision' }, fichas),
        parrafo('Pista financiera: la suma de los pagos engaña. Compara lo que vale cada oferta hoy.'),
        confirmacion,
      );
      m4.append(seccion);
      const ofertaPrevia = memoria.leer(CLAVE_OFERTA);
      if (ofertaPrevia) fijar(buscarOferta(ofertaPrevia), { restaurada: true });
      else seccion.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // ---------- Balance de toda la obra (solo en la partida real) ----------
    function balanceDeLaObra() {
      const capitulos = Object.values(estado.capitulos);
      const estrellas = capitulos.reduce((total, c) => total + (c.estrellas ?? 0), 0);
      const maximo = ETAPA_FINAL * ESTRELLAS_POR_CAPITULO; // una fase por capítulo
      return el('section', { class: 'mision balance-obra', id: 'cap6-balance' },
        encabezadoMision('final', '¡Represa inaugurada!', 'El pueblo tiene luz. Así terminó la obra:'),
        el('table', { class: 'tabla-liq' },
          el('tbody', {},
            el('tr', {}, el('th', { scope: 'row' }, 'Fondo inicial'), el('td', {}, millones(FONDO_INICIAL))),
            el('tr', {}, el('th', { scope: 'row' }, 'Fondo final'), el('td', {}, millones(estado.fondo))),
            el('tr', {}, el('th', { scope: 'row' }, 'Reputación total'), el('td', {}, numero(estado.reputacion, 0))),
            el('tr', { class: 'fila-total' }, el('th', { scope: 'row' }, 'Estrellas de la obra'), el('td', {}, `${estrellas} de ${maximo}`)),
          ),
        ),
        bloqueCertificado(estado),
      );
    }

    // ---------- Cierre: interventoría del negocio ----------
    function cierre() {
      const liq = liquidarOferta(ofertaElegida);
      if (liq.perdida > 0) estado.gastar(liq.perdida, `Valor perdido: ${liq.oferta.nombre.toLowerCase()}`, CAP);
      const repDecision = reputacionOferta(liq);
      if (repDecision > 0) estado.ganarReputacion(repDecision, 'Contrato con el mayor valor presente', CAP);

      const { perdidas, estrellas, reputacion: repGanada, cumplidos } = cerrarFase(estado, CAP, {
        fondoAlInicio, repAlInicio, aciertos, preguntas, decisionOptima: liq.esOptima,
      });

      const filasOfertas = OFERTAS.map((o) => el('tr', o.id === liq.oferta.id ? { class: 'fila-elegida' } : {},
        el('th', { scope: 'row' }, o.nombre),
        el('td', {}, `${millones(valorNominal(o))} → VP ${millones(valorPresente(o))}`)));

      const seccion = el('section', { class: 'mision liquidacion', id: 'cap6-cierre' },
        encabezadoMision('final', 'Interventoría del negocio',
          liq.esOptima ? 'Se firmó el contrato que más vale hoy.' : `El contrato firmado vale ${millones(liq.perdida)} menos que la mejor oferta.`),
        el('div', { class: 'mesa' },
          el('div', { class: 'panel-control' },
            el('table', { class: 'tabla-liq' },
              el('caption', {}, 'Suma de los pagos → valor presente'),
              el('tbody', {}, filasOfertas),
            ),
          ),
          el('div', { class: 'panel-control' },
            el('table', { class: 'tabla-liq' },
              el('tbody', {},
                el('tr', {}, el('th', { scope: 'row' }, 'Oferta firmada'), el('td', {}, liq.oferta.nombre)),
                el('tr', {}, el('th', { scope: 'row' }, 'Valor perdido'), el('td', {}, `−${millones(liq.perdida)}`)),
                el('tr', { class: 'fila-total' }, el('th', { scope: 'row' }, 'Pérdidas del capítulo'), el('td', {}, `−${millones(perdidas)}`)),
                el('tr', {}, el('th', { scope: 'row' }, 'Reputación ganada'), el('td', {}, `+${repGanada}`)),
                el('tr', {}, el('th', { scope: 'row' }, 'Preguntas acertadas'), el('td', {}, `${aciertos} de ${preguntas}`)),
              ),
            ),
            estrellasNodo(estrellas, { animar: true }),
            objetivosNodo(cumplidos),
          ),
        ),
        el('div', { class: 'analisis' },
          el('h3', {}, 'Análisis de la decisión'),
          parrafo(
            'Los dos contratos suman 100 millones, pero el creciente cobra más tarde, cuando el dinero vale menos: ',
            tex('100\\left(1 - e^{-1}\\right) \\approx 63.21'), ' frente a ', tex('160 - 280e^{-1} \\approx 56.99'),
            '. El pago único de 60 millones queda en medio.',
          ),
          parrafo(liq.esOptima
            ? '¡Es la decisión óptima! El valor presente mostró que el contrato fijo es el que más vale hoy.'
            : `Firmaste «${liq.oferta.nombre}»: vale ${millones(liq.vp)} hoy, ${millones(liq.perdida)} menos que el contrato fijo.`),
        ),
        faseCompletada(ETAPA),
        ctx.practica ? null : balanceDeLaObra(),
        el('div', { class: 'acciones' },
          el('button', { type: 'button', class: 'btn btn-pri', onclick: () => ctx.alSalir() }, 'Volver al mapa de la obra'),
        ),
      );
      pagina.append(seccion);
      seccion.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  },
};
