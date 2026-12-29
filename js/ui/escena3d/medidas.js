// Medidas de la represa en metros, compartidas por las piezas que encajan entre sí. Módulo puro (sin Three.js).
// Ejes: x crece aguas abajo, z va de una orilla a la otra y el río corre por z ≈ 0.

export const NIVEL_FINAL_EMBALSE = 15;

/** Muro de gravedad: la cara del embalse es vertical y la otra se ensancha hacia el pie (`talud` metros por metro). */
export const MURO = Object.freeze({ xEmbalse: -3, xCorona: 3, talud: 0.22, largo: 76, base: -2.5, altoFinal: 18 });
export const COTA_CORONA = MURO.base + MURO.altoFinal;

/** Tramo central, más bajo que la corona: por aquí pasa el agua que sobra. */
export const VERTEDERO = Object.freeze({
  cresta: 12,
  xCresta: 1.2,
  talud: 0.5, // el tramo central se recoge más que el muro para dejar sitio a la rampa
  medioAncho: 11.4,
  estrechamiento: 0.5, // al pie, la rampa mide la mitad: así entrega el agua dentro del cauce
});
export const ALTO_VANO = VERTEDERO.cresta - MURO.base;

/** Perfil [x, y] de la rampa del vertedero: cresta redondeada, caída y labio que frena el agua. */
export const PERFIL_RAMPA = Object.freeze([
  [-1.2, 11.6], [-0.4, 12], [1.2, 12], [2.8, 11.5], [4.4, 10], [6, 7.6], [7.6, 4.8], [9.2, 2.2], [10.6, 0.7], [11.8, 0.2], [12.8, 0.5],
]);

export const PILAS = Object.freeze({ z: [-10.5, -3.5, 3.5, 10.5], grosor: 2, desdeX: -4.6, hastaX: 3.6, fondo: 6 });
export const COMPUERTA = Object.freeze({ z: [-7, 0, 7], x: -2.6, ancho: 4.8, alto: 3.7, abertura: 0.7 });

export const CASA_MAQUINAS = Object.freeze({ x: 21, z: 13 });
export const TANQUE = Object.freeze({ x: 8, z: 21.5, radio: 4.2, alto: 10, base: 13.4, pedestal: 9 });

/** Punto de la cara de aguas abajo a la cota `y`, en el muro o en el tramo del vertedero. */
export const caraDelMuro = (y) => MURO.xCorona + (COTA_CORONA - y) * MURO.talud;
export const caraDelVano = (y) => VERTEDERO.xCresta + (VERTEDERO.cresta - y) * VERTEDERO.talud;

/**
 * Cota de lo construido del muro en el punto (x, z), o −Infinity si ahí no hay muro.
 * @param {{ muro: number, vano: number }} alturas  metros levantados de los lados y del tramo central
 */
export function cotaDelMuro(x, z, { muro, vano }) {
  const enElVano = Math.abs(z) <= VERTEDERO.medioAncho;
  const cara = enElVano ? caraDelVano : caraDelMuro;
  if (x < MURO.xEmbalse || x > cara(MURO.base) || Math.abs(z) > MURO.largo / 2) return -Infinity;
  const tope = MURO.base + (enElVano ? vano : muro);
  const { cresta, xCresta, talud } = enElVano ? VERTEDERO : { cresta: COTA_CORONA, xCresta: MURO.xCorona, talud: MURO.talud };
  return x <= cara(tope) ? tope : cresta - (x - xCresta) / talud;
}

/** Cuánto se estrecha la rampa en `x`: 1 hasta donde terminan las pilas y `estrechamiento` en el labio. */
export function anchoRelativo(x) {
  const xLabio = PERFIL_RAMPA.at(-1)[0];
  const avance = Math.min(1, Math.max(0, (x - PILAS.hastaX) / (xLabio - PILAS.hastaX)));
  return 1 - (1 - VERTEDERO.estrechamiento) * avance;
}

/** Cota de la rampa en `x`, interpolando su perfil. */
export function cotaDeRampa(x) {
  const i = Math.max(1, PERFIL_RAMPA.findIndex(([px]) => px >= x));
  const [[x0, y0], [x1, y1]] = [PERFIL_RAMPA[i - 1], PERFIL_RAMPA[i]];
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
}
