import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sumaRiemann } from '../js/core/riemann.js';
import { verificarAntiderivada } from '../js/core/respuestas.js';
import {
  PLANTAS,
  TURNO_H,
  NECESIDAD_M3,
  REP_DECISION_OPTIMA,
  planta,
  costoPorM3,
  plantaOptima,
  liquidarContrato,
  reputacionContrato,
  INTEGRALES,
} from '../js/capitulos/cap2-taller/logica.js';

// Mismo compilador de prueba que en respuestas.test.js (sintaxis JS, ^ como potencia).
const compilar = (expr) => {
  const js = expr.replace(/\^/g, '**');
  // eslint-disable-next-line no-new-func
  const fn = new Function('scope', `with (scope) { with (Math) { return (${js}); } }`);
  fn({ x: 1 });
  return (scope) => fn(scope);
};

const cerca = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;

test('el volumen exacto de cada planta coincide con la integral numérica del caudal', () => {
  for (const p of PLANTAS) {
    assert.ok(cerca(sumaRiemann(p.q, 0, TURNO_H, 4000, 'medio'), p.volumen), p.id);
  }
  assert.ok(cerca(planta('rio').volumen, 15 * Math.log(10)));
  assert.ok(cerca(planta('andes').volumen, 61 / 3));
});

test('la planta más barata por turno no es la más barata por metro cúbico', () => {
  const rio = planta('rio');
  const andes = planta('andes');
  assert.ok(andes.precioTurno < rio.precioTurno);
  assert.ok(costoPorM3(rio) < costoPorM3(andes));
  assert.equal(plantaOptima().id, 'rio');
});

test('liquidarContrato cobra el sobrecosto solo si la elección no es la óptima', () => {
  const buena = liquidarContrato('rio');
  assert.equal(buena.esOptima, true);
  assert.equal(buena.sobrecosto, 0);
  assert.equal(reputacionContrato(buena), REP_DECISION_OPTIMA);

  const mala = liquidarContrato('andes');
  const esperado = NECESIDAD_M3 * (5.5 / (61 / 3) - 8 / (15 * Math.log(10)));
  assert.equal(mala.esOptima, false);
  assert.ok(cerca(mala.sobrecosto, esperado));
  assert.ok(mala.sobrecosto > 3.8 && mala.sobrecosto < 4);
  assert.equal(reputacionContrato(mala), 0);

  assert.throws(() => liquidarContrato('otra'), RangeError);
});

test('las antiderivadas de referencia derivan en su integrando', () => {
  for (const [nombre, { f, F }] of Object.entries(INTEGRALES)) {
    if (!F) continue;
    for (const x of [0.4, 1.3, 2.9]) {
      const h = 1e-5;
      assert.ok(cerca((F(x + h) - F(x - h)) / (2 * h), f(x), 1e-5), `${nombre} en x=${x}`);
    }
  }
});

test('el cuarto de círculo da 9π/4 y las fracciones parciales reconstruyen el integrando', () => {
  const { f, a, b, valor } = INTEGRALES.cuartoCirculo;
  assert.ok(cerca(sumaRiemann(f, a, b, 20000, 'medio'), valor, 1e-4));
  const { A, B, f: g } = INTEGRALES.fracciones;
  for (const x of [0.5, 2, 7]) assert.ok(cerca(A / (x + 1) + B / (x + 2), g(x)));
});

test('las respuestas esperadas del jugador se aceptan con o sin +C', () => {
  const casos = [
    ['(x/2 - 1/4)*exp(2*x)', INTEGRALES.partes.f],
    ['x*exp(2*x)/2 - exp(2*x)/4 + C', INTEGRALES.partes.f],
    ['-exp(-x)*(sin(x) + cos(x))/2', INTEGRALES.ciclica.f],
    ['cos(x)^5/5 - cos(x)^3/3 + C', INTEGRALES.potenciaTrig.f],
    ['2*log(x + 1) + 3*log(x + 2)', INTEGRALES.fracciones.f],
  ];
  for (const [expr, f] of casos) assert.equal(verificarAntiderivada(compilar, expr, f).ok, true, expr);
  // Errores típicos: olvidar el signo o derivar en vez de integrar.
  assert.equal(verificarAntiderivada(compilar, 'exp(-x)*(sin(x) + cos(x))/2', INTEGRALES.ciclica.f).ok, false);
  assert.equal(verificarAntiderivada(compilar, 'exp(2*x) + 2*x*exp(2*x)', INTEGRALES.partes.f).ok, false);
});
