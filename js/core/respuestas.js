// Validación de respuestas del jugador. Módulo puro: el "compilador" de expresiones se inyecta.
// En el navegador se usa math.js (ver crearCompilador); en las pruebas, uno basado en JS.

/** Convierte "8/3", "2,5", "-1.25" en número. Devuelve NaN si el formato no es válido. */
export function parseNumero(texto) {
  const limpio = String(texto ?? '').trim().replace(/\s+/g, '').replace(',', '.');
  if (limpio === '') return NaN;
  const fraccion = limpio.match(/^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/);
  if (fraccion) {
    const den = Number(fraccion[2]);
    return den === 0 ? NaN : Number(fraccion[1]) / den;
  }
  return /^-?\d+(?:\.\d+)?$/.test(limpio) ? Number(limpio) : NaN;
}

/**
 * Compara una respuesta numérica con el valor esperado.
 * Tolerancia relativa por defecto de 0.5 % (acepta 2.667 para 8/3).
 */
export function verificarNumero(texto, esperado, { tolRel = 0.005, tolAbs = 1e-6 } = {}) {
  const valor = parseNumero(texto);
  if (Number.isNaN(valor)) return { ok: false, motivo: 'formato', valor };
  const ok = Math.abs(valor - esperado) <= Math.max(tolAbs, tolRel * Math.abs(esperado));
  return { ok, motivo: ok ? null : 'no-coincide', valor };
}

/**
 * Como verificarNumero, pero también acepta expresiones constantes: 15*ln(10), 9*pi/4, sqrt(2).
 * Si no es un número simple, se evalúa con el compilador sin variables.
 */
export function verificarValor(compilar, texto, esperado, opciones = {}) {
  const directo = verificarNumero(texto, esperado, opciones);
  if (directo.motivo !== 'formato' || String(texto ?? '').trim() === '') return directo;
  let valor;
  try {
    valor = Number(compilar(String(texto).trim())({}));
  } catch {
    return { ok: false, motivo: 'formato', valor: NaN };
  }
  if (!Number.isFinite(valor)) return { ok: false, motivo: 'formato', valor };
  const { tolRel = 0.005, tolAbs = 1e-6 } = opciones;
  const ok = Math.abs(valor - esperado) <= Math.max(tolAbs, tolRel * Math.abs(esperado));
  return { ok, motivo: ok ? null : 'no-coincide', valor };
}

/** Quita la constante de integración (+C, −C, C + …) sin afectar cos, sec, etc. */
export function quitarConstante(expr) {
  return String(expr ?? '')
    .replace(/\s*[+-]\s*[CcK](?![A-Za-z0-9_(])/g, '')
    .replace(/^\s*[CcK]\s*\+\s*/, '')
    .trim();
}

/**
 * ¿La expresión del jugador vale lo mismo que la referencia en todos los puntos de prueba?
 * @param compilar  (expr) => (scope) => number   (lanza si la sintaxis es inválida)
 * @param referencia (scope) => number
 * @param puntos    arreglo de scopes, p. ej. [{ n: 3 }, { n: 7 }]
 */
export function verificarEquivalencia(compilar, expr, referencia, puntos, { tolRel = 1e-6, tolAbs = 1e-9 } = {}) {
  const texto = String(expr ?? '').trim();
  if (texto === '') return { ok: false, motivo: 'formato' };
  let fn;
  try {
    fn = compilar(texto);
  } catch {
    return { ok: false, motivo: 'sintaxis' };
  }
  for (const scope of puntos) {
    let valor;
    try {
      valor = Number(fn(scope));
    } catch {
      return { ok: false, motivo: 'sintaxis' };
    }
    const esperado = referencia(scope);
    if (!Number.isFinite(valor) || Math.abs(valor - esperado) > Math.max(tolAbs, tolRel * Math.abs(esperado))) {
      return { ok: false, motivo: 'no-coincide' };
    }
  }
  return { ok: true, motivo: null };
}

/**
 * ¿F es antiderivada de f? Deriva F numéricamente (diferencia central) y compara con f
 * en varios puntos. Acepta cualquier forma equivalente y cualquier constante.
 */
export function verificarAntiderivada(compilar, expr, f, { desde = 0.3, hasta = 3.7, muestras = 7 } = {}) {
  const texto = quitarConstante(expr);
  if (texto === '') return { ok: false, motivo: 'formato' };
  let F;
  try {
    F = compilar(texto);
  } catch {
    return { ok: false, motivo: 'sintaxis' };
  }
  const h = 1e-4;
  const derivada = ({ x }) => (Number(F({ x: x + h })) - Number(F({ x: x - h }))) / (2 * h);
  const puntos = Array.from({ length: muestras }, (_, k) => ({
    x: desde + ((hasta - desde) * (k + 0.37)) / muestras,
  }));
  let res;
  try {
    res = verificarEquivalencia(() => derivada, 'F′', ({ x }) => f(x), puntos, { tolRel: 1e-4, tolAbs: 1e-4 });
  } catch {
    return { ok: false, motivo: 'sintaxis' };
  }
  return res;
}

const NUMERO_CON_COMA = /^\s*-?\d+,\d+\s*$/;

/**
 * Traduce la notación del jugador a la de math.js: ln → log, sen → sin, · y × → *, − → -,
 * y la coma decimal de un número suelto (17,333 → 17.333). La coma dentro de funciones no se toca.
 */
export function normalizarExpresion(texto) {
  const expr = String(texto ?? '');
  if (NUMERO_CON_COMA.test(expr)) return expr.trim().replace(',', '.');
  return expr
    .replace(/(?<![A-Za-z_])ln\s*\(/g, 'log(')
    .replace(/(?<![A-Za-z_])sen\s*\(/g, 'sin(')
    .replace(/·|×/g, '*')
    .replace(/−/g, '-');
}

/** Adaptador para math.js en el navegador: acepta "2x", "x^2", "ln(x)", "e^x", "sen(x)". */
export function crearCompilador(math) {
  return (expr) => {
    const compilado = math.compile(normalizarExpresion(expr));
    return (scope) => compilado.evaluate({ ...scope });
  };
}
