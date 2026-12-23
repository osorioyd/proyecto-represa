// Jugadores de este navegador: cada uno tiene su partida guardada en su propia clave. El registro dice quiénes hay
// y quién está jugando; el nombre y el avance de cada uno viven en su partida (ver resumenDePartida en estado.js).

import { CLAVE_PARTIDA, limpiarNombre } from './estado.js';

export const CLAVE_JUGADORES = 'represa.jugadores';

const esObjeto = (valor) => typeof valor === 'object' && valor !== null && !Array.isArray(valor);
const esJugador = (j) => esObjeto(j) && typeof j.id === 'string' && j.id !== ''
  && typeof j.clave === 'string' && j.clave.startsWith(CLAVE_PARTIDA);
const nuevoId = () => `j${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function leerRegistro(almacen) {
  try {
    const registro = JSON.parse(almacen?.getItem(CLAVE_JUGADORES) ?? 'null');
    if (!esObjeto(registro)) return null;
    const lista = [];
    for (const jugador of Array.isArray(registro.lista) ? registro.lista : []) {
      if (esJugador(jugador) && !lista.some((j) => j.id === jugador.id)) lista.push({ id: jugador.id, clave: jugador.clave });
    }
    const activo = lista.some((j) => j.id === registro.activo) ? registro.activo : null;
    return { activo, lista };
  } catch {
    return null; // registro dañado: se rehace como la primera vez, sin tocar las partidas guardadas
  }
}

function hayPartidaAntigua(almacen) {
  try {
    return Boolean(almacen?.getItem(CLAVE_PARTIDA));
  } catch {
    return false;
  }
}

/** Primera vez con jugadores: la partida de las versiones anteriores pasa a ser el primer jugador, donde está. */
function registroInicial(almacen) {
  if (!hayPartidaAntigua(almacen)) return { activo: null, lista: [] };
  const id = nuevoId();
  return { activo: id, lista: [{ id, clave: CLAVE_PARTIDA }] };
}

/** @returns {{ lista, activo, nuevo, elegir, borrar }} jugadores como { id, clave } */
export function crearJugadores(almacen) {
  const guardado = leerRegistro(almacen);
  let registro = guardado ?? registroInicial(almacen);

  function guardar() {
    try {
      almacen?.setItem(CLAVE_JUGADORES, JSON.stringify(registro));
    } catch {
      /* almacenamiento bloqueado: se continúa en memoria */
    }
  }

  const buscar = (id) => registro.lista.find((j) => j.id === id);
  if (!guardado && registro.lista.length > 0) guardar(); // la migración se hace una sola vez

  return {
    get lista() { return registro.lista.map((j) => ({ ...j })); },
    get activo() {
      const jugador = buscar(registro.activo);
      return jugador ? { ...jugador } : null;
    },

    /** Crea un jugador con su partida propia (vacía) y lo deja jugando. */
    nuevo() {
      const id = nuevoId();
      const jugador = { id, clave: `${CLAVE_PARTIDA}.${id}` };
      registro = { activo: id, lista: [...registro.lista, jugador] };
      guardar();
      return { ...jugador };
    },

    /** Deja jugando a `id`. Devuelve el jugador, o null si no existe. */
    elegir(id) {
      if (!buscar(id)) return null;
      registro = { ...registro, activo: id };
      guardar();
      return this.activo;
    },

    /** Borra un jugador y su partida guardada (su fila del ranking se conserva). Devuelve false si no existía. */
    borrar(id) {
      const jugador = buscar(id);
      if (!jugador) return false;
      try {
        almacen?.removeItem(jugador.clave);
      } catch {
        /* almacenamiento bloqueado: no había nada guardado */
      }
      registro = {
        activo: registro.activo === id ? null : registro.activo,
        lista: registro.lista.filter((j) => j.id !== id),
      };
      guardar();
      return true;
    },
  };
}

/** Nombre para un jugador nuevo: obligatorio, limpio y distinto de los que ya hay (sin importar mayúsculas). */
export function validarNombreJugador(texto, existentes) {
  const nombre = limpiarNombre(String(texto ?? ''));
  if (!nombre) return { ok: false, motivo: 'Escribe tu nombre para empezar.' };
  const mismo = (otro) => otro.toLocaleLowerCase('es') === nombre.toLocaleLowerCase('es');
  if (existentes.some(mismo)) {
    return { ok: false, motivo: 'Ya hay un jugador con ese nombre en este navegador: elígelo en la lista o escribe otro.' };
  }
  return { ok: true, nombre };
}
