import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sumaRiemann } from '../js/core/riemann.js';
import {
  TERRENO,
  liquidarMedicion,
  reputacionMedicion,
  COSTO_MEDICION,
  PRECIO_HECTAREA,
  puntoDeMuestraTex,
  esMedicionOptima,
} from '../js/capitulos/cap1-topografia/logica.js';

test('el área exacta del terreno coincide con la suma de Riemann para n grande', () => {
  const { f, a, b, areaExacta } = TERRENO;
  assert.ok(Math.abs(sumaRiemann(f, a, b, 4000, 'medio') - areaExacta) < 1e-6);
  assert.equal(areaExacta, 52 / 3);
});

test('F es antiderivada de f y F(b) − F(a) da el área exacta (TFC)', () => {
  const { f, F, a, b, areaExacta } = TERRENO;
  for (const x of [0.5, 1.7, 3.2]) {
    const h = 1e-5;
    assert.ok(Math.abs((F(x + h) - F(x - h)) / (2 * h) - f(x)) < 1e-6);
  }
  assert.ok(Math.abs(F(b) - F(a) - areaExacta) < 1e-12);
});

test('liquidarMedicion cobra las mediciones y la diferencia de área', () => {
  const r = liquidarMedicion({ estimado: 19, n: 10 });
  assert.equal(r.costoMediciones, 10 * COSTO_MEDICION);
  assert.ok(Math.abs(r.errorHa - (19 - 52 / 3)) < 1e-12);
  assert.ok(Math.abs(r.penalizacion - Math.abs(19 - 52 / 3) * PRECIO_HECTAREA) < 1e-9);
  assert.equal(r.tipo, 'sobreestimado');
  assert.ok(Math.abs(r.total - (r.costoMediciones + r.penalizacion)) < 1e-9);
});

test('liquidarMedicion distingue subestimación y estimación casi exacta', () => {
  assert.equal(liquidarMedicion({ estimado: 15, n: 4 }).tipo, 'subestimado');
  assert.equal(liquidarMedicion({ estimado: 52 / 3 + 0.001, n: 4 }).tipo, 'exacto');
});

test('la mejor decisión es el punto medio con pocos rectángulos (decisión con matemáticas)', () => {
  const { f, a, b } = TERRENO;
  const costo = (n, m) => liquidarMedicion({ estimado: sumaRiemann(f, a, b, n, m), n }).total;
  assert.ok(costo(5, 'medio') < costo(16, 'derecha'));
  assert.ok(costo(5, 'medio') < costo(40, 'medio'));
});

test('reputacionMedicion premia gastar poco y nunca es negativa', () => {
  assert.equal(reputacionMedicion(0), 250);
  assert.equal(reputacionMedicion(3.3), 217);
  assert.equal(reputacionMedicion(100), 0);
});

test('la fórmula de Riemann muestra el punto de muestra de cada método', () => {
  assert.equal(puntoDeMuestraTex('izquierda'), 'x_{i-1}');
  assert.equal(puntoDeMuestraTex('derecha'), 'x_i');
  assert.equal(puntoDeMuestraTex('medio'), '\\bar{x}_i');
  assert.throws(() => puntoDeMuestraTex('trapecio'), RangeError);
});

test('la medición es óptima si cuesta a lo sumo $1 M más que la mejor posible', () => {
  assert.equal(esMedicionOptima({ total: 5 }, { total: 4.2 }), true);
  assert.equal(esMedicionOptima({ total: 5.2 }, { total: 4.2 }), true);
  assert.equal(esMedicionOptima({ total: 5.3 }, { total: 4.2 }), false);
});
