import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sumaRiemann } from '../js/core/riemann.js';
import {
  CUENCO,
  TOBERA,
  VALVULA,
  DISENOS,
  VOLUMEN_HIDRONEUMATICO,
  COSTO_LAMINA,
  REP_TANQUE_OPTIMO,
  volumenDiseno,
  superficieDiseno,
  disenoOptimo,
  PIEZAS,
  revisarPieza,
  radioDelPerfil,
  TANQUE,
  metricasPerfil,
  revisarTanque,
  liquidarTanque,
  reputacionTanque,
} from '../js/capitulos/cap5-tanques/logica.js';

const cerca = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const integralNumerica = (f, a, b, n = 20000) => sumaRiemann(f, a, b, n, 'medio');
const derivadaNumerica = (f, x, h = 1e-6) => (f(x + h) - f(x - h)) / (2 * h);

test('el cuenco del tanque (discos): cada disco tiene área πx y el volumen es 8π', () => {
  const { R, area, a, b, volumen } = CUENCO;
  for (const x of [0.5, 2, 3.7]) assert.ok(cerca(area(x), Math.PI * R(x) ** 2, 1e-12));
  assert.ok(cerca(integralNumerica(area, a, b), volumen));
  assert.ok(cerca(volumen, 8 * Math.PI, 1e-12));
});

test('la tobera (arandelas): R = x por fuera, r = x² por dentro y el volumen es 2π/15', () => {
  const { R, r, a, b, integrando, volumen } = TOBERA;
  assert.equal(R(a), r(a));
  assert.equal(R(b), r(b));
  for (const x of [0.2, 0.5, 0.9]) {
    assert.ok(R(x) > r(x), 'el radio exterior es el mayor');
    assert.ok(cerca(integrando(x), R(x) ** 2 - r(x) ** 2, 1e-12));
  }
  assert.ok(cerca(Math.PI * integralNumerica(integrando, a, b), volumen));
  assert.ok(cerca(volumen, (2 * Math.PI) / 15, 1e-12));
});

test('la válvula esférica (superficie): f·√(1 + f′²) = 1 y el área es 4π', () => {
  const { f, derivada, a, b, superficie } = VALVULA;
  for (const x of [-0.6, 0.2, 0.7]) {
    assert.ok(cerca(derivadaNumerica(f, x), derivada(x), 1e-6));
    assert.ok(cerca(f(x) * Math.sqrt(1 + derivada(x) ** 2), 1, 1e-12));
  }
  assert.ok(cerca(2 * Math.PI * integralNumerica((x) => f(x) * Math.sqrt(1 + derivada(x) ** 2), a, b), superficie));
  assert.ok(cerca(superficie, 4 * Math.PI, 1e-12));
});

test('los tres diseños del tanque hidroneumático guardan el mismo volumen (36π m³)', () => {
  assert.ok(cerca(VOLUMEN_HIDRONEUMATICO, 36 * Math.PI, 1e-12));
  assert.equal(DISENOS.length, 3);
  for (const d of DISENOS) assert.ok(cerca(volumenDiseno(d), VOLUMEN_HIDRONEUMATICO, 1e-9), d.id);
});

test('la esfera es el diseño con menos lámina: 36π m² frente a 42π y 44π', () => {
  const superficies = Object.fromEntries(DISENOS.map((d) => [d.id, superficieDiseno(d) / Math.PI]));
  assert.ok(cerca(superficies.esfera, 36, 1e-9));
  assert.ok(cerca(superficies['cilindro-compacto'], 42, 1e-9));
  assert.ok(cerca(superficies['cilindro-esbelto'], 44, 1e-9));
  assert.equal(disenoOptimo().id, 'esfera');
});

// ---------- El torno: fabricar las piezas con puntos de control ----------

const centesimas = (v) => Math.round(v * 100) / 100;
/** El perfil correcto: en cada x, el valor de la rejilla más cercano a la fórmula de la pieza. */
const perfilCorrecto = (pieza) =>
  Object.fromEntries(pieza.perfiles.map((p) => [p.id, pieza.xs.map((x) => centesimas(Math.round(p.f(x) / pieza.paso) * pieza.paso))]));

test('cada pieza se fabrica con el valor de la rejilla más cercano a su fórmula, y solo con ese', () => {
  for (const [nombre, pieza] of Object.entries(PIEZAS)) {
    const bien = perfilCorrecto(pieza);
    const revision = revisarPieza(pieza, bien);
    assert.equal(revision.estado, 'correcta', nombre);
    assert.match(revision.tex, /\S/);
    for (const perfil of pieza.perfiles) {
      pieza.xs.forEach((x, indice) => {
        if (perfil.fijos.includes(indice)) return;
        for (const paso of [-pieza.paso, pieza.paso]) {
          const valor = structuredClone(bien);
          valor[perfil.id][indice] = centesimas(valor[perfil.id][indice] + paso);
          if (valor[perfil.id][indice] < pieza.rango[0] || valor[perfil.id][indice] > pieza.rango[1]) continue;
          const r = revisarPieza(pieza, valor);
          assert.equal(r.estado, 'error', `${nombre}.${perfil.id}[${indice}] ${paso}`);
          assert.deepEqual(r.errados, [{ perfil: perfil.id, indice }]);
          assert.match(r.mensaje, /\S/);
        }
      });
    }
  }
});

test('los puntos fijos no dependen de lo guardado; un perfil sin tocar o dañado es un aviso gratis', () => {
  const { cuenco } = PIEZAS;
  const bien = perfilCorrecto(cuenco);
  assert.equal(revisarPieza(cuenco, { exterior: [2, ...bien.exterior.slice(1)] }).estado, 'correcta', 'x = 0 queda fijo en 0');
  for (const valor of [null, undefined, 'x', {}, { exterior: 'x' }, { exterior: [0, 1, 1.4] }, { exterior: [0, 1, 1.43, 1.75, 2] }, { exterior: [0, 1, 1.4, 1.75, 9] }]) {
    const r = revisarPieza(cuenco, valor);
    assert.equal(r.estado, 'incompleta', JSON.stringify(valor));
    assert.match(r.mensaje, /\S/);
  }
});

test('en la tobera, cambiar el radio exterior por el interior se marca en los dos perfiles', () => {
  const { tobera } = PIEZAS;
  const bien = perfilCorrecto(tobera);
  const r = revisarPieza(tobera, { exterior: bien.interior, interior: bien.exterior });
  assert.equal(r.estado, 'error');
  assert.deepEqual(new Set(r.errados.map((e) => e.perfil)), new Set(['exterior', 'interior']));
  assert.equal(r.errados.length, 6);
});

test('el radio del perfil quebrado se interpola entre los puntos y se queda en el extremo por fuera', () => {
  const xs = [0, 1, 3];
  const radios = [0, 2, 1];
  assert.equal(radioDelPerfil(xs, radios, 0.5), 1);
  assert.equal(radioDelPerfil(xs, radios, 2), 1.5);
  assert.equal(radioDelPerfil(xs, radios, 1), 2);
  assert.equal(radioDelPerfil(xs, radios, -1), 0);
  assert.equal(radioDelPerfil(xs, radios, 5), 1);
});

// ---------- El torno libre: el tanque hidroneumático ----------

const PLANTILLA = TANQUE.plantilla;
const CASI_ESFERA = { largo: 7, radios: [0, 1.1, 2.3, 3, 3.2, 3, 2.3, 1.2, 0] };

test('el perfil por tramos mide exacto: la plantilla (cilindro) guarda 36π y lleva 42π; un cono da πr²h/3', () => {
  const cilindro = metricasPerfil(PLANTILLA.largo, PLANTILLA.radios);
  assert.ok(cerca(cilindro.volumen, 36 * Math.PI, 1e-9));
  assert.ok(cerca(cilindro.superficie, 42 * Math.PI, 1e-9));
  const cono = metricasPerfil(3, Array.from({ length: 9 }, (_, k) => (3 * k) / 8));
  assert.ok(cerca(cono.volumen, 9 * Math.PI, 1e-9));
  assert.ok(cerca(cono.superficie, 3 * Math.PI * Math.sqrt(18) + 9 * Math.PI, 1e-9), 'pared del cono más la tapa');
});

test('la plantilla se puede pedir, pero paga la lámina por encima de la esfera', () => {
  assert.equal(revisarTanque(PLANTILLA).estado, 'listo');
  const liq = liquidarTanque(PLANTILLA);
  assert.ok(cerca(liq.exceso, 6 * Math.PI, 1e-9));
  assert.ok(cerca(liq.costo, 6 * Math.PI * COSTO_LAMINA, 1e-9));
  assert.equal(liq.esOptimo, false);
  assert.equal(reputacionTanque(liq), 0);
  assert.ok(cerca(liquidarTanque({ largo: 9, radios: Array(9).fill(2) }).exceso, 8 * Math.PI, 1e-9), 'el cilindro esbelto');
});

test('un perfil casi esférico es la decisión óptima: no cuesta nada y da reputación', () => {
  assert.equal(revisarTanque(CASI_ESFERA).estado, 'listo');
  const liq = liquidarTanque(CASI_ESFERA);
  assert.ok(liq.superficie <= 36 * Math.PI * (1 + TANQUE.holguraOptima));
  assert.equal(liq.esOptimo, true);
  assert.equal(liq.costo, 0);
  assert.equal(reputacionTanque(liq), REP_TANQUE_OPTIMO);
});

test('la lámina se compara llevando el diseño a 36π m³ exactos: el ±2 % de volumen no deja ganarle a la esfera', () => {
  // Hallazgo del verificador: con 98 % del volumen, este perfil gastaba 35,8π m² y parecía mejor que la esfera.
  const casiEsferaChica = { largo: 6.5, radios: [0, 1.8, 2.5, 2.9, 3, 2.9, 2.5, 1.8, 0] };
  assert.equal(revisarTanque(casiEsferaChica).estado, 'listo');
  for (const t of [casiEsferaChica, CASI_ESFERA, PLANTILLA]) {
    const liq = liquidarTanque(t);
    const esperado = liq.superficie * (TANQUE.volumen / liq.volumen) ** (2 / 3);
    assert.ok(cerca(liq.laminaEquivalente, esperado, 1e-9), JSON.stringify(t));
    assert.ok(liq.laminaEquivalente >= liq.minima, 'ningún diseño queda por debajo de la esfera');
    assert.ok(cerca(liq.exceso, Math.max(0, liq.laminaEquivalente - liq.minima), 1e-9));
  }
  assert.equal(liquidarTanque(casiEsferaChica).esOptimo, true, 'sigue siendo casi una esfera');
  assert.ok(cerca(liquidarTanque(PLANTILLA).laminaEquivalente, 42 * Math.PI, 1e-9), 'con 36π exactos no cambia nada');
});

test('ningún perfil le gana a la esfera: S³ ≥ 36π·V² (desigualdad isoperimétrica)', () => {
  for (const t of [PLANTILLA, CASI_ESFERA, { largo: 12, radios: Array(9).fill(1) }, { largo: 5, radios: [3, 3.5, 4, 4.5, 4.5, 4.5, 4, 3.5, 3] }]) {
    const { volumen, superficie } = metricasPerfil(t.largo, t.radios);
    assert.ok(superficie ** 3 >= 36 * Math.PI * volumen ** 2, JSON.stringify(t));
  }
});

test('si el volumen se sale del 2 % no se puede pedir; valores fuera de la rejilla son un tanque inválido', () => {
  const corto = { largo: 4, radios: Array(9).fill(2) };
  assert.equal(revisarTanque(corto).estado, 'volumen');
  assert.throws(() => liquidarTanque(corto), RangeError);
  for (const malo of [null, {}, { largo: 4.3, radios: PLANTILLA.radios }, { largo: 4, radios: PLANTILLA.radios.slice(1) },
    { largo: 4, radios: [...PLANTILLA.radios.slice(1), -0.1] }, { largo: 4, radios: [...PLANTILLA.radios.slice(1), 3.05] }, { largo: 20, radios: PLANTILLA.radios }]) {
    assert.equal(revisarTanque(malo).estado, 'invalido', JSON.stringify(malo));
    assert.throws(() => liquidarTanque(malo), RangeError);
  }
});
