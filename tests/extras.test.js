import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sumaRiemann } from '../js/core/riemann.js';
import {
  IMPREVISTOS,
  ENCARGOS,
  EXTRAS,
  RELOJ_IMPREVISTO,
  INTENTOS_EXTRA,
  bonoDe,
  extrasDesbloqueados,
  estadoDeExtra,
  segundosRestantes,
} from '../js/core/extras.js';

const cerca = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const integralNumerica = ({ f, a, b }) => sumaRiemann(f, a, b, 20000, 'medio');
const CAPITULOS = ['cap1', 'cap2', 'cap3', 'cap4', 'cap5', 'cap6'];

test('hay un imprevisto entre cada par de capítulos (5) y un encargo por capítulo (6), con ids únicos', () => {
  assert.deepEqual(IMPREVISTOS.map((e) => e.tras), CAPITULOS.slice(0, 5));
  assert.deepEqual(ENCARGOS.map((e) => e.tras), CAPITULOS);
  const ids = EXTRAS.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const extra of EXTRAS) {
    assert.ok(Array.isArray(extra.enunciado) && extra.enunciado.length > 0, extra.id);
    assert.ok(Number.isFinite(extra.esperado), extra.id);
    assert.match(extra.titulo, /\S/);
  }
  for (const encargo of ENCARGOS) assert.match(encargo.quien, /\S/);
});

test('la respuesta de cada extra es la integral que plantea', () => {
  for (const extra of EXTRAS.filter((e) => e.integral)) {
    assert.ok(cerca(integralNumerica(extra.integral), extra.esperado, 1e-5), extra.id);
  }
  const limnimetro = IMPREVISTOS.find((e) => !e.integral); // F(x) = ∫₀ˣ (3t² + 1) dt → F′(2) = 3·2² + 1
  assert.equal(limnimetro.esperado, 13);
  assert.ok(cerca(ENCARGOS[1].esperado, 40 * (1 - Math.exp(-1))));
  assert.ok(cerca(IMPREVISTOS[4].esperado, 9 * Math.PI));
});

test('los bonos: imprevisto $2 M y 100 de reputación; encargo $1 M y 80', () => {
  assert.deepEqual(bonoDe(IMPREVISTOS[0]), { fondo: 2, reputacion: 100 });
  assert.deepEqual(bonoDe(ENCARGOS[0]), { fondo: 1, reputacion: 80 });
});

test('cada extra se desbloquea al terminar su capítulo', () => {
  assert.deepEqual(extrasDesbloqueados({}), []);
  assert.deepEqual(extrasDesbloqueados(null), []);
  const trasDos = extrasDesbloqueados({ cap1: { estrellas: 3 }, cap2: { estrellas: 1 } }).map((e) => e.id);
  assert.deepEqual(trasDos.sort(), [IMPREVISTOS[0].id, IMPREVISTOS[1].id, ENCARGOS[0].id, ENCARGOS[1].id].sort());
  assert.equal(extrasDesbloqueados(Object.fromEntries(CAPITULOS.map((c) => [c, {}]))).length, 11);
});

test('el reloj del imprevisto corre desde que empieza, aunque se salga o se recargue', () => {
  const imprevisto = IMPREVISTOS[0];
  const encargo = ENCARGOS[0];
  assert.equal(segundosRestantes(imprevisto, undefined, 0), RELOJ_IMPREVISTO);
  assert.equal(segundosRestantes(imprevisto, { inicio: 1000, intentos: 0 }, 31000), RELOJ_IMPREVISTO - 30);
  assert.equal(segundosRestantes(imprevisto, { inicio: 0, intentos: 0 }, 999999), 0);
  assert.equal(segundosRestantes(encargo, { inicio: 0, intentos: 0 }, 999999), Infinity, 'los encargos no tienen reloj');
});

test('estado de un extra: nuevo, en curso, ganado o perdido (por resultado, intentos o tiempo)', () => {
  const imprevisto = IMPREVISTOS[0];
  const encargo = ENCARGOS[0];
  assert.equal(estadoDeExtra(imprevisto, undefined, 0), 'nuevo');
  assert.equal(estadoDeExtra(imprevisto, { inicio: 0, intentos: 1 }, 10000), 'en-curso');
  assert.equal(estadoDeExtra(imprevisto, { inicio: 0, intentos: 1 }, (RELOJ_IMPREVISTO + 1) * 1000), 'perdido');
  assert.equal(estadoDeExtra(encargo, { inicio: 0, intentos: INTENTOS_EXTRA }, 10), 'perdido');
  assert.equal(estadoDeExtra(encargo, { inicio: 0, intentos: 1, resultado: 'ganado' }, 10), 'ganado');
  assert.equal(estadoDeExtra(imprevisto, { inicio: 0, intentos: 0, resultado: 'ganado' }, 1e9), 'ganado', 'lo ganado no se pierde con el tiempo');
});
