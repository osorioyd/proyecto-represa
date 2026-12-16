import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseNumero,
  verificarNumero,
  quitarConstante,
  verificarEquivalencia,
  verificarAntiderivada,
} from '../js/core/respuestas.js';

// Compilador de prueba: sintaxis JS con ^ como potencia. En el navegador se usa math.js.
const compilar = (expr) => {
  const js = expr.replace(/\^/g, '**');
  // eslint-disable-next-line no-new-func
  const fn = new Function('scope', `with (scope) { with (Math) { return (${js}); } }`);
  fn({ x: 1, n: 1, i: 1 }); // lanza si la sintaxis es inválida
  return (scope) => fn(scope);
};

test('parseNumero acepta enteros, decimales con punto o coma y fracciones', () => {
  assert.equal(parseNumero('3'), 3);
  assert.equal(parseNumero(' -1.5 '), -1.5);
  assert.equal(parseNumero('2,5'), 2.5);
  assert.equal(parseNumero('8/3'), 8 / 3);
  assert.equal(parseNumero('-16/6'), -16 / 6);
  assert.ok(Number.isNaN(parseNumero('')));
  assert.ok(Number.isNaN(parseNumero('abc')));
  assert.ok(Number.isNaN(parseNumero('1/0')));
});

test('verificarNumero acepta valores dentro de la tolerancia relativa', () => {
  assert.equal(verificarNumero('8/3', 8 / 3).ok, true);
  assert.equal(verificarNumero('2.667', 8 / 3).ok, true);
  assert.equal(verificarNumero('2,6667', 8 / 3).ok, true);
  assert.equal(verificarNumero('2.5', 8 / 3).ok, false);
  const vacio = verificarNumero('   ', 8 / 3);
  assert.equal(vacio.ok, false);
  assert.equal(vacio.motivo, 'formato');
});

test('quitarConstante elimina la constante de integración sin tocar funciones', () => {
  assert.equal(quitarConstante('x^3 - 2*x^2 + C'), 'x^3 - 2*x^2');
  assert.equal(quitarConstante('C + x^2'), 'x^2');
  assert.equal(quitarConstante('x^2 + c'), 'x^2');
  assert.equal(quitarConstante('cos(x) + C'), 'cos(x)');
  assert.equal(quitarConstante('sec(x)^2'), 'sec(x)^2');
});

test('verificarEquivalencia compara expresiones en varios puntos de prueba', () => {
  const puntos = [{ n: 3 }, { n: 7 }, { n: 12.5 }];
  const ref = ({ n }) => 2 / n;
  assert.equal(verificarEquivalencia(compilar, '2/n', ref, puntos).ok, true);
  assert.equal(verificarEquivalencia(compilar, '4/(2*n)', ref, puntos).ok, true);
  assert.equal(verificarEquivalencia(compilar, '1/n', ref, puntos).ok, false);
  assert.equal(verificarEquivalencia(compilar, '2/(', ref, puntos).motivo, 'sintaxis');
});

test('verificarAntiderivada acepta cualquier forma equivalente y cualquier +C', () => {
  // f(x) = 3x² − 4x + 2 (ejemplo del Tema 1)
  const f = (x) => 3 * x * x - 4 * x + 2;
  assert.equal(verificarAntiderivada(compilar, 'x^3 - 2*x^2 + 2*x + C', f).ok, true);
  assert.equal(verificarAntiderivada(compilar, 'x^3 - 2*x^2 + 2*x + 7', f).ok, true);
  assert.equal(verificarAntiderivada(compilar, 'x*(x^2 - 2*x + 2)', f).ok, true);
  const mal = verificarAntiderivada(compilar, '6*x - 4', f);
  assert.equal(mal.ok, false);
  assert.equal(mal.motivo, 'no-coincide');
  assert.equal(verificarAntiderivada(compilar, '', f).motivo, 'formato');
});
