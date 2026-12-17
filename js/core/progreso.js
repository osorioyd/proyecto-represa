// Qué capítulos se pueden jugar. Módulo puro, probado en tests/progreso.test.js.

export const ESTADO_CAPITULO = Object.freeze({
  HECHO: 'hecho',
  DISPONIBLE: 'disponible',
  BLOQUEADO: 'bloqueado',
  EN_CONSTRUCCION: 'en-construccion',
});

/**
 * Bandera TEMPORAL para el equipo de desarrollo: con el valor "1" en localStorage se pueden
 * jugar todos los capítulos sin terminar el anterior. No hay botón en el juego: se cambia a mano
 * desde la consola del navegador. Quitarla cuando el juego esté terminado.
 */
export const CLAVE_DESBLOQUEO_DEV = 'represa.dev.desbloquear';
const VALOR_ACTIVO = '1';

export function leerDesbloqueoDev(almacen) {
  try {
    return almacen?.getItem(CLAVE_DESBLOQUEO_DEV) === VALOR_ACTIVO;
  } catch {
    return false;
  }
}

/**
 * @param {{id: string, cargar?: Function}[]} capitulos  en orden de juego
 * @param {number} indice
 * @param {Record<string, object>} completados  capítulos terminados por id
 */
export function estadoCapitulo(capitulos, indice, completados, { desbloqueoTotal = false } = {}) {
  const capitulo = capitulos[indice];
  if (completados[capitulo.id]) return ESTADO_CAPITULO.HECHO;
  if (!capitulo.cargar) return ESTADO_CAPITULO.EN_CONSTRUCCION;
  const anterior = capitulos[indice - 1];
  const anteriorTerminado = !anterior || Boolean(completados[anterior.id]);
  return anteriorTerminado || desbloqueoTotal ? ESTADO_CAPITULO.DISPONIBLE : ESTADO_CAPITULO.BLOQUEADO;
}

export const sePuedeJugar = (estado) => estado === ESTADO_CAPITULO.HECHO || estado === ESTADO_CAPITULO.DISPONIBLE;

/**
 * Un capítulo terminado se puede volver a jugar solo como práctica: la obra ya está hecha,
 * así que no vuelve a cobrar del fondo, no suma reputación ni cambia las estrellas.
 */
export const esPractica = (estado) => estado === ESTADO_CAPITULO.HECHO;
