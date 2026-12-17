// Capítulo 3 · Planos calibrados: perfil del lecho, nivel de la fundación e integrales de referencia.
// Módulo puro (sin DOM), probado en tests/cap3-logica.test.js.

export const COSTO_DESBALANCE = 1.6; // M COP por m² de corte o relleno que no se compensa (acarreo)
export const REP_NIVEL_OPTIMO = 150;
const TOLERANCIA_EQUILIBRIO = 1e-9;

/** Nivel de la plataforma que el jugador puede elegir (m sobre la cota de referencia). */
export const NIVEL = Object.freeze({ min: 1, max: 4, paso: 0.25 });

/**
 * Perfil del lecho bajo el muro: p(x) = 1 + x/2 + (x³ − 9x² + 18x)/8, con x de 0 a 6 m.
 * Donde el lecho queda por encima de la plataforma se corta; donde queda por debajo se rellena.
 */
export const PERFIL = {
  a: 0,
  b: 6,
  f: (x) => 1 + x / 2 + (x ** 3 - 9 * x ** 2 + 18 * x) / 8,
  F: (x) => x + (11 * x ** 2) / 8 - (3 * x ** 3) / 8 + x ** 4 / 32,
  tex: 'p(x) = 1 + \\tfrac{x}{2} + \\tfrac{x^3 - 9x^2 + 18x}{8}',
  texF: 'P(x) = x + \\tfrac{11x^2}{8} - \\tfrac{3x^3}{8} + \\tfrac{x^4}{32} + C',
  area: 15,
};

const anchoPerfil = PERFIL.b - PERFIL.a;

/** ∫ₐᵇ (p(x) − h) dx: positivo si sobra tierra (más corte que relleno), negativo si falta. */
export const desbalance = (h) => PERFIL.area - anchoPerfil * h;

/** Nivel con el que el corte y el relleno se compensan: ∫ₐᵇ (p − h) dx = 0. */
export const nivelEquilibrio = () => PERFIL.area / anchoPerfil;

function tipoDeDesbalance(valor) {
  if (Math.abs(valor) < TOLERANCIA_EQUILIBRIO) return 'equilibrio';
  return valor > 0 ? 'sobra' : 'falta';
}

/** Liquidación del movimiento de tierras: el desbalance se paga en acarreo (botar o traer tierra). */
export function liquidarNivel(h) {
  if (!(h >= NIVEL.min && h <= NIVEL.max)) throw new RangeError(`Nivel fuera de rango: ${h}`);
  const valor = desbalance(h);
  const tipo = tipoDeDesbalance(valor);
  return {
    nivel: h,
    desbalance: valor,
    tipo,
    costo: Math.abs(valor) * COSTO_DESBALANCE,
    esOptimo: tipo === 'equilibrio',
  };
}

export const reputacionNivel = (liq) => (liq.esOptimo ? REP_NIVEL_OPTIMO : 0);

/** Misión 2: el limnímetro acumula V(t) = ∫₀ᵗ 6s·e^(−s²) ds (miles de m³). Con u = s², u va de 0 a 4. */
export const CALIBRACION = {
  caudal: (t) => 6 * t * Math.exp(-(t ** 2)),
  V: (t) => 3 * (1 - Math.exp(-(t ** 2))),
  limitesU: [0, 4],
  volumen: 3 * (1 - Math.exp(-4)),
};

/** Misión 3: ∫₁^e x·ln x dx por partes (u = ln x, dv = x dx). */
export const ANCLAJE = {
  f: (x) => x * Math.log(x),
  a: 1,
  b: Math.E,
  terminoUV: Math.E ** 2 / 2, // [x²/2 · ln x] de 1 a e
  valor: (Math.E ** 2 + 1) / 4,
};

/** Misión 4: ∫₂³ dx/(x² − 1) por fracciones parciales = ½ ln(3/2). */
export const DRENAJE = {
  f: (x) => 1 / (x ** 2 - 1),
  a: 2,
  b: 3,
  valor: 0.5 * Math.log(1.5),
};

/** Misión 4: ∫₁⁴ e^(√x) dx = 2e², combinando sustitución (u = √x, u de 1 a 2) y por partes. */
export const SINTESIS = {
  f: (x) => Math.exp(Math.sqrt(x)),
  a: 1,
  b: 4,
  limitesU: [1, 2],
  valor: 2 * Math.E ** 2,
};
