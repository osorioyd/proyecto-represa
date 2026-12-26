// Estado de la partida del jugador que está jugando: fondo de contingencia (vida), reputación (puntaje) y progreso.
// Cada jugador del navegador tiene su partida guardada en su propia clave; si el almacenamiento falla, el juego sigue
// en memoria. El ranking de mejores obras es común a todos los jugadores (core/ranking.js).

import { crearRanking } from './ranking.js';

export const FONDO_INICIAL = 100; // millones de pesos (M COP)
/** Clave de la partida guardada por las versiones anteriores (la del primer jugador); prefijo de las demás. */
export const CLAVE_PARTIDA = 'represa.v1';

const LARGO_MAXIMO_NOMBRE = 40;

/** Perfil del jugador: insignias ({ id: fecha }), mejor racha y su nombre (el del certificado). Sobrevive a reiniciar. */
const perfilInicial = () => ({ logros: {}, mejorRacha: 0, nombre: '' });

/** Identificador de una partida: con él, su fila del ranking se actualiza en lugar de duplicarse. */
const nuevaPartida = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function inicial(perfil = perfilInicial()) {
  // enCurso: progreso parcial de cada capítulo empezado y no terminado (preguntas y decisiones).
  // extras: imprevistos y encargos del mapa ({ id: { inicio, intentos, resultado?, fecha? } }).
  return { fondo: FONDO_INICIAL, reputacion: 0, capitulos: {}, bitacora: [], enCurso: {}, extras: {}, partida: nuevaPartida(), perfil };
}

const esObjeto = (valor) => typeof valor === 'object' && valor !== null && !Array.isArray(valor);
const esProgresoValido = (enCurso) => esObjeto(enCurso) && esObjeto(enCurso.inicio) && esObjeto(enCurso.registros);
/** Nombre del jugador: sin espacios de sobra y con máximo 40 caracteres. */
export const limpiarNombre = (nombre) => nombre.trim().replace(/\s+/g, ' ').slice(0, LARGO_MAXIMO_NOMBRE).trim();
const soloObjetos = (lista) => (Array.isArray(lista) ? lista.filter(esObjeto) : []);
const capitulosValidos = (capitulos) => (esObjeto(capitulos)
  ? Object.fromEntries(Object.entries(capitulos).filter(([, resumen]) => esObjeto(resumen)))
  : {});
/** Fecha local del jugador (AAAA-MM-DD). Con toISOString sería la de UTC: en Colombia, de noche, ya es mañana. */
function fechaDeHoy() {
  const hoy = new Date();
  const dos = (n) => String(n).padStart(2, '0');
  return `${hoy.getFullYear()}-${dos(hoy.getMonth() + 1)}-${dos(hoy.getDate())}`;
}
/** Dinero en millones con dos decimales: evita restos como 69.99999. */
const redondear = (millones) => Math.round(millones * 100) / 100;
const RESULTADOS_EXTRA = new Set(['ganado', 'perdido']);

const esRegistroExtra = (r) => esObjeto(r) && Number.isFinite(r.inicio) && Number.isInteger(r.intentos) && r.intentos >= 0
  && (r.resultado === undefined || RESULTADOS_EXTRA.has(r.resultado));
const extrasValidos = (extras) => (esObjeto(extras)
  ? Object.fromEntries(Object.entries(extras).filter(([, registro]) => esRegistroExtra(registro)))
  : {});

/** Un perfil guardado por una versión anterior, o dañado, se convierte en uno válido sin perder lo rescatable. */
function sanearPerfil(perfil) {
  if (!esObjeto(perfil)) return perfilInicial();
  const logros = esObjeto(perfil.logros)
    ? Object.fromEntries(Object.entries(perfil.logros).filter(([, fecha]) => typeof fecha === 'string'))
    : {};
  const mejorRacha = Number.isFinite(perfil.mejorRacha) && perfil.mejorRacha > 0 ? Math.floor(perfil.mejorRacha) : 0;
  const nombre = typeof perfil.nombre === 'string' ? limpiarNombre(perfil.nombre) : '';
  return { logros, mejorRacha, nombre };
}

function leer(almacen, clave) {
  try {
    const crudo = clave ? almacen?.getItem(clave) : null;
    if (!crudo) return inicial();
    const datos = JSON.parse(crudo);
    if (typeof datos.fondo !== 'number' || typeof datos.reputacion !== 'number') return inicial();
    const enCurso = esObjeto(datos.enCurso) ? datos.enCurso : {}; // un progreso dañado no bloquea la partida
    return {
      ...inicial(),
      ...datos,
      capitulos: capitulosValidos(datos.capitulos),
      bitacora: soloObjetos(datos.bitacora),
      enCurso,
      extras: extrasValidos(datos.extras),
      partida: typeof datos.partida === 'string' && datos.partida ? datos.partida : nuevaPartida(),
      perfil: sanearPerfil(datos.perfil),
    };
  } catch {
    return inicial();
  }
}

/** Id de partida que ya está en el almacenamiento (o null), sin interpretar el resto. */
function leerPartidaGuardada(almacen, clave) {
  if (!clave) return null;
  try {
    const partida = JSON.parse(almacen?.getItem(clave) ?? 'null')?.partida;
    return typeof partida === 'string' && partida ? partida : null;
  } catch {
    return null;
  }
}

/**
 * @param {Storage|null} almacen
 * @param {{ clave?: string|null, ranking?: object }} [opciones]  clave de la partida (null: solo en memoria, nadie
 *   jugando) y el ranking común del navegador
 */
export function crearEstado(almacen, { clave: claveInicial = CLAVE_PARTIDA, ranking = crearRanking(almacen) } = {}) {
  let clave = claveInicial;
  let datos = leer(almacen, clave);
  const oyentes = new Set();
  // Partidas de los jugadores con que se jugó en esta página. Si el almacenamiento está bloqueado son la única copia:
  // así volver a un jugador no borra lo que llevaba.
  const partidasJugadas = new Map();
  const partidaDe = (otraClave) => partidasJugadas.get(otraClave) ?? leer(almacen, otraClave);

  const persistir = () => {
    if (!clave) return;
    try {
      almacen?.setItem(clave, JSON.stringify(datos));
    } catch {
      /* almacenamiento bloqueado: se continúa en memoria */
    }
  };
  const avisar = () => oyentes.forEach((fn) => fn(api));
  const guardar = () => {
    persistir();
    avisar();
  };
  /** Una partida nueva, o guardada por una versión anterior, se guarda ya: así su id es el mismo al recargar. */
  const fijarIdDePartida = () => {
    if (clave && !leerPartidaGuardada(almacen, clave)) persistir();
  };

  const api = {
    get fondo() { return datos.fondo; },
    get reputacion() { return datos.reputacion; },
    get capitulos() { return datos.capitulos; },
    get bitacora() { return datos.bitacora; },
    get enQuiebra() { return datos.fondo <= 0; },
    get perfil() {
      const { logros, mejorRacha, nombre } = datos.perfil;
      return { logros: { ...logros }, mejorRacha, nombre };
    },
    /** Las mejores obras de todos los jugadores de este navegador. */
    get ranking() { return ranking.filas; },
    get partida() { return datos.partida; },
    get extras() {
      return Object.fromEntries(Object.entries(datos.extras).map(([id, registro]) => [id, { ...registro }]));
    },

    /** Registra las insignias que aún no tenía y devuelve solo esas. */
    desbloquearLogros(ids) {
      const nuevas = ids.filter((id) => !datos.perfil.logros[id]);
      if (nuevas.length === 0) return [];
      const fecha = fechaDeHoy();
      nuevas.forEach((id) => { datos.perfil.logros[id] = fecha; });
      guardar();
      return nuevas;
    },

    anotarRacha(racha) {
      if (racha <= datos.perfil.mejorRacha) return;
      datos.perfil.mejorRacha = racha;
      guardar();
    },

    ponerNombre(nombre) {
      datos.perfil.nombre = limpiarNombre(String(nombre ?? ''));
      ranking.renombrar(datos.partida, datos.perfil.nombre); // la fila de esta partida muestra el nombre nuevo
      guardar();
    },

    /** Descuenta dinero del fondo. Nunca baja de 0. */
    gastar(monto, motivo, capitulo) {
      const real = Math.min(Math.max(0, monto), datos.fondo);
      datos.fondo = redondear(datos.fondo - real);
      datos.bitacora.push({ tipo: 'gasto', monto: real, motivo, capitulo });
      guardar();
      return real;
    },

    /**
     * Suma un bono de los extras del mapa ({ fondo, reputacion }); un monto negativo no resta nada. Si hay fases a
     * medias, su punto de partida se corre lo mismo: el balance de cada fase cuenta solo lo que pasó en ella.
     */
    recibirBono({ fondo, reputacion }, motivo) {
      const bono = { fondo: Math.max(0, fondo), reputacion: Math.max(0, reputacion) };
      datos.fondo = redondear(datos.fondo + bono.fondo);
      datos.reputacion += bono.reputacion;
      for (const enCurso of Object.values(datos.enCurso)) {
        const inicio = enCurso?.inicio;
        if (!esObjeto(inicio)) continue; // progreso dañado: el capítulo lo rehace al abrirse
        if (Number.isFinite(inicio.fondo)) inicio.fondo = redondear(inicio.fondo + bono.fondo);
        if (Number.isFinite(inicio.reputacion)) inicio.reputacion += bono.reputacion;
      }
      datos.bitacora.push({ tipo: 'bono', ...bono, motivo });
      guardar();
    },

    /** Empieza un extra del mapa (pone en marcha su reloj); si ya había empezado, no lo reinicia. */
    empezarExtra(id) {
      if (datos.extras[id]) return;
      datos.extras[id] = { inicio: Date.now(), intentos: 0 };
      guardar();
    },

    anotarIntentoExtra(id) {
      const registro = datos.extras[id];
      if (!registro || registro.resultado) return;
      registro.intentos += 1;
      guardar();
    },

    /** Cierra un extra como 'ganado' o 'perdido'. Devuelve false si ya estaba cerrado (no cambia). */
    cerrarExtra(id, resultado) {
      const registro = datos.extras[id] ?? { inicio: Date.now(), intentos: 0 };
      if (registro.resultado || !RESULTADOS_EXTRA.has(resultado)) return false;
      datos.extras[id] = { ...registro, resultado, fecha: fechaDeHoy() };
      guardar();
      return true;
    },

    /**
     * Pone o actualiza la fila de esta partida en el ranking común (cuando la obra está inaugurada). La fecha es la de
     * la inauguración: no cambia al volver al mapa, y si nada cambió no se guarda ni se avisa nada.
     */
    actualizarRanking(estrellas) {
      const { partida, reputacion, fondo, perfil: { nombre } } = datos;
      if (ranking.poner({ partida, nombre, reputacion, fondo, estrellas }, fechaDeHoy())) avisar();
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

    /** Parte (0 a 1) de las misiones resueltas en una fase a medias; 0 si no está empezada o ya terminó. */
    avanceDeFase: (id) => datos.enCurso[id]?.avance ?? 0,

    /** Anota ese avance. Nunca baja: al retomar la fase, sus misiones resueltas se repasan desde la primera. */
    anotarAvance(id, fraccion) {
      const enCurso = datos.enCurso[id];
      if (!enCurso || fraccion <= (enCurso.avance ?? 0)) return;
      enCurso.avance = fraccion;
      guardar();
    },

    reiniciar() {
      datos = inicial(datos.perfil); // las insignias son del jugador, no de la partida
      guardar();
    },

    /** Pasa a la partida de `nuevaClave` (otro jugador); con null, a una nueva solo en memoria (nadie jugando). */
    cambiarPartida(nuevaClave) {
      if (clave) partidasJugadas.set(clave, datos);
      clave = nuevaClave;
      datos = partidaDe(clave);
      fijarIdDePartida();
      avisar();
    },

    /** Nombre, fases terminadas y reputación de la partida de un jugador, sin cambiar de partida. */
    resumenDePartida(otraClave) {
      const { perfil, capitulos, reputacion } = otraClave === clave ? datos : partidaDe(otraClave);
      return { nombre: perfil.nombre, fases: Object.keys(capitulos).length, reputacion };
    },

    suscribir(fn) {
      oyentes.add(fn);
      return () => oyentes.delete(fn);
    },
  };
  fijarIdDePartida();
  return api;
}
