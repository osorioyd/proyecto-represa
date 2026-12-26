// Capítulo 6 · Muro, compuertas y negocio: las integrales en la física y en la economía de la represa.
// Misión 1: las compuertas: subir el agua, reforzar con la viga y firmar la fuerza hidrostática.
// Misión 2: la compuerta del vertedero: comprimir el resorte arrastrando y firmar el trabajo.
// Misión 3: la tarifa del pueblo: el deslizador del precio y la firma del excedente del consumidor.
// Misión 4: el valor de la energía: la firma del valor presente y la decisión, con la máquina del tiempo.
// Cada misión cierra con una respuesta escrita ("firma del ingeniero").
// Cierre: se liquida la venta, se inaugura la represa y se hace el balance de toda la obra.

import { el, tex, parrafo, millones, numero } from '../../ui/dom.js';
import { verificarValor } from '../../core/respuestas.js';
import { FONDO_INICIAL } from '../../core/estado.js';
import { encabezadoMision, reglasGenerales, estrellasNodo, faseCompletada, encadenarPreguntas, cerrarFase, objetivosNodo } from '../../ui/mision.js';
import { ETAPA_FINAL } from '../../core/obra.js';
import { bloqueCertificado } from '../../ui/carrera.js';
import { retoCompuerta } from './compuerta.js';
import { retoResorte } from './resorte.js';
import { retoTarifa } from './tarifa.js';
import { crearMaquinaTiempo } from './tiempo.js';
import {
  COMPUERTA,
  RESORTE,
  MERCADO,
  CONTRATOS,
  OFERTAS,
  TOLERANCIA_VP,
  valorPresente,
  valorNominal,
  buscarOferta,
  liquidarOferta,
  reputacionOferta,
} from './logica.js';
import { PROCEDIMIENTOS } from './procedimientos.js';

const CAP = 'cap6';
const ETAPA = 6;
const MISIONES = ['Las compuertas', 'La compuerta del vertedero', 'La tarifa del pueblo', 'El valor de la energía'];
const MISION = Object.freeze({ COMPUERTAS: 0, VERTEDERO: 1, TARIFA: 2, VALOR: 3 });
const CLAVE_OFERTA = 'oferta';
const ESTRELLAS_POR_CAPITULO = 3;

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
    const ctxCap = { ...ctx, capitulo: CAP, memoria, procedimientos: PROCEDIMIENTOS };
    const { fondo: fondoAlInicio, reputacion: repAlInicio } = memoria.inicio;
    const completarMision = (indice, resultado) => ctx.completarMision?.(indice, { silencioso: Boolean(resultado?.restaurada) });
    let ofertaElegida = null;
    let aciertos = 0;
    let preguntas = 0;

    const anotar = ({ acierto }) => {
      preguntas += 1;
      if (acierto) aciertos += 1;
    };
    const valor = (esperado, opciones) => (v) => verificarValor(ctx.compilar, v, esperado, opciones);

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
        parrafo(
          'En la obra vas a subir el agua contra la compuerta, comprimir el resorte del vertedero, mover la tarifa del pueblo ',
          'y usar una máquina del tiempo con los pagos. Cada misión cierra con una respuesta escrita, la firma del ingeniero.',
        ),
        reglasGenerales(),
      ),
    );

    // ---------- Misión 1: las compuertas (fuerza hidrostática) ----------
    const m1 = nuevaMision(1,
      'Cada compuerta del muro mide 5 m de ancho y 3 m de alto, con el borde superior justo al nivel del agua. Hay que saber qué fuerza aguanta y dónde reforzarla.',
      parrafo(
        'La presión crece con la profundidad: ', tex('P = \\rho g y'), ', con ', tex('\\rho = 1000\\ \\text{kg/m}^3'), ' y ',
        tex('g = 9.8\\ \\text{m/s}^2'), '. Por eso se corta la compuerta en franjas horizontales: en cada franja la presión es la misma.',
      ),
    );

    encadenarPreguntas(m1.cola, [
      retoCompuerta({
        id: 'cap6-viga',
        enunciado: parrafo(
          'Sube el agua hasta el borde de la compuerta y mira cómo crecen las flechas de presión. Luego pon la viga de refuerzo ',
          'de modo que las dos partes de la compuerta, la de arriba y la de abajo, reciban la misma fuerza.',
        ),
        pista: parrafo('La fuerza hasta la profundidad ', tex('d'), ' es ', tex('49000\\int_0^{d} y\\,dy = 24500\\,d^2'), '. Iguálala con la mitad del total.'),
        solucion: parrafo(tex('\\tfrac{d^2}{2} = \\tfrac12\\cdot\\tfrac{3^2}{2} \\Rightarrow d^2 = 4{,}5 \\Rightarrow d = \\tfrac{3}{\\sqrt{2}} \\approx 2{,}12\\ \\text{m}'), ' (sirven 2,10 y 2,15).'),
      }),
      {
        id: 'cap6-compuerta-fuerza',
        tipo: 'numero',
        enunciado: parrafo('Firma de la compuerta: ¿cuántos newtons empuja el agua sobre ella, ', tex('F = \\int_0^3 (1000)(9.8)\\,y\\,(5)\\,dy'), '?'),
        prefijo: 'F =',
        marcador: 'Sin puntos de miles, p. ej. 98000',
        verificar: valor(COMPUERTA.fuerza),
        pista: parrafo(tex('F = 49000\\int_0^3 y\\,dy = 49000\\left[\\tfrac{y^2}{2}\\right]_0^3'), '.'),
        solucion: parrafo(tex('F = 49000\\cdot\\tfrac{9}{2} = 220\\,500\\ \\text{N}'), ' (unas 22 toneladas); la mitad de abajo soporta tres cuartos.'),
      },
    ], ctxCap, anotar, (r) => { completarMision(MISION.COMPUERTAS, r); mision2(); });

    // ---------- Misión 2: el resorte del vertedero (trabajo) ----------
    function mision2() {
      const { cola } = nuevaMision(2,
        'El vertedero tiene una compuerta basculante que se abre sola en una creciente. Un resorte la mantiene cerrada; el agua tiene que vencerlo.',
        parrafo('Se necesitan ', tex('4000\\ \\text{N}'), ' para mantener el resorte comprimido ', tex('0.2\\ \\text{m}'), '. Ley de Hooke: ', tex('F(x) = kx'), ', así que ', tex('k = 20\\,000\\ \\text{N/m}'), '.'),
      );

      encadenarPreguntas(cola, [
        retoResorte({
          id: 'cap6-resorte',
          enunciado: parrafo(
            'Una creciente pequeña trae ', tex('500\\ \\text{J}'), ' de trabajo. Arrastra para comprimir el resorte desde 0,2 m: la barra acumula el trabajo ',
            'como el área bajo ', tex('F(x)'), '. ¿Hasta dónde llega el resorte?',
          ),
          pista: parrafo(tex('W = \\int_{0.2}^{x} 20000\\,t\\,dt = 10000\\left(x^2 - 0.04\\right)'), '. En la gráfica, cada cuadro vale ', tex('0.1\\ \\text{m} \\times 1\\ \\text{kN} = 100\\ \\text{J}'), '.'),
          solucion: parrafo(tex('10000\\left(x^2 - 0.04\\right) = 500 \\Rightarrow x^2 = 0.09 \\Rightarrow x = 0.3\\ \\text{m}'), '.'),
        }),
        {
          id: 'cap6-resorte-trabajo',
          tipo: 'numero',
          enunciado: parrafo('Firma del vertedero: la compuerta abre cuando el resorte llega a 0,4 m. ¿Cuántos julios hace el agua, ', tex('W = \\int_{0.2}^{0.4} 20000x\\,dx'), '?'),
          prefijo: 'W =',
          marcador: 'Sin puntos de miles',
          verificar: valor(RESORTE.trabajo),
          pista: parrafo('La fuerza cambia en cada milímetro: no es fuerza por distancia. ', tex('\\left[10000x^2\\right]_{0.2}^{0.4}'), '.'),
          solucion: parrafo(tex('W = 10000(0.16) - 10000(0.04) = 1600 - 400 = 1200\\ \\text{J}')),
        },
      ], ctxCap, anotar, (r) => { completarMision(MISION.VERTEDERO, r); mision3(); });
    }

    // ---------- Misión 3: la tarifa del pueblo (excedentes) ----------
    function mision3() {
      const { cola } = nuevaMision(3,
        'La energía se le vende al pueblo. Una tarifa de mercado deja ganancias a los dos lados: a quien compra y a quien vende.',
        parrafo('Demanda: ', tex('D(q) = 50 - 0.05q^2'), '. Oferta: ', tex('S(q) = 14 + 0.04q^2'), ' (', tex('q'), ' en MWh al mes; precios en miles de pesos por MWh).'),
      );

      encadenarPreguntas(cola, [
        retoTarifa({
          id: 'cap6-tarifa',
          enunciado: parrafo(
            'Mueve la tarifa: el alcalde quiere que baje y la empresa, que suba. Fija la tarifa justa, la que deja la mayor ganancia ',
            'entre los dos sin que nada se pierda.',
          ),
          pista: parrafo('En la tarifa justa lo que pide el pueblo es lo que ofrece la central: ', tex('D(q) = S(q)'), '.'),
          solucion: parrafo(tex('50 - 0.05q^2 = 14 + 0.04q^2 \\Rightarrow q^2 = 400 \\Rightarrow q = 20'), ' y ', tex('P = D(20) = 30'), '.'),
        }),
        {
          id: 'cap6-mercado-consumidor',
          tipo: 'numero',
          enunciado: parrafo('Firma de la tarifa: con ', tex('P_0 = 30'), ', ¿cuánto ahorra el pueblo, ', tex('EC = \\int_0^{20} \\left[D(q) - 30\\right]dq'), '?'),
          prefijo: 'EC =',
          marcador: 'Fracción, decimal o expresión',
          verificar: valor(MERCADO.excedenteConsumidor),
          pista: parrafo(tex('\\int_0^{20} \\left(20 - 0.05q^2\\right)dq = \\left[20q - \\tfrac{0.05q^3}{3}\\right]_0^{20}'), '.'),
          solucion: parrafo(tex('EC = 400 - \\tfrac{400}{3} = \\tfrac{800}{3} \\approx 266.67'), ' miles de pesos al mes (la central gana ', tex('EP = \\tfrac{640}{3}'), ').'),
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
          id: 'cap6-vp-creciente',
          tipo: 'numero',
          enunciado: parrafo(
            'Firma del contrato creciente: paga ', tex('f(t) = 4 + 1.2t'), ' millones al año. ¿Cuánto vale hoy, ',
            tex('VP = \\int_0^{10} (4 + 1.2t)\\,e^{-0.1t}\\,dt'), '? Se pide el valor exacto.',
          ),
          prefijo: 'VP =',
          marcador: 'Valor exacto con e (o con 2 decimales)',
          verificar: valor(valorPresente(buscarOferta('contrato-creciente')), { tolRel: TOLERANCIA_VP }),
          pista: parrafo(
            'Para ', tex('\\int t\\,e^{-0.1t}\\,dt'), ', por partes con ', tex('u = t'), ' y ', tex('dv = e^{-0.1t}dt'), ': ',
            tex('\\int_0^{10} e^{-0.1t}dt = 10\\left(1 - e^{-1}\\right)'), ' y ', tex('\\int_0^{10} t\\,e^{-0.1t}dt = 100 - 200e^{-1}'), '.',
          ),
          solucion: parrafo(tex('40\\left(1 - e^{-1}\\right) + 1.2\\left(100 - 200e^{-1}\\right) = 160 - 280e^{-1} \\approx 56.99'), ' millones (aunque paga 100 en total).'),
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
        parrafo('La máquina del tiempo: elige una oferta y arrastra sus pagos hacia «Hoy» para ver cuánto valen en pesos de hoy.'),
        crearMaquinaTiempo().nodo,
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
