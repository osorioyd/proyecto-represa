import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sumaRiemann } from '../js/core/riemann.js';
import {
  PERFIL,
  NIVEL,
  COSTO_DESBALANCE,
  REP_NIVEL_OPTIMO,
  desbalance,
  nivelEquilibrio,
  liquidarNivel,
  reputacionNivel,
  CALIBRACION,
  ANCLAJE,
  DRENAJE,
  SINTESIS,
} from '../js/capitulos/cap3-planos/logica.js';

const cerca = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const integralNumerica = (f, a, b, n = 20000) => sumaRiemann(f, a, b, n, 'medio');

test('el área bajo el perfil del lecho es 15 m² y F es su antiderivada (TFC)', () => {
  const { f, F, a, b, area } = PERFIL;
  assert.equal(area, 15);
  assert.ok(cerca(integralNumerica(f, a, b), area));
  assert.ok(cerca(F(b) - F(a), area, 1e-12));
  for (const x of [0.7, 2.9, 5.2]) {
    const h = 1e-5;
    assert.ok(cerca((F(x + h) - F(x - h)) / (2 * h), f(x), 1e-6));
  }
});

test('el nivel de equilibrio compensa corte y relleno: ∫(p − h) dx = 0', () => {
  const h = nivelEquilibrio();
  assert.equal(h, 2.5);
  assert.ok(cerca(integralNumerica((x) => PERFIL.f(x) - h, PERFIL.a, PERFIL.b), 0));
  assert.ok(h >= NIVEL.min && h <= NIVEL.max && Number.isInteger((h - NIVEL.min) / NIVEL.paso), 'el óptimo se puede elegir en el control');
});

test('el desbalance es positivo si sobra tierra y negativo si falta', () => {
  assert.equal(desbalance(2.5), 0);
  assert.equal(desbalance(2), 3); // nivel bajo: se corta más de lo que se rellena
  assert.equal(desbalance(3), -3); // nivel alto: hay que traer tierra
});

test('liquidarNivel cobra el desbalance y premia solo el nivel de equilibrio', () => {
  const optimo = liquidarNivel(2.5);
  assert.deepEqual([optimo.costo, optimo.tipo, optimo.esOptimo], [0, 'equilibrio', true]);
  assert.equal(reputacionNivel(optimo), REP_NIVEL_OPTIMO);

  const alto = liquidarNivel(3);
  assert.equal(alto.tipo, 'falta');
  assert.ok(cerca(alto.costo, 3 * COSTO_DESBALANCE));
  assert.equal(reputacionNivel(alto), 0);

  const bajo = liquidarNivel(1);
  assert.equal(bajo.tipo, 'sobra');
  assert.ok(cerca(bajo.costo, 9 * COSTO_DESBALANCE));
  assert.throws(() => liquidarNivel(7), RangeError);
});

test('calibración: V′(t) es el caudal (TFC parte 1) y V(2) se calcula con los nuevos límites', () => {
  const { caudal, V, limitesU, volumen } = CALIBRACION;
  assert.deepEqual(limitesU, [0, 4]);
  assert.ok(cerca(volumen, 3 * (1 - Math.exp(-4))));
  assert.ok(cerca(integralNumerica(caudal, 0, 2), volumen));
  for (const t of [0.5, 1.4]) {
    const h = 1e-5;
    assert.ok(cerca((V(t + h) - V(t - h)) / (2 * h), caudal(t), 1e-6));
  }
});

test('anclaje: por partes con límites, [uv] y la integral residual usan los mismos límites', () => {
  const { f, a, b, terminoUV, valor } = ANCLAJE;
  assert.equal(a, 1);
  assert.equal(b, Math.E);
  assert.ok(cerca(terminoUV, Math.E ** 2 / 2));
  assert.ok(cerca(valor, (Math.E ** 2 + 1) / 4));
  assert.ok(cerca(integralNumerica(f, a, b), valor));
});

test('drenaje y síntesis coinciden con la integración numérica', () => {
  assert.ok(cerca(DRENAJE.valor, 0.5 * Math.log(1.5)));
  assert.ok(cerca(integralNumerica(DRENAJE.f, DRENAJE.a, DRENAJE.b), DRENAJE.valor));
  assert.deepEqual(SINTESIS.limitesU, [1, 2]);
  assert.ok(cerca(SINTESIS.valor, 2 * Math.E ** 2));
  assert.ok(cerca(integralNumerica(SINTESIS.f, SINTESIS.a, SINTESIS.b), SINTESIS.valor, 1e-5));
});
