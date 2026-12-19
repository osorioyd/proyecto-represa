import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearEstado, FONDO_INICIAL } from '../js/core/estado.js';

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

test('el perfil empieza vacío: sin insignias, sin racha y sin nombre', () => {
  const e = crearEstado(almacenFalso());
  assert.deepEqual(e.perfil, { logros: {}, mejorRacha: 0, nombre: '' });
});

test('desbloquear insignias guarda la fecha, solo devuelve las nuevas y sobrevive a recargar', () => {
  const almacen = almacenFalso();
  const e = crearEstado(almacen);
  assert.deepEqual(e.desbloquearLogros(['primera-fase', 'en-racha']), ['primera-fase', 'en-racha']);
  assert.deepEqual(e.desbloquearLogros(['primera-fase', 'imparable']), ['imparable']);
  const recargado = crearEstado(almacen);
  assert.deepEqual(Object.keys(recargado.perfil.logros).sort(), ['en-racha', 'imparable', 'primera-fase']);
  assert.match(recargado.perfil.logros['primera-fase'], /^\d{4}-\d{2}-\d{2}$/);
});

test('la mejor racha solo sube', () => {
  const e = crearEstado(almacenFalso());
  e.anotarRacha(4);
  e.anotarRacha(2);
  assert.equal(e.perfil.mejorRacha, 4);
  e.anotarRacha(7);
  assert.equal(e.perfil.mejorRacha, 7);
});

test('el nombre del certificado se guarda limpio y con máximo 40 caracteres', () => {
  const almacen = almacenFalso();
  crearEstado(almacen).ponerNombre('   Ana   María  ');
  assert.equal(crearEstado(almacen).perfil.nombre, 'Ana María');
  const e = crearEstado(almacen);
  e.ponerNombre('x'.repeat(60));
  assert.equal(e.perfil.nombre.length, 40);
});

test('reiniciar la partida conserva el perfil (insignias, mejor racha y nombre)', () => {
  const e = crearEstado(almacenFalso());
  e.desbloquearLogros(['primera-fase']);
  e.anotarRacha(5);
  e.ponerNombre('Ana');
  e.gastar(20, 'x', 'cap1');
  e.reiniciar();
  assert.equal(e.fondo, FONDO_INICIAL);
  assert.deepEqual(Object.keys(e.perfil.logros), ['primera-fase']);
  assert.equal(e.perfil.mejorRacha, 5);
  assert.equal(e.perfil.nombre, 'Ana');
});

test('una partida guardada sin perfil, o con un perfil dañado, se carga con un perfil válido', () => {
  const sinPerfil = almacenFalso();
  sinPerfil.setItem('represa.v1', JSON.stringify({ fondo: 80, reputacion: 900, capitulos: { cap1: { estrellas: 2 } }, bitacora: [] }));
  const e = crearEstado(sinPerfil);
  assert.equal(e.fondo, 80);
  assert.deepEqual(e.perfil, { logros: {}, mejorRacha: 0, nombre: '' });

  const danado = almacenFalso();
  danado.setItem('represa.v1', JSON.stringify({ fondo: 80, reputacion: 0, perfil: { logros: ['x'], mejorRacha: 'mucho', nombre: 42 } }));
  assert.deepEqual(crearEstado(danado).perfil, { logros: {}, mejorRacha: 0, nombre: '' });

  const mixto = almacenFalso();
  mixto.setItem('represa.v1', JSON.stringify({ fondo: 80, reputacion: 0, perfil: { logros: { a: '2026-12-19', b: 3 }, mejorRacha: 6, nombre: 'Leo' } }));
  assert.deepEqual(crearEstado(mixto).perfil, { logros: { a: '2026-12-19' }, mejorRacha: 6, nombre: 'Leo' });
});

test('una bitácora o unos capítulos dañados se limpian al cargar sin perder lo válido', () => {
  const almacen = almacenFalso();
  almacen.setItem('represa.v1', JSON.stringify({
    fondo: 70, reputacion: 500, capitulos: { cap1: { estrellas: 2 }, cap2: null, cap3: 'x' }, bitacora: [null, 'x', { tipo: 'gasto', monto: 3 }],
  }));
  const e = crearEstado(almacen);
  assert.deepEqual(Object.keys(e.capitulos), ['cap1']);
  assert.deepEqual(e.bitacora, [{ tipo: 'gasto', monto: 3 }]);
  const sinListas = almacenFalso();
  sinListas.setItem('represa.v1', JSON.stringify({ fondo: 70, reputacion: 0, capitulos: [], bitacora: 'texto' }));
  const e2 = crearEstado(sinListas);
  assert.deepEqual(e2.capitulos, {});
  assert.deepEqual(e2.bitacora, []);
});

test('el nombre recortado a 40 caracteres no termina en espacio', () => {
  const e = crearEstado(almacenFalso());
  e.ponerNombre(`${'a'.repeat(39)} bcd`);
  assert.equal(e.perfil.nombre, 'a'.repeat(39));
});
