import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLAVE_JUGADORES, crearJugadores, validarNombreJugador } from '../js/core/jugadores.js';
import { crearEstado } from '../js/core/estado.js';

const almacenFalso = () => {
  const datos = new Map();
  return {
    getItem: (k) => (datos.has(k) ? datos.get(k) : null),
    setItem: (k, v) => datos.set(k, String(v)),
    removeItem: (k) => datos.delete(k),
    claves: () => [...datos.keys()],
  };
};

test('un navegador sin partidas empieza sin jugadores y sin nadie jugando', () => {
  const jugadores = crearJugadores(almacenFalso());
  assert.deepEqual(jugadores.lista, []);
  assert.equal(jugadores.activo, null);
});

test('la partida de una versión anterior pasa a ser el primer jugador, sin mover sus datos', () => {
  const almacen = almacenFalso();
  const vieja = JSON.stringify({ fondo: 70, reputacion: 900, capitulos: { cap1: { estrellas: 3 } }, perfil: { nombre: 'Leo' } });
  almacen.setItem('represa.v1', vieja);
  const jugadores = crearJugadores(almacen);
  assert.equal(jugadores.lista.length, 1);
  assert.equal(jugadores.activo.clave, 'represa.v1');
  assert.equal(almacen.getItem('represa.v1'), vieja, 'la partida queda donde estaba');
  assert.deepEqual(crearJugadores(almacen).activo, jugadores.activo, 'el registro se guarda: no se migra dos veces');
});

test('cada jugador nuevo tiene su propia partida y queda jugando; elegir cambia de jugador y todo sobrevive a recargar', () => {
  const almacen = almacenFalso();
  const jugadores = crearJugadores(almacen);
  const ana = jugadores.nuevo();
  const leo = jugadores.nuevo();
  assert.notEqual(ana.id, leo.id);
  assert.notEqual(ana.clave, leo.clave);
  assert.match(ana.clave, /^represa\.v1\./);
  assert.equal(jugadores.activo.id, leo.id);
  crearEstado(almacen, { clave: ana.clave }).gastar(10, 'error', 'cap1');
  crearEstado(almacen, { clave: leo.clave }).gastar(3, 'error', 'cap1');
  assert.equal(jugadores.elegir(ana.id).clave, ana.clave);
  assert.equal(jugadores.elegir('nadie'), null);
  const recargado = crearJugadores(almacen);
  assert.equal(recargado.activo.id, ana.id);
  assert.deepEqual(recargado.lista.map((j) => j.id), [ana.id, leo.id]);
  assert.equal(crearEstado(almacen, { clave: ana.clave }).fondo, 90);
  assert.equal(crearEstado(almacen, { clave: leo.clave }).fondo, 97);
});

test('borrar un jugador borra su partida y no la de los demás; si era el que jugaba, no queda nadie elegido', () => {
  const almacen = almacenFalso();
  const jugadores = crearJugadores(almacen);
  const ana = jugadores.nuevo();
  const leo = jugadores.nuevo();
  crearEstado(almacen, { clave: ana.clave }).gastar(10, 'error', 'cap1');
  crearEstado(almacen, { clave: leo.clave }).gastar(3, 'error', 'cap1');
  assert.equal(jugadores.borrar(ana.id), true);
  assert.equal(almacen.getItem(ana.clave), null);
  assert.notEqual(almacen.getItem(leo.clave), null);
  assert.equal(jugadores.activo.id, leo.id, 'borrar a otro no cambia quién juega');
  jugadores.borrar(leo.id);
  assert.equal(jugadores.activo, null);
  assert.deepEqual(crearJugadores(almacen).lista, []);
  assert.equal(jugadores.borrar('nadie'), false);
});

test('un registro dañado se limpia sin perder los jugadores válidos', () => {
  const almacen = almacenFalso();
  almacen.setItem(CLAVE_JUGADORES, JSON.stringify({
    activo: 'fantasma',
    lista: [{ id: 'a', clave: 'represa.v1.a' }, 'x', { id: 'b' }, { id: 'c', clave: 'otra.cosa' }, { id: 'a', clave: 'represa.v1.otra' }],
  }));
  const jugadores = crearJugadores(almacen);
  assert.deepEqual(jugadores.lista, [{ id: 'a', clave: 'represa.v1.a' }]);
  assert.equal(jugadores.activo, null, 'un jugador activo que no existe no cuenta');
  almacen.setItem(CLAVE_JUGADORES, '{roto');
  assert.deepEqual(crearJugadores(almacen).lista, []);
});

test('el nombre de un jugador nuevo es obligatorio, se limpia y no puede repetir otro sin importar mayúsculas', () => {
  assert.deepEqual(validarNombreJugador('   ', []), { ok: false, motivo: 'Escribe tu nombre para empezar.' });
  assert.deepEqual(validarNombreJugador('  Ana   María  ', ['Leo']), { ok: true, nombre: 'Ana María' });
  assert.deepEqual(validarNombreJugador('ANA maría', ['Ana María']), {
    ok: false, motivo: 'Ya hay un jugador con ese nombre en este navegador: elígelo en la lista o escribe otro.',
  });
  assert.equal(validarNombreJugador('x'.repeat(60), []).nombre.length, 40);
});

test('un registro dañado no esconde la partida de la versión anterior', () => {
  const almacen = almacenFalso();
  almacen.setItem('represa.v1', JSON.stringify({ fondo: 70, reputacion: 900, perfil: { nombre: 'Leo' } }));
  almacen.setItem(CLAVE_JUGADORES, '{roto');
  const jugadores = crearJugadores(almacen);
  assert.deepEqual(jugadores.lista.map((j) => j.clave), ['represa.v1']);
  assert.equal(jugadores.activo.clave, 'represa.v1');
});
