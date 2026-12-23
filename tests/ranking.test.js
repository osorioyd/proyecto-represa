import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLAVE_RANKING, MAX_RANKING, crearRanking, ordenarRanking } from '../js/core/ranking.js';

const almacenFalso = () => {
  const datos = new Map();
  return {
    getItem: (k) => (datos.has(k) ? datos.get(k) : null),
    setItem: (k, v) => datos.set(k, String(v)),
    removeItem: (k) => datos.delete(k),
  };
};
const obra = (partida, reputacion, extra = {}) => ({ partida, nombre: partida.toUpperCase(), reputacion, fondo: 50, estrellas: 12, ...extra });

test('el ranking ordena por reputación, luego por fondo, y guarda las 10 mejores', () => {
  const partidas = Array.from({ length: 12 }, (_, i) => ({ partida: `p${i}`, nombre: `J${i}`, reputacion: 1000 + (i % 4) * 100, fondo: 50 + i, estrellas: 9, fecha: '2026-12-22' }));
  const orden = ordenarRanking(partidas);
  assert.equal(orden.length, MAX_RANKING);
  for (let i = 1; i < orden.length; i += 1) {
    const [a, b] = [orden[i - 1], orden[i]];
    assert.ok(a.reputacion > b.reputacion || (a.reputacion === b.reputacion && a.fondo >= b.fondo));
  }
  assert.equal(orden[0].partida, 'p11');
  assert.equal(partidas.length, 12, 'no modifica la lista original');
});

test('una fila por partida: poner la actualiza sin duplicarla, conserva la fecha de la inauguración y dice si cambió', () => {
  const ranking = crearRanking(almacenFalso());
  assert.equal(ranking.poner(obra('ana', 2000), '2026-12-01'), true);
  assert.equal(ranking.poner(obra('ana', 2000), '2026-12-05'), false, 'sin cambios no hay nada que guardar');
  assert.equal(ranking.poner(obra('ana', 2080, { fondo: 51 }), '2026-12-05'), true);
  assert.deepEqual(ranking.filas, [{ ...obra('ana', 2080, { fondo: 51 }), fecha: '2026-12-01' }]);
});

test('renombrar cambia solo la fila de esa partida', () => {
  const ranking = crearRanking(almacenFalso());
  ranking.poner(obra('ana', 2000), '2026-12-01');
  ranking.poner(obra('leo', 1000), '2026-12-02');
  assert.equal(ranking.renombrar('ana', 'Ana Pérez'), true);
  assert.equal(ranking.renombrar('nadie', 'X'), false);
  assert.deepEqual(ranking.filas.map((f) => f.nombre), ['Ana Pérez', 'LEO']);
});

test('el ranking se guarda aparte y se recupera; las filas dañadas se descartan sin perder las válidas', () => {
  const almacen = almacenFalso();
  crearRanking(almacen).poner(obra('ana', 2000), '2026-12-01');
  assert.deepEqual(crearRanking(almacen).filas.map((f) => f.partida), ['ana']);
  almacen.setItem(CLAVE_RANKING, JSON.stringify([obra('a', 5, { fecha: '2026-12-01' }), 'x', null, { partida: 'b' }, obra('c', 9, { fecha: '2026-12-02', fondo: 'mucho' })]));
  assert.deepEqual(crearRanking(almacen).filas.map((f) => f.partida), ['a']);
  almacen.setItem(CLAVE_RANKING, '{no es json');
  assert.deepEqual(crearRanking(almacen).filas, []);
  const roto = { getItem: () => { throw new Error('bloqueado'); }, setItem: () => { throw new Error('bloqueado'); } };
  assert.doesNotThrow(() => crearRanking(roto).poner(obra('ana', 1), '2026-12-01'));
});

test('una obra que no entra entre las 10 mejores no cambia el ranking ni se guarda', () => {
  const ranking = crearRanking(almacenFalso());
  for (let i = 0; i < MAX_RANKING; i += 1) ranking.poner(obra(`p${i}`, 5000 + i), '2026-12-01');
  assert.equal(ranking.poner(obra('floja', 10), '2026-12-02'), false);
  assert.equal(ranking.filas.length, MAX_RANKING);
  assert.ok(!ranking.filas.some((f) => f.partida === 'floja'));
});
