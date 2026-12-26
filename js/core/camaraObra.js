// Cámara del visor 3D: hasta dónde puede alejarse y qué tan alto debe mirar para que ninguna loma la tape.
// Módulo puro (sin Three.js): recibe la función de altura del terreno.

export const RADIO_MINIMO = 55;
export const RADIO_MAXIMO = 160; // más lejos se vería el borde del terreno dibujado

const HOLGURA = 8; // metros entre el suelo y la cámara; se reduce hasta 0 al acercarse al punto que mira
const DISTANCIA_LIBRE = 12; // tan cerca del punto de mira ya no hay lomas, solo la orilla del río
const PASO = 1; // metros entre una muestra del terreno y la siguiente
const DIRECCIONES = 360; // una por grado
const GIRO = (2 * Math.PI) / DIRECCIONES;
const SUBIDA_POR_GIRO = 0.8; // radianes que puede subir la cámara por cada radián que gira: así no da saltos

/** Ángulo sobre el horizonte que libra todas las lomas en una dirección. */
function elevacionLibre(altura, objetivo, azimut) {
  let pendiente = 0;
  for (let distancia = DISTANCIA_LIBRE; distancia <= RADIO_MAXIMO; distancia += PASO) {
    const suelo = altura(objetivo.x + distancia * Math.sin(azimut), objetivo.z + distancia * Math.cos(azimut));
    const holgura = HOLGURA * Math.min(1, distancia / RADIO_MINIMO);
    pendiente = Math.max(pendiente, (suelo + holgura - objetivo.y) / distancia);
  }
  return Math.atan(pendiente);
}

/** Empieza a subir antes de llegar a la loma: el ángulo de cada dirección cuenta también para sus vecinas. */
function anticipar(libres) {
  return libres.map((_, i) => libres.reduce((mayor, elevacion, k) => {
    const separacion = Math.abs(i - k);
    const giro = Math.min(separacion, DIRECCIONES - separacion) * GIRO;
    return Math.max(mayor, elevacion - SUBIDA_POR_GIRO * giro);
  }, 0));
}

/**
 * Calcula una sola vez, para todas las direcciones, el ángulo mínimo sobre el horizonte (radianes) desde el que se
 * ve `objetivo`. Subir la cámara por ese ángulo no cambia su distancia: solo mira desde más arriba.
 * @param {(x: number, z: number) => number} altura
 * @returns {(azimut: number) => number}
 */
export function crearElevacionMinima(altura, objetivo) {
  const libres = Array.from({ length: DIRECCIONES }, (_, i) => elevacionLibre(altura, objetivo, i * GIRO));
  const minimas = anticipar(libres);
  return (azimut) => {
    const posicion = (((azimut / GIRO) % DIRECCIONES) + DIRECCIONES) % DIRECCIONES;
    const i = Math.floor(posicion) % DIRECCIONES;
    const siguiente = minimas[(i + 1) % DIRECCIONES];
    return minimas[i] + (siguiente - minimas[i]) * (posicion - Math.floor(posicion));
  };
}
