import { test, mock } from 'node:test';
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

// ---------- Fase 4: bonos, extras del mapa y ranking local ----------

test('un bono suma fondo y reputación, queda en la bitácora y no resta con montos negativos', () => {
  const e = crearEstado(almacenFalso());
  e.gastar(10, 'prueba', 'cap1');
  e.recibirBono({ fondo: 2, reputacion: 100 }, 'Imprevisto atendido');
  assert.equal(e.fondo, FONDO_INICIAL - 8);
  assert.equal(e.reputacion, 100);
  assert.deepEqual(e.bitacora.at(-1), { tipo: 'bono', fondo: 2, reputacion: 100, motivo: 'Imprevisto atendido' });
  e.recibirBono({ fondo: -5, reputacion: -50 }, 'nada');
  assert.equal(e.fondo, FONDO_INICIAL - 8);
  assert.equal(e.reputacion, 100);
});

test('un bono ganado con una fase a medias no cambia el balance de esa fase', () => {
  const e = crearEstado(almacenFalso());
  e.gastar(4, 'error', 'cap1');
  const memoria = e.capituloEnCurso('cap2');
  e.gastar(3, 'error', 'cap2');
  e.recibirBono({ fondo: 2, reputacion: 100 }, 'Encargo cumplido');
  const { fondo, reputacion } = memoria.inicio;
  assert.equal(fondo - e.fondo, 3, 'las pérdidas de la fase siguen siendo las suyas');
  assert.equal(e.reputacion - reputacion, 0, 'la reputación del bono no cuenta como ganada en la fase');
});

test('un extra se empieza una vez, cuenta intentos, se cierra una vez y sobrevive a recargar', () => {
  const almacen = almacenFalso();
  const e = crearEstado(almacen);
  e.empezarExtra('imprevisto-1');
  const inicio = e.extras['imprevisto-1'].inicio;
  assert.equal(typeof inicio, 'number');
  e.empezarExtra('imprevisto-1');
  assert.equal(e.extras['imprevisto-1'].inicio, inicio, 'empezar otra vez no reinicia el reloj');
  e.anotarIntentoExtra('imprevisto-1');
  assert.equal(e.extras['imprevisto-1'].intentos, 1);
  assert.equal(e.cerrarExtra('imprevisto-1', 'ganado'), true);
  assert.equal(e.cerrarExtra('imprevisto-1', 'perdido'), false, 'lo cerrado no cambia');
  e.anotarIntentoExtra('imprevisto-1');
  const recargado = crearEstado(almacen).extras['imprevisto-1'];
  assert.equal(recargado.resultado, 'ganado');
  assert.equal(recargado.intentos, 1);
  assert.match(recargado.fecha, /^\d{4}-\d{2}-\d{2}$/);
  e.extras['imprevisto-1'].resultado = 'perdido';
  assert.equal(e.extras['imprevisto-1'].resultado, 'ganado', 'extras devuelve una copia');
});

test('cada partida tiene su id: se conserva al recargar y cambia al reiniciar, que también borra los extras', () => {
  const almacen = almacenFalso();
  const e = crearEstado(almacen);
  const id = e.partida;
  assert.match(id, /\S/);
  assert.equal(crearEstado(almacen).partida, id);
  e.empezarExtra('encargo-1');
  e.reiniciar();
  assert.notEqual(e.partida, id);
  assert.deepEqual(e.extras, {});
});

test('el ranking guarda una fila por partida, se actualiza sin duplicarse y sobrevive a reiniciar', () => {
  const almacen = almacenFalso();
  const e = crearEstado(almacen);
  e.ganarReputacion(1500, 'prueba', 'cap1');
  e.actualizarRanking(12);
  e.ganarReputacion(80, 'Encargo', 'extras');
  e.actualizarRanking(12);
  assert.equal(e.ranking.length, 1);
  assert.deepEqual(
    (({ partida, reputacion, fondo, estrellas }) => ({ partida, reputacion, fondo, estrellas }))(e.ranking[0]),
    { partida: e.partida, reputacion: 1580, fondo: FONDO_INICIAL, estrellas: 12 },
  );
  e.ponerNombre('Ana');
  assert.equal(e.ranking[0].nombre, 'Ana', 'el nombre del certificado actualiza su fila');
  e.reiniciar();
  e.ganarReputacion(900, 'prueba', 'cap1');
  e.actualizarRanking(6);
  const ranking = crearEstado(almacen).ranking;
  assert.deepEqual(ranking.map((r) => r.reputacion), [1580, 900]);
  assert.equal(ranking[1].nombre, 'Ana', 'el nombre es del perfil y sigue para la partida nueva');
});

test('una partida guardada sin extras ni id, o con ellos dañados, se carga limpia; un ranking dentro del perfil se ignora', () => {
  const vieja = almacenFalso();
  vieja.setItem('represa.v1', JSON.stringify({ fondo: 80, reputacion: 300, capitulos: {}, bitacora: [] }));
  const e = crearEstado(vieja);
  assert.deepEqual(e.extras, {});
  assert.match(e.partida, /\S/);
  assert.deepEqual(e.ranking, []);
  const danada = almacenFalso();
  danada.setItem('represa.v1', JSON.stringify({
    fondo: 80, reputacion: 0, partida: 7,
    extras: { bien: { inicio: 5, intentos: 1 }, mal: 'x', raro: { inicio: 'ayer' }, otro: { inicio: 1, intentos: 0, resultado: 'trampa' } },
    perfil: { ranking: [{ partida: 'a', nombre: 'Luz', reputacion: 10, fondo: 5, estrellas: 2, fecha: '2026-12-01' }, 'x', { partida: 'b' }] },
  }));
  const d = crearEstado(danada);
  assert.deepEqual(Object.keys(d.extras), ['bien']);
  assert.equal(typeof d.partida, 'string');
  assert.deepEqual(d.ranking, [], 'el ranking vive aparte (represa.ranking), no en el perfil');
  assert.deepEqual(d.perfil, { logros: {}, mejorRacha: 0, nombre: '' });
});

test('las fechas del perfil (insignias y ranking) son las del día del jugador, no las de UTC', () => {
  const zonaOriginal = process.env.TZ;
  process.env.TZ = 'America/Bogota';
  mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 11, 23, 2, 0) }); // 22 de diciembre, 9:00 p. m. en Bogotá
  try {
    const e = crearEstado(almacenFalso());
    e.desbloquearLogros(['primera-piedra']);
    e.actualizarRanking(3);
    assert.equal(e.perfil.logros['primera-piedra'], '2026-12-22');
    assert.equal(e.ranking[0].fecha, '2026-12-22');
  } finally {
    mock.timers.reset();
    if (zonaOriginal === undefined) delete process.env.TZ; else process.env.TZ = zonaOriginal;
  }
});

test('volver a abrir el mapa no cambia la fecha ni reescribe la fila del ranking; un bono la actualiza', () => {
  const almacen = almacenFalso();
  let escrituras = 0;
  const contado = { ...almacen, setItem: (k, v) => { escrituras += 1; almacen.setItem(k, v); } };
  mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 1, 12).getTime() });
  try {
    const e = crearEstado(contado);
    e.ganarReputacion(2000, 'prueba', 'cap1');
    e.actualizarRanking(12);
    mock.timers.setTime(new Date(2026, 11, 5, 12).getTime());
    escrituras = 0;
    e.actualizarRanking(12);
    assert.equal(escrituras, 0, 'sin cambios no se guarda nada');
    e.recibirBono({ fondo: 1, reputacion: 80 }, 'Encargo');
    e.actualizarRanking(12);
    assert.deepEqual((({ reputacion, fondo, fecha }) => ({ reputacion, fondo, fecha }))(e.ranking[0]),
      { reputacion: 2080, fondo: FONDO_INICIAL + 1, fecha: '2026-12-01' });
  } finally {
    mock.timers.reset();
  }
});

test('un progreso en curso dañado no impide cobrar un bono', () => {
  const almacen = almacenFalso();
  almacen.setItem('represa.v1', JSON.stringify({ fondo: 80, reputacion: 0, enCurso: { cap2: null, cap3: { inicio: null }, cap4: 7 } }));
  const e = crearEstado(almacen);
  e.recibirBono({ fondo: 2, reputacion: 100 }, 'Imprevisto');
  assert.equal(crearEstado(almacen).fondo, 82);
  assert.equal(crearEstado(almacen).reputacion, 100);
});

// ---------- Fase 4: jugadores del navegador (una partida por jugador) ----------

test('cambiar de partida carga la de otro jugador, avisa a los suscriptores y guarda cada una por separado', () => {
  const almacen = almacenFalso();
  const e = crearEstado(almacen, { clave: 'represa.v1.ana' });
  e.gastar(10, 'error', 'cap1');
  let avisos = 0;
  e.suscribir(() => { avisos += 1; });
  e.cambiarPartida('represa.v1.leo');
  assert.ok(avisos >= 1, 'el HUD y el mapa se enteran del cambio');
  assert.equal(e.fondo, FONDO_INICIAL, 'el otro jugador tiene su propia partida');
  e.ponerNombre('Leo');
  e.gastar(3, 'error', 'cap1');
  e.cambiarPartida('represa.v1.ana');
  assert.equal(e.fondo, FONDO_INICIAL - 10);
  assert.equal(e.perfil.nombre, '');
  assert.equal(crearEstado(almacen, { clave: 'represa.v1.leo' }).fondo, FONDO_INICIAL - 3);
  assert.equal(almacen.getItem('represa.v1'), null, 'ninguna partida se escribe en la clave de otra');
});

test('sin clave (nadie jugando) la partida vive solo en memoria y no pasa a ningún jugador', () => {
  const almacen = almacenFalso();
  let escrituras = 0;
  const contado = { ...almacen, setItem: (k, v) => { escrituras += 1; almacen.setItem(k, v); } };
  const e = crearEstado(contado, { clave: null });
  e.gastar(10, 'error', 'cap1');
  assert.equal(e.fondo, FONDO_INICIAL - 10);
  assert.equal(escrituras, 0);
  e.cambiarPartida('represa.v1.ana');
  assert.equal(e.fondo, FONDO_INICIAL);
  e.gastar(1, 'error', 'cap1');
  assert.equal(crearEstado(almacen, { clave: 'represa.v1.ana' }).fondo, FONDO_INICIAL - 1);
});

test('el resumen de una partida guardada da su nombre, fases terminadas y reputación', () => {
  const almacen = almacenFalso();
  const e = crearEstado(almacen, { clave: 'represa.v1.ana' });
  e.ponerNombre('Ana');
  e.completarCapitulo('cap1', { estrellas: 3 });
  e.ganarReputacion(500, 'prueba', 'cap1');
  const otraPagina = crearEstado(almacen, { clave: null });
  assert.deepEqual(otraPagina.resumenDePartida('represa.v1.ana'), { nombre: 'Ana', fases: 1, reputacion: 500 });
  assert.deepEqual(otraPagina.resumenDePartida('represa.v1.nadie'), { nombre: '', fases: 0, reputacion: 0 });
  assert.deepEqual(e.resumenDePartida('represa.v1.ana'), { nombre: 'Ana', fases: 1, reputacion: 500 }, 'también la partida actual');
});

test('el ranking es común a los jugadores del navegador: cada partida tiene su fila con su nombre', () => {
  const almacen = almacenFalso();
  const e = crearEstado(almacen, { clave: 'represa.v1.ana' });
  e.ponerNombre('Ana');
  e.ganarReputacion(2000, 'prueba', 'cap1');
  e.actualizarRanking(12);
  e.cambiarPartida('represa.v1.leo');
  e.ponerNombre('Leo');
  e.ganarReputacion(1500, 'prueba', 'cap1');
  e.actualizarRanking(9);
  assert.deepEqual(crearEstado(almacen, { clave: null }).ranking.map((f) => `${f.nombre} ${f.reputacion}`), ['Ana 2000', 'Leo 1500']);
});

test('sin almacenamiento, volver a elegir a un jugador (o ir y volver de otro) no borra su partida', () => {
  const bloqueado = { getItem: () => null, setItem: () => { throw new Error('bloqueado'); }, removeItem: () => {} };
  const e = crearEstado(bloqueado, { clave: null });
  e.cambiarPartida('represa.v1.a');
  e.ponerNombre('Ana');
  e.gastar(6, 'error', 'cap1');
  e.cambiarPartida('represa.v1.a');
  assert.equal(e.perfil.nombre, 'Ana');
  assert.equal(e.fondo, FONDO_INICIAL - 6);
  e.cambiarPartida('represa.v1.b');
  assert.equal(e.fondo, FONDO_INICIAL, 'el otro jugador tiene su propia partida');
  assert.deepEqual(e.resumenDePartida('represa.v1.a'), { nombre: 'Ana', fases: 0, reputacion: 0 }, 'la lista de jugadores ve su nombre');
  e.cambiarPartida('represa.v1.a');
  assert.equal(e.perfil.nombre, 'Ana');
  assert.equal(e.fondo, FONDO_INICIAL - 6);
});

test('el avance de las misiones de una fase se guarda, no baja al retomarla y se borra al terminarla', () => {
  const almacen = almacenFalso();
  const e = crearEstado(almacen);
  assert.equal(e.avanceDeFase('cap1'), 0);
  e.anotarAvance('cap1', 1 / 3);
  assert.equal(e.avanceDeFase('cap1'), 0, 'solo cuenta en una fase empezada');
  e.capituloEnCurso('cap1');
  e.anotarAvance('cap1', 2 / 3);
  e.anotarAvance('cap1', 1 / 3); // al volver al capítulo, las misiones resueltas se repasan desde la primera
  assert.equal(crearEstado(almacen).avanceDeFase('cap1'), 2 / 3);
  e.completarCapitulo('cap1', { estrellas: 3 });
  assert.equal(e.avanceDeFase('cap1'), 0);
});
