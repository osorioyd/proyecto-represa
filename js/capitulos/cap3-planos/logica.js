// Capítulo 3 · Planos calibrados: perfil del lecho, nivel de la fundación e integrales de referencia.
// Módulo puro (sin DOM), probado en tests/cap3-logica.test.js.

import { pieza, NO_ES_COCIENTE, NO_ES_TRIGONOMETRICA } from '../cap2-taller/logica.js';

export const COSTO_DESBALANCE = 1.6; // M COP por m² de corte o relleno que no se compensa (acarreo)
export const REP_NIVEL_OPTIMO = 150;
const TOLERANCIA_EQUILIBRIO = 1e-9;

/** Nivel de la plataforma que el jugador puede elegir (m sobre la cota de referencia). */
export const NIVEL = Object.freeze({ min: 1, max: 4, paso: 0.25 });

/**
 * Perfil del lecho bajo el muro: p(x) = 1 + x/2 + (x³ − 9x² + 18x)/8, con x de 0 a 6 m.
 * Donde el lecho queda por encima de la plataforma se corta; donde queda por debajo se rellena.
 */
export const PERFIL = {
  a: 0,
  b: 6,
  f: (x) => 1 + x / 2 + (x ** 3 - 9 * x ** 2 + 18 * x) / 8,
  F: (x) => x + (11 * x ** 2) / 8 - (3 * x ** 3) / 8 + x ** 4 / 32,
  tex: 'p(x) = 1 + \\tfrac{x}{2} + \\tfrac{x^3 - 9x^2 + 18x}{8}',
  texF: 'P(x) = x + \\tfrac{11x^2}{8} - \\tfrac{3x^3}{8} + \\tfrac{x^4}{32} + C',
  area: 15,
};

const anchoPerfil = PERFIL.b - PERFIL.a;

/** ∫ₐᵇ (p(x) − h) dx: positivo si sobra tierra (más corte que relleno), negativo si falta. */
export const desbalance = (h) => PERFIL.area - anchoPerfil * h;

/** Nivel con el que el corte y el relleno se compensan: ∫ₐᵇ (p − h) dx = 0. */
export const nivelEquilibrio = () => PERFIL.area / anchoPerfil;

function tipoDeDesbalance(valor) {
  if (Math.abs(valor) < TOLERANCIA_EQUILIBRIO) return 'equilibrio';
  return valor > 0 ? 'sobra' : 'falta';
}

/** Liquidación del movimiento de tierras: el desbalance se paga en acarreo (botar o traer tierra). */
export function liquidarNivel(h) {
  if (!(h >= NIVEL.min && h <= NIVEL.max)) throw new RangeError(`Nivel fuera de rango: ${h}`);
  const valor = desbalance(h);
  const tipo = tipoDeDesbalance(valor);
  return {
    nivel: h,
    desbalance: valor,
    tipo,
    costo: Math.abs(valor) * COSTO_DESBALANCE,
    esOptimo: tipo === 'equilibrio',
  };
}

export const reputacionNivel = (liq) => (liq.esOptimo ? REP_NIVEL_OPTIMO : 0);

/** ∫ₓ₁ˣ² (p(x) − h) dx, exacto con la antiderivada del perfil. */
const balanceEntre = (h, x1, x2) => PERFIL.F(x2) - PERFIL.F(x1) - h * (x2 - x1);

/** Balance de tierra de la excavadora al llegar a s: ∫ₐˢ (p(x) − h) dx (positivo: sobra lo cortado). */
export const balanceHasta = (h, s) => balanceEntre(h, PERFIL.a, s);

const MALLA_CRUCES = 240;
const ITERACIONES_BISECCION = 60;

/**
 * Puntos de (desde, hasta) donde el lecho cruza el nivel h: cambios de signo en una malla fina, afinados por bisección.
 * Un nodo de la malla que cae justo sobre el nivel (p(3) = 2,5, por ejemplo) es un cruce exacto.
 */
function crucesConNivel(h, desde, hasta) {
  const g = (x) => PERFIL.f(x) - h;
  const cruces = [];
  for (let k = 0; k < MALLA_CRUCES; k += 1) {
    let izq = desde + ((hasta - desde) * k) / MALLA_CRUCES;
    let der = desde + ((hasta - desde) * (k + 1)) / MALLA_CRUCES;
    if (g(izq) === 0) {
      if (k > 0) cruces.push(izq);
      continue;
    }
    if (g(izq) * g(der) >= 0) continue; // sin cambio de signo; un cero en `der` lo toma el tramo siguiente
    for (let i = 0; i < ITERACIONES_BISECCION; i += 1) {
      const medio = (izq + der) / 2;
      if (g(izq) * g(medio) <= 0) der = medio;
      else izq = medio;
    }
    cruces.push((izq + der) / 2);
  }
  return cruces;
}

/**
 * Tierra que la excavadora cortó y rellenó al barrer el perfil desde a hasta s con la plataforma a nivel h.
 * Entre dos cruces el lecho queda todo por encima (corte) o todo por debajo (relleno) del nivel.
 */
export function movimientoDeTierra(h, s) {
  const tramos = [PERFIL.a, ...crucesConNivel(h, PERFIL.a, s), s];
  let corte = 0;
  let relleno = 0;
  for (let k = 0; k + 1 < tramos.length; k += 1) {
    const neto = balanceEntre(h, tramos[k], tramos[k + 1]);
    if (neto > 0) corte += neto;
    else relleno -= neto;
  }
  return { corte, relleno, balance: corte - relleno };
}

/** Misión 2: el limnímetro acumula V(t) = ∫₀ᵗ 6s·e^(−s²) ds (miles de m³). Con u = s², u va de 0 a 4. */
export const CALIBRACION = {
  caudal: (t) => 6 * t * Math.exp(-(t ** 2)),
  V: (t) => 3 * (1 - Math.exp(-(t ** 2))),
  limitesU: [0, 4],
  volumen: 3 * (1 - Math.exp(-4)),
};

/** Misión 3: ∫₁^e x·ln x dx por partes (u = ln x, dv = x dx). */
export const ANCLAJE = {
  f: (x) => x * Math.log(x),
  a: 1,
  b: Math.E,
  terminoUV: Math.E ** 2 / 2, // [x²/2 · ln x] de 1 a e
  valor: (Math.E ** 2 + 1) / 4,
};

/** Misión 4: ∫₂³ dx/(x² − 1) por fracciones parciales = ½ ln(3/2). */
export const DRENAJE = {
  f: (x) => 1 / (x ** 2 - 1),
  a: 2,
  b: 3,
  valor: 0.5 * Math.log(1.5),
};

/** Misión 4: ∫₁⁴ e^(√x) dx = 2e², combinando sustitución (u = √x, u de 1 a 2) y por partes. */
export const SINTESIS = {
  f: (x) => Math.exp(Math.sqrt(x)),
  a: 1,
  b: 4,
  limitesU: [1, 2],
  valor: 2 * Math.E ** 2,
};

// ---------- Misión 2: la compuerta del tanque de prueba ----------

/** Si la compuerta se cierra a la hora T, el tanque recibe V(T) miles de m³. Solo cerrarla a las 1,5 h da lo pedido. */
export const COMPUERTA = Object.freeze({
  objetivo: 2.684, // miles de m³ pedidos: V(1,5) = 3(1 − e^(−9/4)) redondeado
  tolerancia: 0.02,
  cierre: Object.freeze({ min: 0.05, max: 3, paso: 0.05 }), // horas que admite el reloj de la compuerta
  capacidad: 3, // V(t) se acerca a 3 cuando t crece
});

export function revisarCompuerta(T) {
  const { min, max } = COMPUERTA.cierre;
  if (typeof T !== 'number' || !(T >= min && T <= max)) return { estado: 'incompleta' };
  const volumen = CALIBRACION.V(T);
  const diferencia = volumen - COMPUERTA.objetivo;
  if (Math.abs(diferencia) <= COMPUERTA.tolerancia) return { estado: 'correcta', volumen, diferencia };
  return { estado: diferencia < 0 ? 'falta' : 'sobra', volumen, diferencia };
}

// ---------- Engranajes de límites ----------

const diente = (id, texto = id, codigo = texto) => Object.freeze({ id, texto, tex: codigo });

/** Un engranaje de sustitución que no encajó: dice cómo se calcula el límite, sin dar el valor. */
const rechinaSustitucion = (par, elegido) =>
  `El engranaje «${par.etiqueta}» rechina: ${elegido.texto} no es el valor de ${par.variable} cuando ${par.origen}. Evalúa ${par.cambio} en ${par.origen}.`;

/** En por partes la u no es una variable nueva: la integral sigue en x y los límites no se transforman. */
const rechinaPartes = (par, elegido) =>
  `El engranaje «${par.etiqueta}» rechina con ${elegido.texto}: en por partes u = ln x no es una variable nueva; la integral sigue en x, así que el límite ${par.origen} no se transforma.`;

/**
 * `rotulo` y `cambio` (TeX) dicen qué relación une las variables. Cada par une un límite original (engranaje fijo,
 * `origen`) con el engranaje de la variable nueva, que el jugador gira entre `dientes` hasta el valor `correcta`. `integral(limites)` arma la integral con los valores elegidos (código TeX),
 * `rechina(par, diente)` explica por qué un valor no encaja y `resultado` es la bandeja cuando todos encajan.
 */
export const ENGRANAJES = Object.freeze({
  limnimetro: {
    rotulo: 'Cambio de variable',
    cambio: 'u = s^2',
    integral: ({ inf, sup }) => `V(t) = 3\\int_{${inf}}^{${sup}} e^{-u}\\,du`,
    rechina: rechinaSustitucion,
    pares: [
      { id: 'inf', etiqueta: 'Límite inferior', origen: 's = 0', variable: 'u', cambio: 'u = s²', correcta: '0',
        dientes: [diente('1'), diente('0'), diente('t'), diente('-1', '−1', '-1')] },
      { id: 'sup', etiqueta: 'Límite superior', origen: 's = t', variable: 'u', cambio: 'u = s²', correcta: 't2',
        dientes: [diente('2t'), diente('t'), diente('t2', 't²', 't^2'), diente('rt', '√t', '\\sqrt{t}')] },
    ],
    resultado: {
      tex: 'V(t) = 3\\int_0^{t^2} e^{-u}\\,du = 3\\left(1 - e^{-t^2}\\right)',
      nota: 'u = s^2,\\ du = 2s\\,ds \\;\\Rightarrow\\; 6s\\,e^{-s^2}ds = 3e^{-u}du',
    },
  },
  partes: {
    rotulo: 'Por partes',
    cambio: 'u = \\ln x,\\quad dv = x\\,dx',
    integral: ({ inf, sup }) =>
      `\\int_1^e x\\ln x\\,dx = \\left[\\tfrac{x^2}{2}\\ln x\\right]_{${inf}}^{${sup}} - \\int_{${inf}}^{${sup}} \\tfrac{x}{2}\\,dx`,
    rechina: rechinaPartes,
    pares: [
      { id: 'inf', etiqueta: 'Límite inferior', origen: 'x = 1', variable: 'x', correcta: '1',
        dientes: [diente('0'), diente('e'), diente('1'), diente('1/e', '1/e', '\\tfrac{1}{e}')] },
      { id: 'sup', etiqueta: 'Límite superior', origen: 'x = e', variable: 'x', correcta: 'e',
        dientes: [diente('e2', 'e²', 'e^2'), diente('1'), diente('e'), diente('e/2', 'e/2', '\\tfrac{e}{2}')] },
    ],
    resultado: {
      tex: '\\int_1^e x\\ln x\\,dx = \\left[\\tfrac{x^2}{2}\\ln x\\right]_1^e - \\int_1^e \\tfrac{x}{2}\\,dx',
      nota: '\\text{En por partes la variable no cambia: los límites tampoco.}',
    },
  },
  drenaje: {
    rotulo: 'Cambios de variable',
    cambio: 'w = x - 1,\\quad z = x + 1',
    integral: ({ w0, w1, z0, z1 }) =>
      `\\int_2^3 \\frac{dx}{x^2-1} = \\tfrac12\\int_{${w0}}^{${w1}} \\frac{dw}{w} - \\tfrac12\\int_{${z0}}^{${z1}} \\frac{dz}{z}`,
    rechina: rechinaSustitucion,
    pares: [
      { id: 'w0', etiqueta: 'Inferior de w', origen: 'x = 2', variable: 'w', cambio: 'w = x − 1', correcta: '1',
        dientes: [diente('3'), diente('1'), diente('2'), diente('0')] },
      { id: 'w1', etiqueta: 'Superior de w', origen: 'x = 3', variable: 'w', cambio: 'w = x − 1', correcta: '2',
        dientes: [diente('4'), diente('3'), diente('2'), diente('1')] },
      { id: 'z0', etiqueta: 'Inferior de z', origen: 'x = 2', variable: 'z', cambio: 'z = x + 1', correcta: '3',
        dientes: [diente('1'), diente('2'), diente('3'), diente('4')] },
      { id: 'z1', etiqueta: 'Superior de z', origen: 'x = 3', variable: 'z', cambio: 'z = x + 1', correcta: '4',
        dientes: [diente('3'), diente('5'), diente('2'), diente('4')] },
    ],
    resultado: {
      tex: '\\tfrac12\\big[\\ln w\\big]_1^2 - \\tfrac12\\big[\\ln z\\big]_3^4 = \\tfrac12\\ln 2 - \\tfrac12\\ln\\tfrac43 = \\tfrac12\\ln\\tfrac32 \\approx 0{,}2027',
      nota: '\\frac{1}{x^2-1} = \\frac{1/2}{x-1} - \\frac{1/2}{x+1}',
    },
  },
  sintesis: {
    rotulo: 'Cambio de variable',
    cambio: 'u = \\sqrt{x}',
    integral: ({ inf, sup }) => `\\int_1^4 e^{\\sqrt{x}}\\,dx = \\int_{${inf}}^{${sup}} 2u\\,e^{u}\\,du`,
    rechina: rechinaSustitucion,
    pares: [
      { id: 'inf', etiqueta: 'Límite inferior', origen: 'x = 1', variable: 'u', cambio: 'u = √x', correcta: '1',
        dientes: [diente('0'), diente('1/2', '½', '\\tfrac12'), diente('2'), diente('1')] },
      { id: 'sup', etiqueta: 'Límite superior', origen: 'x = 4', variable: 'u', cambio: 'u = √x', correcta: '2',
        dientes: [diente('16'), diente('2'), diente('4'), diente('r2', '√2', '\\sqrt{2}')] },
    ],
    resultado: {
      tex: '\\int_1^4 e^{\\sqrt{x}}\\,dx = \\int_1^2 2u\\,e^{u}\\,du',
      nota: 'u = \\sqrt{x},\\ x = u^2,\\ dx = 2u\\,du',
    },
  },
});

/** Diente en el que quedó un engranaje, o null si sigue en «?» (o lo guardado no es uno de sus valores). */
export const dienteElegido = (par, valor) => par.dientes.find((d) => d.id === valor?.[par.id]) ?? null;

export function revisarEngranajes(config, valor) {
  const elegidos = config.pares.map((par) => dienteElegido(par, valor));
  if (elegidos.includes(null)) {
    return { estado: 'incompleta', mensaje: 'Gira cada engranaje hasta un valor antes de comprobar: todavía hay alguno en «?».' };
  }
  const errados = config.pares.filter((par, k) => elegidos[k].id !== par.correcta);
  if (errados.length > 0) {
    const [primero] = errados;
    return {
      estado: 'error',
      errados: errados.map((par) => par.id),
      mensaje: config.rechina(primero, elegidos[config.pares.indexOf(primero)]),
    };
  }
  return { estado: 'correcta', ...config.resultado };
}

// ---------- Misión 3: la máquina del taller con el anclaje ----------

const RESULTADOS_ANCLAJE = Object.freeze({
  log: {
    ok: true,
    tex: '\\int_1^e x\\ln x\\,dx = \\left[\\tfrac{x^2}{2}\\ln x\\right]_{\\square}^{\\square} - \\int_{\\square}^{\\square} \\tfrac{x}{2}\\,dx',
    nota: 'u = \\ln x,\\ dv = x\\,dx \\;\\Rightarrow\\; du = \\tfrac{dx}{x},\\ v = \\tfrac{x^2}{2}',
  },
  alg: {
    ok: false,
    tex: 'x\\,(x\\ln x - x) - \\int (x\\ln x - x)\\,dx',
    mensaje: 'Con u = x, dv = ln x dx: hallar v = x ln x − x ya pedía otra integral por partes, y la integral nueva trae de vuelta x ln x (ILATE: la logarítmica va antes que la algebraica).',
  },
});

/** La integral de los pernos pasa por la máquina del capítulo 2; sus límites quedan en blanco para los engranajes. */
export const MAQUINA_ANCLAJE = Object.freeze({
  herramientas: ['partes'],
  atascos: {
    sustitucion: 'Una sustitución no separa este producto: incluso con u = ln x queda ∫ u·e²ᵘ du, que sigue pidiendo por partes.',
    trigonometrica: NO_ES_TRIGONOMETRICA,
    fracciones: NO_ES_COCIENTE,
  },
  pasos: [{
    tipo: 'pieza',
    instruccion: 'Señala la parte que será u; el resto será dv.',
    tex: () => `\\int_1^e ${pieza('alg', 'x')}\\,${pieza('log', '\\ln x')}\\,dx`,
    opciones: { alg: 'u = x, dv = ln x dx', log: 'u = ln x, dv = x dx' },
  }],
  revisar: ([eleccion]) => RESULTADOS_ANCLAJE[eleccion],
});
