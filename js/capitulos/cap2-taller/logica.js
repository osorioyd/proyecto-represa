// Capítulo 2 · Taller de herramientas: datos de las integrales y regla del contrato de concreto.
// Módulo puro (sin DOM), probado en tests/cap2-logica.test.js.

export const TURNO_H = 3; // horas de entrega por turno
export const NECESIDAD_M3 = 100; // concreto que necesita el campamento
export const REP_DECISION_OPTIMA = 150;

/**
 * Plantas de concreto. q(t) es el caudal de entrega en m³/h durante el turno de 3 h.
 * El volumen por turno es ∫₀³ q(t) dt (se resuelve por sustitución).
 */
export const PLANTAS = [
  {
    id: 'rio',
    nombre: 'Planta El Río',
    precioTurno: 8.0, // M COP
    q: (t) => (30 * t) / (t * t + 1),
    tex: 'q_A(t) = \\dfrac{30t}{t^2+1}',
    volumen: 15 * Math.log(10), // u = t² + 1  →  15 ln 10
  },
  {
    id: 'andes',
    nombre: 'Concretos Los Andes',
    precioTurno: 5.5,
    q: (t) => t * Math.sqrt(t * t + 16),
    tex: 'q_B(t) = t\\sqrt{t^2+16}',
    volumen: 61 / 3, // u = t² + 16  →  (125 − 64)/3
  },
];

export const planta = (id) => PLANTAS.find((p) => p.id === id);

/** Precio por metro cúbico (M COP/m³). */
export const costoPorM3 = (p) => p.precioTurno / p.volumen;

/** Costo de los 100 m³ que necesita el campamento con esa planta. */
export const costoNecesidad = (p) => NECESIDAD_M3 * costoPorM3(p);

export function plantaOptima() {
  return PLANTAS.reduce((mejor, p) => (costoNecesidad(p) < costoNecesidad(mejor) ? p : mejor));
}

/**
 * Liquidación del contrato: el presupuesto base cubre el concreto al mejor precio;
 * el sobrecosto de una mala elección sale del fondo de contingencia.
 */
export function liquidarContrato(idElegida) {
  const elegida = planta(idElegida);
  if (!elegida) throw new RangeError(`Planta desconocida: ${idElegida}`);
  const optima = plantaOptima();
  const costo = costoNecesidad(elegida);
  const costoOptimo = costoNecesidad(optima);
  return {
    elegida,
    optima,
    costo,
    costoOptimo,
    sobrecosto: costo - costoOptimo,
    esOptima: elegida.id === optima.id,
  };
}

export const reputacionContrato = (liq) => (liq.esOptima ? REP_DECISION_OPTIMA : 0);

/** Integrandos y antiderivadas de referencia de las misiones 2 a 4 (variable x). */
export const INTEGRALES = {
  partes: {
    f: (x) => x * Math.exp(2 * x),
    F: (x) => (x / 2 - 1 / 4) * Math.exp(2 * x),
  },
  ciclica: {
    f: (x) => Math.exp(-x) * Math.sin(x),
    F: (x) => (-Math.exp(-x) * (Math.sin(x) + Math.cos(x))) / 2,
  },
  potenciaTrig: {
    f: (x) => Math.sin(x) ** 3 * Math.cos(x) ** 2,
    F: (x) => -(Math.cos(x) ** 3) / 3 + Math.cos(x) ** 5 / 5,
  },
  cuartoCirculo: {
    f: (x) => Math.sqrt(9 - x * x),
    a: 0,
    b: 3,
    valor: (9 * Math.PI) / 4,
  },
  fracciones: {
    f: (x) => (5 * x + 7) / ((x + 1) * (x + 2)),
    A: 2,
    B: 3,
    F: (x) => 2 * Math.log(Math.abs(x + 1)) + 3 * Math.log(Math.abs(x + 2)),
  },
};
