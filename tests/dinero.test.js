// El dinero del juego se cobra, se guarda y se muestra en décimas de millón.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enDecimas } from '../js/core/dinero.js';

test('enDecimas redondea a la décima de millón más cercana, sin restos de coma flotante', () => {
  assert.equal(enDecimas(3.28), 3.3);
  assert.equal(enDecimas(3.24), 3.2);
  assert.equal(enDecimas(0.1 + 0.2), 0.3);
  assert.equal(enDecimas(0), 0);
});

test('un medio exacto sube aunque la coma flotante lo guarde un poco por debajo (1,15 → 1,2)', () => {
  assert.equal(enDecimas(1.15), 1.2);
  assert.equal(enDecimas(1.25), 1.3);
});
