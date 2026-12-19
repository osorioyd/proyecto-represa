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
  FICHAS_SIGMA,
  N_ABOGADO,
  CIFRA_ABOGADO,
  valorSumatoria,
  revisarSumatoria,
  TERMINOS_F,
  CARTAS_F,
  revisarParejas,
  esDeclaracionValida,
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

const eleccion = (inicio, fin, termino) => ({ inicio, fin, termino });

test('la sumatoria del abogado: Σ de i = 1 a n de 8i²/n³ con n = 4 da 3,75 ha', () => {
  assert.equal(N_ABOGADO, 4);
  assert.equal(CIFRA_ABOGADO, 3.75);
  assert.equal(valorSumatoria(eleccion('i1', 'n', '8i2/n3'), 4), 3.75);
  assert.equal(valorSumatoria(eleccion('i0', 'n-1', '8i2/n3'), 4), 1.75);
  for (const tipo of ['inicio', 'fin', 'termino']) assert.ok(FICHAS_SIGMA[tipo].length >= 2, tipo);
});

test('revisarSumatoria: completa y correcta, distinta, incompleta o con un término de más', () => {
  assert.equal(revisarSumatoria(eleccion('i1', 'n', '8i2/n3')).estado, 'correcta');
  assert.deepEqual(revisarSumatoria(eleccion('i0', 'n-1', '8i2/n3')), { estado: 'distinta', valor: 1.75 });
  assert.equal(revisarSumatoria(eleccion('i1', null, '8i2/n3')).estado, 'incompleta');
  assert.equal(revisarSumatoria(eleccion('i0', 'n', '8i2/n3')).estado, 'terminos-de-mas');
});

test('solo una combinación de fichas reproduce la cifra del abogado con n términos', () => {
  const correctas = [];
  for (const i of FICHAS_SIGMA.inicio) for (const f of FICHAS_SIGMA.fin) for (const k of FICHAS_SIGMA.termino) {
    if (revisarSumatoria(eleccion(i.id, f.id, k.id)).estado === 'correcta') correctas.push([i.id, f.id, k.id]);
  }
  assert.deepEqual(correctas, [['i1', 'n', '8i2/n3']]);
});

test('las cartas: cada término de f tiene exactamente una antiderivada correcta entre las cartas', () => {
  for (const termino of TERMINOS_F) assert.equal(CARTAS_F.filter((c) => c.de === termino.id).length, 1, termino.id);
  assert.ok(CARTAS_F.length > TERMINOS_F.length, 'hay cartas de distracción');
});

test('revisarParejas: correcta, incompleta o con las parejas erradas señaladas', () => {
  const buenas = Object.fromEntries(TERMINOS_F.map((t) => [t.id, CARTAS_F.find((c) => c.de === t.id).id]));
  assert.deepEqual(revisarParejas(buenas), { estado: 'correcta', erradas: [] });
  const { t0, ...sinUna } = buenas;
  assert.equal(revisarParejas(sinUna).estado, 'incompleta');
  const cruzadas = { ...buenas, t1: buenas.t0, t0: buenas.t1 };
  assert.deepEqual(revisarParejas(cruzadas), { estado: 'errores', erradas: ['t1', 't0'] });
});

test('las fórmulas de fichas y cartas no tienen caracteres de control (p. ej. una barra mal escapada)', () => {
  const textos = [...Object.values(FICHAS_SIGMA).flat(), ...CARTAS_F, ...TERMINOS_F].map((x) => x.tex);
  for (const t of textos) assert.ok(!/[\u0000-\u001f]/.test(t), JSON.stringify(t));
});

test('esDeclaracionValida acepta declaraciones completas (con o sin puntos) y rechaza las dañadas', () => {
  assert.equal(esDeclaracionValida({ n: 5, puntos: [0.4, 1.2, 2, 2.8, 3.6], metodo: 'medio', estimado: 17.44 }), true);
  assert.equal(esDeclaracionValida({ n: 4, puntos: [0.3, 1.7, 2.2, 3.9], metodo: 'libre', estimado: 16.4 }), true);
  assert.equal(esDeclaracionValida({ n: 5, metodo: 'medio', estimado: 17.44 }), true); // partida de la versión 1.1.0
  assert.equal(esDeclaracionValida({ n: 5, puntos: [null, null, null, null, null], metodo: null, estimado: null }), false);
  assert.equal(esDeclaracionValida({ n: 5, puntos: [0.4, 1.2, null, 2.8, 3.6], metodo: 'libre', estimado: 17 }), false);
  assert.equal(esDeclaracionValida({ n: 3, puntos: [0.4, 1.2], metodo: 'libre', estimado: 17 }), false);
  assert.equal(esDeclaracionValida({ n: 5, metodo: 'libre', estimado: 17 }), false); // sin puntos solo sirve un método fijo
  assert.equal(esDeclaracionValida({ n: 0, puntos: [], metodo: 'medio', estimado: 0 }), false);
  assert.equal(esDeclaracionValida(null), false);
});
