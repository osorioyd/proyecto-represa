// Librerías que el juego necesita antes de jugar (KaTeX y math.js) y su reintento de carga.
// Módulo puro: cada librería llega con su forma de comprobarse y de cargarse (ver ui/librerias.js).

/**
 * @param {{ id: string, estaLista: () => boolean, cargar: () => Promise<void> }[]} lista
 */
export function crearLibrerias(lista) {
  const faltantes = () => lista.filter((libreria) => !libreria.estaLista());
  let intento = null; // el que está en curso: varios clics lo comparten

  async function cargarFaltantes() {
    await Promise.allSettled(faltantes().map((libreria) => libreria.cargar()));
    return faltantes().length === 0;
  }

  return {
    get completas() { return faltantes().length === 0; },
    /** Vuelve a pedir solo lo que falta. Devuelve si ya están todas. */
    reintentar() {
      intento ??= cargarFaltantes().finally(() => { intento = null; });
      return intento;
    },
  };
}
