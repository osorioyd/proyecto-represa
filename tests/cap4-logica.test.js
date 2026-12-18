import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sumaRiemann } from '../js/core/riemann.js';
import {
  VASO,
  CANAL,
  CAMINO,
  CABLE,
  PEDIDO,
  COSTO_METRO_SOBRANTE,
  COSTO_METRO_FALTANTE,
  COSTO_PEDIDO_URGENTE,
  REP_PEDIDO_OPTIMO,
  cableRequerido,
  pedidoOptimo,
  liquidarPedido,
  reputacionPedido,
} from '../js/capitulos/cap4-embalse/logica.js';

const cerca = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const integralNumerica = (f, a, b, n = 20000) => sumaRiemann(f, a, b, n, 'medio');
const longitudDeArco = (derivada, a, b) => integralNumerica((x) => Math.sqrt(1 + derivada(x) ** 2), a, b);
const derivadaNumerica = (f, x, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h);

test('el vaso del embalse: el agua (y = 9) corta el valle en x = ±6 y el área entre ambos es 72 m²', () => {
  const { piso, nivel, a, b, area } = VASO;
  assert.equal(piso(a), nivel);
  assert.equal(piso(b), nivel);
  assert.equal(area, 72);
  assert.ok(cerca(integralNumerica((x) => nivel - piso(x), a, b), area));
});

test('el canal: la superficie interior queda sobre la exterior entre x = ±4 y el concreto mide 16/3 m²', () => {
  const { interior, exterior, a, b, area } = CANAL;
  assert.equal(interior(a), exterior(a));
  assert.equal(interior(b), exterior(b));
  for (const x of [-3.5, 0, 2.2]) assert.ok(interior(x) > exterior(x));
  assert.ok(cerca(integralNumerica((x) => interior(x) - exterior(x), a, b), area));
  assert.ok(cerca(area, 16 / 3, 1e-12));
});

test('el camino de las torres: f\'(x) = √x y su longitud de arco es 14/3, más que la cuerda', () => {
  const { f, derivada, a, b, longitud, cuerda } = CAMINO;
  for (const x of [0.4, 1.7, 2.9]) assert.ok(cerca(derivadaNumerica(f, x), derivada(x), 1e-6));
  assert.ok(cerca(longitudDeArco(derivada, a, b), longitud, 1e-5));
  assert.ok(cerca(longitud, 14 / 3, 1e-12));
  assert.ok(cerca(cuerda, Math.hypot(b - a, f(b) - f(a)), 1e-12));
  assert.ok(cuerda < longitud);
});

test('el cable: cada vano mide 20(e − 1/e) ≈ 47,008 m y 1 + f\'² es un cuadrado perfecto', () => {
  const { f, derivada, desde, hasta, longitudVano, vano } = CABLE;
  for (const x of [-13, 4, 17]) {
    assert.ok(cerca(derivadaNumerica(f, x), derivada(x), 1e-6));
    assert.ok(cerca(1 + derivada(x) ** 2, ((Math.exp(x / 20) + Math.exp(-x / 20)) / 2) ** 2, 1e-12));
  }
  assert.ok(cerca(longitudDeArco(derivada, desde, hasta), longitudVano, 1e-5));
  assert.ok(cerca(longitudVano, 20 * (Math.E - 1 / Math.E), 1e-12));
  assert.equal(vano, hasta - desde);
  assert.equal(f(desde), f(hasta), 'las dos torres quedan a la misma altura');
});

test('el pedido óptimo es la longitud de arco de los 3 vanos redondeada hacia arriba (142 m)', () => {
  assert.ok(cerca(cableRequerido(), 3 * CABLE.longitudVano, 1e-12));
  assert.equal(pedidoOptimo(), 142);
  assert.ok(pedidoOptimo() >= PEDIDO.min && pedidoOptimo() <= PEDIDO.max);
});

test('pedir el óptimo no cuesta nada y da reputación', () => {
  const liq = liquidarPedido(142);
  assert.equal(liq.tipo, 'justo');
  assert.equal(liq.costo, 0);
  assert.equal(liq.esOptimo, true);
  assert.equal(reputacionPedido(liq), REP_PEDIDO_OPTIMO);
});

test('si falta cable se paga el pedido urgente más cada metro faltante', () => {
  const liq = liquidarPedido(120); // la distancia en línea recta entre las torres
  assert.equal(liq.tipo, 'falta');
  assert.ok(cerca(liq.diferencia, cableRequerido() - 120, 1e-12));
  assert.ok(cerca(liq.costo, COSTO_PEDIDO_URGENTE + liq.diferencia * COSTO_METRO_FALTANTE, 1e-12));
  assert.equal(reputacionPedido(liq), 0);
  assert.equal(liquidarPedido(141).tipo, 'falta', 'redondear hacia abajo deja el cable corto');
  assert.ok(liquidarPedido(141).costo > COSTO_PEDIDO_URGENTE);
});

test('si sobra cable se pagan los metros por encima del pedido óptimo', () => {
  const liq = liquidarPedido(160);
  assert.equal(liq.tipo, 'sobra');
  assert.equal(liq.diferencia, 18);
  assert.ok(cerca(liq.costo, 18 * COSTO_METRO_SOBRANTE, 1e-12));
  assert.equal(liq.esOptimo, false);
});

test('el pedido debe ser un número entero de metros dentro del rango', () => {
  for (const malo of [PEDIDO.min - 1, PEDIDO.max + 1, 141.5, Number.NaN, '142']) {
    assert.throws(() => liquidarPedido(malo), RangeError);
  }
});
