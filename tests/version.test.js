import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('la versión de package.json es la misma del pie de página', () => {
  const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
  const [, enPie] = readFileSync('index.html', 'utf8').match(/Versión (\d+\.\d+\.\d+)/);
  assert.equal(version, enPie);
});
