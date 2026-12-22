// Rejillas de valores { min, max, paso }: lo que entrega un control deslizante, o un arrastre ajustado a pasos.
// Módulo puro (sin DOM), probado a través de los capítulos que lo usan (tests/cap4-logica.test.js, tests/cap5-logica.test.js).

const EPS = 1e-9;

/** Lleva un valor arrastrado al punto más cercano de la rejilla { min, max, paso }, dentro de sus bordes. */
export function ajustarARejilla(valor, { min, max, paso }) {
  const pasos = Math.round((Math.min(max, Math.max(min, valor)) - min) / paso);
  return Math.round((min + pasos * paso) * 1000) / 1000;
}

/** ¿Es `valor` un número de la rejilla { min, max, paso } (como los que entrega un control deslizante)? */
export function enRejilla(valor, { min, max, paso }) {
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < min - EPS || valor > max + EPS) return false;
  const pasos = (valor - min) / paso;
  return Math.abs(pasos - Math.round(pasos)) < 1e-6;
}
