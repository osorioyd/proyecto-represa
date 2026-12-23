// Sistema de recompensas: rachas, rangos, objetivos (estrellas) e insignias.
// Módulo puro (sin DOM): la interfaz solo lee estas reglas. Probado en tests/recompensas.test.js.

import { ETAPA_FINAL } from './obra.js';

const ESTRELLAS_POR_FASE = 3;
const ESTRELLAS_MAXIMAS = ETAPA_FINAL * ESTRELLAS_POR_FASE;

/** Motivo con que se anotan las pistas en la bitácora (permite saber si una fase se hizo sin ayuda). */
export const MOTIVO_PISTA = 'Pista';

// ---------- Racha ----------

/** Aciertos seguidos al primer intento y sin pista que activan cada multiplicador de reputación. */
const NIVELES_RACHA = Object.freeze([
  { desde: 6, multiplicador: 2 },
  { desde: 3, multiplicador: 1.5 },
]);

export function multiplicadorRacha(racha) {
  return NIVELES_RACHA.find((nivel) => racha >= nivel.desde)?.multiplicador ?? 1;
}

/** La racha crece con cada acierto limpio (primer intento, sin pista) y se reinicia con cualquier fallo o pista. */
export function siguienteRacha(racha, { acierto, intentos, pista }) {
  return acierto && intentos === 1 && !pista ? racha + 1 : 0;
}

export const aplicarRacha = (puntosBase, racha) => Math.round(puntosBase * multiplicadorRacha(racha));

// ---------- Rangos ----------

export const RANGOS = Object.freeze([
  { id: 'practicante', nombre: 'Practicante', desde: 0 },
  { id: 'auxiliar', nombre: 'Auxiliar de obra', desde: 1000 },
  { id: 'residente', nombre: 'Residente de obra', desde: 3000 },
  { id: 'ingeniero', nombre: 'Ingeniero(a) de obra', desde: 5500 },
  { id: 'director', nombre: 'Director(a) de obra', desde: 8500 },
]);

/** Rango alcanzado con la reputación, el siguiente y qué tanto falta para llegar a él (progreso de 0 a 1). */
export function rangoPorReputacion(reputacion) {
  const indice = RANGOS.findLastIndex((r) => reputacion >= r.desde);
  const actual = RANGOS[Math.max(0, indice)];
  const siguiente = RANGOS[indice + 1] ?? null;
  if (!siguiente) return { actual, siguiente, progreso: 1, faltan: 0 };
  const tramo = siguiente.desde - actual.desde;
  return { actual, siguiente, progreso: (reputacion - actual.desde) / tramo, faltan: siguiente.desde - reputacion };
}

// ---------- Objetivos de cada fase (estrellas) ----------

/** Pérdidas máximas (M COP) para la estrella de eficiencia. */
export const UMBRAL_EFICIENCIA = 8;

export const OBJETIVOS = Object.freeze([
  { id: 'terminar', texto: 'Termina la fase' },
  { id: 'decision', texto: 'Toma la decisión óptima' },
  { id: 'eficiencia', texto: `Pierde como máximo $${UMBRAL_EFICIENCIA} M` },
]);

export function objetivosCumplidos({ perdidas, decisionOptima }) {
  return { terminar: true, decision: Boolean(decisionOptima), eficiencia: perdidas <= UMBRAL_EFICIENCIA };
}

export const estrellasPorObjetivos = (cumplidos) => OBJETIVOS.filter((o) => cumplidos[o.id]).length;

// ---------- Insignias ----------

const fases = ({ capitulos }) => Object.entries(capitulos ?? {});
const totalFases = (c) => fases(c).length;
const algunaFase = (c, condicion) => fases(c).some(([, resumen]) => condicion(resumen));
const contarFases = (c, condicion) => fases(c).filter(([, resumen]) => condicion(resumen)).length;
/** Estrellas de toda la obra: la suma de las de cada fase terminada. Recibe { capitulos }. */
export const estrellasTotales = (c) => fases(c).reduce((total, [, resumen]) => total + (resumen.estrellas ?? 0), 0);
const usoPistas = ({ bitacora }, capitulo) => (bitacora ?? []).some(
  (r) => r.capitulo === capitulo && typeof r.motivo === 'string' && r.motivo.startsWith(MOTIVO_PISTA),
);

/**
 * Catálogo de insignias. `cumple` recibe { capitulos, bitacora, mejorRacha, reputacion } de la partida.
 * El orden es el de la vitrina del mapa.
 */
export const LOGROS = Object.freeze([
  { id: 'primera-fase', nombre: 'Primera piedra', descripcion: 'Termina tu primera fase.', cumple: (c) => totalFases(c) >= 1 },
  { id: 'tres-estrellas', nombre: 'Tres estrellas', descripcion: 'Cumple los tres objetivos de una fase.', cumple: (c) => algunaFase(c, (r) => r.estrellas >= ESTRELLAS_POR_FASE) },
  { id: 'decision-optima', nombre: 'Ojo de ingeniero', descripcion: 'Toma tu primera decisión óptima.', cumple: (c) => algunaFase(c, (r) => r.decisionOptima) },
  { id: 'sin-pistas', nombre: 'Sin ayuda', descripcion: 'Termina una fase sin pedir pistas.', cumple: (c) => fases(c).some(([id]) => !usoPistas(c, id)) },
  { id: 'presupuesto-de-hierro', nombre: 'Presupuesto de hierro', descripcion: 'Termina una fase sin perder un peso.', cumple: (c) => algunaFase(c, (r) => r.perdidas === 0) },
  { id: 'en-racha', nombre: 'En racha', descripcion: 'Encadena 5 aciertos limpios.', cumple: (c) => c.mejorRacha >= 5 },
  { id: 'imparable', nombre: 'Imparable', descripcion: 'Encadena 10 aciertos limpios.', cumple: (c) => c.mejorRacha >= 10 },
  { id: 'residente', nombre: 'Residente de obra', descripcion: 'Alcanza el rango de residente.', cumple: (c) => c.reputacion >= RANGOS[2].desde },
  { id: 'media-represa', nombre: 'Media represa', descripcion: 'Termina tres fases.', cumple: (c) => totalFases(c) >= ETAPA_FINAL / 2 },
  { id: 'represa-inaugurada', nombre: 'Represa inaugurada', descripcion: 'Termina las seis fases.', cumple: (c) => totalFases(c) >= ETAPA_FINAL },
  { id: 'decisiones-perfectas', nombre: 'Decisiones perfectas', descripcion: 'Toma la decisión óptima en las seis fases.', cumple: (c) => contarFases(c, (r) => r.decisionOptima) >= ETAPA_FINAL },
  { id: 'obra-perfecta', nombre: 'Obra perfecta', descripcion: `Consigue las ${ESTRELLAS_MAXIMAS} estrellas.`, cumple: (c) => estrellasTotales(c) >= ESTRELLAS_MAXIMAS },
]);

export { ESTRELLAS_MAXIMAS };

/** Insignias que se cumplen ahora y aún no estaban en `desbloqueados` ({ id: fecha }). */
export function logrosNuevos(contexto, desbloqueados) {
  return LOGROS.filter((l) => !desbloqueados[l.id] && l.cumple(contexto)).map((l) => l.id);
}
