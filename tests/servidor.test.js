import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { resolverArchivo, tipoDeContenido, CABECERAS_SIN_CACHE } from '../scripts/servidor.mjs';

const RAIZ = resolve('/proyecto/juego');

test('la raíz y las carpetas sirven su index.html', () => {
  assert.equal(resolverArchivo(RAIZ, '/'), join(RAIZ, 'index.html'));
  assert.equal(resolverArchivo(RAIZ, '/js/'), join(RAIZ, 'js', 'index.html'));
});

test('las rutas normales se resuelven dentro de la carpeta del juego', () => {
  assert.equal(resolverArchivo(RAIZ, '/js/core/obra.js?v=3'), join(RAIZ, 'js', 'core', 'obra.js'));
  assert.equal(resolverArchivo(RAIZ, '/c%C3%A1lculo.txt'), join(RAIZ, 'cálculo.txt'));
});

test('no se puede salir de la carpeta del juego', () => {
  assert.equal(resolverArchivo(RAIZ, '/../secreto.txt'), null);
  assert.equal(resolverArchivo(RAIZ, '/js/%2e%2e/%2e%2e/secreto.txt'), null);
  assert.equal(resolverArchivo(RAIZ, '/%E0%A4%A'), null); // codificación inválida
});

test('los módulos se sirven como JavaScript (requisito de los navegadores)', () => {
  assert.equal(tipoDeContenido('main.js'), 'text/javascript; charset=utf-8');
  assert.equal(tipoDeContenido('estilos.css'), 'text/css; charset=utf-8');
  assert.equal(tipoDeContenido('index.html'), 'text/html; charset=utf-8');
  assert.equal(tipoDeContenido('KaTeX_Main-Regular.woff2'), 'font/woff2');
  assert.equal(tipoDeContenido('archivo.desconocido'), 'application/octet-stream');
});

test('el servidor le pide al navegador no guardar copias', () => {
  assert.equal(CABECERAS_SIN_CACHE['Cache-Control'], 'no-store');
});
