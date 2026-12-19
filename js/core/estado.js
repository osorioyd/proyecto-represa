// Estado global de la partida: fondo de contingencia (vida), reputación (puntaje) y progreso.
// Se guarda en el navegador del jugador; si el almacenamiento falla, el juego sigue en memoria.

export const FONDO_INICIAL = 100; // millones de pesos (M COP)
const CLAVE = 'represa.v1';

const LARGO_MAXIMO_NOMBRE = 40;

/** Perfil del jugador: insignias ({ id: fecha }), mejor racha y nombre para el certificado. Sobrevive a reiniciar. */
const perfilInicial = () => ({ logros: {}, mejorRacha: 0, nombre: '' });

function inicial(perfil = perfilInicial()) {
  // enCurso: progreso parcial de cada capítulo empezado y no terminado (preguntas y decisiones).
  return { fondo: FONDO_INICIAL, reputacion: 0, capitulos: {}, bitacora: [], enCurso: {}, perfil };
}

const esObjeto = (valor) => typeof valor === 'object' && valor !== null && !Array.isArray(valor);
const esProgresoValido = (enCurso) => esObjeto(enCurso) && esObjeto(enCurso.inicio) && esObjeto(enCurso.registros);
const limpiarNombre = (nombre) => nombre.trim().replace(/\s+/g, ' ').slice(0, LARGO_MAXIMO_NOMBRE).trim();
const soloObjetos = (lista) => (Array.isArray(lista) ? lista.filter(esObjeto) : []);
const capitulosValidos = (capitulos) => (esObjeto(capitulos)
  ? Object.fromEntries(Object.entries(capitulos).filter(([, resumen]) => esObjeto(resumen)))
  : {});
const fechaDeHoy = () => new Date().toISOString().slice(0, 10);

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

function leer(almacen) {
  try {
    const crudo = almacen?.getItem(CLAVE);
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
      perfil: sanearPerfil(datos.perfil),
    };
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
    get perfil() {
      const { logros, mejorRacha, nombre } = datos.perfil;
      return { logros: { ...logros }, mejorRacha, nombre };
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
      guardar();
    },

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
      datos = inicial(datos.perfil); // las insignias son del jugador, no de la partida
      guardar();
    },

    suscribir(fn) {
      oyentes.add(fn);
      return () => oyentes.delete(fn);
    },
  };
  return api;
}
