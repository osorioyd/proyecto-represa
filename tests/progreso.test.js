import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ESTADO_CAPITULO,
  CLAVE_DESBLOQUEO_DEV,
  estadoCapitulo,
  leerDesbloqueoDev,
  esPractica,
} from '../js/core/progreso.js';
import { crearEstado } from '../js/core/estado.js';

const jugable = () => Promise.resolve({});
const CAPITULOS = [
  { id: 'cap1', cargar: jugable },
  { id: 'cap2', cargar: jugable },
  { id: 'cap3' }, // aún sin construir
];
const estadoDe = (indice, completados = {}, opciones) => estadoCapitulo(CAPITULOS, indice, completados, opciones);

test('el primer capítulo siempre está disponible', () => {
  assert.equal(estadoDe(0), ESTADO_CAPITULO.DISPONIBLE);
});

test('un capítulo queda bloqueado mientras el anterior no esté terminado', () => {
  assert.equal(estadoDe(1), ESTADO_CAPITULO.BLOQUEADO);
  assert.equal(estadoDe(1, { cap1: { estrellas: 2 } }), ESTADO_CAPITULO.DISPONIBLE);
});

test('un capítulo terminado se puede repetir', () => {
  assert.equal(estadoDe(0, { cap1: { estrellas: 3 } }), ESTADO_CAPITULO.HECHO);
});

test('un capítulo sin construir no se puede jugar aunque el anterior esté terminado', () => {
  assert.equal(estadoDe(2, { cap1: {}, cap2: {} }), ESTADO_CAPITULO.EN_CONSTRUCCION);
});

test('el desbloqueo de desarrollo abre los capítulos bloqueados, pero no los que no existen', () => {
  assert.equal(estadoDe(1, {}, { desbloqueoTotal: true }), ESTADO_CAPITULO.DISPONIBLE);
  assert.equal(estadoDe(2, {}, { desbloqueoTotal: true }), ESTADO_CAPITULO.EN_CONSTRUCCION);
});

test('el desbloqueo de desarrollo solo se activa con el valor "1" en el almacenamiento', () => {
  const almacen = (valor) => ({ getItem: (clave) => (clave === CLAVE_DESBLOQUEO_DEV ? valor : null) });
  assert.equal(CLAVE_DESBLOQUEO_DEV, 'represa.dev.desbloquear');
  assert.equal(leerDesbloqueoDev(almacen('1')), true);
  assert.equal(leerDesbloqueoDev(almacen('true')), false);
  assert.equal(leerDesbloqueoDev(almacen(null)), false);
  assert.equal(leerDesbloqueoDev(null), false);
  assert.equal(leerDesbloqueoDev({ getItem: () => { throw new Error('bloqueado'); } }), false);
});

test('un capítulo ya terminado se vuelve a jugar en modo práctica', () => {
  assert.equal(esPractica(ESTADO_CAPITULO.HECHO), true);
  assert.equal(esPractica(ESTADO_CAPITULO.DISPONIBLE), false);
});

test('la práctica usa un estado aparte: no gasta el fondo ni suma reputación a la partida real', () => {
  const guardado = new Map();
  const almacen = { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, v) };
  const real = crearEstado(almacen);
  real.completarCapitulo('cap1', { estrellas: 3 });
  const antes = guardado.get('represa.v1');
  const practica = crearEstado(null);
  practica.gastar(9, 'Revisión técnica', 'cap1');
  practica.ganarReputacion(300, 'Acierto', 'cap1');
  practica.completarCapitulo('cap1', { estrellas: 1 });
  assert.equal(real.fondo, 100);
  assert.equal(real.reputacion, 0);
  assert.equal(real.capitulos.cap1.estrellas, 3);
  assert.equal(guardado.get('represa.v1'), antes, 'nada nuevo quedó guardado');
});
