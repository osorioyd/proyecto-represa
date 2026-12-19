import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lineasCertificado } from '../js/ui/certificado.js';

const DATOS_BASE = Object.freeze({
  nombre: 'Ana María Gómez',
  rango: 'Ingeniero(a) de obra',
  estrellas: 15,
  estrellasMaximas: 18,
  reputacion: 5300,
  fondoFinal: 93.8,
  insignias: 7,
  insigniasTotales: 12,
  fecha: new Date(2026, 11, 19),
});

/** Líneas del certificado con algunos datos cambiados respecto a la base. */
const lineasCon = (cambios = {}) => lineasCertificado({ ...DATOS_BASE, ...cambios });

/** Valor del dato con esa etiqueta. */
const valorDe = (lineas, etiqueta) => lineas.datos.find((dato) => dato.etiqueta === etiqueta)?.valor;

test('los textos fijos del certificado nombran el proyecto y el curso', () => {
  const lineas = lineasCon();
  assert.equal(lineas.titulo, 'Certificado de Ingeniero(a) del Río');
  assert.equal(lineas.subtitulo, 'Proyecto Represa · San Rafael del Río');
  assert.equal(lineas.pie, 'ACA Cálculo Integral · CUN');
  assert.match(lineas.texto, /construcción/);
  assert.match(lineas.texto, /inauguración/);
  assert.match(lineas.texto, /cálculo integral/);
});

test('un nombre vacío o de solo espacios usa el nombre genérico', () => {
  assert.equal(lineasCon({ nombre: '' }).nombre, 'Ingeniero(a) sin nombre');
  assert.equal(lineasCon({ nombre: '   \t \n ' }).nombre, 'Ingeniero(a) sin nombre');
});

test('un nombre largo se corta a 40 caracteres', () => {
  assert.equal(lineasCon({ nombre: 'A'.repeat(55) }).nombre, 'A'.repeat(40));
  assert.equal(lineasCon({ nombre: 'B'.repeat(40) }).nombre, 'B'.repeat(40));
});

test('los espacios sobrantes del nombre se recortan y se colapsan', () => {
  assert.equal(lineasCon({ nombre: '  Ana   María \n Gómez  ' }).nombre, 'Ana María Gómez');
});

test('los datos salen en orden: rango, estrellas, reputación, fondo final e insignias', () => {
  const lineas = lineasCon();
  assert.deepEqual(
    lineas.datos.map((dato) => dato.etiqueta),
    ['Rango', 'Estrellas', 'Reputación', 'Fondo final', 'Insignias'],
  );
  assert.equal(valorDe(lineas, 'Rango'), 'Ingeniero(a) de obra');
});

test('el fondo final usa el formato colombiano en millones', () => {
  assert.equal(valorDe(lineasCon({ fondoFinal: 93.8 }), 'Fondo final'), '$93,8 M');
});

test('la reputación usa punto de miles', () => {
  assert.equal(valorDe(lineasCon({ reputacion: 5300 }), 'Reputación'), '5.300');
});

test('las estrellas y las insignias se leen "x de y"', () => {
  const lineas = lineasCon({ estrellas: 15, estrellasMaximas: 18, insignias: 7, insigniasTotales: 12 });
  assert.equal(valorDe(lineas, 'Estrellas'), '15 de 18');
  assert.equal(valorDe(lineas, 'Insignias'), '7 de 12');
});

test('la fecha sale en forma larga en español', () => {
  assert.equal(lineasCon({ fecha: new Date(2026, 11, 19) }).fecha, '19 de diciembre de 2026');
});
