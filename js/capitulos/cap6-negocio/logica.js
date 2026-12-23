// Capítulo 6 · Muro, compuertas y negocio: fuerza hidrostática, trabajo, excedentes y valor presente.
// Módulo puro (sin DOM), probado en tests/cap6-logica.test.js.

import { enRejilla } from '../../core/rejilla.js';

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

const EPS = 1e-9;
const coma = (v, decimales = 2) => v.toFixed(decimales).replace('.', ',');
const porcentaje = (fraccion) => `${Math.round(fraccion * 100)} %`;

// ---------- Misión 1: el agua sube y una viga reparte la fuerza ----------

/** El agua sube hasta el borde (3 m); la viga, a una profundidad d, parte la compuerta en dos que cargan lo mismo. */
export const VIGA = Object.freeze({
  agua: Object.freeze({ min: 0, max: COMPUERTA.alto, paso: 0.25 }),
  profundidad: Object.freeze({ min: 0.05, max: COMPUERTA.alto - 0.05, paso: 0.05 }),
  equilibrio: COMPUERTA.alto / Math.SQRT2, // 49000·d²/2 = 220500/2
  tolerancia: 0.03,
  resultado: {
    tex: '49000\\int_0^{d} y\\,dy = 49000\\int_{d}^{3} y\\,dy \\;\\Rightarrow\\; d^2 = 4.5,\\ d = \\tfrac{3}{\\sqrt{2}} \\approx 2{,}12\\ \\text{m}',
    nota: '\\text{Con la viga en la mitad (1,5 m), la parte de abajo cargaría el } 75\\,\\%',
  },
});

/** Fuerza del agua sobre la franja de la compuerta entre la superficie y la profundidad d: ∫₀ᵈ 49000·y dy. */
export const fuerzaHasta = (d) => (COMPUERTA.franja(1) * d ** 2) / 2;

export function revisarViga(valor) {
  if (!enRejilla(valor?.agua, VIGA.agua) || valor.agua < VIGA.agua.max) {
    return { estado: 'incompleta', mensaje: 'Sube el agua hasta el borde de la compuerta (3 m) antes de comprobar.' };
  }
  const d = valor.viga;
  if (!enRejilla(d, VIGA.profundidad)) return { estado: 'incompleta', mensaje: 'Arrastra la viga a su lugar antes de comprobar.' };
  if (Math.abs(d - VIGA.equilibrio) <= VIGA.tolerancia) return { estado: 'correcta', ...VIGA.resultado };
  const arriba = fuerzaHasta(d) / COMPUERTA.fuerza;
  const alta = d < VIGA.equilibrio;
  return {
    estado: alta ? 'alta' : 'baja',
    mensaje: `Con la viga a ${coma(d)} m, la parte de arriba carga el ${porcentaje(arriba)} y la de abajo el ${porcentaje(1 - arriba)}: ${alta ? 'baja' : 'sube'} la viga.`,
  };
}

// ---------- Misión 2: comprimir el resorte ----------

/** Una creciente pequeña trae 500 J: el resorte, que ya está comprimido 0,2 m, ¿hasta dónde llega? */
export const RETO_RESORTE = Object.freeze({
  compresion: Object.freeze({ min: RESORTE.desde, max: 0.45, paso: 0.01 }),
  trabajoCreciente: 500,
  correcta: 0.3,
  resultado: {
    tex: 'W = \\int_{0.2}^{x} 20000\\,t\\,dt = 10000\\left(x^2 - 0.04\\right) = 500 \\;\\Rightarrow\\; x = 0.3\\ \\text{m}',
    nota: '\\text{El trabajo es el área bajo } F(x) = 20000x',
  },
});

/** Trabajo para comprimir el resorte de a a b: el área bajo F(x) = kx, (k/2)(b² − a²). */
export const trabajoEntre = (a, b) => (RESORTE.k / 2) * (b ** 2 - a ** 2);

export function revisarResorte(valor) {
  const x = valor?.x;
  if (!enRejilla(x, RETO_RESORTE.compresion)) return { estado: 'incompleta', mensaje: 'Arrastra para comprimir el resorte antes de comprobar.' };
  if (Math.abs(x - RETO_RESORTE.correcta) < EPS) return { estado: 'correcta', ...RETO_RESORTE.resultado };
  const corto = x < RETO_RESORTE.correcta;
  return {
    estado: corto ? 'corto' : 'largo',
    mensaje: `Hasta x = ${coma(x)} m el área bajo F(x) es ${corto ? 'menor' : 'mayor'} que 500 J: el agua lo comprime ${corto ? 'más' : 'menos'}.`,
  };
}

// ---------- Misión 3: el deslizador del precio ----------

export const TARIFA = Object.freeze({
  precio: Object.freeze({ min: 15, max: 49, paso: 0.5 }),
  resultado: {
    tex: 'EC = \\int_0^{20} \\left[D(q) - 30\\right]dq,\\qquad EP = \\int_0^{20} \\left[30 - S(q)\\right]dq',
    nota: 'D(q) = S(q) \\Rightarrow q = 20,\\ P = 30:\\ \\text{no se pierde nada}',
  },
});

export const cantidadDemandada = (p) => Math.sqrt((50 - p) / 0.05);
export const cantidadOfrecida = (p) => Math.sqrt((p - 14) / 0.04);

/**
 * Mercado con la tarifa p: se vende lo menor entre lo que pide el pueblo y lo que ofrece la central. EC y EP son las
 * áreas hasta esa cantidad; lo que falta para la ganancia del equilibrio se pierde para todos.
 */
export function mercadoConPrecio(p) {
  const q = Math.min(cantidadDemandada(p), cantidadOfrecida(p));
  const ec = (50 - p) * q - (0.05 * q ** 3) / 3;
  const ep = (p - 14) * q - (0.04 * q ** 3) / 3;
  return { q, ec, ep, perdida: MERCADO.excedenteConsumidor + MERCADO.excedenteProductor - ec - ep };
}

export function revisarTarifa(valor) {
  const p = valor?.precio;
  if (!enRejilla(p, TARIFA.precio)) return { estado: 'incompleta', mensaje: 'Mueve el deslizador de la tarifa antes de comprobar.' };
  if (Math.abs(p - MERCADO.precio) < EPS) return { estado: 'correcta', ...TARIFA.resultado };
  const { q } = mercadoConPrecio(p);
  return p < MERCADO.precio
    ? { estado: 'baja', mensaje: `Con esa tarifa la central solo ofrece ${coma(q, 1)} MWh: parte del pueblo se queda sin luz y esa ganancia se pierde.` }
    : { estado: 'alta', mensaje: `Con esa tarifa el pueblo solo compra ${coma(q, 1)} MWh: la central se queda con energía sin vender y esa ganancia se pierde.` };
}

/** Cara del alcalde o de la empresa: 0 (molesto) a 3 (feliz), según lo que gana frente al equilibrio. */
export function satisfaccion(actual, referencia) {
  const razon = actual / referencia;
  if (razon >= 1.1) return 3;
  if (razon >= 0.95) return 2;
  if (razon >= 0.7) return 1;
  return 0;
}

// ---------- Misión 4: la máquina del tiempo ----------

/** La firma del contrato creciente pide el valor exacto: la suma de la máquina (pagos anuales) no pasa por él. */
export const TOLERANCIA_VP = 1e-4;

/** Pagos de una oferta, uno por año a mitad de año (el pago único, hoy): lo que la máquina del tiempo arrastra. */
export function pagosAnuales(oferta) {
  if (oferta.tipo === 'unico') return [{ t: 0, monto: oferta.monto }];
  return Array.from({ length: CONTRATOS.plazo }, (_, k) => ({ t: k + 0.5, monto: oferta.base + oferta.crecimiento * (k + 0.5) }));
}

/** Lo que vale hoy un pago de dentro de t años: se encoge por e^(−rt). */
export const valorHoy = ({ t, monto }) => monto * Math.exp(-CONTRATOS.tasa * t);
