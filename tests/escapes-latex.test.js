import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// En una cadena JS, una sola barra antes de LaTeX se pierde en silencio: '\frac' empieza con un salto de página
// y '\;' queda como ';'. En el código del juego el LaTeX va siempre con doble barra ('\\frac', '\\;').
const SOSPECHOSO = /(?<!\\)\\(?:[fbtnrv][a-z]{2,}|[;,! :])/;
const LITERAL_REGEX = /\/(?:\\.|[^/\n])+\/[gimsuy]*/g;

function archivosJs(carpeta) {
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((e) => {
    const ruta = join(carpeta, e.name);
    if (e.isDirectory()) return archivosJs(ruta);
    return e.name.endsWith('.js') ? [ruta] : [];
  });
}

test('el LaTeX de las cadenas del juego no tiene barras sencillas que JavaScript descarte', () => {
  const hallazgos = archivosJs('js').flatMap((ruta) => readFileSync(ruta, 'utf8').split('\n')
    .map((linea, i) => ({ ruta, linea: i + 1, texto: linea.replace(LITERAL_REGEX, '') }))
    .filter(({ texto }) => /['"`]/.test(texto) && SOSPECHOSO.test(texto))
    .map(({ ruta, linea }) => `${ruta}:${linea}`));
  assert.deepEqual(hallazgos, []);
});
