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
