// Capítulo 4 · Embalse y cableado: áreas entre curvas, longitudes de arco y el pedido del cable.
// Módulo puro (sin DOM), probado en tests/cap4-logica.test.js.

export const COSTO_METRO_SOBRANTE = 0.2; // M COP por metro de cable que se compra de más
export const COSTO_METRO_FALTANTE = 0.5; // M COP por metro que hay que traer con urgencia
export const COSTO_PEDIDO_URGENTE = 3; // M COP fijos: flete urgente y cuadrilla parada esperando el cable
export const REP_PEDIDO_OPTIMO = 150;

/** El cable se vende por metros enteros. */
export const PEDIDO = Object.freeze({ min: 100, max: 200, paso: 1 });

/** Misión 1: sección del vaso del embalse en el sitio de la presa, entre el fondo del valle y el nivel del agua. */
export const VASO = {
  piso: (x) => x ** 2 / 4,
  nivel: 9,
  a: -6,
  b: 6,
  area: 72, // ∫₋₆⁶ (9 − x²/4) dx
};

/** Misión 2: revestimiento de concreto del canal de conducción, entre la cara interior y la exterior. */
export const CANAL = {
  interior: (x) => x ** 2 / 4,
  exterior: (x) => (5 * x ** 2) / 16 - 1,
  a: -4,
  b: 4,
  area: 16 / 3, // ∫₋₄⁴ (1 − x²/16) dx
};

/** Misión 3: perfil del camino de servicio hacia las torres, y = (2/3)·x^(3/2) (cientos de metros). */
export const CAMINO = {
  f: (x) => (2 / 3) * x ** 1.5,
  derivada: (x) => Math.sqrt(x),
  a: 0,
  b: 3,
  longitud: 14 / 3, // ∫₀³ √(1 + x) dx
  cuerda: Math.sqrt(21), // distancia en línea recta de (0, 0) a (3, 2√3)
};

/** Misión 4: el cable cuelga entre dos torres separadas 40 m: y = 10(e^(x/20) + e^(−x/20)). */
export const CABLE = {
  f: (x) => 10 * (Math.exp(x / 20) + Math.exp(-x / 20)),
  derivada: (x) => (Math.exp(x / 20) - Math.exp(-x / 20)) / 2,
  desde: -20,
  hasta: 20,
  vano: 40,
  vanos: 3, // cuatro torres, tres vanos
  longitudVano: 20 * (Math.E - 1 / Math.E),
};

export const cableRequerido = () => CABLE.vanos * CABLE.longitudVano;

/** Lo mínimo que alcanza, en metros enteros. */
export const pedidoOptimo = () => Math.ceil(cableRequerido());

const esPedidoValido = (metros) =>
  Number.isInteger(metros) && metros >= PEDIDO.min && metros <= PEDIDO.max;

function liquidarFaltante(metros) {
  const diferencia = cableRequerido() - metros;
  return { tipo: 'falta', diferencia, costo: COSTO_PEDIDO_URGENTE + diferencia * COSTO_METRO_FALTANTE };
}

function liquidarSobrante(metros) {
  const diferencia = metros - pedidoOptimo();
  return { tipo: diferencia === 0 ? 'justo' : 'sobra', diferencia, costo: diferencia * COSTO_METRO_SOBRANTE };
}

/** Liquidación del pedido de cable: lo que falta se trae con urgencia y lo que sobra se pierde. */
export function liquidarPedido(metros) {
  if (!esPedidoValido(metros)) throw new RangeError(`Pedido de cable inválido: ${metros}`);
  const resultado = metros < cableRequerido() ? liquidarFaltante(metros) : liquidarSobrante(metros);
  return { pedido: metros, requerido: cableRequerido(), ...resultado, esOptimo: resultado.tipo === 'justo' };
}

export const reputacionPedido = (liq) => (liq.esOptimo ? REP_PEDIDO_OPTIMO : 0);

const EPS = 1e-9;

/** Lleva un valor arrastrado al punto más cercano de la rejilla { min, max, paso }, dentro de sus bordes. */
export function ajustarARejilla(valor, { min, max, paso }) {
  const pasos = Math.round((Math.min(max, Math.max(min, valor)) - min) / paso);
  return Math.round((min + pasos * paso) * 1000) / 1000;
}

/** ¿Es `valor` un número de la rejilla { min, max, paso } (como los que entrega un control deslizante)? */
function enRejilla(valor, { min, max, paso }) {
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < min - EPS || valor > max + EPS) return false;
  const pasos = (valor - min) / paso;
  return Math.abs(pasos - Math.round(pasos)) < 1e-6;
}

// ---------- Misiones 1 y 2: arrastrar el nivel del agua ----------

/** En un fondo y = x²/4 el agua a nivel h llega hasta x = ±2√h. */
const anchoParabola = (h) => 2 * Math.sqrt(h);

/**
 * Nivel del agua sobre un fondo. El agua llega hasta x = ±ancho(h); si pasa `limiteX` (la primera casa del pueblo,
 * el borde del revestimiento) se desborda. El nivel correcto es el más alto que no lo pasa: piso(limiteX).
 */
export const NIVELES = Object.freeze({
  vaso: {
    piso: VASO.piso,
    ancho: anchoParabola,
    limiteX: 6, // primera casa del pueblo, en la ladera derecha
    nivel: Object.freeze({ min: 1, max: 12, paso: 0.25 }),
    correcto: 9,
    reserva: (h) => (8 / 3) * h ** 1.5, // ∫ de −2√h a 2√h de (h − x²/4) dx
    mensajes: {
      desborda: 'El agua pasó la primera casa (x = 6): el pueblo se inunda.',
      falta: 'El pueblo está a salvo, pero el agua aún no llega a las casas: el embalse puede guardar más.',
    },
    resultado: {
      tex: 'A = \\int_{-6}^{6} \\left(9 - \\tfrac{x^2}{4}\\right)dx',
      nota: '\\tfrac{x^2}{4} = 9 \\;\\Rightarrow\\; x = \\pm 6:\\ \\text{el agua llega justo al pie de la primera casa}',
    },
  },
  canal: {
    piso: CANAL.interior,
    ancho: anchoParabola,
    limiteX: CANAL.b, // borde del revestimiento: ahí se cruzan las dos caras
    nivel: Object.freeze({ min: 0.5, max: 5, paso: 0.25 }),
    correcto: 4,
    mensajes: {
      desborda: 'El agua pasó el borde del revestimiento: se sale del canal y moja la tierra.',
      falta: 'El agua no se sale, pero el canal aún no está lleno: falta para llegar al borde del revestimiento.',
    },
    resultado: {
      tex: 'i(4) = e(4) = 4:\\ \\text{el revestimiento va de } x = -4 \\text{ a } x = 4',
      nota: '\\tfrac{x^2}{4} = \\tfrac{5x^2}{16} - 1 \\;\\Rightarrow\\; x^2 = 16',
    },
  },
});

/** ¿El agua a nivel h pasa el límite (inunda el pueblo, se sale del canal)? */
export const desborda = (config, h) => config.ancho(h) > config.limiteX + EPS;

export function revisarNivel(config, h) {
  if (!enRejilla(h, config.nivel)) {
    return { estado: 'incompleta', mensaje: 'Arrastra el nivel del agua (o usa el control) antes de comprobar.' };
  }
  if (Math.abs(h - config.correcto) < EPS) return { estado: 'correcta', ...config.resultado };
  const estado = desborda(config, h) ? 'desborda' : 'falta';
  return { estado, mensaje: config.mensajes[estado] };
}

// ---------- Misión 3: la cinta métrica sobre el camino ----------

/** La firma del camino pide el valor exacto: ni la mejor medida con cinta (8 puntos) pasa como 14/3. */
export const TOLERANCIA_LONGITUD = 1e-4;

/** Puntos de la cinta: x de 0,05 en 0,05 dentro del camino, hasta 8; cada uno cuesta tiempo de cuadrilla. */
export const CINTA = Object.freeze({
  desde: CAMINO.a,
  hasta: CAMINO.b,
  paso: 0.05,
  maxPuntos: 8,
  margen: 0.005, // la interventoría acepta la medida si queda a menos del 0,5 % del largo real
  costoPunto: 0.2, // M COP de cuadrilla por punto, en cada entrega
  resultado: {
    tex: "L = \\lim_{n \\to \\infty} \\sum_{k=1}^{n} \\overline{P_{k-1}P_k} = \\int_0^3 \\sqrt{1 + [f'(x)]^2}\\,dx",
    nota: "f(x) = \\tfrac{2}{3}x^{3/2}:\\ \\text{con más y más puntos, la cinta tiende a la longitud de arco}",
  },
});

const redondearAlPaso = (x) => Math.round(x / CINTA.paso) * CINTA.paso;
const esPuntoDeCinta = (x) =>
  typeof x === 'number' && x > CINTA.desde + EPS && x < CINTA.hasta - EPS && Math.abs(x - redondearAlPaso(x)) < 1e-6;

/** Puntos válidos de la cinta (de una partida guardada o del jugador): en la rejilla, sin repetir, ordenados. */
export function puntosDeCinta(lista) {
  if (!Array.isArray(lista)) return [];
  const validos = lista.filter(esPuntoDeCinta).map((x) => Math.round(x * 100) / 100);
  return [...new Set(validos)].sort((a, b) => a - b).slice(0, CINTA.maxPuntos);
}

/** Largo de la cinta tendida por tramos rectos entre los extremos del camino y los puntos. */
export function longitudPoligonal(xs) {
  const nodos = [CINTA.desde, ...[...xs].sort((a, b) => a - b), CINTA.hasta];
  let total = 0;
  for (let k = 1; k < nodos.length; k += 1) {
    total += Math.hypot(nodos[k] - nodos[k - 1], CAMINO.f(nodos[k]) - CAMINO.f(nodos[k - 1]));
  }
  return total;
}

export function revisarCinta(valor) {
  const puntos = puntosDeCinta(valor?.puntos);
  if (puntos.length === 0) {
    return { estado: 'incompleta', mensaje: 'La cinta todavía va en línea recta de un extremo al otro: pon al menos un punto sobre el camino.' };
  }
  const medida = longitudPoligonal(puntos);
  const error = (CAMINO.longitud - medida) / CAMINO.longitud;
  const comun = { medida, error, puntos: puntos.length };
  return error <= CINTA.margen ? { estado: 'correcta', ...comun, ...CINTA.resultado } : { estado: 'corta', ...comun };
}

// ---------- Misión 4: tender el cable arrastrando su flecha ----------

const SEMIVANO = CABLE.hasta;
const ITERACIONES_BISECCION = 100;

/** La flecha es cuánto baja el cable en el centro respecto a las torres; la de f(x) es f(20) − f(0) ≈ 10,86 m. */
export const TENDIDO = Object.freeze({
  flecha: Object.freeze({ min: 1, max: 20, paso: 0.1 }),
  tolerancia: 0.1,
  alturaTorre: CABLE.f(CABLE.hasta),
  flechaDiseno: CABLE.f(CABLE.hasta) - CABLE.f(0),
  resultado: {
    tex: "f(x) = 10\\left(e^{x/20} + e^{-x/20}\\right):\\quad L_{\\text{vano}} = \\int_{-20}^{20} \\sqrt{1 + [f'(x)]^2}\\,dx",
    nota: '\\text{flecha} = f(20) - f(0) = 10\\left(e + e^{-1}\\right) - 20 \\approx 10{,}86\\ \\text{m}',
  },
});

/**
 * Cable colgante y = a·cosh(x/a) (subido o bajado) que cuelga de las dos torres y baja `flecha` en el centro.
 * a sale de a(cosh(20/a) − 1) = flecha por bisección: a mayor a, cable más tenso.
 */
export function catenariaConFlecha(flecha) {
  const exceso = (a) => a * (Math.cosh(SEMIVANO / a) - 1) - flecha;
  let tenso = 1;
  let flojo = 1e5;
  for (let i = 0; i < ITERACIONES_BISECCION; i += 1) {
    const medio = (tenso + flojo) / 2;
    if (exceso(medio) > 0) tenso = medio;
    else flojo = medio;
  }
  const a = (tenso + flojo) / 2;
  const fondo = TENDIDO.alturaTorre - flecha;
  return { a, y: (x) => fondo + a * (Math.cosh(x / a) - 1) };
}

export function revisarTendido(flecha) {
  if (!enRejilla(flecha, TENDIDO.flecha)) {
    return { estado: 'incompleta', mensaje: 'Arrastra el centro del cable (o usa el control) para tenderlo antes de comprobar.' };
  }
  const diferencia = flecha - TENDIDO.flechaDiseno;
  if (Math.abs(diferencia) <= TENDIDO.tolerancia) return { estado: 'correcta', ...TENDIDO.resultado };
  return diferencia < 0
    ? { estado: 'tensa', mensaje: 'El cable quedó muy tenso: con esa flecha no sigue f(x), cuya flecha es mayor.' }
    : { estado: 'floja', mensaje: 'El cable quedó muy flojo: con esa flecha cuelga más que f(x), cuya flecha es menor.' };
}
