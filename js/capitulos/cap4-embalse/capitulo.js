// Capítulo 4 · Embalse y cableado: área entre curvas y longitud de arco.
// Misión 1: el vaso del embalse: arrastrar el nivel del agua sin inundar el pueblo; firma del área entre curvas.
// Misión 2: el canal de conducción: llenarlo hasta el borde del revestimiento; firma del área entre dos curvas.
// Misión 3: el camino de las torres: la cinta métrica (poligonales) y la firma de la longitud de arco exacta.
// Misión 4: el cable entre torres: tenderlo arrastrando su flecha, firma de un vano y la decisión: cuántos metros pedir.
// Cada misión cierra con una respuesta escrita ("firma del ingeniero").
// Cierre: se liquida el pedido de cable y se analiza la decisión.

import { el, tex, parrafo, millones, numero, numeroTex } from '../../ui/dom.js';
import { crearGrafica, svg } from '../../ui/grafica.js';
import { verificarValor } from '../../core/respuestas.js';
import { encabezadoMision, reglasGenerales, estrellasNodo, faseCompletada, encadenarPreguntas, cerrarFase, objetivosNodo } from '../../ui/mision.js';
import { retoNivel } from './nivel.js';
import { retoCinta } from './cinta.js';
import { retoTendido } from './tendido.js';
import {
  VASO,
  CANAL,
  CAMINO,
  CABLE,
  PEDIDO,
  COSTO_METRO_SOBRANTE,
  COSTO_METRO_FALTANTE,
  COSTO_PEDIDO_URGENTE,
  NIVELES,
  CINTA,
  TOLERANCIA_LONGITUD,
  cableRequerido,
  pedidoOptimo,
  liquidarPedido,
  reputacionPedido,
} from './logica.js';
import { PROCEDIMIENTOS } from './procedimientos.js';

const CAP = 'cap4';
const ETAPA = 4;
const MISIONES = ['El vaso del embalse', 'El canal de conducción', 'El camino de las torres', 'El cable entre torres'];
const MISION = Object.freeze({ VASO: 0, CANAL: 1, CAMINO: 2, CABLE: 3 });
const CLAVE_PEDIDO = 'pedido';
const CLAVE_TIEMPO_CINTA = 'tiempo-cinta';
const CASAS_DEL_PUEBLO = [NIVELES.vaso.limiteX, 6.55]; // x del borde izquierdo de cada casa, en la ladera derecha
const CASA = Object.freeze({ ancho: 0.45, muro: 0.8, techo: 0.45 });
const metros = (v, decimales = 2) => `${numero(v, decimales)} m`;

const recta = (valor) => () => valor;
const cuerdaCable = recta(CABLE.f(CABLE.hasta));

function graficaDelCable(descripcion) {
  const grafica = crearGrafica({ dominio: [-24, 24], rango: [0, 34], etiquetaX: 'x (m)', etiquetaY: 'y (m)', descripcion, pasoX: 5, pasoY: 5 });
  grafica.curva(cuerdaCable, { desde: CABLE.desde, hasta: CABLE.hasta, clase: 'g-nivel', pasos: 1 });
  grafica.curva(CABLE.f, { desde: CABLE.desde, hasta: CABLE.hasta, clase: 'g-curva g-curva-a' });
  return grafica;
}

/** Casa del pueblo apoyada en la ladera: su pie está en el fondo del valle, en el borde izquierdo. */
function dibujarCasa(grafica, xIzquierda) {
  const base = VASO.piso(xIzquierda);
  const punto = (x, y) => { const p = grafica.aSvg(x, y); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; };
  const derecha = xIzquierda + CASA.ancho;
  const alero = base + CASA.muro;
  const nodo = svg('g', { class: 'casa', 'aria-hidden': 'true' });
  nodo.append(
    svg('polygon', { points: [punto(xIzquierda, base), punto(derecha, base), punto(derecha, alero), punto(xIzquierda, alero)].join(' '), class: 'casa-muro' }),
    svg('polygon', { points: [punto(xIzquierda - 0.06, alero), punto(derecha + 0.06, alero), punto(xIzquierda + CASA.ancho / 2, alero + CASA.techo)].join(' '), class: 'casa-techo' }),
  );
  grafica.capa.append(nodo);
  return { nodo, base };
}

/** Escena del vaso: el valle, las casas del pueblo (se inundan si el agua pasa su pie) y la integral de la reserva. */
function escenaVaso() {
  let casas = [];
  return {
    grafica: { dominio: [-7.5, 7.5], rango: [0, 13], etiquetaX: 'x (m)', etiquetaY: 'y (m)', descripcion: 'Sección del valle con el pueblo en la ladera derecha: arrastra para subir o bajar el agua' },
    fondo(grafica) {
      grafica.curva(VASO.piso, { desde: -7.2, hasta: 7.2 });
      casas = CASAS_DEL_PUEBLO.map((x) => dibujarCasa(grafica, x));
    },
    alCambiar(h) {
      for (const casa of casas) casa.nodo.classList.toggle('casa-inundada', h > casa.base + 1e-9);
    },
    aviso: '¡El agua entra al pueblo! Así el embalse inunda las casas.',
    integral: (h, a) => `A(h) = \\int_{-${numeroTex(a, 2)}}^{${numeroTex(a, 2)}} \\left(${numeroTex(h, 2)} - \\tfrac{x^2}{4}\\right)dx`,
    tituloBandeja: 'El nivel más alto sin inundar el pueblo: la reserva queda planteada',
  };
}

/** Escena del canal: las dos caras, el concreto entre ellas y el borde del revestimiento, donde se cruzan. */
function escenaCanal() {
  return {
    grafica: { dominio: [-5, 5], rango: [-1.5, 5.5], etiquetaX: 'x (m)', etiquetaY: 'y (m)', descripcion: 'Sección del canal: arrastra para llenarlo de agua' },
    fondo(grafica) {
      grafica.region(CANAL.interior, { g: CANAL.exterior, desde: CANAL.a, hasta: CANAL.b, clase: 'g-revestimiento' });
      grafica.curva(CANAL.interior, { desde: -4.4, hasta: 4.4, clase: 'g-curva g-curva-a' });
      grafica.curva(CANAL.exterior, { desde: -4.2, hasta: 4.2, clase: 'g-curva g-curva-b' });
      for (const x of [CANAL.a, CANAL.b]) {
        const p = grafica.aSvg(x, CANAL.interior(x));
        grafica.capa.append(svg('circle', { cx: p.x, cy: p.y, r: 6, class: 'borde-revestimiento' }));
      }
    },
    aviso: '¡El agua se sale del revestimiento!',
    tituloBandeja: 'Lleno hasta el borde: ahí se cruzan las dos caras',
  };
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
    const ctxCap = { ...ctx, capitulo: CAP, memoria, procedimientos: PROCEDIMIENTOS };
    const { fondo: fondoAlInicio, reputacion: repAlInicio } = memoria.inicio;
    const completarMision = (indice, resultado) => ctx.completarMision?.(indice, { silencioso: Boolean(resultado?.restaurada) });
    let pedidoElegido = null;
    let aciertos = 0;
    let preguntas = 0;

    const anotar = ({ acierto }) => {
      preguntas += 1;
      if (acierto) aciertos += 1;
    };
    const valor = (esperado, opciones) => (v) => verificarValor(ctx.compilar, v, esperado, opciones);

    /** Cada entrega de la cinta cobra el tiempo de la cuadrilla por los puntos medidos. */
    const cobrarCinta = (puntos) => {
      const costo = puntos * CINTA.costoPunto;
      if (costo <= 0) return;
      estado.gastar(costo, `Cuadrilla de la cinta métrica: ${puntos} puntos`, CAP);
      memoria.guardar(CLAVE_TIEMPO_CINTA, (memoria.leer(CLAVE_TIEMPO_CINTA) ?? 0) + costo);
    };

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
        parrafo(
          'En la obra vas a subir el agua del embalse y del canal arrastrándola, medir el camino con una cinta de verdad ',
          'y tender el cable arrastrando su flecha. Cada misión cierra con una respuesta escrita, la firma del ingeniero.',
        ),
        reglasGenerales(),
      ),
    );

    // ---------- Misión 1: el vaso del embalse ----------
    const m1 = nuevaMision(1,
      'Para saber cuánta agua guardará el embalse, primero se mide la sección del valle en el sitio de la presa, entre el fondo y la superficie del agua.',
      parrafo('Fondo del valle: ', tex('p(x) = \\tfrac{x^2}{4}'), ' (metros). Las primeras casas del pueblo están en la ladera derecha, desde ', tex('x = 6'), '.'),
    );

    encadenarPreguntas(m1.cola, [
      retoNivel({
        id: 'cap4-nivel-vaso',
        config: NIVELES.vaso,
        escena: escenaVaso(),
        enunciado: parrafo(
          'Arrastra el nivel del agua: entre más alto, más reserva guarda el embalse, pero el agua no puede llegar al pueblo. ',
          'Deja el nivel más alto posible sin inundar ninguna casa.',
        ),
        pista: parrafo('El agua llega hasta donde el fondo alcanza su nivel: ', tex('\\tfrac{x^2}{4} = h'), '. La primera casa está en ', tex('x = 6'), '.'),
        solucion: parrafo(tex('h = p(6) = \\tfrac{36}{4} = 9\\ \\text{m}'), ': el agua llega justo al pie de la primera casa.'),
      }),
      {
        id: 'cap4-vaso-area',
        tipo: 'numero',
        enunciado: parrafo('Firma de la reserva: con el agua a 9 m, ¿cuántos m² mide la sección del vaso, ', tex('\\int_{-6}^{6} \\left(9 - \\tfrac{x^2}{4}\\right)dx'), '?'),
        prefijo: 'A =',
        marcador: 'Fracción, decimal o expresión',
        verificar: valor(VASO.area),
        pista: parrafo('Arriba va el agua y abajo el fondo. Una antiderivada es ', tex('9x - \\tfrac{x^3}{12}'), '; como la región es simétrica, puedes calcular de 0 a 6 y duplicar.'),
        solucion: parrafo(tex('A = \\left[9x - \\tfrac{x^3}{12}\\right]_{-6}^{6} = 36 - (-36) = 72\\ \\text{m}^2')),
      },
    ], ctxCap, anotar, (r) => { completarMision(MISION.VASO, r); mision2(); });

    // ---------- Misión 2: el canal de conducción ----------
    function mision2() {
      const { cola } = nuevaMision(2,
        'El canal lleva el agua del embalse al tanque de carga. Su sección de concreto queda entre la cara interior (por donde corre el agua) y la exterior (contra la tierra).',
        parrafo('Cara interior: ', tex('i(x) = \\tfrac{x^2}{4}'), '. Cara exterior: ', tex('e(x) = \\tfrac{5x^2}{16} - 1'), '.'),
        el('ul', { class: 'leyenda-nivel' },
          el('li', {}, el('span', { class: 'muestra-curva curva-a', 'aria-hidden': 'true' }), 'Cara interior ', tex('i(x)')),
          el('li', {}, el('span', { class: 'muestra-curva curva-b', 'aria-hidden': 'true' }), 'Cara exterior ', tex('e(x)')),
        ),
      );

      encadenarPreguntas(cola, [
        retoNivel({
          id: 'cap4-nivel-canal',
          config: NIVELES.canal,
          escena: escenaCanal(),
          enunciado: parrafo(
            'Antes de calcular el concreto, prueba el canal: llénalo hasta el borde sin que el agua se salga del revestimiento. ',
            'El revestimiento termina donde se encuentran sus dos caras.',
          ),
          pista: parrafo('Las caras se cruzan donde ', tex('i(x) = e(x)'), ', es decir ', tex('1 - \\tfrac{x^2}{16} = 0'), '.'),
          solucion: parrafo(tex('x = \\pm 4'), ' y el agua llega ahí con ', tex('h = i(4) = 4\\ \\text{m}'), '.'),
        }),
        {
          id: 'cap4-canal-area',
          tipo: 'numero',
          enunciado: parrafo('Firma del concreto: ¿cuántos m² de concreto lleva la sección del canal, entre las dos caras y de borde a borde?'),
          prefijo: 'A =',
          marcador: 'Fracción, decimal o expresión',
          verificar: valor(CANAL.area),
          pista: parrafo('Arriba va la cara interior: ', tex('i(x) - e(x) = 1 - \\tfrac{x^2}{16}'), ', de ', tex('-4'), ' a ', tex('4'), '. Una antiderivada es ', tex('x - \\tfrac{x^3}{48}'), '.'),
          solucion: parrafo(tex('A = \\int_{-4}^{4} \\left(1 - \\tfrac{x^2}{16}\\right)dx = \\left[x - \\tfrac{x^3}{48}\\right]_{-4}^{4} = \\tfrac{16}{3} \\approx 5.333\\ \\text{m}^2')),
        },
      ], ctxCap, anotar, (r) => { completarMision(MISION.CANAL, r); mision3(); });
    }

    // ---------- Misión 3: el camino de las torres ----------
    function mision3() {
      const { cola } = nuevaMision(3,
        'Para subir las torres hace falta un camino de servicio por la ladera. Hay que saber cuánto mide de verdad, no en línea recta.',
        parrafo('Perfil del camino: ', tex('f(x) = \\tfrac{2}{3}x^{3/2}'), ', con ', tex('0 \\le x \\le 3'), ' (cientos de metros).'),
      );

      encadenarPreguntas(cola, [
        retoCinta({
          id: 'cap4-cinta',
          enunciado: parrafo(
            'Mide el camino con la cinta: toca el perfil para poner puntos (tocar un punto lo quita). La interventoría acepta la medida ',
            `si queda a menos del 0,5 % del largo real. Cada punto cuesta ${millones(CINTA.costoPunto)} de cuadrilla en cada entrega: usa los menos que puedas.`,
          ),
          pista: parrafo('La cinta por tramos rectos siempre se queda corta. Con un solo punto nunca alcanza; con dos bien repartidos ya entra en el margen.'),
          solucion: parrafo(
            'Por ejemplo, puntos en ', tex('x = 1'), ' y ', tex('x = 2'), ': la cinta mide ≈ 4,647, a 0,42 % del largo real. ',
            'Con más puntos la medida tiende a ', tex("\\int_0^3 \\sqrt{1 + [f'(x)]^2}\\,dx"), '.',
          ),
          alEntregar: cobrarCinta,
        }),
        {
          id: 'cap4-camino-longitud',
          tipo: 'numero',
          enunciado: parrafo(
            'Firma del camino: ¿cuánto mide exactamente, ', tex("L = \\int_0^3 \\sqrt{1 + [f'(x)]^2}\\,dx"),
            ', en cientos de metros? La medida de la cinta no basta: se pide el valor exacto.',
          ),
          prefijo: 'L =',
          marcador: 'Fracción exacta o con 3 decimales',
          verificar: valor(CAMINO.longitud, { tolRel: TOLERANCIA_LONGITUD }),
          pista: parrafo(tex("f'(x) = \\sqrt{x}"), ', así que ', tex("1 + [f'(x)]^2 = 1 + x"), '. Con ', tex('u = 1 + x'), ' los límites pasan a ser de 1 a 4: ', tex('\\int_1^4 u^{1/2}\\,du'), '.'),
          solucion: parrafo(tex('L = \\left[\\tfrac{2}{3}u^{3/2}\\right]_1^4 = \\tfrac{2}{3}(8 - 1) = \\tfrac{14}{3} \\approx 4.667'), ' (≈ 467 m; en línea recta serían ≈ 458 m).'),
        },
      ], ctxCap, anotar, (r) => { completarMision(MISION.CAMINO, r); mision4(); });
    }

    // ---------- Misión 4: el cable entre torres ----------
    function mision4() {
      const { seccion, cola } = nuevaMision(4,
        'El cable no queda recto: cuelga entre torre y torre. Para comprarlo hay que medir su longitud de arco, no la distancia entre las torres.',
        parrafo('Cada vano (entre dos torres separadas 40 m) sigue ', tex('f(x) = 10\\left(e^{x/20} + e^{-x/20}\\right)'), ', con ', tex('-20 \\le x \\le 20'), '.'),
      );

      encadenarPreguntas(cola, [
        retoTendido({
          id: 'cap4-tendido',
          enunciado: parrafo(
            'Tiende el cable: arrastra su centro hacia abajo hasta que cuelgue como ', tex('f(x)'),
            '. La flecha es cuánto baja el cable en el centro respecto a las torres.',
          ),
          pista: parrafo('La flecha es la altura en la torre menos la altura en el centro: ', tex('f(20) - f(0)'), '.'),
          solucion: parrafo(tex('f(20) - f(0) = 10\\left(e + e^{-1}\\right) - 20 \\approx 10{,}86\\ \\text{m}'), ' (sirven 10,8 m y 10,9 m).'),
        }),
        {
          id: 'cap4-cable-vano',
          tipo: 'numero',
          enunciado: parrafo('Firma del cable: ¿cuántos metros de cable lleva un vano, ', tex("\\int_{-20}^{20} \\sqrt{1 + [f'(x)]^2}\\,dx"), '?'),
          prefijo: 'L =',
          marcador: 'Valor exacto con e o decimal',
          verificar: valor(CABLE.longitudVano),
          pista: parrafo(
            tex("f'(x) = \\tfrac{1}{2}\\left(e^{x/20} - e^{-x/20}\\right)"), ' y ', tex("1 + [f'(x)]^2 = \\tfrac{1}{4}\\left(e^{x/20} + e^{-x/20}\\right)^2"),
            ': la raíz es ', tex('\\tfrac{1}{2}\\left(e^{x/20} + e^{-x/20}\\right)'), ', con antiderivada ', tex('10\\left(e^{x/20} - e^{-x/20}\\right)'), '.',
          ),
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
      const tiempoCinta = memoria.leer(CLAVE_TIEMPO_CINTA) ?? 0; // antes de cerrarFase, que borra el progreso del capítulo
      const liq = liquidarPedido(pedidoElegido);
      if (liq.costo > 0) estado.gastar(liq.costo, `Cable: pedido de ${liq.pedido} m`, CAP);
      const repDecision = reputacionPedido(liq);
      if (repDecision > 0) estado.ganarReputacion(repDecision, 'Pedido de cable exacto', CAP);

      const { perdidas, estrellas, reputacion: repGanada, cumplidos } = cerrarFase(estado, CAP, {
        fondoAlInicio, repAlInicio, aciertos, preguntas, decisionOptima: liq.esOptimo,
      });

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
                el('tr', {}, el('th', { scope: 'row' }, 'Cuadrilla de la cinta métrica'), el('td', {}, `−${millones(tiempoCinta)}`)),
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
            'Cada vano mide ', tex(`20\\left(e - \\tfrac{1}{e}\\right) \\approx ${numeroTex(CABLE.longitudVano)}\\ \\text{m}`),
            ', así que los tres necesitan ', tex(`60\\left(e - \\tfrac{1}{e}\\right) \\approx ${numeroTex(cableRequerido())}\\ \\text{m}`),
            `. Como el cable se vende por metros enteros, lo mínimo que alcanza son ${pedidoOptimo()} m. `,
            `Pedir los ${distanciaRecta} m de la distancia entre torres deja el cable corto.`,
          ),
          parrafo(liq.esOptimo
            ? '¡Es la decisión óptima! La longitud de arco dio el pedido exacto.'
            : `Pediste ${metros(liq.pedido, 0)}: ${textoPedido(liq).toLowerCase()} Eso costó ${millones(liq.costo)} (${costoDelPedido(liq)}).`),
          parrafo(
            `La cinta métrica costó ${millones(tiempoCinta)} de cuadrilla. Con dos puntos bien repartidos ya entraba en el margen `,
            `(${millones(2 * CINTA.costoPunto)}): con más puntos la medida mejora, pero el tiempo también se paga.`,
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
