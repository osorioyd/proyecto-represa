import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const archivosDe = (carpeta) => readdirSync(new URL(`../${carpeta}`, import.meta.url), { recursive: true })
  .filter((nombre) => nombre.endsWith('.js'))
  .map((nombre) => leer(join(carpeta, nombre)));

/** Clases que pone un módulo: el('…', { class: '…' }) (también en plantillas) y classList.add/toggle('…'). */
const clasesDe = (codigo) => [
  ...[...codigo.matchAll(/class: [`']([^`']+)[`']/g)].flatMap(([, valor]) => valor.split(/\s+/)),
  ...[...codigo.matchAll(/classList\.(?:add|toggle)\('([^']+)'/g)].map(([, clase]) => clase),
].filter((clase) => clase && !/[${}]/.test(clase));

test('las clases del tablero del pueblo y del ranking no chocan con las de los capítulos', () => {
  const deCapitulos = new Set(archivosDe('js/capitulos').flatMap(clasesDe));
  const delMapa = [...clasesDe(leer('js/ui/extras.js')), ...clasesDe(leer('js/ui/ranking.js'))]
    .filter((clase) => /^(tablero|extra|ranking)/.test(clase));
  assert.ok(deCapitulos.has('tablero'), 'la prueba ve las clases de los capítulos (la del capítulo 2)');
  assert.ok(delMapa.length > 0);
  for (const clase of new Set(delMapa)) assert.ok(!deCapitulos.has(clase), `«${clase}» ya la usa un capítulo`);
});

test('cada regla de estilo del tablero del pueblo se define una sola vez', () => {
  const css = leer('css/estilos.css');
  assert.equal(css.match(/^\.tablero \{/gm)?.length, 1, '.tablero es el tablero de herramientas del capítulo 2');
  assert.equal(css.match(/^\.tablero-pueblo \{/gm)?.length, 1);
});
