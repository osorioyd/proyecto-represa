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
