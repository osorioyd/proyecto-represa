import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  RANGOS,
  LOGROS,
  OBJETIVOS,
  UMBRAL_EFICIENCIA,
  MOTIVO_PISTA,
  multiplicadorRacha,
  siguienteRacha,
  aplicarRacha,
  rangoPorReputacion,
  objetivosCumplidos,
  estrellasPorObjetivos,
  logrosNuevos,
  estrellasTotales,
} from '../js/core/recompensas.js';

test('la racha sube solo con aciertos al primer intento y sin pista; cualquier fallo o pista la reinicia', () => {
  assert.equal(siguienteRacha(2, { acierto: true, intentos: 1, pista: false }), 3);
  assert.equal(siguienteRacha(2, { acierto: true, intentos: 2, pista: false }), 0);
  assert.equal(siguienteRacha(4, { acierto: true, intentos: 1, pista: true }), 0);
  assert.equal(siguienteRacha(4, { acierto: false, intentos: 1, pista: false }), 0);
});

test('el multiplicador de la racha es ×1 hasta 2, ×1,5 desde 3 y ×2 desde 6', () => {
  assert.deepEqual([0, 1, 2, 3, 5, 6, 12].map(multiplicadorRacha), [1, 1, 1, 1.5, 1.5, 2, 2]);
  assert.equal(aplicarRacha(100, 3), 150);
  assert.equal(aplicarRacha(100, 6), 200);
  assert.equal(aplicarRacha(50, 0), 50);
});

test('el rango sale de la reputación, con el progreso hacia el siguiente', () => {
  assert.deepEqual(RANGOS.map((r) => r.desde), [0, 1000, 3000, 5500, 8500]);
  const inicial = rangoPorReputacion(0);
  assert.equal(inicial.actual.nombre, 'Practicante');
  assert.equal(inicial.siguiente.nombre, 'Auxiliar de obra');
  assert.equal(inicial.progreso, 0);
  const medio = rangoPorReputacion(2000);
  assert.equal(medio.actual.nombre, 'Auxiliar de obra');
  assert.equal(medio.progreso, 0.5);
  assert.equal(medio.faltan, 1000);
  const maximo = rangoPorReputacion(9000);
  assert.equal(maximo.actual.nombre, 'Director(a) de obra');
  assert.equal(maximo.siguiente, null);
  assert.equal(maximo.progreso, 1);
});

test('las tres estrellas son tres objetivos: terminar, decisión óptima y perder como máximo $8 M', () => {
  assert.deepEqual(OBJETIVOS.map((o) => o.id), ['terminar', 'decision', 'eficiencia']);
  assert.equal(UMBRAL_EFICIENCIA, 8);
  const perfecto = objetivosCumplidos({ perdidas: 8, decisionOptima: true });
  assert.deepEqual(perfecto, { terminar: true, decision: true, eficiencia: true });
  assert.equal(estrellasPorObjetivos(perfecto), 3);
  assert.equal(estrellasPorObjetivos(objetivosCumplidos({ perdidas: 2, decisionOptima: false })), 2);
  assert.equal(estrellasPorObjetivos(objetivosCumplidos({ perdidas: 8.01, decisionOptima: false })), 1);
});

const fase = (estrellas, perdidas, decisionOptima) => ({ estrellas, perdidas, decisionOptima, reputacion: 0, aciertos: 0, preguntas: 0 });
const sinNada = { capitulos: {}, bitacora: [], mejorRacha: 0, reputacion: 0 };

test('sin progreso no hay logros', () => {
  assert.deepEqual(logrosNuevos(sinNada, {}), []);
  assert.ok(LOGROS.length >= 10);
  for (const l of LOGROS) assert.ok(l.id && l.nombre && l.descripcion, l.id);
});

test('terminar la primera fase con tres estrellas, sin pérdidas y sin pistas da sus logros', () => {
  const contexto = { ...sinNada, capitulos: { cap1: fase(3, 0, true) } };
  const nuevos = logrosNuevos(contexto, {});
  for (const id of ['primera-fase', 'tres-estrellas', 'decision-optima', 'sin-pistas', 'presupuesto-de-hierro']) {
    assert.ok(nuevos.includes(id), id);
  }
  assert.ok(!nuevos.includes('represa-inaugurada'));
});

test('una pista en la fase quita el logro "sin pistas" de esa fase', () => {
  const contexto = {
    ...sinNada,
    capitulos: { cap1: fase(2, 3, false) },
    bitacora: [{ tipo: 'gasto', monto: 1.5, motivo: `${MOTIVO_PISTA}: cap1-p1`, capitulo: 'cap1' }],
  };
  assert.ok(!logrosNuevos(contexto, {}).includes('sin-pistas'));
});

test('los logros de racha y de rango dependen de la mejor racha y la reputación', () => {
  const nuevos = logrosNuevos({ ...sinNada, mejorRacha: 10, reputacion: 3000 }, {});
  assert.ok(nuevos.includes('en-racha'));
  assert.ok(nuevos.includes('imparable'));
  assert.ok(nuevos.includes('residente'));
});

test('la obra completa y perfecta da los logros finales', () => {
  const capitulos = Object.fromEntries(['cap1', 'cap2', 'cap3', 'cap4', 'cap5', 'cap6'].map((id) => [id, fase(3, 0, true)]));
  const nuevos = logrosNuevos({ ...sinNada, capitulos }, {});
  for (const id of ['media-represa', 'represa-inaugurada', 'decisiones-perfectas', 'obra-perfecta']) assert.ok(nuevos.includes(id), id);
});

test('un logro ya desbloqueado no se vuelve a anunciar', () => {
  const contexto = { ...sinNada, capitulos: { cap1: fase(1, 30, false) } };
  assert.ok(logrosNuevos(contexto, {}).includes('primera-fase'));
  assert.ok(!logrosNuevos(contexto, { 'primera-fase': '2026-12-19' }).includes('primera-fase'));
});

test('las estrellas de la obra suman las de cada fase terminada (el ranking guarda este total)', () => {
  assert.equal(estrellasTotales({ capitulos: { cap1: { estrellas: 3 }, cap2: { estrellas: 1 }, cap3: {} } }), 4);
  assert.equal(estrellasTotales({}), 0);
});
