// Sumas de Riemann (Tema 1). Módulo puro: sin DOM, probado con `npm test`.

export const METODOS = ['izquierda', 'derecha', 'medio'];

function validar(n, metodo) {
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError(`n debe ser un entero mayor o igual a 1 (recibido: ${n})`);
  }
  if (metodo !== undefined && !METODOS.includes(metodo)) {
    throw new RangeError(`Método desconocido: ${metodo}. Usa: ${METODOS.join(', ')}`);
  }
}

/** Δx = (b − a) / n */
export function paso(a, b, n) {
  validar(n);
  return (b - a) / n;
}

/** Puntos de muestra xᵢ según el método (extremo izquierdo, derecho o punto medio). */
export function puntosMuestra(a, b, n, metodo) {
  validar(n, metodo);
  const dx = (b - a) / n;
  const desplazamiento = { izquierda: 0, derecha: 1, medio: 0.5 }[metodo];
  return Array.from({ length: n }, (_, i) => a + (i + desplazamiento) * dx);
}

/** Rectángulos listos para dibujar: bordes [x0, x1], punto de muestra xm y altura f(xm). */
export function rectangulos(f, a, b, n, metodo) {
  const dx = paso(a, b, n);
  return puntosMuestra(a, b, n, metodo).map((xm, i) => ({
    x0: a + i * dx,
    x1: a + (i + 1) * dx,
    xm,
    altura: f(xm),
  }));
}

/** Σ f(xᵢ)·Δx */
export function sumaRiemann(f, a, b, n, metodo) {
  const dx = paso(a, b, n);
  return puntosMuestra(a, b, n, metodo).reduce((acc, x) => acc + f(x) * dx, 0);
}

// ---------- Puntos de muestra libres (el jugador elige dónde mide el dron en cada franja) ----------

const TOLERANCIA_METODO = 1e-9;

/** Franja (0 … n−1) que contiene x; el borde final cuenta en la última. Fuera de [a, b] devuelve null. */
export function indiceDeFranja(a, b, n, x) {
  validar(n);
  if (x < a || x > b) return null;
  return Math.min(n - 1, Math.floor((x - a) / ((b - a) / n)));
}

/** Bordes de la franja i. */
const franja = (a, dx, i) => ({ x0: a + i * dx, x1: a + (i + 1) * dx });

/** Rectángulos de las franjas ya medidas: `puntos[i]` es el punto elegido en la franja i, o null si falta. */
export function rectangulosEnPuntos(f, a, b, puntos) {
  const dx = paso(a, b, puntos.length);
  return puntos.flatMap((xm, i) => (xm == null ? [] : [{ ...franja(a, dx, i), xm, altura: f(xm) }]));
}

/** Σ f(xᵢ*)·Δx con un punto elegido dentro de cada franja; todas deben estar medidas. */
export function sumaEnPuntos(f, a, b, puntos) {
  const dx = paso(a, b, puntos.length);
  return puntos.reduce((acc, xm, i) => {
    const { x0, x1 } = franja(a, dx, i);
    if (xm == null || xm < x0 - TOLERANCIA_METODO || xm > x1 + TOLERANCIA_METODO) {
      throw new RangeError(`La franja ${i + 1} no tiene un punto de muestra válido`);
    }
    return acc + f(xm) * dx;
  }, 0);
}

/** Nombre del método si todos los puntos están en el mismo lugar de su franja; si no, 'libre'. */
export function metodoDePuntos(a, b, puntos) {
  const coincide = (metodo) => puntosMuestra(a, b, puntos.length, metodo)
    .every((x, i) => puntos[i] != null && Math.abs(x - puntos[i]) < TOLERANCIA_METODO);
  return METODOS.find(coincide) ?? 'libre';
}
