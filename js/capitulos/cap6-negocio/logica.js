// Capítulo 6 · Muro, compuertas y negocio: fuerza hidrostática, trabajo, excedentes y valor presente.
// Módulo puro (sin DOM), probado en tests/cap6-logica.test.js.

export const REP_OFERTA_OPTIMA = 150;

const PESO_ESPECIFICO_AGUA = 1000 * 9.8; // ρ·g en N/m³

/** Misión 1: compuerta rectangular de 5 m de ancho y 3 m de alto, con el borde superior al nivel del agua. */
export const COMPUERTA = {
  ancho: 5,
  alto: 3,
  franja: (y) => PESO_ESPECIFICO_AGUA * y * 5, // presión ρgy por el ancho L(y) = 5
  fuerza: 220500, // ∫₀³ 49000·y dy
  fuerzaMitadInferior: 165375, // ∫ de 1,5 a 3 de 49000·y dy
};

/** Misión 2: resorte de la compuerta basculante del vertedero (ley de Hooke, F = kx). */
export const RESORTE = {
  fuerzaReferencia: 4000, // N
  deformacionReferencia: 0.2, // m
  k: 20000, // N/m
  desde: 0.2,
  hasta: 0.4,
  trabajo: 1200, // J: ∫ de 0,2 a 0,4 de 20000x dx
};

/** Misión 3: mercado de la energía en el pueblo (q en MWh al mes, precios en miles de pesos por MWh). */
export const MERCADO = {
  demanda: (q) => 50 - 0.05 * q ** 2,
  oferta: (q) => 14 + 0.04 * q ** 2,
  cantidad: 20,
  precio: 30,
  excedenteConsumidor: 800 / 3,
  excedenteProductor: 640 / 3,
};

/** Misión 4 y decisión: los contratos se descuentan a una tasa continua del 10 % durante 10 años. */
export const CONTRATOS = Object.freeze({ tasa: 0.1, plazo: 10 });

/** Ofertas por la energía (M COP). Los flujos son f(t) = base + crecimiento·t millones al año. */
export const OFERTAS = Object.freeze([
  { id: 'pago-unico', nombre: 'Pago único', tipo: 'unico', monto: 60 },
  { id: 'contrato-fijo', nombre: 'Contrato fijo', tipo: 'flujo', base: 10, crecimiento: 0 },
  { id: 'contrato-creciente', nombre: 'Contrato creciente', tipo: 'flujo', base: 4, crecimiento: 1.2 },
]);

/** ∫₀ᵀ e^(−rt) dt y ∫₀ᵀ t·e^(−rt) dt (esta última por partes). */
function integralesDeDescuento() {
  const { tasa: r, plazo: T } = CONTRATOS;
  const descuentoFinal = Math.exp(-r * T);
  return {
    constante: (1 - descuentoFinal) / r,
    lineal: (1 - descuentoFinal * (1 + r * T)) / r ** 2,
  };
}

/** Valor presente: VP = ∫₀ᵀ f(t)·e^(−rt) dt para los contratos; el pago único ya está en pesos de hoy. */
export function valorPresente(oferta) {
  if (oferta.tipo === 'unico') return oferta.monto;
  const { constante, lineal } = integralesDeDescuento();
  return oferta.base * constante + oferta.crecimiento * lineal;
}

/** Lo que suman los pagos sin descontar (la trampa: parece que los dos contratos valen igual). */
export function valorNominal(oferta) {
  if (oferta.tipo === 'unico') return oferta.monto;
  const { plazo: T } = CONTRATOS;
  return oferta.base * T + (oferta.crecimiento * T ** 2) / 2;
}

export const ofertaOptima = () =>
  OFERTAS.reduce((mejor, o) => (valorPresente(o) > valorPresente(mejor) ? o : mejor));

export function buscarOferta(id) {
  const oferta = OFERTAS.find((o) => o.id === id);
  if (!oferta) throw new RangeError(`Oferta desconocida: ${id}`);
  return oferta;
}

/** Liquidación de la venta: lo que se pierde es el valor presente que se deja de ganar frente a la mejor oferta. */
export function liquidarOferta(id) {
  const oferta = buscarOferta(id);
  const vp = valorPresente(oferta);
  const mejor = ofertaOptima();
  return { oferta, vp, vpMejor: valorPresente(mejor), perdida: valorPresente(mejor) - vp, esOptima: oferta.id === mejor.id };
}

export const reputacionOferta = (liq) => (liq.esOptima ? REP_OFERTA_OPTIMA : 0);
