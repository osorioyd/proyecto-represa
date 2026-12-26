// Trabajo de la grúa torre: recoge una carga en el patio, la lleva a su destino y vuelve por otra.
// Módulo puro (sin Three.js). Cada viaje cambia de puntos y de ritmo, pero la misma hora da siempre la misma postura.

import { suave } from './terreno.js';

export const GRUA = Object.freeze({ x: 9, z: -11, alto: 32, radioMaximo: 21 });
export const CICLO_GRUA = 36; // segundos de un viaje completo

/** Puntos [x, z] donde recoge, y donde deja según lo que se esté construyendo. */
const ACOPIO = [[22, -9.6], [19.6, -8.4], [24, -10.4]];
const DESTINOS = {
  campamento: [[1.5, -9.5], [15, -8.6], [4, -8.4], [14.6, -6.8]],
  muro: [[0, -7], [-1, 4], [1, -1], [0, 7], [-1, -4]],
};
export const FORMAS_DE_CARGA = 3;

/** Tramos del viaje y cuánto duran (en partes del ciclo) antes de variar el ritmo. */
const TRAMOS = [
  { nombre: 'ir', peso: 9 },
  { nombre: 'bajar', peso: 4 },
  { nombre: 'enganchar', peso: 2.5 },
  { nombre: 'subir', peso: 4 },
  { nombre: 'llevar', peso: 9 },
  { nombre: 'dejar', peso: 4 },
  { nombre: 'soltar', peso: 2 },
  { nombre: 'recoger', peso: 3.5 },
];
const VARIACION_DE_RITMO = 0.25;
const VARIACION_DE_PUNTO = 1.6; // metros

/** Número entre 0 y 1 que depende solo de `n`: parece azar, pero se repite igual en cada visita. */
const azar = (n) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Elige un punto distinto al del viaje anterior, y no exactamente el mismo cuando vuelve a tocarle. */
function puntoDelViaje(puntos, viaje, semilla) {
  let indice = 0;
  for (let v = 1; v <= viaje % 60; v += 1) indice = (indice + 1 + Math.floor(azar(v + semilla) * (puntos.length - 1))) % puntos.length;
  const [x, z] = puntos[indice];
  const mover = (n) => (azar(viaje + semilla + n) - 0.5) * VARIACION_DE_PUNTO;
  return [x + mover(1000), z + mover(2000)];
}

/** Ángulo y alcance de la pluma para que el gancho quede sobre el punto. */
function haciaElPunto([x, z]) {
  const [dx, dz] = [x - GRUA.x, z - GRUA.z];
  return { angulo: Math.atan2(-dz, dx), radio: Math.hypot(dx, dz) };
}

/** Los destinos en la otra orilla quedan detrás (ángulo ±π): se llevan todos al mismo lado para girar sobre el río. */
const sobreElRio = ({ angulo, radio }) => ({ angulo: angulo > Math.PI / 2 ? angulo - 2 * Math.PI : angulo, radio });

const mezclar = (a, b, f) => ({ angulo: a.angulo + (b.angulo - a.angulo) * f, radio: a.radio + (b.radio - a.radio) * f });

function tramoEn(fraccionDelViaje, viaje) {
  const pesos = TRAMOS.map(({ peso }, i) => peso * (1 + VARIACION_DE_RITMO * (2 * azar(viaje * 8 + i) - 1)));
  let resto = fraccionDelViaje * pesos.reduce((a, b) => a + b, 0);
  let i = 0;
  while (i < TRAMOS.length - 1 && resto > pesos[i]) {
    resto -= pesos[i];
    i += 1;
  }
  return { nombre: TRAMOS[i].nombre, avance: suave(0, 1, resto / pesos[i]) };
}

/**
 * Postura de la grúa a los `t` segundos, trabajando en `zona` ('campamento' o 'muro').
 * @returns {{ angulo: number, radio: number, bajada: number, cargada: boolean, carga: number }}
 *   `bajada` va de 0 (gancho arriba) a 1 (tocando el suelo); `carga` es la forma de lo que lleva.
 */
export function posturaGrua(t, zona) {
  const viaje = Math.floor(t / CICLO_GRUA);
  const { nombre, avance } = tramoEn(t / CICLO_GRUA - viaje, viaje);
  const punto = (puntos, v, semilla) => sobreElRio(haciaElPunto(puntoDelViaje(puntos, v, semilla)));
  const acopio = punto(ACOPIO, viaje, 0);
  const destino = punto(DESTINOS[zona], viaje, 500);
  const postura = (lugar, bajada, cargada) => ({ ...lugar, bajada, cargada, carga: viaje % FORMAS_DE_CARGA });
  switch (nombre) {
    case 'ir': {
      const anterior = viaje > 0 ? punto(DESTINOS[zona], viaje - 1, 500) : destino;
      return postura(mezclar(anterior, acopio, avance), 0, false);
    }
    case 'bajar': return postura(acopio, avance, false);
    case 'enganchar': return postura(acopio, 1, true);
    case 'subir': return postura(acopio, 1 - avance, true);
    case 'llevar': return postura(mezclar(acopio, destino, avance), 0, true);
    case 'dejar': return postura(destino, avance, true);
    case 'soltar': return postura(destino, 1, false);
    default: return postura(destino, 1 - avance, false);
  }
}
