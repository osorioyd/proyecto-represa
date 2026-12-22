import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sumaRiemann } from '../js/core/riemann.js';
import {
  PERFIL,
  NIVEL,
  COSTO_DESBALANCE,
  REP_NIVEL_OPTIMO,
  desbalance,
  nivelEquilibrio,
  liquidarNivel,
  reputacionNivel,
  CALIBRACION,
  ANCLAJE,
  DRENAJE,
  SINTESIS,
  balanceHasta,
  movimientoDeTierra,
  ENGRANAJES,
  revisarEngranajes,
  COMPUERTA,
  revisarCompuerta,
  MAQUINA_ANCLAJE,
} from '../js/capitulos/cap3-planos/logica.js';
import { revisarMaquina, HERRAMIENTAS } from '../js/capitulos/cap2-taller/logica.js';

const cerca = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const integralNumerica = (f, a, b, n = 20000) => sumaRiemann(f, a, b, n, 'medio');

test('el área bajo el perfil del lecho es 15 m² y F es su antiderivada (TFC)', () => {
  const { f, F, a, b, area } = PERFIL;
  assert.equal(area, 15);
  assert.ok(cerca(integralNumerica(f, a, b), area));
  assert.ok(cerca(F(b) - F(a), area, 1e-12));
  for (const x of [0.7, 2.9, 5.2]) {
    const h = 1e-5;
    assert.ok(cerca((F(x + h) - F(x - h)) / (2 * h), f(x), 1e-6));
  }
});

test('el nivel de equilibrio compensa corte y relleno: ∫(p − h) dx = 0', () => {
  const h = nivelEquilibrio();
  assert.equal(h, 2.5);
  assert.ok(cerca(integralNumerica((x) => PERFIL.f(x) - h, PERFIL.a, PERFIL.b), 0));
  assert.ok(h >= NIVEL.min && h <= NIVEL.max && Number.isInteger((h - NIVEL.min) / NIVEL.paso), 'el óptimo se puede elegir en el control');
});

test('el desbalance es positivo si sobra tierra y negativo si falta', () => {
  assert.equal(desbalance(2.5), 0);
  assert.equal(desbalance(2), 3); // nivel bajo: se corta más de lo que se rellena
  assert.equal(desbalance(3), -3); // nivel alto: hay que traer tierra
});

test('liquidarNivel cobra el desbalance y premia solo el nivel de equilibrio', () => {
  const optimo = liquidarNivel(2.5);
  assert.deepEqual([optimo.costo, optimo.tipo, optimo.esOptimo], [0, 'equilibrio', true]);
  assert.equal(reputacionNivel(optimo), REP_NIVEL_OPTIMO);

  const alto = liquidarNivel(3);
  assert.equal(alto.tipo, 'falta');
  assert.ok(cerca(alto.costo, 3 * COSTO_DESBALANCE));
  assert.equal(reputacionNivel(alto), 0);

  const bajo = liquidarNivel(1);
  assert.equal(bajo.tipo, 'sobra');
  assert.ok(cerca(bajo.costo, 9 * COSTO_DESBALANCE));
  assert.throws(() => liquidarNivel(7), RangeError);
});

test('calibración: V′(t) es el caudal (TFC parte 1) y V(2) se calcula con los nuevos límites', () => {
  const { caudal, V, limitesU, volumen } = CALIBRACION;
  assert.deepEqual(limitesU, [0, 4]);
  assert.ok(cerca(volumen, 3 * (1 - Math.exp(-4))));
  assert.ok(cerca(integralNumerica(caudal, 0, 2), volumen));
  for (const t of [0.5, 1.4]) {
    const h = 1e-5;
    assert.ok(cerca((V(t + h) - V(t - h)) / (2 * h), caudal(t), 1e-6));
  }
});

test('anclaje: por partes con límites, [uv] y la integral residual usan los mismos límites', () => {
  const { f, a, b, terminoUV, valor } = ANCLAJE;
  assert.equal(a, 1);
  assert.equal(b, Math.E);
  assert.ok(cerca(terminoUV, Math.E ** 2 / 2));
  assert.ok(cerca(valor, (Math.E ** 2 + 1) / 4));
  assert.ok(cerca(integralNumerica(f, a, b), valor));
});

test('drenaje y síntesis coinciden con la integración numérica', () => {
  assert.ok(cerca(DRENAJE.valor, 0.5 * Math.log(1.5)));
  assert.ok(cerca(integralNumerica(DRENAJE.f, DRENAJE.a, DRENAJE.b), DRENAJE.valor));
  assert.deepEqual(SINTESIS.limitesU, [1, 2]);
  assert.ok(cerca(SINTESIS.valor, 2 * Math.E ** 2));
  assert.ok(cerca(integralNumerica(SINTESIS.f, SINTESIS.a, SINTESIS.b), SINTESIS.valor, 1e-5));
});

// ---------- Misión 1: la excavadora ----------

test('la excavadora lleva el balance ∫₀ˢ (p − h) dx y separa lo cortado de lo rellenado', () => {
  for (const h of [1, 2.5, 3.25]) {
    for (const s of [0, 1.7, 4.2, 6]) {
      const { corte, relleno, balance } = movimientoDeTierra(h, s);
      assert.ok(corte >= 0 && relleno >= 0, `h=${h}, s=${s}`);
      assert.ok(cerca(balance, balanceHasta(h, s), 1e-9));
      assert.ok(cerca(corte - relleno, balance, 1e-9));
      assert.ok(cerca(balanceHasta(h, s), integralNumerica((x) => PERFIL.f(x) - h, 0, s)));
      assert.ok(cerca(corte, integralNumerica((x) => Math.max(PERFIL.f(x) - h, 0), 0, s), 1e-4));
    }
  }
});

test('al terminar el barrido, el balance es el desbalance que se liquida', () => {
  for (let h = NIVEL.min; h <= NIVEL.max; h += NIVEL.paso) {
    assert.ok(cerca(movimientoDeTierra(h, PERFIL.b).balance, desbalance(h), 1e-9), `h=${h}`);
  }
  const equilibrio = movimientoDeTierra(nivelEquilibrio(), PERFIL.b);
  assert.ok(equilibrio.corte > 1, 'en el equilibrio sí se mueve tierra');
  assert.ok(cerca(equilibrio.corte, equilibrio.relleno, 1e-9));
});

test('un cruce que cae justo en un nodo de la malla también separa el corte del relleno', () => {
  assert.equal(PERFIL.f(3), 2.5); // el lecho toca el nivel de equilibrio en x = 3
  const cruzado = (x) => Math.max(PERFIL.f(x) - 2.5, 0);
  assert.ok(cerca(movimientoDeTierra(2.5, 6).corte, integralNumerica(cruzado, 0, 6), 1e-4));
  assert.ok(cerca(movimientoDeTierra(2.5, 3).corte, integralNumerica(cruzado, 0, 3), 1e-4));
});

// ---------- Engranajes de límites ----------

const eleccionCorrecta = (config) => Object.fromEntries(config.pares.map((par) => [par.id, par.correcta]));
const textoCorrecto = (config) => config.pares.map((par) => par.dientes.find((d) => d.id === par.correcta).texto);

test('cada engranaje tiene valores únicos, incluye el correcto y explica cada valor que no encaja', () => {
  for (const [nombre, config] of Object.entries(ENGRANAJES)) {
    assert.ok(config.pares.length >= 2, nombre);
    for (const par of config.pares) {
      const ids = par.dientes.map((d) => d.id);
      assert.equal(new Set(ids).size, ids.length, `${nombre}.${par.id}: dientes repetidos`);
      assert.ok(ids.includes(par.correcta), `${nombre}.${par.id}: falta el valor correcto`);
      assert.ok(par.dientes.length >= 3, `${nombre}.${par.id}: muy pocos valores`);
      for (const diente of par.dientes.filter((d) => d.id !== par.correcta)) {
        const r = revisarEngranajes(config, { ...eleccionCorrecta(config), [par.id]: diente.id });
        assert.equal(r.estado, 'error', `${nombre}.${par.id}=${diente.id}`);
        assert.deepEqual(r.errados, [par.id]);
        assert.ok(r.mensaje.includes(diente.texto), 'el mensaje nombra el valor que no encajó');
      }
    }
  }
});

test('con todos los límites correctos, los engranajes encajan y muestran la integral nueva', () => {
  for (const [nombre, config] of Object.entries(ENGRANAJES)) {
    const r = revisarEngranajes(config, eleccionCorrecta(config));
    assert.equal(r.estado, 'correcta', nombre);
    assert.match(r.tex, /\S/);
    assert.match(config.integral(Object.fromEntries(config.pares.map((par) => [par.id, '\\square']))), /\\square/);
  }
});

test('un engranaje sin girar es un aviso gratis, aunque otro esté mal; los valores dañados cuentan como sin girar', () => {
  const { limnimetro } = ENGRANAJES;
  for (const valor of [null, undefined, 'texto', {}, { inf: '0' }, { inf: '1' }, { inf: 'toString', sup: 't2' }, { inf: 0, sup: 't2' }]) {
    const r = revisarEngranajes(limnimetro, valor);
    assert.equal(r.estado, 'incompleta', JSON.stringify(valor));
    assert.match(r.mensaje, /\S/);
  }
  const dosMalos = revisarEngranajes(limnimetro, { inf: '1', sup: 't' });
  assert.deepEqual(dosMalos.errados, ['inf', 'sup']);
});

test('los límites nuevos son los de cada cambio de variable', () => {
  assert.deepEqual(textoCorrecto(ENGRANAJES.limnimetro), ['0', 't²']); // u = s²: s = 0 → 0, s = t → t²
  assert.deepEqual(textoCorrecto(ENGRANAJES.partes), ['1', 'e']); // por partes x no cambia
  assert.deepEqual([ANCLAJE.a, ANCLAJE.b], [1, Math.E]);
  assert.deepEqual(textoCorrecto(ENGRANAJES.drenaje), ['1', '2', '3', '4']); // w = x − 1, z = x + 1 con x de 2 a 3
  const drenaje = 0.5 * (Math.log(2) - Math.log(1)) - 0.5 * (Math.log(4) - Math.log(3));
  assert.ok(cerca(drenaje, DRENAJE.valor));
  assert.deepEqual(textoCorrecto(ENGRANAJES.sintesis), ['1', '2']); // u = √x con x de 1 a 4
  assert.ok(cerca(integralNumerica((u) => 2 * u * Math.exp(u), 1, 2), SINTESIS.valor, 1e-5));
  const t = 1.3; // V(t) = 3 ∫₀^{t²} e^(−u) du
  assert.ok(cerca(3 * integralNumerica((u) => Math.exp(-u), 0, t ** 2), CALIBRACION.V(t)));
});

// ---------- Misión 2: la compuerta ----------

test('compuerta: solo cerrarla a las 1,5 h deja en el tanque el volumen pedido', () => {
  const { min, max, paso } = COMPUERTA.cierre;
  const aciertan = [];
  for (let k = Math.round(min / paso); k <= Math.round(max / paso); k += 1) {
    const T = Math.round(k * paso * 100) / 100;
    const r = revisarCompuerta(T);
    assert.ok(cerca(r.volumen, CALIBRACION.V(T)), `T=${T}`);
    assert.ok(cerca(r.diferencia, r.volumen - COMPUERTA.objetivo));
    if (r.estado === 'correcta') aciertan.push(T);
    else assert.equal(r.estado, T < 1.5 ? 'falta' : 'sobra', `T=${T}`);
  }
  assert.deepEqual(aciertan, [1.5]);
  assert.ok(COMPUERTA.objetivo < COMPUERTA.capacidad);
  assert.ok(cerca(CALIBRACION.V(1.5), COMPUERTA.objetivo, 1e-3), 'el volumen pedido es V(1,5) redondeado');
});

test('compuerta sin programar o fuera del reloj no se califica', () => {
  for (const T of [null, undefined, NaN, '1.5', 0, 3.5, -1, Infinity]) {
    assert.equal(revisarCompuerta(T).estado, 'incompleta', String(T));
  }
});

// ---------- Misión 3: la máquina del taller ----------

test('máquina del anclaje: por partes con u = ln x simplifica, u = x complica y otra herramienta se atasca', () => {
  const bien = revisarMaquina(MAQUINA_ANCLAJE, { herramienta: 'partes', elecciones: ['log'] });
  assert.equal(bien.estado, 'correcta');
  assert.match(bien.tex, /\\square/, 'los límites los fijan después los engranajes');
  const mal = revisarMaquina(MAQUINA_ANCLAJE, { herramienta: 'partes', elecciones: ['alg'] });
  assert.equal(mal.estado, 'eleccion');
  assert.match(mal.tex, /\S/);
  assert.match(mal.mensaje, /\S/);
  for (const herramienta of HERRAMIENTAS.filter((h) => h.id !== 'partes')) {
    const r = revisarMaquina(MAQUINA_ANCLAJE, { herramienta: herramienta.id, elecciones: ['log'] });
    assert.equal(r.estado, 'herramienta');
    assert.equal(r.mensaje, MAQUINA_ANCLAJE.atascos[herramienta.id]);
  }
});
