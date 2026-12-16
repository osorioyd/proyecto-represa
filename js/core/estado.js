// Estado global de la partida: fondo de contingencia (vida), reputación (puntaje) y progreso.
// Se guarda en el navegador del jugador; si el almacenamiento falla, el juego sigue en memoria.

export const FONDO_INICIAL = 100; // millones de pesos (M COP)
const CLAVE = 'represa.v1';

/** Estrellas de un capítulo según las pérdidas evitables (M COP). */
export function estrellasPorPerdidas(perdidas) {
  if (perdidas <= 8) return 3;
  if (perdidas <= 18) return 2;
  return 1;
}

function inicial() {
  return { fondo: FONDO_INICIAL, reputacion: 0, capitulos: {}, bitacora: [] };
}

function leer(almacen) {
  try {
    const crudo = almacen?.getItem(CLAVE);
    if (!crudo) return inicial();
    const datos = JSON.parse(crudo);
    if (typeof datos.fondo !== 'number' || typeof datos.reputacion !== 'number') return inicial();
    return { ...inicial(), ...datos };
  } catch {
    return inicial();
  }
}

export function crearEstado(almacen) {
  let datos = leer(almacen);
  const oyentes = new Set();

  const guardar = () => {
    try {
      almacen?.setItem(CLAVE, JSON.stringify(datos));
    } catch {
      /* almacenamiento bloqueado: se continúa en memoria */
    }
    oyentes.forEach((fn) => fn(api));
  };

  const api = {
    get fondo() { return datos.fondo; },
    get reputacion() { return datos.reputacion; },
    get capitulos() { return datos.capitulos; },
    get bitacora() { return datos.bitacora; },
    get enQuiebra() { return datos.fondo <= 0; },

    /** Descuenta dinero del fondo. Nunca baja de 0. */
    gastar(monto, motivo, capitulo) {
      const real = Math.min(Math.max(0, monto), datos.fondo);
      datos.fondo = Math.round((datos.fondo - real) * 100) / 100;
      datos.bitacora.push({ tipo: 'gasto', monto: real, motivo, capitulo });
      guardar();
      return real;
    },

    ganarReputacion(puntos, motivo, capitulo) {
      datos.reputacion += puntos;
      datos.bitacora.push({ tipo: 'reputacion', monto: puntos, motivo, capitulo });
      guardar();
    },

    completarCapitulo(id, resumen) {
      datos.capitulos = { ...datos.capitulos, [id]: resumen };
      guardar();
    },

    reiniciar() {
      datos = inicial();
      guardar();
    },

    suscribir(fn) {
      oyentes.add(fn);
      return () => oyentes.delete(fn);
    },
  };
  return api;
}
