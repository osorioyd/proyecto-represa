import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearEstado, FONDO_INICIAL, estrellasPorPerdidas } from '../js/core/estado.js';

const almacenFalso = () => {
  const datos = new Map();
  return {
    getItem: (k) => (datos.has(k) ? datos.get(k) : null),
    setItem: (k, v) => datos.set(k, String(v)),
    removeItem: (k) => datos.delete(k),
  };
};

test('un estado nuevo empieza con el fondo inicial y sin reputación', () => {
  const e = crearEstado(almacenFalso());
  assert.equal(e.fondo, FONDO_INICIAL);
  assert.equal(e.reputacion, 0);
  assert.equal(e.enQuiebra, false);
});

test('gastar descuenta del fondo, registra el motivo y marca quiebra al llegar a 0', () => {
  const e = crearEstado(almacenFalso());
  e.gastar(30, 'Error de cálculo', 'cap1');
  assert.equal(e.fondo, FONDO_INICIAL - 30);
  assert.equal(e.bitacora.at(-1).motivo, 'Error de cálculo');
  e.gastar(FONDO_INICIAL, 'Desastre', 'cap1');
  assert.equal(e.fondo, 0);
  assert.equal(e.enQuiebra, true);
});

test('el progreso se guarda y se recupera del almacenamiento', () => {
  const almacen = almacenFalso();
  const e = crearEstado(almacen);
  e.gastar(10, 'Pista', 'cap1');
  e.ganarReputacion(150, 'Acierto', 'cap1');
  e.completarCapitulo('cap1', { estrellas: 3, perdidas: 10 });
  const otra = crearEstado(almacen);
  assert.equal(otra.fondo, FONDO_INICIAL - 10);
  assert.equal(otra.reputacion, 150);
  assert.deepEqual(otra.capitulos.cap1, { estrellas: 3, perdidas: 10 });
});

test('datos corruptos o un almacenamiento que falla no rompen el juego', () => {
  const corrupto = almacenFalso();
  corrupto.setItem('represa.v1', '{no es json');
  assert.equal(crearEstado(corrupto).fondo, FONDO_INICIAL);
  const roto = { getItem() { throw new Error('bloqueado'); }, setItem() { throw new Error('bloqueado'); } };
  const e = crearEstado(roto);
  e.gastar(5, 'x', 'cap1');
  assert.equal(e.fondo, FONDO_INICIAL - 5);
});

test('reiniciar vuelve al estado inicial', () => {
  const e = crearEstado(almacenFalso());
  e.gastar(40, 'x', 'cap1');
  e.reiniciar();
  assert.equal(e.fondo, FONDO_INICIAL);
  assert.deepEqual(e.capitulos, {});
});

test('estrellasPorPerdidas: 3★ hasta 8 M, 2★ hasta 18 M, 1★ por encima', () => {
  assert.equal(estrellasPorPerdidas(0), 3);
  assert.equal(estrellasPorPerdidas(8), 3);
  assert.equal(estrellasPorPerdidas(8.1), 2);
  assert.equal(estrellasPorPerdidas(18), 2);
  assert.equal(estrellasPorPerdidas(30), 1);
});

test('el progreso de un capítulo en curso se guarda pregunta por pregunta y sobrevive a recargar', () => {
  const almacen = almacenFalso();
  const e = crearEstado(almacen);
  const memoria = e.capituloEnCurso('cap1');
  memoria.guardar('cap1-dx', { intentos: 1, terminada: true, acierto: true, valor: '2/n' });
  memoria.guardar('declaracion', { n: 5, metodo: 'medio', estimado: 17.44 });
  const otra = crearEstado(almacen).capituloEnCurso('cap1');
  assert.deepEqual(otra.leer('cap1-dx'), { intentos: 1, terminada: true, acierto: true, valor: '2/n' });
  assert.deepEqual(otra.leer('declaracion'), { n: 5, metodo: 'medio', estimado: 17.44 });
  assert.equal(otra.leer('cap1-limite'), undefined);
});

test('el capítulo en curso recuerda el fondo y la reputación con que empezó', () => {
  const almacen = almacenFalso();
  const e = crearEstado(almacen);
  e.gastar(10, 'Capítulo anterior', 'cap0');
  assert.deepEqual(e.capituloEnCurso('cap1').inicio, { fondo: 90, reputacion: 0 });
  e.gastar(3, 'Revisión técnica', 'cap1');
  e.ganarReputacion(100, 'Acierto', 'cap1');
  assert.deepEqual(crearEstado(almacen).capituloEnCurso('cap1').inicio, { fondo: 90, reputacion: 0 }, 'al volver no se reinicia el punto de partida');
});

test('completar el capítulo o reiniciar la partida borra el progreso en curso', () => {
  const e = crearEstado(almacenFalso());
  e.capituloEnCurso('cap1').guardar('cap1-dx', { terminada: true });
  e.completarCapitulo('cap1', { estrellas: 3 });
  assert.equal(e.capituloEnCurso('cap1').leer('cap1-dx'), undefined);
  e.capituloEnCurso('cap2').guardar('cap2-u', { terminada: true });
  e.reiniciar();
  assert.equal(e.capituloEnCurso('cap2').leer('cap2-u'), undefined);
});

test('una partida guardada antes de esta versión se sigue cargando', () => {
  const almacen = almacenFalso();
  almacen.setItem('represa.v1', JSON.stringify({ fondo: 80, reputacion: 300, capitulos: { cap1: { estrellas: 2 } }, bitacora: [] }));
  const e = crearEstado(almacen);
  assert.equal(e.fondo, 80);
  assert.equal(e.capituloEnCurso('cap2').leer('cap2-u'), undefined);
  assert.deepEqual(e.capituloEnCurso('cap2').inicio, { fondo: 80, reputacion: 300 });
});

test('un progreso en curso dañado en el almacenamiento no impide jugar el capítulo', () => {
  for (const enCurso of [null, 'texto', { cap1: null }, { cap1: { inicio: { fondo: 90 } } }]) {
    const almacen = almacenFalso();
    almacen.setItem('represa.v1', JSON.stringify({ fondo: 90, reputacion: 10, capitulos: {}, bitacora: [], enCurso }));
    const memoria = crearEstado(almacen).capituloEnCurso('cap1');
    memoria.guardar('cap1-dx', { terminada: true });
    assert.deepEqual(memoria.leer('cap1-dx'), { terminada: true }, JSON.stringify(enCurso));
  }
});
