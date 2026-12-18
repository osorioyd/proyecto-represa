import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sumaRiemann } from '../js/core/riemann.js';
import {
  COMPUERTA,
  RESORTE,
  MERCADO,
  CONTRATOS,
  OFERTAS,
  REP_OFERTA_OPTIMA,
  valorPresente,
  valorNominal,
  ofertaOptima,
  liquidarOferta,
  reputacionOferta,
} from '../js/capitulos/cap6-negocio/logica.js';

const cerca = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const integralNumerica = (f, a, b, n = 20000) => sumaRiemann(f, a, b, n, 'medio');
const relativo = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

test('la compuerta: cada franja empuja 49000·y N por metro de alto y la fuerza total es 220 500 N', () => {
  const { franja, alto, fuerza, fuerzaMitadInferior } = COMPUERTA;
  assert.ok(cerca(franja(2), 98000, 1e-9));
  assert.ok(relativo(integralNumerica(franja, 0, alto), fuerza));
  assert.equal(fuerza, 220500);
  assert.ok(relativo(integralNumerica(franja, alto / 2, alto), fuerzaMitadInferior));
  assert.equal(fuerzaMitadInferior, 165375);
  assert.ok(cerca(fuerzaMitadInferior / fuerza, 0.75, 1e-12), 'la mitad de abajo soporta tres cuartos de la fuerza');
});

test('el resorte del vertedero: k = 20 000 N/m y el trabajo de 0,2 a 0,4 m es 1200 J', () => {
  const { fuerzaReferencia, deformacionReferencia, k, desde, hasta, trabajo } = RESORTE;
  assert.equal(k, fuerzaReferencia / deformacionReferencia);
  assert.equal(k, 20000);
  assert.ok(relativo(integralNumerica((x) => k * x, desde, hasta), trabajo));
  assert.ok(cerca(trabajo, 1200, 1e-9));
});

test('el mercado del pueblo se equilibra en q = 20 a precio 30, con EC = 800/3 y EP = 640/3', () => {
  const { demanda, oferta, cantidad, precio, excedenteConsumidor, excedenteProductor } = MERCADO;
  assert.ok(cerca(demanda(cantidad), precio, 1e-12));
  assert.ok(cerca(oferta(cantidad), precio, 1e-12));
  assert.ok(relativo(integralNumerica((q) => demanda(q) - precio, 0, cantidad), excedenteConsumidor));
  assert.ok(relativo(integralNumerica((q) => precio - oferta(q), 0, cantidad), excedenteProductor));
  assert.ok(cerca(excedenteConsumidor, 800 / 3, 1e-12));
  assert.ok(cerca(excedenteProductor, 640 / 3, 1e-12));
});

test('el valor presente de un flujo a + b·t coincide con la integral de f(t)·e^(−rt)', () => {
  const { tasa, plazo } = CONTRATOS;
  for (const o of OFERTAS.filter((x) => x.tipo === 'flujo')) {
    const numerico = integralNumerica((t) => (o.base + o.crecimiento * t) * Math.exp(-tasa * t), 0, plazo);
    assert.ok(relativo(valorPresente(o), numerico), o.id);
  }
});

test('los dos contratos suman lo mismo en pesos (100 M) pero valen distinto hoy', () => {
  const fijo = OFERTAS.find((o) => o.id === 'contrato-fijo');
  const creciente = OFERTAS.find((o) => o.id === 'contrato-creciente');
  assert.ok(cerca(valorNominal(fijo), 100, 1e-9));
  assert.ok(cerca(valorNominal(creciente), 100, 1e-9));
  assert.ok(cerca(valorPresente(fijo), 100 - 100 / Math.E, 1e-9));
  assert.ok(cerca(valorPresente(creciente), 160 - 280 / Math.E, 1e-9));
  assert.equal(valorPresente(OFERTAS.find((o) => o.id === 'pago-unico')), 60);
});

test('la oferta óptima es el contrato fijo: no pierde valor y da reputación', () => {
  assert.equal(ofertaOptima().id, 'contrato-fijo');
  const liq = liquidarOferta('contrato-fijo');
  assert.equal(liq.perdida, 0);
  assert.equal(liq.esOptima, true);
  assert.equal(reputacionOferta(liq), REP_OFERTA_OPTIMA);
});

test('elegir otra oferta pierde la diferencia de valor presente', () => {
  const unico = liquidarOferta('pago-unico');
  assert.ok(cerca(unico.perdida, 100 - 100 / Math.E - 60, 1e-9));
  const creciente = liquidarOferta('contrato-creciente');
  assert.ok(cerca(creciente.perdida, (100 - 100 / Math.E) - (160 - 280 / Math.E), 1e-9));
  assert.equal(reputacionOferta(creciente), 0);
});

test('una oferta desconocida es un error', () => {
  assert.throws(() => liquidarOferta('trueque'), RangeError);
});
