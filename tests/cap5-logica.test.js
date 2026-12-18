import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sumaRiemann } from '../js/core/riemann.js';
import {
  CUENCO,
  TOBERA,
  VALVULA,
  DISENOS,
  VOLUMEN_HIDRONEUMATICO,
  COSTO_LAMINA,
  REP_TANQUE_OPTIMO,
  volumenDiseno,
  superficieDiseno,
  disenoOptimo,
  liquidarDiseno,
  reputacionDiseno,
} from '../js/capitulos/cap5-tanques/logica.js';

const cerca = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const integralNumerica = (f, a, b, n = 20000) => sumaRiemann(f, a, b, n, 'medio');
const derivadaNumerica = (f, x, h = 1e-6) => (f(x + h) - f(x - h)) / (2 * h);

test('el cuenco del tanque (discos): cada disco tiene área πx y el volumen es 8π', () => {
  const { R, area, a, b, volumen } = CUENCO;
  for (const x of [0.5, 2, 3.7]) assert.ok(cerca(area(x), Math.PI * R(x) ** 2, 1e-12));
  assert.ok(cerca(integralNumerica(area, a, b), volumen));
  assert.ok(cerca(volumen, 8 * Math.PI, 1e-12));
});

test('la tobera (arandelas): R = x por fuera, r = x² por dentro y el volumen es 2π/15', () => {
  const { R, r, a, b, integrando, volumen } = TOBERA;
  assert.equal(R(a), r(a));
  assert.equal(R(b), r(b));
  for (const x of [0.2, 0.5, 0.9]) {
    assert.ok(R(x) > r(x), 'el radio exterior es el mayor');
    assert.ok(cerca(integrando(x), R(x) ** 2 - r(x) ** 2, 1e-12));
  }
  assert.ok(cerca(Math.PI * integralNumerica(integrando, a, b), volumen));
  assert.ok(cerca(volumen, (2 * Math.PI) / 15, 1e-12));
});

test('la válvula esférica (superficie): f·√(1 + f′²) = 1 y el área es 4π', () => {
  const { f, derivada, a, b, superficie } = VALVULA;
  for (const x of [-0.6, 0.2, 0.7]) {
    assert.ok(cerca(derivadaNumerica(f, x), derivada(x), 1e-6));
    assert.ok(cerca(f(x) * Math.sqrt(1 + derivada(x) ** 2), 1, 1e-12));
  }
  assert.ok(cerca(2 * Math.PI * integralNumerica((x) => f(x) * Math.sqrt(1 + derivada(x) ** 2), a, b), superficie));
  assert.ok(cerca(superficie, 4 * Math.PI, 1e-12));
});

test('los tres diseños del tanque hidroneumático guardan el mismo volumen (36π m³)', () => {
  assert.ok(cerca(VOLUMEN_HIDRONEUMATICO, 36 * Math.PI, 1e-12));
  assert.equal(DISENOS.length, 3);
  for (const d of DISENOS) assert.ok(cerca(volumenDiseno(d), VOLUMEN_HIDRONEUMATICO, 1e-9), d.id);
});

test('la esfera es el diseño con menos lámina: 36π m² frente a 42π y 44π', () => {
  const superficies = Object.fromEntries(DISENOS.map((d) => [d.id, superficieDiseno(d) / Math.PI]));
  assert.ok(cerca(superficies.esfera, 36, 1e-9));
  assert.ok(cerca(superficies['cilindro-compacto'], 42, 1e-9));
  assert.ok(cerca(superficies['cilindro-esbelto'], 44, 1e-9));
  assert.equal(disenoOptimo().id, 'esfera');
});

test('elegir la esfera no cuesta nada y da reputación', () => {
  const liq = liquidarDiseno('esfera');
  assert.equal(liq.costo, 0);
  assert.equal(liq.esOptimo, true);
  assert.equal(reputacionDiseno(liq), REP_TANQUE_OPTIMO);
});

test('un cilindro paga cada m² de lámina por encima de la esfera', () => {
  const liq = liquidarDiseno('cilindro-compacto');
  assert.ok(cerca(liq.exceso, 6 * Math.PI, 1e-9));
  assert.ok(cerca(liq.costo, 6 * Math.PI * COSTO_LAMINA, 1e-9));
  assert.equal(liq.esOptimo, false);
  assert.equal(reputacionDiseno(liq), 0);
  assert.ok(cerca(liquidarDiseno('cilindro-esbelto').exceso, 8 * Math.PI, 1e-9));
});

test('un diseño desconocido es un error', () => {
  assert.throws(() => liquidarDiseno('cubo'), RangeError);
});
