import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cifrasDelCambio } from '../js/ui/hud.js';

const lectura = (fondo, reputacion, partida = 'p1') => ({ fondo, reputacion, partida });

test('un error muestra lo que baja el fondo y un bono lo que sube; la reputación solo se anuncia cuando sube', () => {
  assert.deepEqual(cifrasDelCambio(lectura(100, 0), lectura(97, 0)), { fondo: { texto: '−$3,0 M', tipo: 'baja' }, reputacion: null });
  assert.deepEqual(cifrasDelCambio(lectura(90, 1000), lectura(92, 1100)), {
    fondo: { texto: '+$2,0 M', tipo: 'sube' },
    reputacion: { texto: '+100', tipo: 'sube' },
  });
  assert.deepEqual(cifrasDelCambio(lectura(90, 500), lectura(90, 400)), { fondo: null, reputacion: null });
});

test('reiniciar o empezar de nuevo (una partida nueva) no anuncia cifras', () => {
  assert.deepEqual(cifrasDelCambio(lectura(70, 3000, 'vieja'), lectura(100, 0, 'nueva')), { fondo: null, reputacion: null });
  assert.deepEqual(cifrasDelCambio(lectura(0, 900, 'vieja'), lectura(100, 0, 'nueva')), { fondo: null, reputacion: null });
});
