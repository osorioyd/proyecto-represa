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
  // enCurso: progreso parcial de cada capítulo empezado y no terminado (preguntas y decisiones).
  return { fondo: FONDO_INICIAL, reputacion: 0, capitulos: {}, bitacora: [], enCurso: {} };
}

const esObjeto = (valor) => typeof valor === 'object' && valor !== null && !Array.isArray(valor);
const esProgresoValido = (enCurso) => esObjeto(enCurso) && esObjeto(enCurso.inicio) && esObjeto(enCurso.registros);

function leer(almacen) {
  try {
    const crudo = almacen?.getItem(CLAVE);
    if (!crudo) return inicial();
    const datos = JSON.parse(crudo);
    if (typeof datos.fondo !== 'number' || typeof datos.reputacion !== 'number') return inicial();
    const enCurso = esObjeto(datos.enCurso) ? datos.enCurso : {}; // un progreso dañado no bloquea la partida
    return { ...inicial(), ...datos, enCurso };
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
      delete datos.enCurso[id]; // terminado: ya no hay progreso parcial que retomar
      guardar();
    },

    /**
     * Memoria del capítulo `id` mientras se juega: lo resuelto se conserva al salir al mapa o recargar,
     * para que al volver no se pueda cobrar ni sumar dos veces lo mismo.
     * `inicio` guarda el fondo y la reputación con que se empezó, para liquidar el capítulo completo.
     */
    capituloEnCurso(id) {
      if (!esProgresoValido(datos.enCurso[id])) {
        datos.enCurso[id] = { inicio: { fondo: datos.fondo, reputacion: datos.reputacion }, registros: {} };
        guardar();
      }
      const enCurso = () => datos.enCurso[id] ?? { inicio: {}, registros: {} };
      return {
        get inicio() { return { ...enCurso().inicio }; },
        leer: (clave) => enCurso().registros[clave],
        guardar: (clave, valor) => {
          if (!datos.enCurso[id]) return; // el capítulo ya se completó o la partida se reinició
          datos.enCurso[id].registros[clave] = valor;
          guardar();
        },
      };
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
