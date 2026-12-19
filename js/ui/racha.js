// Racha del capítulo en curso: se guarda en la memoria del capítulo y se anuncia al HUD con un evento.

import { multiplicadorRacha } from '../core/recompensas.js';

export const EVENTO_RACHA = 'represa:racha';
const CLAVE_RACHA = 'racha';

export const leerRacha = (memoria) => memoria?.leer(CLAVE_RACHA) ?? 0;

/** Avisa al HUD la racha del capítulo; `null` la oculta (por ejemplo, de vuelta en el mapa). */
export function anunciarRacha(racha) {
  const detail = { racha, multiplicador: racha == null ? 1 : multiplicadorRacha(racha) };
  document.dispatchEvent(new CustomEvent(EVENTO_RACHA, { detail }));
}

/** Cambia la racha del capítulo: la guarda, actualiza la mejor racha del jugador y la anuncia. */
export function cambiarRacha(memoria, estado, racha) {
  if (racha === leerRacha(memoria)) return;
  memoria?.guardar(CLAVE_RACHA, racha);
  estado.anotarRacha?.(racha);
  anunciarRacha(racha);
}
