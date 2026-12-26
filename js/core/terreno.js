// Relieve del valle: la altura del suelo en cada punto. Módulo puro (sin Three.js): lo usan la escena, la cámara y el dron.
// El río corre a lo largo del eje x, con el cauce en z ≈ 0; aguas abajo es hacia +x.

/** Paso suave de 0 a 1 entre `a` y `b`. */
export const suave = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Medio ancho (x) y medio largo (z) del lote que se mide en la fase 1, centrado en la represa. */
export const LOTE = Object.freeze({ x: 14, z: 26 });

/** Relieve natural: valle en V suave a lo largo del río (eje x) con cauce en z ≈ 0. */
function alturaNatural(x, z) {
  const az = Math.abs(z);
  let h = 26 * suave(5, 36, az) + 14 * suave(70, 150, az); // valle + cordillera al fondo
  h += 2.2 * Math.sin(0.09 * x + 0.4) * suave(8, 30, az);
  h += 1.3 * Math.sin(0.21 * z + 0.13 * x) * suave(6, 20, az);
  if (az < 4.5) h -= 2 * (1 - (az / 4.5) ** 2);
  return h;
}

/**
 * Explanaciones: terrazas planas donde se asienta el pueblo, para que calles, plaza y casas queden a nivel.
 * Fuera del rectángulo el terreno vuelve a su relieve natural a lo largo de `borde` metros de talud.
 */
export const CAMPAMENTO = Object.freeze({ x0: 13, x1: 31, z0: -17, z1: -7 });
const EXPLANACIONES = [
  // Terraza principal junto al río: calle del río, plaza, calle alta, iglesia y la línea eléctrica.
  { x0: 27, x1: 80, z0: 6.5, z1: 33, nivel: 1.6, borde: { oeste: 3, este: 4, sur: 2.5, norte: 10 } },
  // Barrio al otro lado del puente.
  { x0: 32, x1: 76, z0: -16, z1: -6.5, nivel: 1.3, borde: { oeste: 4, este: 4, sur: 5, norte: 2.5 } },
  // Patio del campamento de obra, entre la represa y el barrio.
  { ...CAMPAMENTO, nivel: 1.8, borde: { oeste: 5, este: 3, sur: 14, norte: 2 } },
];

/** 1 dentro de [desde, hasta]; baja suavemente a 0 en `antes` metros por debajo y `despues` metros por encima. */
const pesoEnTramo = (v, desde, hasta, antes, despues) => suave(desde - antes, desde, v) * (1 - suave(hasta, hasta + despues, v));

/** Altura del terreno: el relieve natural con el pueblo explanado. */
export function altura(x, z) {
  let h = alturaNatural(x, z);
  for (const { x0, x1, z0, z1, nivel, borde } of EXPLANACIONES) {
    const peso = pesoEnTramo(x, x0, x1, borde.oeste, borde.este) * pesoEnTramo(z, z0, z1, borde.sur, borde.norte);
    if (peso > 0) h += (nivel - h) * peso;
  }
  return h;
}
