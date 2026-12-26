import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { crearLibrerias } from '../js/core/librerias.js';

const leer = (ruta) => readFileSync(ruta, 'utf8');
const index = leer('index.html');
const importmap = JSON.parse(index.match(/<script type="importmap">([^]*?)<\/script>/)[1]).imports;

test('la página no carga ninguna librería de internet: solo las tipografías, que son opcionales', () => {
  const externas = [...index.matchAll(/(?:src|href)="(https?:[^"]+)"/g)].map(([, url]) => new URL(url).hostname);
  assert.deepEqual(externas.filter((sitio) => !/^fonts\.(googleapis|gstatic)\.com$/.test(sitio)), []);
  for (const ruta of Object.values(importmap)) assert.match(ruta, /^\.\/lib\//);
});

test('todos los archivos de librerías que pide la página están en el proyecto', () => {
  const locales = [...index.matchAll(/(?:src|href)="(lib\/[^"]+)"/g)].map(([, ruta]) => ruta);
  assert.equal(locales.length, 3, 'estilos y código de KaTeX, y math.js');
  for (const ruta of [...locales, importmap.three, `${importmap['three/addons/']}controls/OrbitControls.js`]) assert.ok(existsSync(ruta), ruta);
  const fuentes = [...leer('lib/katex/katex.min.css').matchAll(/url\((fonts\/[^)]+\.woff2)\)/g)].map(([, ruta]) => ruta);
  assert.ok(fuentes.length > 0);
  for (const ruta of fuentes) assert.ok(existsSync(`lib/katex/${ruta}`), ruta);
});

test('las librerías son las versiones que dice lib/README.md y traen su licencia', () => {
  const guia = leer('lib/README.md');
  const versiones = {
    KaTeX: leer('lib/katex/katex.min.js').match(/version:"(\d+\.\d+\.\d+)"/)[1],
    'math.js': leer('lib/mathjs/math.js').match(/@version (\d+\.\d+\.\d+)|"(13\.\d+\.\d+)"/).slice(1).find(Boolean),
    'Three.js': `0.${leer('lib/three/three.module.min.js').match(/"(\d{3})"/)[1]}.0`,
  };
  for (const [nombre, version] of Object.entries(versiones)) assert.match(guia, new RegExp(`${nombre} \\| ${version.replaceAll('.', '\\.')}`), nombre);
  for (const carpeta of ['katex', 'mathjs', 'three']) assert.ok(existsSync(`lib/${carpeta}/LICENSE`), carpeta);
});

// ---------- Reintento de carga ----------

/** Dos librerías falsas: `cargadas` dice cuáles están; `cargar` las agrega salvo que `caidas` las incluya. */
function escenario({ cargadas = [], caidas = [] } = {}) {
  const listas = new Set(cargadas);
  const pedidas = [];
  const librerias = crearLibrerias(['katex', 'math'].map((id) => ({
    id,
    estaLista: () => listas.has(id),
    cargar: async () => {
      pedidas.push(id);
      if (caidas.includes(id)) throw new Error('sin conexión');
      listas.add(id);
    },
  })));
  return { librerias, pedidas, caidas };
}

test('reintentar carga solo lo que falta', async () => {
  const { librerias, pedidas } = escenario({ cargadas: ['katex'] });
  assert.equal(librerias.completas, false);
  assert.equal(await librerias.reintentar(), true);
  assert.deepEqual(pedidas, ['math']);
  assert.equal(librerias.completas, true);
});

test('si una sigue caída, el reintento lo dice y se puede volver a probar', async () => {
  const { librerias, pedidas, caidas } = escenario({ caidas: ['math'] });
  assert.equal(await librerias.reintentar(), false);
  caidas.length = 0;
  assert.equal(await librerias.reintentar(), true);
  assert.deepEqual(pedidas, ['katex', 'math', 'math']);
});

test('dos clics seguidos comparten el mismo intento', async () => {
  const { librerias, pedidas } = escenario();
  assert.deepEqual(await Promise.all([librerias.reintentar(), librerias.reintentar()]), [true, true]);
  assert.deepEqual(pedidas, ['katex', 'math']);
});
