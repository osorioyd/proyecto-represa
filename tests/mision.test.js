import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearEstado } from '../js/core/estado.js';
import { cerrarFase } from '../js/ui/mision.js';

const almacenFalso = () => {
  const datos = new Map();
  return { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, String(v)) };
};

function faseJugada({ gasto, reputacion }) {
  const estado = crearEstado(almacenFalso());
  const memoria = estado.capituloEnCurso('cap4');
  const { fondo: fondoAlInicio, reputacion: repAlInicio } = memoria.inicio;
  if (gasto) estado.gastar(gasto, 'prueba', 'cap4');
  if (reputacion) estado.ganarReputacion(reputacion, 'prueba', 'cap4');
  return { estado, fondoAlInicio, repAlInicio };
}

test('cerrarFase cuenta una estrella por objetivo y guarda el resumen de la fase', () => {
  const { estado, fondoAlInicio, repAlInicio } = faseJugada({ gasto: 3, reputacion: 2050 });
  const r = cerrarFase(estado, 'cap4', { fondoAlInicio, repAlInicio, aciertos: 12, preguntas: 12, decisionOptima: true });
  assert.deepEqual(r, { perdidas: 3, estrellas: 3, reputacion: 2050, cumplidos: { terminar: true, decision: true, eficiencia: true } });
  assert.deepEqual(estado.capitulos.cap4, { estrellas: 3, perdidas: 3, reputacion: 2050, aciertos: 12, preguntas: 12, decisionOptima: true });
});

test('cerrarFase quita la estrella de la decisión y la de eficiencia cuando no se cumplen', () => {
  const { estado, fondoAlInicio, repAlInicio } = faseJugada({ gasto: 16.5 });
  const r = cerrarFase(estado, 'cap4', { fondoAlInicio, repAlInicio, aciertos: 12, preguntas: 12, decisionOptima: undefined });
  assert.equal(r.estrellas, 1);
  assert.equal(estado.capitulos.cap4.decisionOptima, false);
});

test('cerrarFase borra el progreso en curso de la fase', () => {
  const { estado, fondoAlInicio, repAlInicio } = faseJugada({});
  estado.capituloEnCurso('cap4').guardar('cap4-vaso-area', { terminada: true });
  cerrarFase(estado, 'cap4', { fondoAlInicio, repAlInicio, aciertos: 0, preguntas: 0, decisionOptima: true });
  assert.equal(estado.capituloEnCurso('cap4').leer('cap4-vaso-area'), undefined);
});
