// Capítulo 5 · Tanques y turbinas: sólidos de revolución (discos y arandelas) y superficie de revolución.
// Módulo puro (sin DOM), probado en tests/cap5-logica.test.js.

import { enRejilla } from '../../core/rejilla.js';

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

// ---------- El torno: fabricar una pieza dibujando su perfil con puntos de control ----------

/**
 * Cada pieza se fabrica arrastrando los puntos de su perfil (en las x de `xs`) hasta la fórmula de la pieza. Los puntos
 * van de `paso` en `paso` dentro de `rango`; uno encaja si queda a menos de `tolerancia` de la fórmula (con la rejilla
 * de 0,05 solo encaja el valor más cercano). Los puntos `fijos` (los extremos que la pieza ya trae) no se arrastran.
 */
export const PIEZAS = Object.freeze({
  cuenco: {
    xs: [0, 1, 2, 3, 4],
    paso: 0.05,
    rango: [0, 2.5],
    tolerancia: 0.03,
    perfiles: [{ id: 'exterior', nombre: 'el perfil', formula: 'y = √x', f: CUENCO.R, fijos: [0], inicial: 1 }],
    resultado: {
      tex: 'V = \\pi\\int_0^4 \\left(\\sqrt{x}\\right)^2 dx',
      nota: '\\text{cada disco: } \\pi\\,[R(x)]^2\\,dx \\text{ con } R(x) = \\sqrt{x}',
    },
  },
  tobera: {
    xs: [0, 0.25, 0.5, 0.75, 1],
    paso: 0.05,
    rango: [0, 1.25],
    tolerancia: 0.03,
    perfiles: [
      { id: 'exterior', nombre: 'el radio exterior', formula: 'y = x', f: TOBERA.R, fijos: [0, 4], inicial: 0.6 },
      { id: 'interior', nombre: 'el radio interior (el hueco)', formula: 'y = x²', f: TOBERA.r, fijos: [0, 4], inicial: 0.3 },
    ],
    resultado: {
      tex: 'V = \\pi\\int_0^1 \\left([R(x)]^2 - [r(x)]^2\\right)dx',
      nota: 'R(x) = x,\\ r(x) = x^2:\\ \\text{cada arandela es un disco con un hueco}',
    },
  },
  valvula: {
    xs: [-1, -0.5, 0, 0.5, 1],
    paso: 0.05,
    rango: [0, 1.25],
    tolerancia: 0.03,
    perfiles: [{ id: 'exterior', nombre: 'el perfil', formula: 'y = √(1 − x²)', f: VALVULA.f, fijos: [0, 4], inicial: 0.5 }],
    resultado: {
      tex: "S = 2\\pi\\int_{-1}^{1} f(x)\\sqrt{1 + [f'(x)]^2}\\,dx",
      nota: 'f(x) = \\sqrt{1 - x^2}:\\ \\text{la cáscara que se pinta}',
    },
  },
});

const rejillaDePieza = (pieza) => ({ min: pieza.rango[0], max: pieza.rango[1], paso: pieza.paso });

/** Valor de un punto fijo: la fórmula de la pieza en esa x, en la rejilla. */
export const valorFijo = (pieza, perfil, indice) =>
  Math.round(Math.round(perfil.f(pieza.xs[indice]) / pieza.paso) * pieza.paso * 100) / 100;

/** Radios de un perfil tomados de lo guardado, con los fijos impuestos; null si falta algo o se sale de la rejilla. */
export function radiosDePerfil(pieza, perfil, guardados) {
  if (!Array.isArray(guardados) || guardados.length !== pieza.xs.length) return null;
  const radios = guardados.map((r, i) => (perfil.fijos.includes(i) ? valorFijo(pieza, perfil, i) : r));
  return radios.every((r) => enRejilla(r, rejillaDePieza(pieza))) ? radios : null;
}

const textoX = (x) => String(x).replace('.', ',').replace('-', '−');

export function revisarPieza(pieza, valor) {
  const radios = pieza.perfiles.map((perfil) => radiosDePerfil(pieza, perfil, valor?.[perfil.id]));
  if (radios.includes(null)) {
    return { estado: 'incompleta', mensaje: 'Arrastra los puntos del perfil hasta su lugar antes de comprobar.' };
  }
  const errados = pieza.perfiles.flatMap((perfil, p) => pieza.xs.flatMap((x, indice) =>
    (!perfil.fijos.includes(indice) && Math.abs(radios[p][indice] - perfil.f(x)) > pieza.tolerancia ? [{ perfil: perfil.id, indice }] : [])));
  if (errados.length === 0) return { estado: 'correcta', ...pieza.resultado };
  const [primero] = errados;
  const perfil = pieza.perfiles.find((p) => p.id === primero.perfil);
  const otros = errados.length > 1 ? ` (y ${errados.length - 1} punto(s) más)` : '';
  return {
    estado: 'error',
    errados,
    mensaje: `La pieza no sigue ${perfil.formula} en x = ${textoX(pieza.xs[primero.indice])}: revisa ${perfil.nombre} en ese punto${otros}.`,
  };
}

/** Radio del perfil quebrado en x: interpolación lineal entre los puntos de control (fuera de ellos, el extremo). */
export function radioDelPerfil(xs, radios, x) {
  if (x <= xs[0]) return radios[0];
  for (let k = 1; k < xs.length; k += 1) {
    if (x <= xs[k]) return radios[k - 1] + ((radios[k] - radios[k - 1]) * (x - xs[k - 1])) / (xs[k] - xs[k - 1]);
  }
  return radios.at(-1);
}

// ---------- El torno libre: el tanque hidroneumático ----------

/**
 * El tanque se diseña con 9 puntos repartidos a lo largo de `largo`; el perfil es la línea quebrada entre ellos y el
 * sólido, una pila de troncos de cono con una tapa en cada extremo. Solo se puede fabricar si guarda 36π m³ (±2 %).
 * Es óptimo si la lámina queda a menos del 3 % de la de la esfera de ese volumen (36π m²): la forma con menos lámina.
 */
export const TANQUE = Object.freeze({
  segmentos: 8,
  radio: Object.freeze({ min: 0, max: 4.5, paso: 0.1 }),
  largo: Object.freeze({ min: 2, max: 12, paso: 0.5 }),
  volumen: VOLUMEN_HIDRONEUMATICO,
  toleranciaVolumen: 0.02,
  holguraOptima: 0.03,
  plantilla: Object.freeze({ largo: 4, radios: Object.freeze(Array(9).fill(3)) }), // el cilindro compacto
});

/** Volumen y lámina del sólido que forma el perfil quebrado al girar: troncos de cono y dos tapas. */
export function metricasPerfil(largo, radios) {
  const tramos = radios.length - 1;
  const alto = largo / tramos;
  let volumen = 0;
  let superficie = Math.PI * (radios[0] ** 2 + radios[tramos] ** 2);
  for (let k = 0; k < tramos; k += 1) {
    const [a, b] = [radios[k], radios[k + 1]];
    volumen += (Math.PI * alto * (a * a + a * b + b * b)) / 3;
    superficie += Math.PI * (a + b) * Math.hypot(alto, b - a);
  }
  return { volumen, superficie };
}

/**
 * Lámina que gastaría el mismo diseño escalado hasta guardar exactamente 36π m³ (la lámina crece con V^(2/3)).
 * Así se compara con la esfera sin que el ±2 % de volumen favorezca a un tanque más chico.
 */
const laminaParaVolumenPedido = ({ volumen, superficie }) => superficie * (TANQUE.volumen / volumen) ** (2 / 3);

/**
 * 'invalido' (fuera de la rejilla), 'volumen' (no guarda 36π ± 2 %) o 'listo', con el volumen, la lámina y la lámina
 * equivalente (la del diseño llevado a 36π m³; null si no guarda nada).
 */
export function revisarTanque(tanque) {
  const valido = Boolean(tanque) && enRejilla(tanque.largo, TANQUE.largo) && Array.isArray(tanque.radios)
    && tanque.radios.length === TANQUE.segmentos + 1 && tanque.radios.every((r) => enRejilla(r, TANQUE.radio));
  if (!valido) return { estado: 'invalido' };
  const metricas = metricasPerfil(tanque.largo, tanque.radios);
  const desvio = (metricas.volumen - TANQUE.volumen) / TANQUE.volumen;
  return {
    estado: Math.abs(desvio) <= TANQUE.toleranciaVolumen ? 'listo' : 'volumen',
    ...metricas,
    laminaEquivalente: metricas.volumen > 0 ? laminaParaVolumenPedido(metricas) : null,
    desvio,
  };
}

/**
 * Liquidación del tanque: se compara la lámina equivalente con la de la esfera (36π m²). Lo que pasa de ella se paga,
 * salvo que el diseño quede en la holgura óptima. Por la desigualdad isoperimétrica, nada queda por debajo de la esfera.
 */
export function liquidarTanque(tanque) {
  const revision = revisarTanque(tanque);
  if (revision.estado !== 'listo') throw new RangeError(`Tanque que no se puede fabricar: ${revision.estado}`);
  const minima = superficieDiseno(disenoOptimo());
  const exceso = Math.max(0, revision.laminaEquivalente - minima);
  const esOptimo = revision.laminaEquivalente <= minima * (1 + TANQUE.holguraOptima);
  return { ...revision, minima, exceso, esOptimo, costo: esOptimo ? 0 : exceso * COSTO_LAMINA };
}

export const reputacionTanque = (liq) => (liq.esOptimo ? REP_TANQUE_OPTIMO : 0);
