import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  paso, puntosMuestra, rectangulos, sumaRiemann, METODOS,
  indiceDeFranja, sumaEnPuntos, rectangulosEnPuntos, metodoDePuntos,
} from '../js/core/riemann.js';

const cuadrado = (x) => x * x;

test('paso calcula Δx = (b − a) / n', () => {
  assert.equal(paso(0, 2, 4), 0.5);
  assert.equal(paso(1, 4, 3), 1);
});

test('puntosMuestra usa el extremo izquierdo, derecho o el punto medio', () => {
  assert.deepEqual(puntosMuestra(0, 2, 4, 'izquierda'), [0, 0.5, 1, 1.5]);
  assert.deepEqual(puntosMuestra(0, 2, 4, 'derecha'), [0.5, 1, 1.5, 2]);
  assert.deepEqual(puntosMuestra(0, 2, 4, 'medio'), [0.25, 0.75, 1.25, 1.75]);
});

test('rectangulos devuelve bordes, punto de muestra y altura de cada rectángulo', () => {
  const r = rectangulos(cuadrado, 0, 2, 2, 'derecha');
  assert.equal(r.length, 2);
  assert.deepEqual(r[0], { x0: 0, x1: 1, xm: 1, altura: 1 });
  assert.deepEqual(r[1], { x0: 1, x1: 2, xm: 2, altura: 4 });
});

test('sumaRiemann coincide con el cálculo a mano (x² en [0,2], n = 4)', () => {
  // Derecha: 0.5·(0.25 + 1 + 2.25 + 4) = 3.75
  assert.equal(sumaRiemann(cuadrado, 0, 2, 4, 'derecha'), 3.75);
  // Izquierda: 0.5·(0 + 0.25 + 1 + 2.25) = 1.75
  assert.equal(sumaRiemann(cuadrado, 0, 2, 4, 'izquierda'), 1.75);
});

test('sumaRiemann converge a 8/3 (ejemplo del Tema 1) cuando n crece', () => {
  const exacto = 8 / 3;
  for (const metodo of METODOS) {
    const error = Math.abs(sumaRiemann(cuadrado, 0, 2, 2000, metodo) - exacto);
    assert.ok(error < 0.005, `${metodo}: error ${error}`);
  }
});

test('el punto medio es más preciso que los extremos para el mismo n', () => {
  const exacto = 8 / 3;
  const errMedio = Math.abs(sumaRiemann(cuadrado, 0, 2, 6, 'medio') - exacto);
  const errDerecha = Math.abs(sumaRiemann(cuadrado, 0, 2, 6, 'derecha') - exacto);
  assert.ok(errMedio < errDerecha);
});

test('rechaza n no entero o menor que 1 y métodos desconocidos', () => {
  assert.throws(() => sumaRiemann(cuadrado, 0, 2, 0, 'derecha'), RangeError);
  assert.throws(() => sumaRiemann(cuadrado, 0, 2, 2.5, 'derecha'), RangeError);
  assert.throws(() => sumaRiemann(cuadrado, 0, 2, 4, 'trapecio'), RangeError);
});

test('indiceDeFranja ubica un clic en su franja (el borde final cae en la última)', () => {
  assert.equal(indiceDeFranja(0, 4, 4, 0), 0);
  assert.equal(indiceDeFranja(0, 4, 4, 2.5), 2);
  assert.equal(indiceDeFranja(0, 4, 4, 4), 3);
  assert.equal(indiceDeFranja(0, 4, 4, -1), null);
  assert.equal(indiceDeFranja(0, 4, 4, 4.3), null);
});

test('con puntos libres, la suma y los rectángulos usan la altura en el punto elegido de cada franja', () => {
  const puntos = [0.25, 1, 1.5, 2];
  assert.equal(sumaEnPuntos(cuadrado, 0, 2, puntos), (0.0625 + 1 + 2.25 + 4) * 0.5);
  const rects = rectangulosEnPuntos(cuadrado, 0, 2, [0.25, null, 1.5, null]);
  assert.deepEqual(rects, [
    { x0: 0, x1: 0.5, xm: 0.25, altura: 0.0625 },
    { x0: 1, x1: 1.5, xm: 1.5, altura: 2.25 },
  ]);
});

test('los puntos de un método dan la misma suma que el método', () => {
  for (const metodo of METODOS) {
    const puntos = puntosMuestra(0, 4, 5, metodo);
    assert.ok(Math.abs(sumaEnPuntos(cuadrado, 0, 4, puntos) - sumaRiemann(cuadrado, 0, 4, 5, metodo)) < 1e-12);
    assert.equal(metodoDePuntos(0, 4, puntos), metodo);
  }
  assert.equal(metodoDePuntos(0, 4, [0.2, 1.2, 2.9, 3.5]), 'libre');
});

test('una suma con franjas sin medir o con un punto fuera de su franja es un error', () => {
  assert.throws(() => sumaEnPuntos(cuadrado, 0, 2, [0.25, null]), RangeError);
  assert.throws(() => sumaEnPuntos(cuadrado, 0, 2, [0.25, 0.4]), RangeError);
  assert.throws(() => sumaEnPuntos(cuadrado, 0, 2, []), RangeError);
});
