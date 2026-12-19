import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SONIDO, PARTITURAS, sonar, sonidoActivo } from '../js/ui/sonido.js';

const TIPOS = Object.values(SONIDO);
const FIN_MAXIMO_S = 1.5;
const FRECUENCIA_MIN_HZ = 80;
const FRECUENCIA_MAX_HZ = 2000;

const finDe = (partitura) => Math.max(...partitura.map((nota) => nota.inicio + nota.duracion));

test('cada tipo de sonido tiene una partitura con al menos una nota', () => {
  for (const tipo of TIPOS) {
    assert.ok(Array.isArray(PARTITURAS[tipo]), `falta la partitura de ${tipo}`);
    assert.ok(PARTITURAS[tipo].length > 0, `la partitura de ${tipo} está vacía`);
  }
});

test('cada nota dura algo, suena en un rango audible y tiene volumen moderado', () => {
  for (const tipo of TIPOS) {
    for (const nota of PARTITURAS[tipo]) {
      assert.ok(nota.duracion > 0, `${tipo}: duración no positiva`);
      assert.ok(nota.inicio >= 0, `${tipo}: inicio negativo`);
      assert.ok(nota.frecuencia >= FRECUENCIA_MIN_HZ && nota.frecuencia <= FRECUENCIA_MAX_HZ, `${tipo}: frecuencia ${nota.frecuencia} Hz fuera de rango`);
      assert.ok(nota.volumen > 0 && nota.volumen <= 1, `${tipo}: volumen ${nota.volumen} fuera de (0, 1]`);
    }
  }
});

test('todos los sonidos terminan antes de 1,5 s', () => {
  for (const tipo of TIPOS) {
    assert.ok(finDe(PARTITURAS[tipo]) < FIN_MAXIMO_S, `${tipo} dura ${finDe(PARTITURAS[tipo])} s`);
  }
});

test('sonar no falla sin AudioContext, ni con un tipo desconocido', () => {
  assert.doesNotThrow(() => sonar('desconocido'));
  assert.doesNotThrow(() => sonar(SONIDO.ACIERTO));
});

test('el sonido está activo por defecto cuando no hay preferencia guardada', () => {
  assert.equal(sonidoActivo(), true);
});
