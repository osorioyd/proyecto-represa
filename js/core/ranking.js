// Ranking local: las mejores obras inauguradas en este navegador, comunes a todos sus jugadores. No hay servidor:
// los datos de los estudiantes no salen del navegador. Si el almacenamiento falla, el ranking vive en memoria.

export const CLAVE_RANKING = 'represa.ranking';
export const MAX_RANKING = 10;

const esObjeto = (valor) => typeof valor === 'object' && valor !== null && !Array.isArray(valor);
const esFila = (f) => esObjeto(f) && typeof f.partida === 'string' && typeof f.nombre === 'string'
  && typeof f.fecha === 'string' && [f.reputacion, f.fondo, f.estrellas].every(Number.isFinite);

/** Las mejores obras: más reputación primero; a igual reputación, más fondo; luego la más antigua. */
export function ordenarRanking(lista) {
  return [...lista]
    .sort((a, b) => b.reputacion - a.reputacion || b.fondo - a.fondo || String(a.fecha).localeCompare(String(b.fecha)))
    .slice(0, MAX_RANKING);
}

function leer(almacen) {
  try {
    const filas = JSON.parse(almacen?.getItem(CLAVE_RANKING) ?? '[]');
    return Array.isArray(filas) ? ordenarRanking(filas.filter(esFila)) : [];
  } catch {
    return [];
  }
}

/** @returns {{ filas: object[], poner: Function, renombrar: Function }} */
export function crearRanking(almacen) {
  let filas = leer(almacen);

  function guardar() {
    try {
      almacen?.setItem(CLAVE_RANKING, JSON.stringify(filas));
    } catch {
      /* almacenamiento bloqueado: se continúa en memoria */
    }
  }

  return {
    get filas() { return filas.map((fila) => ({ ...fila })); },

    /**
     * Pone o actualiza la fila de una partida ({ partida, nombre, reputacion, fondo, estrellas }). Su fecha es la de
     * la primera vez que entró (la inauguración). Devuelve true solo si el ranking cambió (y entonces lo guarda).
     */
    poner({ partida, nombre, reputacion, fondo, estrellas }, fechaDeHoy) {
      const anterior = filas.find((f) => f.partida === partida);
      const fila = { partida, nombre, reputacion, fondo, estrellas, fecha: anterior?.fecha ?? fechaDeHoy };
      const nuevas = ordenarRanking([...filas.filter((f) => f.partida !== partida), fila]);
      if (JSON.stringify(nuevas) === JSON.stringify(filas)) return false;
      filas = nuevas;
      guardar();
      return true;
    },

    /** Cambia el nombre que muestra la fila de una partida. Devuelve true si la fila existía y cambió. */
    renombrar(partida, nombre) {
      const fila = filas.find((f) => f.partida === partida);
      if (!fila || fila.nombre === nombre) return false;
      fila.nombre = nombre;
      guardar();
      return true;
    },
  };
}
