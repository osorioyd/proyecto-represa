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
  HERRAMIENTAS,
  MAQUINAS,
  revisarMaquina,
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

test('el concreto se cobra proporcional al volumen usado; por turnos completos ganaría la misma planta', () => {
  for (const p of PLANTAS) {
    assert.ok(cerca(liquidarContrato(p.id).costo, (p.precioTurno / p.volumen) * NECESIDAD_M3), p.id);
  }
  const porTurnosCompletos = (p) => Math.ceil(NECESIDAD_M3 / p.volumen) * p.precioTurno;
  assert.ok(porTurnosCompletos(planta('rio')) < porTurnosCompletos(planta('andes')));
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

// ---------- La máquina de integrales ----------

test('el tablero tiene las cuatro herramientas del taller', () => {
  assert.deepEqual(HERRAMIENTAS.map((h) => h.id), ['sustitucion', 'partes', 'trigonometrica', 'fracciones']);
});

test('cada máquina pide una herramienta del tablero y tiene un atasco para cada herramienta equivocada', () => {
  const ids = HERRAMIENTAS.map((h) => h.id);
  for (const [nombre, maquina] of Object.entries(MAQUINAS)) {
    assert.ok(maquina.herramientas.length > 0 && maquina.herramientas.every((id) => ids.includes(id)), nombre);
    for (const otra of ids.filter((id) => !maquina.herramientas.includes(id))) {
      const textos = [maquina.atascos[otra], maquina.desvios?.[otra]].filter(Boolean);
      assert.equal(textos.length, 1, `${nombre}: ${otra} se atasca o es un desvío, no las dos cosas`);
    }
  }
});

test('sin herramienta, o con pasos sin elegir, la máquina no arranca y no se cobra', () => {
  assert.equal(revisarMaquina(MAQUINAS.rio, { herramienta: null, elecciones: ['den'] }).estado, 'incompleta');
  assert.equal(revisarMaquina(MAQUINAS.rio, { herramienta: 'sustitucion', elecciones: [] }).estado, 'incompleta');
  assert.equal(revisarMaquina(MAQUINAS.ciclica, { herramienta: 'partes', elecciones: ['trig'] }).estado, 'incompleta');
  assert.equal(revisarMaquina(MAQUINAS.fracciones, { herramienta: 'fracciones', elecciones: [['f1']] }).estado, 'incompleta');
  assert.equal(revisarMaquina(MAQUINAS.rio, undefined).estado, 'incompleta');
});

test('una herramienta equivocada no se revisa (ni se cobra) hasta que el reto está completo', () => {
  for (const [nombre, maquina] of Object.entries(MAQUINAS)) {
    for (const { id } of HERRAMIENTAS) {
      assert.equal(revisarMaquina(maquina, { herramienta: id, elecciones: [] }).estado, 'incompleta', `${nombre}: ${id}`);
    }
  }
});

test('una herramienta equivocada atasca la máquina con su mensaje', () => {
  const r = revisarMaquina(MAQUINAS.partes, { herramienta: 'sustitucion', elecciones: ['alg'] });
  assert.equal(r.estado, 'herramienta');
  assert.equal(r.mensaje, MAQUINAS.partes.atascos.sustitucion);
});

test('misión 1: u = t² + 1 en la planta El Río; en Los Andes sirven u = t² + 16 y u = √(t² + 16)', () => {
  assert.equal(revisarMaquina(MAQUINAS.rio, { herramienta: 'sustitucion', elecciones: ['den'] }).estado, 'correcta');
  assert.equal(revisarMaquina(MAQUINAS.rio, { herramienta: 'sustitucion', elecciones: ['num'] }).estado, 'eleccion');
  assert.equal(revisarMaquina(MAQUINAS.andes, { herramienta: 'sustitucion', elecciones: ['interior'] }).estado, 'correcta');
  assert.equal(revisarMaquina(MAQUINAS.andes, { herramienta: 'sustitucion', elecciones: ['raiz'] }).estado, 'correcta');
  const mal = revisarMaquina(MAQUINAS.andes, { herramienta: 'sustitucion', elecciones: ['t'] });
  assert.equal(mal.estado, 'eleccion');
  assert.ok(mal.mensaje && mal.tex);
});

test('misión 2: por partes con u = x (ILATE); la cíclica exige el mismo tipo de u en las dos pasadas', () => {
  assert.equal(revisarMaquina(MAQUINAS.partes, { herramienta: 'partes', elecciones: ['alg'] }).estado, 'correcta');
  assert.equal(revisarMaquina(MAQUINAS.partes, { herramienta: 'partes', elecciones: ['exp'] }).estado, 'eleccion');
  for (const tipo of ['trig', 'exp']) {
    assert.equal(revisarMaquina(MAQUINAS.ciclica, { herramienta: 'partes', elecciones: [tipo, tipo] }).estado, 'correcta', tipo);
  }
  assert.equal(revisarMaquina(MAQUINAS.ciclica, { herramienta: 'partes', elecciones: ['trig', 'exp'] }).estado, 'eleccion');
  assert.equal(revisarMaquina(MAQUINAS.ciclica, { herramienta: 'partes', elecciones: ['exp', 'trig'] }).estado, 'eleccion');
});

test('por partes: el mensaje dice qué quedó mal y cómo revisarlo, según lo que se señaló', () => {
  const mensajeCon = (maquina, elecciones) => revisarMaquina(maquina, { herramienta: 'partes', elecciones }).mensaje;
  assert.match(mensajeCon(MAQUINAS.partes, ['exp']), /u = e²ˣ y dv = x dx.*x².*ILATE/s);
  assert.match(mensajeCon(MAQUINAS.ciclica, ['exp', 'trig']), /primera pasada u fue la exponencial.*segunda, la trigonométrica/s);
  assert.match(mensajeCon(MAQUINAS.ciclica, ['trig', 'exp']), /primera pasada u fue la trigonométrica.*segunda, la exponencial/s);
});

test('con dos pasadas, el aviso de incompleto dice cuál falta', () => {
  const avisoCon = (elecciones) => revisarMaquina(MAQUINAS.ciclica, { herramienta: 'partes', elecciones });
  assert.deepEqual(avisoCon([]), { estado: 'incompleta', mensaje: 'Falta la primera pasada: señala la parte que será u.' });
  assert.deepEqual(avisoCon(['exp']), { estado: 'incompleta', mensaje: 'Falta la segunda pasada: señala u en la integral nueva.' });
});

test('misión 3: u = cos x en sen³x·cos²x; x = 3 sen θ en la compuerta', () => {
  assert.equal(revisarMaquina(MAQUINAS.potencias, { herramienta: 'trigonometrica', elecciones: ['cos'] }).estado, 'correcta');
  assert.equal(revisarMaquina(MAQUINAS.potencias, { herramienta: 'trigonometrica', elecciones: ['sen'] }).estado, 'eleccion');
  assert.equal(revisarMaquina(MAQUINAS.compuerta, { herramienta: 'trigonometrica', elecciones: ['sen'] }).estado, 'correcta');
  assert.equal(revisarMaquina(MAQUINAS.compuerta, { herramienta: 'trigonometrica', elecciones: ['tan'] }).estado, 'eleccion');
  assert.equal(revisarMaquina(MAQUINAS.compuerta, { herramienta: 'trigonometrica', elecciones: ['sec'] }).estado, 'eleccion');
});

test('la vibradora también se resuelve con sustitución, porque u = cos x lo es', () => {
  const conSustitucion = revisarMaquina(MAQUINAS.potencias, { herramienta: 'sustitucion', elecciones: ['cos'] });
  assert.deepEqual(conSustitucion, revisarMaquina(MAQUINAS.potencias, { herramienta: 'trigonometrica', elecciones: ['cos'] }));
  assert.equal(revisarMaquina(MAQUINAS.potencias, { herramienta: 'sustitucion', elecciones: ['sen'] }).estado, 'eleccion');
});

test('un camino válido que no es el del tablero es un desvío: orienta sin contar como error', () => {
  const casos = [
    [MAQUINAS.compuerta, 'sustitucion', 'sen'],
    [MAQUINAS.rio, 'trigonometrica', 'den'],
    [MAQUINAS.andes, 'trigonometrica', 'interior'],
  ];
  for (const [maquina, herramienta, eleccion] of casos) {
    const r = revisarMaquina(maquina, { herramienta, elecciones: [eleccion] });
    assert.equal(r.estado, 'desvio', herramienta);
    assert.equal(r.mensaje, maquina.desvios[herramienta]);
    assert.equal(r.tex, undefined, 'no muestra la integral resuelta');
  }
  const malCambio = revisarMaquina(MAQUINAS.compuerta, { herramienta: 'sustitucion', elecciones: ['tan'] });
  assert.equal(malCambio.estado, 'eleccion');
  assert.match(malCambio.mensaje, /tan/, 'explica el cambio que se eligió, no otro');
});

test('misión 4: con los dos factores tapados, las fracciones parciales dan A = 2 y B = 3', () => {
  const r = revisarMaquina(MAQUINAS.fracciones, { herramienta: 'fracciones', elecciones: [['f2', 'f1']] });
  assert.equal(r.estado, 'correcta');
  const { revelar } = MAQUINAS.fracciones.pasos[0];
  assert.match(revelar.f1, /= 2$/);
  assert.match(revelar.f2, /= 3$/);
});

test('las fórmulas de las máquinas no tienen caracteres de control (p. ej. una barra mal escapada)', () => {
  const textos = [];
  for (const maquina of Object.values(MAQUINAS)) {
    for (const paso of maquina.pasos) {
      textos.push(paso.tex([]), paso.tex(['trig']), paso.tex(['exp']), ...Object.values(paso.revelar ?? {}).filter(Boolean));
    }
  }
  for (const t of textos) assert.ok(!/[\u0000-\u001f]/.test(t), JSON.stringify(t));
});

test('toda combinación de partes con la herramienta correcta da un resultado con fórmula limpia', () => {
  const combinaciones = (pasos) => pasos.reduce((acum, paso) => acum.flatMap((previas) => {
    const opciones = paso.tipo === 'cubrir' ? [Object.keys(paso.revelar)] : Object.keys(paso.opciones);
    return opciones.map((o) => [...previas, o]);
  }), [[]]);
  for (const [nombre, maquina] of Object.entries(MAQUINAS)) {
    for (const elecciones of combinaciones(maquina.pasos)) {
      const r = revisarMaquina(maquina, { herramienta: maquina.herramientas[0], elecciones });
      assert.ok(['correcta', 'eleccion'].includes(r.estado), `${nombre} ${elecciones}`);
      assert.ok(r.tex && !/[\u0000-\u001f]/.test(r.tex + (r.nota ?? '')), `${nombre} ${elecciones}`);
      if (r.estado === 'eleccion') assert.ok(r.mensaje, `${nombre} ${elecciones}`);
    }
  }
});

test('revisarMaquina tolera valores dañados de una partida guardada sin lanzar errores', () => {
  assert.equal(revisarMaquina(MAQUINAS.rio, null).estado, 'incompleta');
  assert.equal(revisarMaquina(MAQUINAS.rio, { herramienta: 'sustitucion', elecciones: null }).estado, 'incompleta');
  assert.equal(revisarMaquina(MAQUINAS.fracciones, { herramienta: 'fracciones', elecciones: ['f1f2'] }).estado, 'incompleta');
  const rara = revisarMaquina(MAQUINAS.rio, { herramienta: 'toString', elecciones: ['den'] });
  assert.equal(rara.estado, 'herramienta');
  assert.equal(typeof rara.mensaje, 'string');
});
