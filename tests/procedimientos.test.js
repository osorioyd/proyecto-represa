import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { partirFormulas } from '../js/ui/procedimiento.js';
import { procedimientoDx } from '../js/capitulos/cap1-topografia/procedimientos.js';

const CAPITULOS = readdirSync('js/capitulos', { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
const PASOS_DEL_JUGADOR = new Set(['cap1-dx-vuelo']); // su procedimiento depende de lo que declaró

const idsDePreguntas = (capitulo) => [...readFileSync(`js/capitulos/${capitulo}/capitulo.js`, 'utf8').matchAll(/^\s*id: '(cap\d-[^']+)'/gm)]
  .map(([, id]) => id);
const procedimientosDe = async (capitulo) => (await import(`../js/capitulos/${capitulo}/procedimientos.js`)).PROCEDIMIENTOS;
const cuenta = (texto, letra) => texto.split(letra).length - 1;

function revisarPaso({ texto, formula }, donde) {
  assert.match(texto, /\S/, donde);
  assert.equal(cuenta(texto, '$') % 2, 0, `${donde}: un $ sin cerrar`);
  for (const codigo of [formula ?? '', ...partirFormulas(texto).filter((p) => p.esFormula).map((p) => p.contenido)]) {
    assert.equal(cuenta(codigo, '{'), cuenta(codigo, '}'), `${donde}: llaves sin cerrar en ${codigo}`);
    assert.equal(cuenta(codigo, '\\left'), cuenta(codigo, '\\right'), `${donde}: \\left sin \\right en ${codigo}`);
  }
}

test('cada pregunta de los seis capítulos tiene su paso a paso, y no sobra ninguno', async () => {
  assert.equal(CAPITULOS.length, 6);
  for (const capitulo of CAPITULOS) {
    const esperados = idsDePreguntas(capitulo).filter((id) => !PASOS_DEL_JUGADOR.has(id));
    assert.ok(esperados.length > 0, capitulo);
    assert.deepEqual(Object.keys(await procedimientosDe(capitulo)).sort(), esperados.sort(), capitulo);
  }
});

test('cada paso explica algo y su LaTeX está balanceado', async () => {
  for (const capitulo of CAPITULOS) {
    for (const [id, pasos] of Object.entries(await procedimientosDe(capitulo))) {
      assert.ok(pasos.length >= 2, id);
      pasos.forEach((paso, i) => revisarPaso(paso, `${id}, paso ${i + 1}`));
    }
  }
});

test('el paso a paso del ancho de franja usa las pasadas del jugador', () => {
  const pasos = procedimientoDx(7);
  pasos.forEach((paso, i) => revisarPaso(paso, `dx, paso ${i + 1}`));
  assert.match(pasos.at(-1).formula, /\{4\}\{7\}/);
});

test('partirFormulas separa el texto de lo que va entre signos $', () => {
  assert.deepEqual(partirFormulas('Con $u = x$ queda'), [
    { esFormula: false, contenido: 'Con ' }, { esFormula: true, contenido: 'u = x' }, { esFormula: false, contenido: ' queda' },
  ]);
  assert.deepEqual(partirFormulas('$x$'), [{ esFormula: true, contenido: 'x' }]);
});
