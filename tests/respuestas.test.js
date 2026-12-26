import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseNumero,
  verificarNumero,
  quitarConstante,
  verificarEquivalencia,
  verificarAntiderivada,
} from '../js/core/respuestas.js';

// Compilador de prueba: sintaxis JS con ^ como potencia. En el navegador se usa math.js.
const compilar = (expr) => {
  const js = expr.replace(/\^/g, '**');
  // eslint-disable-next-line no-new-func
  const fn = new Function('scope', `with (scope) { with (Math) { return (${js}); } }`);
  fn({ x: 1, n: 1, i: 1 }); // lanza si la sintaxis es inválida
  return (scope) => fn(scope);
};

test('parseNumero acepta enteros, decimales con punto o coma y fracciones', () => {
  assert.equal(parseNumero('3'), 3);
  assert.equal(parseNumero(' -1.5 '), -1.5);
  assert.equal(parseNumero('2,5'), 2.5);
  assert.equal(parseNumero('8/3'), 8 / 3);
  assert.equal(parseNumero('-16/6'), -16 / 6);
  assert.ok(Number.isNaN(parseNumero('')));
  assert.ok(Number.isNaN(parseNumero('abc')));
  assert.ok(Number.isNaN(parseNumero('1/0')));
});

test('verificarNumero acepta valores dentro de la tolerancia relativa', () => {
  assert.equal(verificarNumero('8/3', 8 / 3).ok, true);
  assert.equal(verificarNumero('2.667', 8 / 3).ok, true);
  assert.equal(verificarNumero('2,6667', 8 / 3).ok, true);
  assert.equal(verificarNumero('2.5', 8 / 3).ok, false);
  const vacio = verificarNumero('   ', 8 / 3);
  assert.equal(vacio.ok, false);
  assert.equal(vacio.motivo, 'formato');
});

test('quitarConstante elimina la constante de integración sin tocar funciones', () => {
  assert.equal(quitarConstante('x^3 - 2*x^2 + C'), 'x^3 - 2*x^2');
  assert.equal(quitarConstante('C + x^2'), 'x^2');
  assert.equal(quitarConstante('x^2 + c'), 'x^2');
  assert.equal(quitarConstante('cos(x) + C'), 'cos(x)');
  assert.equal(quitarConstante('sec(x)^2'), 'sec(x)^2');
});

test('verificarEquivalencia compara expresiones en varios puntos de prueba', () => {
  const puntos = [{ n: 3 }, { n: 7 }, { n: 12.5 }];
  const ref = ({ n }) => 2 / n;
  assert.equal(verificarEquivalencia(compilar, '2/n', ref, puntos).ok, true);
  assert.equal(verificarEquivalencia(compilar, '4/(2*n)', ref, puntos).ok, true);
  assert.equal(verificarEquivalencia(compilar, '1/n', ref, puntos).ok, false);
  assert.equal(verificarEquivalencia(compilar, '2/(', ref, puntos).motivo, 'sintaxis');
});

test('verificarAntiderivada acepta cualquier forma equivalente y cualquier +C', () => {
  // f(x) = 3x² − 4x + 2 (ejemplo del Tema 1)
  const f = (x) => 3 * x * x - 4 * x + 2;
  assert.equal(verificarAntiderivada(compilar, 'x^3 - 2*x^2 + 2*x + C', f).ok, true);
  assert.equal(verificarAntiderivada(compilar, 'x^3 - 2*x^2 + 2*x + 7', f).ok, true);
  assert.equal(verificarAntiderivada(compilar, 'x*(x^2 - 2*x + 2)', f).ok, true);
  const mal = verificarAntiderivada(compilar, '6*x - 4', f);
  assert.equal(mal.ok, false);
  assert.equal(mal.motivo, 'no-coincide');
  assert.equal(verificarAntiderivada(compilar, '', f).motivo, 'formato');
});

test('verificarValor acepta números y expresiones constantes', async () => {
  const { verificarValor } = await import('../js/core/respuestas.js');
  const esperado = 15 * Math.log(10);
  assert.equal(verificarValor(compilar, '15*log(10)', esperado).ok, true);
  assert.equal(verificarValor(compilar, '34,54', esperado).ok, true);
  assert.equal(verificarValor(compilar, '9*PI/4', (9 * Math.PI) / 4).ok, true);
  assert.equal(verificarValor(compilar, '61/3', 61 / 3).ok, true);
  const lejos = verificarValor(compilar, '10*log(10)', esperado);
  assert.deepEqual([lejos.ok, lejos.motivo], [false, 'no-coincide']);
  assert.equal(verificarValor(compilar, 'abc', esperado).motivo, 'formato');
  assert.equal(verificarValor(compilar, '   ', esperado).motivo, 'formato');
  assert.equal(verificarValor(compilar, '1/0', esperado).motivo, 'formato');
});

test('crearCompilador traduce ln y sen también pegados a un coeficiente', async () => {
  const { crearCompilador } = await import('../js/core/respuestas.js');
  const mathFalso = { compile: (s) => ({ evaluate: () => s }) };
  const traducir = (e) => crearCompilador(mathFalso)(e)({});
  assert.equal(traducir('2ln(x+1) + 3 ln (x+2)'), '2log(x+1) + 3 log(x+2)');
  assert.equal(traducir('15ln(10)'), '15log(10)');
  assert.equal(traducir('sen(x)·cos(x) − 1'), 'sin(x)*cos(x) - 1');
  assert.equal(traducir('asen(x)'), 'asen(x)');
});

test('normalizarExpresion traduce la notación del jugador a la de math.js', async () => {
  const { normalizarExpresion } = await import('../js/core/respuestas.js');
  assert.equal(normalizarExpresion('2ln(x+1) + sen(x)'), '2log(x+1) + sin(x)');
  assert.equal(normalizarExpresion('3·x − 1'), '3*x - 1');
  assert.equal(normalizarExpresion('17,333'), '17.333', 'la coma decimal se lee como punto');
  assert.equal(normalizarExpresion('15*ln(10)'), '15*log(10)');
});

test('los mensajes de escritura dicen qué corregir', async () => {
  const { explicarEscritura } = await import('../js/core/respuestas.js');
  const casos = [
    ['', /Escribe tu respuesta/],
    ['2*(x + 1', /Falta cerrar/],
    ['2*x + 1)', /de más/],
    ['sen^2(x)', /sen\(x\)\^2/],
    ['ln x', /ln\(x\)/],
    ['senx', /sen\(x\)/],
    ['x + 1 +', /termina en/],
    ['2,5*x', /punto/],
    ['xe^(2*x)', /«xe»/],
    ['3*y', /«y»/],
  ];
  for (const [texto, esperado] of casos) assert.match(explicarEscritura(texto, ['x']), esperado, texto);
  assert.equal(explicarEscritura('2*x + ln(x) - e^(-x)', ['x']), null, 'sin un problema conocido no inventa uno');
});

test('una respuesta mal escrita trae su explicación y no se confunde con un cálculo errado', async () => {
  const { verificarValor } = await import('../js/core/respuestas.js');
  const mala = verificarAntiderivada(compilar, 'x*(2', (x) => x);
  assert.equal(mala.motivo, 'sintaxis');
  assert.match(mala.mensaje, /Falta cerrar/);
  assert.match(verificarValor(compilar, '3*(2', 6).mensaje, /Falta cerrar/);
  assert.match(verificarNumero('', 6).mensaje, /Escribe tu respuesta/);
  assert.equal(verificarNumero('5', 6).mensaje, undefined);
});

test('normalizarExpresion entiende los símbolos del teclado del celular: ², ³, √ y π', async () => {
  const { normalizarExpresion } = await import('../js/core/respuestas.js');
  assert.equal(normalizarExpresion('x² + √(x) + 9π/4'), 'x^2 + sqrt(x) + 9(pi)/4');
  assert.equal(normalizarExpresion('x³'), 'x^3');
});
