import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ETAPAS,
  ETAPA_FINAL,
  partesVisibles,
  partesNuevas,
  alturaMuro,
  nivelEmbalse,
  etapaDeAvance,
  avanceDeObra,
  estadoObra,
  piezasReveladas,
  porcentajeObra,
  DESCRIPCION_PIEZA,
} from '../js/core/obra.js';

test('hay una etapa por fase más el terreno virgen (0 a 6)', () => {
  assert.equal(ETAPAS.length, 7);
  assert.equal(ETAPA_FINAL, 6);
  ETAPAS.forEach((e, i) => assert.equal(e.n, i));
});

test('el terreno virgen no tiene obras y cada fase agrega al menos una pieza', () => {
  assert.deepEqual(partesVisibles(0), []);
  for (let n = 1; n <= ETAPA_FINAL; n += 1) {
    assert.ok(partesNuevas(n).length > 0, `la etapa ${n} no agrega piezas`);
  }
});

test('las piezas aparecen en su fase y las temporales se retiran al terminar la obra', () => {
  assert.ok(partesVisibles(1).includes('estacas'));
  assert.ok(partesVisibles(2).includes('grua'));
  assert.ok(partesVisibles(5).includes('grua'));
  assert.ok(!partesVisibles(6).includes('grua'), 'la grúa se desmonta al inaugurar');
  assert.ok(partesVisibles(6).includes('compuertas'));
  assert.ok(partesVisibles(6).includes('lucesPueblo'));
});

test('partesNuevas solo lista lo que no existía en la etapa anterior', () => {
  const nuevas = partesNuevas(5);
  assert.ok(nuevas.includes('tanque'));
  assert.ok(!nuevas.includes('torres'));
});

test('el muro y el embalse crecen de forma monótona hasta la inauguración', () => {
  for (let n = 1; n <= ETAPA_FINAL; n += 1) {
    assert.ok(alturaMuro(n) >= alturaMuro(n - 1));
    assert.ok(nivelEmbalse(n) >= nivelEmbalse(n - 1));
  }
  assert.equal(alturaMuro(0), 0);
  assert.ok(nivelEmbalse(ETAPA_FINAL) < alturaMuro(ETAPA_FINAL), 'el agua no rebasa el muro');
});

test('etapaDeAvance cuenta las fases completadas en orden, sin saltos', () => {
  assert.equal(etapaDeAvance({}), 0);
  assert.equal(etapaDeAvance({ cap1: {} }), 1);
  assert.equal(etapaDeAvance({ cap1: {}, cap2: {} }), 2);
  assert.equal(etapaDeAvance({ cap1: {}, cap3: {} }), 1);
  assert.equal(etapaDeAvance({ cap2: {} }), 0);
});

test('valores fuera de rango se acotan entre 0 y la etapa final', () => {
  assert.deepEqual(partesVisibles(-3), []);
  assert.deepEqual(partesVisibles(99), partesVisibles(ETAPA_FINAL));
  assert.equal(alturaMuro(99), alturaMuro(ETAPA_FINAL));
});

test('estadoObra con la fase completa coincide con las reglas de la etapa', () => {
  for (let n = 0; n <= ETAPA_FINAL; n += 1) {
    const obra = estadoObra(n, 1);
    assert.deepEqual(obra.partes, partesVisibles(n));
    assert.equal(obra.muro, alturaMuro(n));
    assert.equal(obra.agua, nivelEmbalse(n));
    assert.equal(obra.inaugurada, n === ETAPA_FINAL);
  }
});

test('sin misiones resueltas la obra se ve como en la etapa anterior, sin lo que se retira al empezar', () => {
  assert.deepEqual(estadoObra(2, 0).partes, partesVisibles(1).filter((p) => p !== 'dron'));
  assert.deepEqual(estadoObra(3, 0).partes, partesVisibles(2));
  assert.equal(estadoObra(4, 0).muro, alturaMuro(3));
  assert.deepEqual(estadoObra(0, 0).partes, []);
});

test('cada misión del taller revela una pieza nueva del campamento, en orden', () => {
  assert.deepEqual(partesNuevas(2), ['materiales', 'grua', 'contenedores', 'taller']);
  assert.deepEqual(piezasReveladas(2, 0, 1 / 4), ['materiales']);
  assert.deepEqual(piezasReveladas(2, 1 / 4, 2 / 4), ['grua']);
  assert.deepEqual(piezasReveladas(2, 2 / 4, 3 / 4), ['contenedores']);
  assert.deepEqual(piezasReveladas(2, 3 / 4, 1), ['taller']);
});

test('la topografía revela el dron (vuelo de reconocimiento), las estacas y el lindero, una por misión', () => {
  assert.deepEqual(piezasReveladas(1, 0, 1 / 3), ['dron']);
  assert.deepEqual(piezasReveladas(1, 1 / 3, 2 / 3), ['estacas']);
  assert.deepEqual(piezasReveladas(1, 2 / 3, 1), ['lindero']);
});

test('el dron cumple su misión con el lote medido: ya no vuela al empezar el capítulo 2', () => {
  assert.ok(estadoObra(1, 1).partes.includes('dron'), 'vuela mientras se mide el lote');
  assert.ok(!estadoObra(2, 0).partes.includes('dron'), 'no vuela al empezar el taller');
  assert.ok(!estadoObra(2, 0.5).partes.includes('dron'));
  assert.ok(estadoObra(2, 0).partes.includes('estacas'), 'las estacas y el lindero se quedan');
  assert.ok(estadoObra(2, 0).partes.includes('lindero'));
});

test('la primera misión siempre revela algo aunque haya más misiones que piezas', () => {
  assert.ok(piezasReveladas(3, 0, 1 / 5).length > 0);
});

test('el muro y el embalse suben en proporción a las misiones resueltas', () => {
  assert.equal(estadoObra(4, 0.5).muro, (alturaMuro(3) + alturaMuro(4)) / 2);
  assert.equal(estadoObra(4, 0.5).agua, (nivelEmbalse(3) + nivelEmbalse(4)) / 2);
  assert.equal(estadoObra(6, 0.5).inaugurada, false);
});

test('las piezas que se retiran en una fase siguen en pie hasta completarla', () => {
  assert.ok(estadoObra(6, 0.9).partes.includes('grua'));
  assert.ok(!estadoObra(6, 1).partes.includes('grua'));
});

test('porcentajeObra va de 0 a 100 según fases y misiones', () => {
  assert.equal(porcentajeObra(0, 1), 0);
  assert.equal(porcentajeObra(ETAPA_FINAL, 1), 100);
  assert.equal(porcentajeObra(3, 0), 200 / 6);
  assert.equal(porcentajeObra(1, 0.5), 50 / 6);
});

test('cada pieza tiene una descripción para mostrar al jugador', () => {
  for (let n = 1; n <= ETAPA_FINAL; n += 1) {
    for (const pieza of partesNuevas(n)) assert.ok(DESCRIPCION_PIEZA[pieza], pieza);
  }
});

test('los cimientos se construyen en orden: excavación, instrumentos, armadura y concreto (una pieza por misión)', () => {
  assert.deepEqual(partesNuevas(3), ['excavacion', 'instrumentos', 'armadura', 'cimientos']);
  assert.deepEqual(piezasReveladas(3, 0, 1 / 4), ['excavacion']);
  assert.deepEqual(piezasReveladas(3, 3 / 4, 1), ['cimientos']);
  assert.ok(!partesVisibles(3).includes('muro'), 'el muro empieza a subir en la fase 4');
  assert.ok(partesNuevas(4).includes('muro'));
});

test('el embalse y la línea se construyen en orden: muro, canal, torres y cable (una pieza por misión)', () => {
  assert.deepEqual(partesNuevas(4), ['muro', 'canal', 'torres', 'cable']);
  assert.deepEqual(piezasReveladas(4, 0, 1 / 4), ['muro']);
  assert.deepEqual(piezasReveladas(4, 1 / 4, 2 / 4), ['canal']);
  assert.deepEqual(piezasReveladas(4, 2 / 4, 3 / 4), ['torres']);
  assert.deepEqual(piezasReveladas(4, 3 / 4, 1), ['cable']);
  assert.ok(partesVisibles(ETAPA_FINAL).includes('canal'), 'el canal lleva el agua al tanque de carga para siempre');
});

test('la excavadora termina su trabajo con los cimientos: ya no aparece al empezar el capítulo 4', () => {
  assert.ok(estadoObra(3, 1).partes.includes('excavacion'), 'excava mientras se hacen los cimientos');
  assert.ok(!estadoObra(4, 0).partes.includes('excavacion'), 'no aparece al empezar el embalse');
  assert.ok(!estadoObra(4, 0.5).partes.includes('excavacion'));
  assert.ok(!partesVisibles(5).includes('excavacion'));
});

test('los tanques y turbinas se construyen en orden: tanque, tubería y casa de máquinas (una pieza por misión)', () => {
  assert.deepEqual(partesNuevas(5), ['tanque', 'tuberia', 'casaMaquinas']);
  assert.deepEqual(piezasReveladas(5, 0, 1 / 3), ['tanque']);
  assert.deepEqual(piezasReveladas(5, 1 / 3, 2 / 3), ['tuberia']);
  assert.deepEqual(piezasReveladas(5, 2 / 3, 1), ['casaMaquinas']);
});

test('la inauguración se construye en orden: compuertas, vertedero, subestación y luces (una pieza por misión)', () => {
  assert.deepEqual(partesNuevas(6), ['compuertas', 'vertedero', 'subestacion', 'lucesPueblo']);
  assert.deepEqual(piezasReveladas(6, 2 / 4, 3 / 4), ['subestacion']);
  assert.deepEqual(piezasReveladas(6, 3 / 4, 1), ['lucesPueblo']);
  for (const pieza of ['grua', 'materiales', 'contenedores', 'taller']) {
    assert.ok(estadoObra(6, 3 / 4).partes.includes(pieza), `${pieza} sigue mientras se termina la obra`);
    assert.ok(!partesVisibles(6).includes(pieza), `${pieza} se desmonta al inaugurar`);
  }
});

test('el avance de la obra cuenta también las misiones de la fase a medias', () => {
  const sinEmpezar = () => 0;
  assert.deepEqual(avanceDeObra({}, sinEmpezar), { etapa: 0, fraccion: 1 });
  assert.deepEqual(avanceDeObra({ cap1: {} }, sinEmpezar), { etapa: 1, fraccion: 1 });
  assert.deepEqual(avanceDeObra({ cap1: {} }, (id) => (id === 'cap2' ? 0.5 : 0)), { etapa: 2, fraccion: 0.5 });
  assert.deepEqual(avanceDeObra({}, (id) => (id === 'cap3' ? 0.5 : 0)), { etapa: 0, fraccion: 1 }, 'una fase adelantada no se salta las anteriores');
  const todas = { cap1: {}, cap2: {}, cap3: {}, cap4: {}, cap5: {}, cap6: {} };
  assert.deepEqual(avanceDeObra(todas, () => 0.5), { etapa: ETAPA_FINAL, fraccion: 1 });
});
