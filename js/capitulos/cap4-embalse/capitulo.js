// Capítulo 4 · Embalse y cableado: área entre curvas y longitud de arco.
// Misión 1: el vaso del embalse (área entre una curva y una recta).
// Misión 2: el canal de conducción (área entre dos curvas).
// Misión 3: el camino de las torres (longitud de arco con sustitución).
// Misión 4: el cable entre torres (longitud de arco de un cable colgante) y la decisión: cuántos metros pedir.
// Cierre: se liquida el pedido de cable y se analiza la decisión.

import { el, tex, parrafo, millones, numero, numeroTex } from '../../ui/dom.js';
import { crearGrafica } from '../../ui/grafica.js';
import { verificarValor, verificarEquivalencia } from '../../core/respuestas.js';
import { estrellasPorPerdidas } from '../../core/estado.js';
import { encabezadoMision, reglasGenerales, estrellasNodo, faseCompletada, encadenarPreguntas } from '../../ui/mision.js';
import {
  VASO,
  CANAL,
  CAMINO,
  CABLE,
  PEDIDO,
  COSTO_METRO_SOBRANTE,
  COSTO_METRO_FALTANTE,
  COSTO_PEDIDO_URGENTE,
  cableRequerido,
  pedidoOptimo,
  liquidarPedido,
  reputacionPedido,
} from './logica.js';

const CAP = 'cap4';
const ETAPA = 4;
const MISIONES = ['El vaso del embalse', 'El canal de conducción', 'El camino de las torres', 'El cable entre torres'];
const MISION = Object.freeze({ VASO: 0, CANAL: 1, CAMINO: 2, CABLE: 3 });
const CLAVE_PEDIDO = 'pedido';
const PUNTOS_VASO = [{ x: -5 }, { x: 1 }, { x: 4 }];
const PUNTOS_CAMINO = [{ x: 0.5 }, { x: 1.3 }, { x: 2.6 }];
const PUNTOS_CABLE = [{ x: -13 }, { x: 4 }, { x: 17 }];
const metros = (v, decimales = 2) => `${numero(v, decimales)} m`;

const recta = (valor) => () => valor;
const cuerdaCable = recta(CABLE.f(CABLE.hasta));

function graficaDelCable(descripcion) {
  const grafica = crearGrafica({ dominio: [-24, 24], rango: [0, 34], etiquetaX: 'x (m)', etiquetaY: 'y (m)', descripcion, pasoX: 5, pasoY: 5 });
  grafica.curva(cuerdaCable, { desde: CABLE.desde, hasta: CABLE.hasta, clase: 'g-nivel', pasos: 1 });
  grafica.curva(CABLE.f, { desde: CABLE.desde, hasta: CABLE.hasta, clase: 'g-curva g-curva-a' });
  return grafica;
}

const textoPedido = (liq) => ({
  justo: 'El cable alcanzó exacto para los tres vanos: ni un metro de más ni de menos.',
  sobra: `Sobraron ${metros(liq.diferencia, 0)} de cable que nadie va a usar.`,
  falta: `Faltaron ${metros(liq.diferencia)} de cable: la cuadrilla quedó parada esperando un pedido urgente.`,
}[liq.tipo]);

const ETIQUETA_COSTO = Object.freeze({ justo: 'Costo del pedido', sobra: 'Cable sobrante', falta: 'Pedido urgente' });

/** Desglose del costo para el análisis (la tabla solo muestra el total). */
function costoDelPedido(liq) {
  if (liq.tipo === 'falta') {
    return `${millones(COSTO_PEDIDO_URGENTE)} del pedido urgente + ${metros(liq.diferencia)} × ${millones(COSTO_METRO_FALTANTE)}/m`;
  }
  return `${metros(liq.diferencia, 0)} × ${millones(COSTO_METRO_SOBRANTE)}/m`;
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
    let pedidoElegido = null;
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
      const seccion = el('section', { class: 'mision', id: `cap4-mision-${numeroMision}` });
      const cola = el('div', { class: 'cola-preguntas' });
      seccion.append(encabezadoMision(numeroMision, MISIONES[numeroMision - 1], bajada), ...contenido, cola);
      pagina.append(seccion);
      if (numeroMision > 1) seccion.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return { seccion, cola };
    }

    // ---------- Briefing ----------
    pagina.append(
      el('section', { class: 'briefing' },
        el('span', { class: 'sello' }, 'Capítulo 4'),
        el('h1', {}, 'Embalse y cableado'),
        parrafo(
          'Los cimientos están listos y el muro empieza a subir. Ahora hay que medir el agua que guardará el embalse, ',
          'el concreto del canal que la lleva al tanque de carga y el cable que llevará la luz hasta el pueblo.',
        ),
        parrafo(
          'Dos herramientas guían esta fase: ', el('strong', {}, 'área entre curvas'), ' (siempre ',
          tex('\\int_a^b [\\text{arriba} - \\text{abajo}]\\,dx'), ') y ', el('strong', {}, 'longitud de arco'), ' (',
          tex("\\int_a^b \\sqrt{1 + [f'(x)]^2}\\,dx"), '): la integral convertida en cinta métrica.',
        ),
        reglasGenerales(),
      ),
    );

    // ---------- Misión 1: el vaso del embalse ----------
    const graficaVaso = crearGrafica({ dominio: [-7, 7], rango: [0, 12], etiquetaX: 'x (m)', etiquetaY: 'y (m)', descripcion: 'Sección del vaso del embalse' });
    graficaVaso.region(recta(VASO.nivel), { g: VASO.piso, desde: VASO.a, hasta: VASO.b, clase: 'g-relleno' });
    graficaVaso.curva(recta(VASO.nivel), { clase: 'g-curva g-curva-a', pasos: 1 });
    graficaVaso.curva(VASO.piso);
    const m1 = nuevaMision(1,
      'Para saber cuánta agua guardará el embalse, primero se mide la sección del valle en el sitio de la presa, entre el fondo y la superficie del agua.',
      parrafo('Fondo del valle: ', tex('p(x) = \\tfrac{x^2}{4}'), '. Nivel del agua: ', tex('y = 9'), ' metros.'),
      el('div', { class: 'lienzo lienzo-chico' }, graficaVaso.nodo),
    );

    encadenarPreguntas(m1.cola, [
      {
        id: 'cap4-vaso-limites',
        tipo: 'opcion',
        enunciado: parrafo('¿Entre qué valores de ', tex('x'), ' llega el agua? (donde ', tex('\\tfrac{x^2}{4} = 9'), ')'),
        opciones: [
          { texto: '0 \\le x \\le 9' },
          { texto: '-3 \\le x \\le 3' },
          { texto: '-6 \\le x \\le 6', correcta: true },
          { texto: '0 \\le x \\le 6' },
        ],
        pista: parrafo('Los límites son los puntos de corte: despeja ', tex('x^2 = 36'), ' y no olvides la raíz negativa.'),
        solucion: parrafo(tex('\\tfrac{x^2}{4} = 9 \\Rightarrow x = \\pm 6')),
      },
      {
        id: 'cap4-vaso-integrando',
        tipo: 'expresion',
        enunciado: parrafo('¿Qué profundidad tiene el agua en cada ', tex('x'), '? Es la curva de arriba menos la de abajo.'),
        prefijo: 'h(x) =',
        marcador: 'Escribe en términos de x',
        verificar: equivalente((x) => VASO.nivel - VASO.piso(x), PUNTOS_VASO),
        pista: parrafo('Arriba está la superficie del agua (', tex('y = 9'), ') y abajo el fondo (', tex('p(x)'), ').'),
        solucion: parrafo(tex('h(x) = 9 - \\tfrac{x^2}{4}')),
      },
      {
        id: 'cap4-vaso-area',
        tipo: 'numero',
        enunciado: parrafo('¿Cuántos m² mide la sección del vaso, ', tex('\\int_{-6}^{6} \\left(9 - \\tfrac{x^2}{4}\\right)dx'), '?'),
        prefijo: 'A =',
        marcador: 'Fracción, decimal o expresión',
        verificar: valor(VASO.area),
        pista: parrafo('Una antiderivada es ', tex('9x - \\tfrac{x^3}{12}'), '. Como la región es simétrica, puedes calcular de 0 a 6 y duplicar.'),
        solucion: parrafo(tex('A = \\left[9x - \\tfrac{x^3}{12}\\right]_{-6}^{6} = 36 - (-36) = 72\\ \\text{m}^2')),
      },
    ], ctxCap, anotar, (r) => { completarMision(MISION.VASO, r); mision2(); });

    // ---------- Misión 2: el canal de conducción ----------
    function mision2() {
      const grafica = crearGrafica({ dominio: [-5, 5], rango: [-1.5, 5], etiquetaX: 'x (m)', etiquetaY: 'y (m)', descripcion: 'Sección del revestimiento del canal' });
      grafica.region(CANAL.interior, { g: CANAL.exterior, desde: CANAL.a, hasta: CANAL.b, clase: 'g-corte' });
      grafica.curva(CANAL.interior, { desde: -4.4, hasta: 4.4, clase: 'g-curva g-curva-a' });
      grafica.curva(CANAL.exterior, { desde: -4.2, hasta: 4.2, clase: 'g-curva g-curva-b' });
      const { cola } = nuevaMision(2,
        'El canal lleva el agua del embalse al tanque de carga. Su sección de concreto queda entre la cara interior (por donde corre el agua) y la exterior (contra la tierra).',
        parrafo('Cara interior: ', tex('i(x) = \\tfrac{x^2}{4}'), '. Cara exterior: ', tex('e(x) = \\tfrac{5x^2}{16} - 1'), '.'),
        el('div', { class: 'lienzo lienzo-chico' }, grafica.nodo),
        el('ul', { class: 'leyenda-nivel' },
          el('li', {}, el('span', { class: 'muestra-curva curva-a', 'aria-hidden': 'true' }), 'Cara interior ', tex('i(x)')),
          el('li', {}, el('span', { class: 'muestra-curva curva-b', 'aria-hidden': 'true' }), 'Cara exterior ', tex('e(x)')),
        ),
      );

      encadenarPreguntas(cola, [
        {
          id: 'cap4-canal-diferencia',
          tipo: 'opcion',
          enunciado: parrafo('¿Qué diferencia mide el espesor del concreto en cada ', tex('x'), '?'),
          opciones: [
            { texto: 'e(x) - i(x) = \\tfrac{x^2}{16} - 1' },
            { texto: 'i(x) - e(x) = 1 - \\tfrac{x^2}{16}', correcta: true },
            { texto: 'i(x) + e(x) = \\tfrac{9x^2}{16} - 1' },
            { texto: 'e(x) - i(x) = 1 - \\tfrac{x^2}{16}' },
          ],
          pista: parrafo('Siempre arriba menos abajo. Prueba en ', tex('x = 0'), ': ', tex('i(0) = 0'), ' y ', tex('e(0) = -1'), '.'),
          solucion: parrafo(tex('i(x) - e(x) = \\tfrac{x^2}{4} - \\tfrac{5x^2}{16} + 1 = 1 - \\tfrac{x^2}{16}')),
        },
        {
          id: 'cap4-canal-corte',
          tipo: 'numero',
          enunciado: parrafo('Las dos caras se encuentran en el borde del canal. ¿En qué valor positivo de ', tex('x'), ' se cruzan?'),
          prefijo: 'x =',
          marcador: 'Un número',
          verificar: valor(CANAL.b),
          pista: parrafo('Iguala las curvas: ', tex('1 - \\tfrac{x^2}{16} = 0'), '.'),
          solucion: parrafo(tex('x^2 = 16 \\Rightarrow x = 4'), ' (y por simetría ', tex('x = -4'), ').'),
        },
        {
          id: 'cap4-canal-area',
          tipo: 'numero',
          enunciado: parrafo('¿Cuántos m² de concreto lleva la sección del canal, ', tex('\\int_{-4}^{4} \\left(1 - \\tfrac{x^2}{16}\\right)dx'), '?'),
          prefijo: 'A =',
          marcador: 'Fracción, decimal o expresión',
          verificar: valor(CANAL.area),
          pista: parrafo('Una antiderivada es ', tex('x - \\tfrac{x^3}{48}'), '.'),
          solucion: parrafo(tex('A = \\left[x - \\tfrac{x^3}{48}\\right]_{-4}^{4} = \\tfrac{8}{3} - \\left(-\\tfrac{8}{3}\\right) = \\tfrac{16}{3} \\approx 5.333\\ \\text{m}^2')),
        },
      ], ctxCap, anotar, (r) => { completarMision(MISION.CANAL, r); mision3(); });
    }

    // ---------- Misión 3: el camino de las torres ----------
    function mision3() {
      const grafica = crearGrafica({ dominio: [0, 3.3], rango: [0, 4], etiquetaX: 'x (cientos de m)', etiquetaY: 'y', descripcion: 'Perfil del camino de servicio' });
      grafica.curva((x) => (CAMINO.f(CAMINO.b) / CAMINO.b) * x, { desde: CAMINO.a, hasta: CAMINO.b, clase: 'g-nivel', pasos: 1 });
      grafica.curva(CAMINO.f, { desde: CAMINO.a, hasta: CAMINO.b });
      const { cola } = nuevaMision(3,
        'Para subir las torres hace falta un camino de servicio por la ladera. Hay que saber cuánto mide de verdad, no en línea recta.',
        parrafo('Perfil del camino: ', tex('f(x) = \\tfrac{2}{3}x^{3/2}'), ', con ', tex('0 \\le x \\le 3'), ' (cientos de metros). La línea punteada es la distancia en línea recta.'),
        el('div', { class: 'lienzo lienzo-chico' }, grafica.nodo),
      );

      encadenarPreguntas(cola, [
        {
          id: 'cap4-camino-derivada',
          tipo: 'expresion',
          enunciado: parrafo('Primer paso de la longitud de arco: ¿cuánto vale ', tex("f'(x)"), '?'),
          prefijo: "f'(x) =",
          marcador: 'p. ej. sqrt(x) o x^(1/2)',
          verificar: equivalente(CAMINO.derivada, PUNTOS_CAMINO),
          pista: parrafo('Regla de la potencia: ', tex('\\tfrac{d}{dx}\\,x^{3/2} = \\tfrac{3}{2}x^{1/2}'), '.'),
          solucion: parrafo(tex("f'(x) = \\tfrac{2}{3}\\cdot\\tfrac{3}{2}x^{1/2} = \\sqrt{x}")),
        },
        {
          id: 'cap4-camino-radicando',
          tipo: 'expresion',
          enunciado: parrafo('Simplifica lo que va dentro de la raíz: ', tex("1 + [f'(x)]^2"), '.'),
          prefijo: "1 + [f'(x)]^2 =",
          marcador: 'Escribe en términos de x',
          verificar: equivalente((x) => 1 + CAMINO.derivada(x) ** 2, PUNTOS_CAMINO),
          pista: parrafo(tex('\\left(\\sqrt{x}\\right)^2 = x'), ' cuando ', tex('x \\ge 0'), '.'),
          solucion: parrafo(tex("1 + [f'(x)]^2 = 1 + x")),
        },
        {
          id: 'cap4-camino-longitud',
          tipo: 'numero',
          enunciado: parrafo('¿Cuánto mide el camino, ', tex('L = \\int_0^3 \\sqrt{1 + x}\\,dx'), ', en cientos de metros?'),
          prefijo: 'L =',
          marcador: 'Fracción, decimal o expresión',
          verificar: valor(CAMINO.longitud),
          pista: parrafo('Con ', tex('u = 1 + x'), ' los límites pasan a ser de 1 a 4: ', tex('\\int_1^4 u^{1/2}\\,du'), '.'),
          solucion: parrafo(tex('L = \\left[\\tfrac{2}{3}u^{3/2}\\right]_1^4 = \\tfrac{2}{3}(8 - 1) = \\tfrac{14}{3} \\approx 4.667'), ' (≈ 467 m; en línea recta serían ≈ 458 m).'),
        },
      ], ctxCap, anotar, (r) => { completarMision(MISION.CAMINO, r); mision4(); });
    }

    // ---------- Misión 4: el cable entre torres ----------
    function mision4() {
      const grafica = graficaDelCable('Cable colgante entre dos torres');
      const { seccion, cola } = nuevaMision(4,
        'El cable no queda recto: cuelga entre torre y torre. Para comprarlo hay que medir su longitud de arco, no la distancia entre las torres.',
        parrafo('Cada vano (entre dos torres separadas 40 m): ', tex('f(x) = 10\\left(e^{x/20} + e^{-x/20}\\right)'), ', con ', tex('-20 \\le x \\le 20'), '.'),
        el('div', { class: 'lienzo lienzo-chico' }, grafica.nodo),
      );

      encadenarPreguntas(cola, [
        {
          id: 'cap4-cable-derivada',
          tipo: 'expresion',
          enunciado: parrafo('¿Cuánto vale la pendiente del cable, ', tex("f'(x)"), '?'),
          prefijo: "f'(x) =",
          marcador: 'Usa e^(x/20) y e^(-x/20)',
          verificar: equivalente(CABLE.derivada, PUNTOS_CABLE),
          pista: parrafo('Regla de la cadena: ', tex('\\tfrac{d}{dx}\\,e^{x/20} = \\tfrac{1}{20}e^{x/20}'), ' y ', tex('\\tfrac{d}{dx}\\,e^{-x/20} = -\\tfrac{1}{20}e^{-x/20}'), '.'),
          solucion: parrafo(tex("f'(x) = \\tfrac{1}{2}\\left(e^{x/20} - e^{-x/20}\\right)")),
        },
        {
          id: 'cap4-cable-radicando',
          tipo: 'opcion',
          enunciado: parrafo('El truco del cable colgante: ', tex("1 + [f'(x)]^2"), ' es un cuadrado perfecto. ¿Cuál?'),
          opciones: [
            { texto: '\\tfrac{1}{4}\\left(e^{x/20} - e^{-x/20}\\right)^2' },
            { texto: '\\tfrac{1}{2}\\left(e^{x/10} + e^{-x/10}\\right)' },
            { texto: '\\tfrac{1}{4}\\left(e^{x/20} + e^{-x/20}\\right)^2', correcta: true },
            { texto: '1 + \\tfrac{1}{2}\\left(e^{x/20} - e^{-x/20}\\right)' },
          ],
          pista: parrafo('Desarrolla ', tex('\\tfrac14\\left(e^{x/10} - 2 + e^{-x/10}\\right)'), ' y súmale 1: el ', tex('-2'), ' se vuelve ', tex('+2'), '.'),
          solucion: parrafo(tex("1 + [f'(x)]^2 = \\tfrac14\\left(e^{x/10} + 2 + e^{-x/10}\\right) = \\tfrac14\\left(e^{x/20} + e^{-x/20}\\right)^2")),
        },
        {
          id: 'cap4-cable-vano',
          tipo: 'numero',
          enunciado: parrafo('¿Cuántos metros de cable lleva un vano, ', tex('\\int_{-20}^{20} \\tfrac{1}{2}\\left(e^{x/20} + e^{-x/20}\\right)dx'), '?'),
          prefijo: 'L =',
          marcador: 'Valor exacto con e o decimal',
          verificar: valor(CABLE.longitudVano),
          pista: parrafo('Una antiderivada es ', tex('10\\left(e^{x/20} - e^{-x/20}\\right)'), '. Evalúa en 20 y en −20.'),
          solucion: parrafo(tex('L = 10\\left(e - e^{-1}\\right) - 10\\left(e^{-1} - e\\right) = 20\\left(e - \\tfrac{1}{e}\\right) \\approx 47.008\\ \\text{m}')),
        },
      ], ctxCap, anotar, () => decisionPedido(seccion));
    }

    // ---------- Decisión: ¿cuántos metros de cable se piden? ----------
    function decisionPedido(m4) {
      const campo = el('input', {
        type: 'number', id: 'cap4-pedido', class: 'campo', min: PEDIDO.min, max: PEDIDO.max, step: PEDIDO.paso,
        inputmode: 'numeric', placeholder: 'metros', 'aria-label': 'Metros de cable a pedir',
      });
      const botonPedir = el('button', { type: 'button', class: 'btn btn-pri', onclick: () => pedirConfirmacion() }, 'Hacer el pedido');
      const confirmacion = el('div', { class: 'confirmacion', hidden: true });

      function pedirConfirmacion() {
        const metrosPedidos = Number(campo.value);
        confirmacion.hidden = false;
        if (!Number.isInteger(metrosPedidos) || metrosPedidos < PEDIDO.min || metrosPedidos > PEDIDO.max) {
          confirmacion.replaceChildren(el('p', { class: 'retro retro-error' },
            `El proveedor vende metros enteros, entre ${PEDIDO.min} y ${PEDIDO.max}. Revisa el número.`));
          return;
        }
        confirmacion.replaceChildren(
          el('p', {}, `Vas a pedir ${metrosPedidos} m de cable para los tres vanos. El camión sale hoy: no se puede cambiar después.`),
          el('div', { class: 'acciones' },
            el('button', { type: 'button', class: 'btn btn-pri', onclick: () => fijar(metrosPedidos) }, 'Confirmar pedido'),
            el('button', { type: 'button', class: 'btn btn-sec', onclick: () => { confirmacion.hidden = true; } }, 'Seguir revisando'),
          ),
        );
      }

      function fijar(metrosPedidos, { restaurada = false } = {}) {
        pedidoElegido = metrosPedidos;
        if (!restaurada) memoria.guardar(CLAVE_PEDIDO, metrosPedidos);
        campo.value = metrosPedidos;
        campo.disabled = true;
        botonPedir.disabled = true;
        confirmacion.hidden = false;
        confirmacion.replaceChildren(el('p', { class: 'retro retro-ok' },
          `Pedido de ${metrosPedidos} m enviado. La interventoría revisará si alcanzó al tender el cable.`));
        completarMision(MISION.CABLE, { restaurada });
        cierre();
      }

      const seccion = el('section', { class: 'decision', id: 'cap4-decision' },
        el('h3', {}, 'Decisión: ¿cuántos metros de cable pides?'),
        parrafo(
          `La línea tiene ${CABLE.vanos + 1} torres, es decir ${CABLE.vanos} vanos iguales. Si el cable no alcanza, hay un pedido urgente `,
          `de ${millones(COSTO_PEDIDO_URGENTE)} más ${millones(COSTO_METRO_FALTANTE)} por cada metro que falte. `,
          `Si sobra, cada metro de más se pierde a ${millones(COSTO_METRO_SOBRANTE)}.`,
        ),
        el('div', { class: 'panel-control' },
          el('div', { class: 'control' },
            el('label', { for: 'cap4-pedido', class: 'control-etiqueta' }, 'Metros de cable (enteros)'),
            el('div', { class: 'fila-campo' }, campo, el('span', {}, 'm')),
          ),
          parrafo('Pista de ingeniería: la distancia entre torres no sirve; lo que se compra es la longitud de arco de cada vano.'),
          el('div', { class: 'acciones' }, botonPedir),
          confirmacion,
        ),
      );
      m4.append(seccion);
      const pedidoPrevio = memoria.leer(CLAVE_PEDIDO);
      if (pedidoPrevio != null) fijar(pedidoPrevio, { restaurada: true });
      else seccion.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // ---------- Cierre: interventoría de la línea ----------
    function cierre() {
      const liq = liquidarPedido(pedidoElegido);
      if (liq.costo > 0) estado.gastar(liq.costo, `Cable: pedido de ${liq.pedido} m`, CAP);
      const repDecision = reputacionPedido(liq);
      if (repDecision > 0) estado.ganarReputacion(repDecision, 'Pedido de cable exacto', CAP);

      const perdidas = Math.round((fondoAlInicio - estado.fondo) * 100) / 100;
      const estrellas = estrellasPorPerdidas(perdidas);
      const repGanada = estado.reputacion - repAlInicio;
      estado.completarCapitulo(CAP, { estrellas, perdidas, reputacion: repGanada, aciertos, preguntas });

      const distanciaRecta = CABLE.vanos * CABLE.vano;
      const seccion = el('section', { class: 'mision liquidacion', id: 'cap4-cierre' },
        encabezadoMision('final', 'Interventoría de la línea eléctrica', textoPedido(liq)),
        el('div', { class: 'mesa' },
          el('div', { class: 'lienzo' }, graficaDelCable('Un vano del cable y la distancia en línea recta').nodo),
          el('div', { class: 'panel-control' },
            el('table', { class: 'tabla-liq' },
              el('tbody', {},
                el('tr', {}, el('th', { scope: 'row' }, 'Cable pedido'), el('td', {}, metros(liq.pedido, 0))),
                el('tr', {}, el('th', { scope: 'row' }, 'Cable necesario (3 vanos)'), el('td', {}, metros(liq.requerido))),
                el('tr', {}, el('th', { scope: 'row' }, 'Distancia en línea recta'), el('td', {}, metros(distanciaRecta, 0))),
                el('tr', {}, el('th', { scope: 'row' }, ETIQUETA_COSTO[liq.tipo]), el('td', {}, `−${millones(liq.costo)}`)),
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
            'Cada vano mide ', tex(`20\\left(e - \\tfrac{1}{e}\\right) \\approx ${numeroTex(CABLE.longitudVano)}\\ \\text{m}`),
            ', así que los tres necesitan ', tex(`60\\left(e - \\tfrac{1}{e}\\right) \\approx ${numeroTex(cableRequerido())}\\ \\text{m}`),
            `. Como el cable se vende por metros enteros, lo mínimo que alcanza son ${pedidoOptimo()} m. `,
            `Pedir los ${distanciaRecta} m de la distancia entre torres deja el cable corto.`,
          ),
          parrafo(liq.esOptimo
            ? '¡Es la decisión óptima! La longitud de arco dio el pedido exacto.'
            : `Pediste ${metros(liq.pedido, 0)}: ${textoPedido(liq).toLowerCase()} Eso costó ${millones(liq.costo)} (${costoDelPedido(liq)}).`),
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
