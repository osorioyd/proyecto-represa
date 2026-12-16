import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ETAPAS,
  ETAPA_FINAL,
  partesVisibles,
  partesNuevas,
  alturaMuro,
  nivelEmbalse,
  etapaDeAvance,
} from '../js/core/obra.js';

test('hay una etapa por fase más el terreno virgen (0 a 6)', () => {
  assert.equal(ETAPAS.length, 7);
  assert.equal(ETAPA_FINAL, 6);
  ETAPAS.forEach((e, i) => assert.equal(e.n, i));
});

test('el terreno virgen no tiene obras y cada fase agrega al menos una pieza', () => {
  assert.deepEqual(partesVisibles(0), []);
  for (let n = 1; n <= ETAPA_FINAL; n += 1) {
    assert.ok(partesNuevas(n).length > 0, `la etapa ${n} no agrega piezas`);
  }
});

test('las piezas aparecen en su fase y las temporales se retiran al terminar la obra', () => {
  assert.ok(partesVisibles(1).includes('estacas'));
  assert.ok(partesVisibles(2).includes('grua'));
  assert.ok(partesVisibles(5).includes('grua'));
  assert.ok(!partesVisibles(6).includes('grua'), 'la grúa se desmonta al inaugurar');
  assert.ok(partesVisibles(6).includes('compuertas'));
  assert.ok(partesVisibles(6).includes('lucesPueblo'));
});

test('partesNuevas solo lista lo que no existía en la etapa anterior', () => {
  const nuevas = partesNuevas(5);
  assert.ok(nuevas.includes('tanque'));
  assert.ok(!nuevas.includes('torres'));
});

test('el muro y el embalse crecen de forma monótona hasta la inauguración', () => {
  for (let n = 1; n <= ETAPA_FINAL; n += 1) {
    assert.ok(alturaMuro(n) >= alturaMuro(n - 1));
    assert.ok(nivelEmbalse(n) >= nivelEmbalse(n - 1));
  }
  assert.equal(alturaMuro(0), 0);
  assert.ok(nivelEmbalse(ETAPA_FINAL) < alturaMuro(ETAPA_FINAL), 'el agua no rebasa el muro');
});

test('etapaDeAvance cuenta las fases completadas en orden, sin saltos', () => {
  assert.equal(etapaDeAvance({}), 0);
  assert.equal(etapaDeAvance({ cap1: {} }), 1);
  assert.equal(etapaDeAvance({ cap1: {}, cap2: {} }), 2);
  assert.equal(etapaDeAvance({ cap1: {}, cap3: {} }), 1);
  assert.equal(etapaDeAvance({ cap2: {} }), 0);
});

test('valores fuera de rango se acotan entre 0 y la etapa final', () => {
  assert.deepEqual(partesVisibles(-3), []);
  assert.deepEqual(partesVisibles(99), partesVisibles(ETAPA_FINAL));
  assert.equal(alturaMuro(99), alturaMuro(ETAPA_FINAL));
});
