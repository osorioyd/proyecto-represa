// Capítulo 1 · Topografía: datos del terreno y reglas de liquidación (módulo puro, probado).
// Unidades: x e y en hectómetros (hm), así que el área queda en hm² = hectáreas (ha).

export const PRECIO_HECTAREA = 12; // M COP por hectárea de diferencia mal declarada
export const COSTO_MEDICION = 0.4; // M COP por cada franja medida con el dron
export const N_MAX = 40;

/** Punto donde se mide la altura de la franja i: extremo izquierdo x_{i−1}, derecho x_i o punto medio x̄_i. */
const PUNTO_DE_MUESTRA_TEX = Object.freeze({ izquierda: 'x_{i-1}', derecha: 'x_i', medio: '\\bar{x}_i' });

export function puntoDeMuestraTex(metodo) {
  const punto = PUNTO_DE_MUESTRA_TEX[metodo];
  if (!punto) throw new RangeError(`Método de Riemann desconocido: ${metodo}`);
  return punto;
}

/** Perfil de la ladera sobre el río: f(x) = −x³/4 + x² + x + 1 en [0, 4] hm. */
export const TERRENO = {
  a: 0,
  b: 4,
  f: (x) => -0.25 * x ** 3 + x ** 2 + x + 1,
  F: (x) => -(x ** 4) / 16 + x ** 3 / 3 + x ** 2 / 2 + x,
  tex: 'f(x) = -\\tfrac{1}{4}x^3 + x^2 + x + 1',
  texF: 'F(x) = -\\tfrac{x^4}{16} + \\tfrac{x^3}{3} + \\tfrac{x^2}{2} + x + C',
  areaExacta: 52 / 3,
};

/** Sector de prueba del agrimensor: y = x² en [0, 2] (ejemplo del Tema 1). */
export const SECTOR = { a: 0, b: 2, f: (x) => x * x, areaExacta: 8 / 3 };

/**
 * Liquidación de la compra del terreno.
 * La notaría escritura el área exacta: toda hectárea de diferencia se paga (sobrecosto o multa).
 */
export function liquidarMedicion({ estimado, n }) {
  const errorHa = estimado - TERRENO.areaExacta;
  const costoMediciones = n * COSTO_MEDICION;
  const penalizacion = Math.abs(errorHa) * PRECIO_HECTAREA;
  let tipo = 'exacto';
  if (Math.abs(errorHa) > 0.01) tipo = errorHa > 0 ? 'sobreestimado' : 'subestimado';
  return { errorHa, costoMediciones, penalizacion, total: costoMediciones + penalizacion, tipo };
}

/** M COP por encima de la mejor medición posible que aún cuentan como decisión óptima. */
const TOLERANCIA_MEDICION_OPTIMA = 1;
const MARGEN_REDONDEO = 1e-9;

/** La medición es óptima si su costo total queda, a lo sumo, $1 M por encima de la mejor medición posible. */
export const esMedicionOptima = (liq, mejor) => liq.total - mejor.total <= TOLERANCIA_MEDICION_OPTIMA + MARGEN_REDONDEO;

/** Reputación de la misión 1: 250 puntos menos 10 por cada millón gastado. */
export function reputacionMedicion(totalGastado) {
  return Math.max(0, 250 - Math.round(totalGastado * 10));
}
