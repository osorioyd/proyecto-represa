// Capítulo 5 · Tanques y turbinas: sólidos de revolución (discos y arandelas) y superficie de revolución.
// Módulo puro (sin DOM), probado en tests/cap5-logica.test.js.

export const COSTO_LAMINA = 0.2; // M COP por m² de lámina de acero por encima del diseño con menos lámina
export const REP_TANQUE_OPTIMO = 150;

/** Misión 1: el cuenco desarenador del tanque de carga se forma al girar y = √x (0 ≤ x ≤ 4) alrededor del eje x. */
export const CUENCO = {
  R: (x) => Math.sqrt(x),
  area: (x) => Math.PI * x, // área de cada disco: π[R(x)]²
  a: 0,
  b: 4,
  volumen: 8 * Math.PI,
};

/** Misión 2: la tobera es la región entre y = x (radio exterior) y y = x² (radio interior), girada alrededor del eje x. */
export const TOBERA = {
  R: (x) => x,
  r: (x) => x ** 2,
  integrando: (x) => x ** 2 - x ** 4, // [R(x)]² − [r(x)]²
  a: 0,
  b: 1,
  volumen: (2 * Math.PI) / 15,
};

/** Misión 3: la carcasa de la válvula esférica se genera al girar y = √(1 − x²) en [−1, 1]. */
export const VALVULA = {
  f: (x) => Math.sqrt(1 - x ** 2),
  derivada: (x) => -x / Math.sqrt(1 - x ** 2),
  a: -1,
  b: 1,
  superficie: 4 * Math.PI,
};

/** Decisión: el tanque hidroneumático debe guardar 36π m³ de aire a presión. */
export const VOLUMEN_HIDRONEUMATICO = 36 * Math.PI;

export const DISENOS = Object.freeze([
  { id: 'cilindro-compacto', nombre: 'Cilindro compacto', forma: 'cilindro', radio: 3, altura: 4 },
  { id: 'esfera', nombre: 'Esfera', forma: 'esfera', radio: 3 },
  { id: 'cilindro-esbelto', nombre: 'Cilindro esbelto', forma: 'cilindro', radio: 2, altura: 9 },
]);

const GEOMETRIA = {
  esfera: {
    volumen: ({ radio }) => (4 / 3) * Math.PI * radio ** 3,
    superficie: ({ radio }) => 4 * Math.PI * radio ** 2,
  },
  cilindro: {
    volumen: ({ radio, altura }) => Math.PI * radio ** 2 * altura,
    superficie: ({ radio, altura }) => 2 * Math.PI * radio ** 2 + 2 * Math.PI * radio * altura, // dos tapas + pared
  },
};

export const volumenDiseno = (d) => GEOMETRIA[d.forma].volumen(d);
export const superficieDiseno = (d) => GEOMETRIA[d.forma].superficie(d);

export const disenoOptimo = () =>
  DISENOS.reduce((mejor, d) => (superficieDiseno(d) < superficieDiseno(mejor) ? d : mejor));

export function buscarDiseno(id) {
  const diseno = DISENOS.find((d) => d.id === id);
  if (!diseno) throw new RangeError(`Diseño desconocido: ${id}`);
  return diseno;
}

/** Liquidación del tanque: la lámina que se usa de más frente al diseño óptimo se paga del fondo. */
export function liquidarDiseno(id) {
  const diseno = buscarDiseno(id);
  const superficie = superficieDiseno(diseno);
  const minima = superficieDiseno(disenoOptimo());
  const exceso = superficie - minima;
  return { diseno, superficie, minima, exceso, costo: exceso * COSTO_LAMINA, esOptimo: diseno.id === disenoOptimo().id };
}

export const reputacionDiseno = (liq) => (liq.esOptimo ? REP_TANQUE_OPTIMO : 0);
