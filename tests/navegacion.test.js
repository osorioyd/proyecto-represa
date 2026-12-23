import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { iniciarNavegacion, LUGAR } from '../js/ui/navegacion.js';

/** Lo mínimo de un elemento del DOM que usa la barra. */
function nodoFalso() {
  const atributos = new Map();
  const oyentes = [];
  return {
    hidden: true,
    textContent: '',
    title: '',
    setAttribute: (clave, valor) => atributos.set(clave, valor),
    removeAttribute: (clave) => atributos.delete(clave),
    addEventListener: (_tipo, fn) => oyentes.push(fn),
    click: () => oyentes.forEach((fn) => fn()),
    get esActual() { return atributos.get('aria-current') === 'page'; },
  };
}

let nodos;
let subidas;
let visitas;
let navegacion;

beforeEach(() => {
  nodos = { 'nav-inicio': nodoFalso(), 'nav-mapa': nodoFalso(), 'nav-fase': nodoFalso() };
  subidas = 0;
  visitas = [];
  globalThis.document = { getElementById: (id) => nodos[id] };
  globalThis.window = { scrollTo: () => { subidas += 1; } };
  navegacion = iniciarNavegacion({ alInicio: () => visitas.push('inicio'), alMapa: () => visitas.push('mapa') });
});

afterEach(() => {
  delete globalThis.document;
  delete globalThis.window;
});

const actuales = () => Object.keys(nodos).filter((id) => nodos[id].esActual);

test('la barra marca un solo lugar y muestra la fase solo dentro de un capítulo', () => {
  navegacion.marcar(LUGAR.INICIO);
  assert.deepEqual(actuales(), ['nav-inicio']);
  assert.equal(nodos['nav-fase'].hidden, true);
  navegacion.marcar(LUGAR.FASE, { numero: 3, titulo: 'Planos calibrados' });
  assert.deepEqual(actuales(), ['nav-fase']);
  assert.equal(nodos['nav-fase'].hidden, false);
  assert.equal(nodos['nav-fase'].textContent, 'Fase 3');
  assert.equal(nodos['nav-fase'].title, 'Planos calibrados');
  navegacion.marcar(LUGAR.MAPA);
  assert.deepEqual(actuales(), ['nav-mapa']);
  assert.equal(nodos['nav-fase'].hidden, true);
});

test('desde una fase se puede ir al mapa o al inicio', () => {
  navegacion.marcar(LUGAR.FASE, { numero: 1, titulo: 'Topografía del terreno' });
  nodos['nav-mapa'].click();
  nodos['nav-inicio'].click();
  assert.deepEqual(visitas, ['mapa', 'inicio']);
});

test('pulsar el lugar donde ya se está solo sube al principio: no vuelve a armar la pantalla', () => {
  navegacion.marcar(LUGAR.MAPA);
  nodos['nav-mapa'].click();
  assert.deepEqual(visitas, []);
  assert.equal(subidas, 1);
});
