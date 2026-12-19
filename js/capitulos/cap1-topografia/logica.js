// Capítulo 1 · Topografía: datos del terreno y reglas de liquidación (módulo puro, probado).
// Unidades: x e y en hectómetros (hm), así que el área queda en hm² = hectáreas (ha).

import { METODOS } from '../../core/riemann.js';

export const PRECIO_HECTAREA = 12; // M COP por hectárea de diferencia mal declarada
export const COSTO_MEDICION = 0.4; // M COP por cada franja medida con el dron
export const N_MAX = 20; // máximo de pasadas del dron (franjas)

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

// ---------- Misión 2: la sumatoria del abogado (fichas) ----------

/** El abogado del vecino presentó R₄ para el sector y = x² en [0, 2]: extremos derechos con n = 4. */
/** Una declaración guardada sirve para retomar el capítulo solo si está completa; sin puntos (versión 1.1.0) debe traer un método fijo. */
export function esDeclaracionValida(declaracion) {
  if (!declaracion || !Number.isInteger(declaracion.n) || declaracion.n < 1 || !Number.isFinite(declaracion.estimado)) return false;
  const { n, puntos, metodo } = declaracion;
  if (puntos == null) return METODOS.includes(metodo);
  return Array.isArray(puntos) && puntos.length === n && puntos.every(Number.isFinite);
}

export const N_ABOGADO = 4;
export const CIFRA_ABOGADO = 3.75;
const TOLERANCIA_CIFRA = 1e-9;

/** Fichas para armar Σ: dónde empieza i, dónde termina y qué término se suma. */
export const FICHAS_SIGMA = Object.freeze({
  inicio: Object.freeze([
    { id: 'i0', tex: 'i = 0', valor: 0 },
    { id: 'i1', tex: 'i = 1', valor: 1 },
  ]),
  fin: Object.freeze([
    { id: 'n-1', tex: 'n - 1', desfase: -1 },
    { id: 'n', tex: 'n', desfase: 0 },
  ]),
  termino: Object.freeze([
    { id: '4i2/n2', tex: '\\frac{4i^2}{n^2}', valor: (i, n) => (4 * i ** 2) / n ** 2 },
    { id: '8i2/n3', tex: '\\frac{8i^2}{n^3}', valor: (i, n) => (8 * i ** 2) / n ** 3 },
    { id: '2i/n', tex: '\\frac{2i}{n}', valor: (i, n) => (2 * i) / n },
    { id: '8i/n2', tex: '\\frac{8i}{n^2}', valor: (i, n) => (8 * i) / n ** 2 },
  ]),
});

const ficha = (tipo, id) => FICHAS_SIGMA[tipo].find((f) => f.id === id);
const estaCompleta = ({ inicio, fin, termino }) => Boolean(ficha('inicio', inicio) && ficha('fin', fin) && ficha('termino', termino));

/** Cantidad de términos de la suma armada para un n dado. */
const cantidadDeTerminos = ({ inicio, fin }, n) => n + ficha('fin', fin).desfase - ficha('inicio', inicio).valor + 1;

/** Valor de la sumatoria armada con las fichas para un n dado. */
export function valorSumatoria(eleccion, n) {
  const desde = ficha('inicio', eleccion.inicio).valor;
  const hasta = n + ficha('fin', eleccion.fin).desfase;
  const { valor } = ficha('termino', eleccion.termino);
  let suma = 0;
  for (let i = desde; i <= hasta; i += 1) suma += valor(i, n);
  return suma;
}

/**
 * Compara la sumatoria armada con la del abogado:
 * 'incompleta' (faltan fichas), 'correcta', 'terminos-de-mas' (da la cifra, pero no con n franjas) o 'distinta'.
 */
export function revisarSumatoria(eleccion) {
  if (!estaCompleta(eleccion)) return { estado: 'incompleta', valor: null };
  const valor = valorSumatoria(eleccion, N_ABOGADO);
  const daLaCifra = Math.abs(valor - CIFRA_ABOGADO) < TOLERANCIA_CIFRA;
  if (!daLaCifra) return { estado: 'distinta', valor };
  return { estado: cantidadDeTerminos(eleccion, N_ABOGADO) === N_ABOGADO ? 'correcta' : 'terminos-de-mas', valor };
}

// ---------- Misión 3: emparejar cada término de f con su antiderivada (cartas) ----------

export const TERMINOS_F = Object.freeze([
  { id: 't3', tex: '-\\frac{x^3}{4}' },
  { id: 't2', tex: 'x^2' },
  { id: 't1', tex: 'x' },
  { id: 't0', tex: '1' },
]);

/** Cartas en el orden en que se muestran; `de` indica el término del que son antiderivada (sin `de`: distracción). */
export const CARTAS_F = Object.freeze([
  { id: 'c-x3', tex: 'x^3' },
  { id: 'c-x4-16', tex: '-\\frac{x^4}{16}', de: 't3' },
  { id: 'c-x2-2', tex: '\\frac{x^2}{2}', de: 't1' },
  { id: 'c-3x2-4', tex: '-\\frac{3x^2}{4}' },
  { id: 'c-x', tex: 'x', de: 't0' },
  { id: 'c-x4-4', tex: '-\\frac{x^4}{4}' },
  { id: 'c-x3-3', tex: '\\frac{x^3}{3}', de: 't2' },
  { id: 'c-2x', tex: '2x' },
]);

/** Revisa las parejas { idTermino: idCarta }: 'incompleta', 'correcta' o 'errores' con los términos mal emparejados. */
export function revisarParejas(parejas) {
  if (TERMINOS_F.some((t) => !parejas[t.id])) return { estado: 'incompleta', erradas: [] };
  const erradas = TERMINOS_F
    .filter((t) => CARTAS_F.find((c) => c.id === parejas[t.id])?.de !== t.id)
    .map((t) => t.id);
  return { estado: erradas.length ? 'errores' : 'correcta', erradas };
}
