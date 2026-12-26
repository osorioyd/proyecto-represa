// Vuelo del dron de topografía en la fase 1: cambia con cada misión resuelta. Módulo puro (sin Three.js).

import { altura, LOTE } from './terreno.js';

const VELOCIDAD = 8; // metros por segundo
const FRANJAS = 6; // las mismas que dibuja el lindero sobre el lote
const ALTURA_DE_VUELO = 14; // sobre el terreno, al medir
const MARGEN = 3; // metros que le faltan a cada pasada para llegar al borde
const ANTICIPO = [-9, -6, -3, 0, 3, 6, 9]; // metros del recorrido que promedia para no copiar cada bache del suelo
const VUELTA_PREVIA = 10; // arranca un poco después del primer punto: así el promedio no mira antes del recorrido

/** Cada misión (de tres) le da una tarea: reconocer el valle, repasar las estacas y barrer las franjas. */
const ESQUINAS = [[-LOTE.x, -LOTE.z], [LOTE.x, -LOTE.z], [LOTE.x, LOTE.z], [-LOTE.x, LOTE.z]];

/** Pasadas de ida y vuelta por el centro de cada franja, como una suma de Riemann. */
const PASADAS = Array.from({ length: FRANJAS }, (_, i) => {
  const x = -LOTE.x + ((i + 0.5) * 2 * LOTE.x) / FRANJAS;
  const z = LOTE.z - MARGEN;
  return i % 2 === 0 ? [[x, -z], [x, z]] : [[x, z], [x, -z]];
}).flat();

/** Punto a `distancia` metros sobre el recorrido cerrado que une los puntos. */
function sobreElRecorrido(puntos, distancia) {
  const tramos = puntos.map((desde, i) => {
    const hasta = puntos[(i + 1) % puntos.length];
    return { desde, hasta, largo: Math.hypot(hasta[0] - desde[0], hasta[1] - desde[1]) };
  });
  let resto = distancia % tramos.reduce((suma, { largo }) => suma + largo, 0);
  const { desde, hasta, largo } = tramos.find((tramo) => {
    if (resto <= tramo.largo) return true;
    resto -= tramo.largo;
    return false;
  }) ?? tramos[0];
  const f = resto / largo;
  return { x: desde[0] + (hasta[0] - desde[0]) * f, z: desde[1] + (hasta[1] - desde[1]) * f };
}

const reconocer = (t) => ({ x: 28 * Math.cos(t * 0.25), y: 38 + 1.5 * Math.sin(t * 0.7), z: 30 * Math.sin(t * 0.25) });

function medir(puntos, t) {
  const recorrido = VUELTA_PREVIA + t * VELOCIDAD;
  const suelos = ANTICIPO.map((metros) => sobreElRecorrido(puntos, recorrido + metros)).map(({ x, z }) => altura(x, z));
  const y = suelos.reduce((suma, suelo) => suma + suelo, 0) / suelos.length + ALTURA_DE_VUELO;
  return { ...sobreElRecorrido(puntos, recorrido), y };
}

/** Dónde está el dron a los `t` segundos, con `fraccion` (0 a 1) de las misiones de la fase 1 resueltas. */
export function posicionDron(t, fraccion) {
  if (fraccion >= 1) return medir(PASADAS, t);
  if (fraccion > 0.5) return medir(ESQUINAS, t);
  return reconocer(t);
}
