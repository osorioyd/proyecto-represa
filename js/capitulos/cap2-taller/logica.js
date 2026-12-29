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

/** Costo de los 100 m³ que necesita el campamento con esa planta. Se cobra proporcional: solo el concreto que se usa, sin completar turnos. */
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

// ---------- La máquina de integrales ----------
// Cada integral pasa por la máquina: el jugador elige la herramienta y señala las partes (u, dv, el cambio de variable…).
// Con la herramienta y las partes correctas la integral se simplifica; si no, la máquina se atasca y muestra por qué.

export const HERRAMIENTAS = Object.freeze([
  { id: 'sustitucion', nombre: 'Sustitución', simbolo: 'u' },
  { id: 'partes', nombre: 'Por partes', simbolo: '\\textstyle\\int u\\,dv' },
  { id: 'trigonometrica', nombre: 'Trigonométrica', simbolo: '\\theta' },
  { id: 'fracciones', nombre: 'Fracciones parciales', simbolo: '\\tfrac{A}{x+a}' },
]);

/** Parte de la integral que el jugador puede señalar (KaTeX \htmlData). La usan también otras máquinas (cap. 3). */
export const pieza = (id, codigo) => `\\htmlData{pieza=${id}}{${codigo}}`;

/** Resultado de un paso único según la parte o carta elegida. */
const segunEleccion = (resultados) => ([eleccion]) => resultados[eleccion];

/** Nombre de cada parte de la integral cíclica, para explicar qué se señaló en cada pasada. */
const TIPO_DE_FUNCION = Object.freeze({ exp: 'la exponencial', trig: 'la trigonométrica' });

export const NO_ES_COCIENTE = 'No es un cociente de polinomios: no hay fracciones parciales que separar.';
export const NO_ES_TRIGONOMETRICA = 'No hay potencias trigonométricas ni raíces de a² ± x²: esta herramienta no encaja.';

/**
 * Máquinas del capítulo. `herramientas`: las que resuelven la integral; `atascos`: por qué no sirve cada una de las demás;
 * `desvios`: herramientas que también llegan, pero que no son las del tablero (orientan y no cuentan como error).
 * Cada paso es de tipo:
 * - 'pieza': señalar una parte de la integral (las partes van marcadas en `tex` con \htmlData y nombradas en `opciones`);
 * - 'carta': elegir una de las `opciones`;
 * - 'cubrir': tapar todas las partes que tienen algo que `revelar` (método de cubrimiento).
 * Si hay varias pasadas, `pendiente` es el aviso cuando falta esa.
 * `revisar(elecciones)` devuelve { ok, tex, nota } o { ok: false, tex, mensaje } cuando la herramienta ya es la correcta.
 */
export const MAQUINAS = Object.freeze({
  rio: {
    herramientas: ['sustitucion'],
    atascos: {
      partes: 'Por partes, lo mejor que se logra es 30t·arctan t − 30 ∫ arctan t dt: otra integral por partes. Busca una parte cuya derivada ya esté en la integral.',
      fracciones: 't² + 1 no se factoriza en los reales: no hay fracciones parciales que separar.',
    },
    desvios: {
      trigonometrica: 'Vas por un camino válido: t = tan θ también llega, pero con más pasos. La derivada de t² + 1 ya está en la integral: hay una herramienta más directa.',
    },
    pasos: [{
      tipo: 'pieza',
      instruccion: 'Señala en la integral la parte que será u.',
      tex: () => `V_A = \\int_0^3 \\frac{${pieza('num', '30t')}}{${pieza('den', 't^2+1')}}\\,dt`,
      opciones: { num: 'u = 30t', den: 'u = t² + 1' },
    }],
    revisar: segunEleccion({
      den: {
        ok: true,
        tex: 'V_A = 15\\int_1^{10} \\frac{du}{u} = 15\\ln 10 \\approx 34{,}54\\ \\text{m}^3',
        nota: 'u = t^2+1,\\ du = 2t\\,dt;\\quad t=0 \\to u=1,\\ t=3 \\to u=10',
      },
      num: {
        ok: false,
        tex: '\\int_0^{90} \\frac{u}{(u/30)^2+1}\\,\\frac{du}{30}',
        mensaje: 'Con u = 30t el denominador queda (u/30)² + 1: la integral no se simplificó. Como u conviene la parte cuya derivada aparece multiplicando.',
      },
    }),
  },
  andes: {
    herramientas: ['sustitucion'],
    atascos: {
      partes: 'Por partes habría que integrar √(t² + 16), y eso ya exige otra técnica. Busca una parte cuya derivada ya esté en la integral.',
      fracciones: NO_ES_COCIENTE,
    },
    desvios: {
      trigonometrica: 'Vas por un camino válido: t = 4 tan θ también llega, pero da ∫ 64 tan θ sec³θ dθ. Hay una herramienta más directa.',
    },
    pasos: [{
      tipo: 'pieza',
      instruccion: 'Señala en la integral la parte que será u.',
      tex: () => `V_B = \\int_0^3 ${pieza('t', 't')}\\,${pieza('raiz', `\\sqrt{${pieza('interior', 't^2+16')}}`)}\\,dt`,
      opciones: { t: 'u = t', raiz: 'u = √(t² + 16)', interior: 'u = t² + 16' },
    }],
    revisar: segunEleccion({
      interior: {
        ok: true,
        tex: 'V_B = \\tfrac12\\int_{16}^{25} u^{1/2}\\,du',
        nota: 'u = t^2+16,\\ du = 2t\\,dt;\\quad t=0 \\to u=16,\\ t=3 \\to u=25',
      },
      raiz: {
        ok: true,
        tex: 'V_B = \\int_{4}^{5} u^{2}\\,du',
        nota: 'u = \\sqrt{t^2+16},\\ u\\,du = t\\,dt;\\quad t=0 \\to u=4,\\ t=3 \\to u=5',
      },
      t: {
        ok: false,
        tex: '\\int_0^3 u\\sqrt{u^2+16}\\,du',
        mensaje: 'Con u = t, du = dt y la integral queda igual: la máquina no avanzó. Como u conviene la parte cuya derivada aparece multiplicando.',
      },
    }),
  },
  partes: {
    herramientas: ['partes'],
    atascos: {
      sustitucion: 'Una sustitución no separa este producto: incluso con u = 2x queda ¼ ∫ u·eᵘ du, otra x por una exponencial.',
      trigonometrica: NO_ES_TRIGONOMETRICA,
      fracciones: NO_ES_COCIENTE,
    },
    pasos: [{
      tipo: 'pieza',
      instruccion: 'Señala la parte que será u; el resto será dv.',
      tex: () => `\\int ${pieza('alg', 'x')}\\,${pieza('exp', 'e^{2x}')}\\,dx`,
      opciones: { alg: 'u = x, dv = e²ˣ dx', exp: 'u = e²ˣ, dv = x dx' },
    }],
    revisar: segunEleccion({
      alg: {
        ok: true,
        tex: '\\tfrac{x}{2}e^{2x} - \\tfrac12\\int e^{2x}\\,dx = \\tfrac{x}{2}e^{2x} - \\tfrac14 e^{2x} + C',
        nota: 'u = x,\\ dv = e^{2x}dx \\;\\Rightarrow\\; du = dx,\\ v = \\tfrac12 e^{2x}',
      },
      exp: {
        ok: false,
        tex: '\\tfrac{x^2}{2}e^{2x} - \\int x^2 e^{2x}\\,dx',
        mensaje: 'Señalaste u = e²ˣ y dv = x dx. Al integrar dv aparece x²/2 y la integral nueva, con x²·e²ˣ, es más difícil que la original. Revisa ILATE: u es el tipo de función que sale primero en la lista.',
      },
    }),
  },
  ciclica: {
    herramientas: ['partes'],
    atascos: {
      sustitucion: 'Una sustitución no separa este producto: incluso con u = −x queda ∫ eᵘ sen u du, otra exponencial por un seno.',
      trigonometrica: 'Las identidades trigonométricas no eliminan la exponencial: esta herramienta no encaja.',
      fracciones: NO_ES_COCIENTE,
    },
    pasos: [
      {
        tipo: 'pieza',
        instruccion: 'Primera pasada: señala la parte que será u.',
        pendiente: 'Falta la primera pasada: señala la parte que será u.',
        tex: () => `I = \\int ${pieza('exp', 'e^{-x}')}\\,${pieza('trig', '\\sin x')}\\,dx`,
        opciones: { exp: 'u = e⁻ˣ, dv = sen x dx', trig: 'u = sen x, dv = e⁻ˣ dx' },
      },
      {
        tipo: 'pieza',
        instruccion: 'Segunda pasada: señala u en la integral nueva.',
        pendiente: 'Falta la segunda pasada: señala u en la integral nueva.',
        tex: ([primera]) => (primera === 'exp'
          ? `I = -e^{-x}\\cos x - \\int ${pieza('exp', 'e^{-x}')}\\,${pieza('trig', '\\cos x')}\\,dx`
          : `I = -e^{-x}\\sin x + \\int ${pieza('exp', 'e^{-x}')}\\,${pieza('trig', '\\cos x')}\\,dx`),
        opciones: { exp: 'u = e⁻ˣ, dv = cos x dx', trig: 'u = cos x, dv = e⁻ˣ dx' },
      },
    ],
    revisar: ([primera, segunda]) => (primera === segunda
      ? {
        ok: true,
        tex: 'I = -e^{-x}\\sin x - e^{-x}\\cos x - I',
        nota: '\\text{¡La integral original volvió! Pásala al otro lado y despéjala.}',
      }
      : {
        ok: false,
        tex: 'I = I',
        mensaje: `En la primera pasada u fue ${TIPO_DE_FUNCION[primera]}; en la segunda, ${TIPO_DE_FUNCION[segunda]}. Así la segunda deshace a la primera y queda I = I. Señala como u el mismo tipo de función las dos veces.`,
      }),
  },
  potencias: {
    herramientas: ['trigonometrica', 'sustitucion'], // la identidad y u = cos x van juntas: las dos describen el método
    atascos: {
      partes: 'Por partes con potencias trigonométricas da integrales cada vez más largas.',
      fracciones: NO_ES_COCIENTE,
    },
    pasos: [{
      tipo: 'pieza',
      instruccion: 'Señala la potencia cuya función será u. De la otra guardas un factor para du y reescribes el resto con sen²x + cos²x = 1.',
      tex: () => `\\int ${pieza('sen', '\\sin^3 x')}\\,${pieza('cos', '\\cos^2 x')}\\,dx`,
      opciones: { sen: 'u = sen x', cos: 'u = cos x' },
    }],
    revisar: segunEleccion({
      cos: {
        ok: true,
        tex: '-\\int (1-u^2)\\,u^2\\,du = -\\tfrac{\\cos^3 x}{3} + \\tfrac{\\cos^5 x}{5} + C',
        nota: '\\sin^3 x = (1-\\cos^2 x)\\sin x;\\quad u = \\cos x,\\ du = -\\sin x\\,dx',
      },
      sen: {
        ok: false,
        tex: '\\int u^3\\sqrt{1-u^2}\\,du',
        mensaje: 'Con u = sen x hace falta un cos x de sobra, pero cos²x es potencia par: quedó una raíz y la integral se complicó. La que da el factor para du es la potencia impar.',
      },
    }),
  },
  compuerta: {
    herramientas: ['trigonometrica'],
    atascos: {
      partes: 'Por partes queda ∫ x²/√(9 − x²) dx: la raíz sigue ahí y se complicó. Hace falta un cambio que la elimine.',
      fracciones: NO_ES_COCIENTE,
    },
    desvios: {
      sustitucion: 'x = 3 sen θ es el cambio correcto. En el tablero, los cambios con θ son la herramienta Trigonométrica.',
    },
    pasos: [{
      tipo: 'carta',
      instruccion: 'Elige el cambio de variable para la raíz.',
      tex: () => 'A = \\int_0^3 \\sqrt{9-x^2}\\,dx',
      opciones: { sen: 'x = 3 sen θ', tan: 'x = 3 tan θ', sec: 'x = 3 sec θ' },
      formulas: { sen: 'x = 3\\sin\\theta', tan: 'x = 3\\tan\\theta', sec: 'x = 3\\sec\\theta' },
    }],
    revisar: segunEleccion({
      sen: {
        ok: true,
        tex: 'A = 9\\int_0^{\\pi/2} \\cos^2\\theta\\,d\\theta',
        nota: '\\sqrt{9-x^2} = 3\\cos\\theta,\\ dx = 3\\cos\\theta\\,d\\theta;\\quad x: 0 \\to 3 \\;\\Rightarrow\\; \\theta: 0 \\to \\tfrac{\\pi}{2}',
      },
      tan: {
        ok: false,
        tex: '\\int \\sqrt{9-9\\tan^2\\theta}\\;3\\sec^2\\theta\\,d\\theta',
        mensaje: 'Con x = 3 tan θ queda √(9 − 9 tan²θ): la raíz no desaparece. Busca la identidad que simplifica 1 − (…)².',
      },
      sec: {
        ok: false,
        tex: '\\int \\sqrt{9-9\\sec^2\\theta}\\;3\\sec\\theta\\tan\\theta\\,d\\theta',
        mensaje: 'Con x = 3 sec θ queda √(−9 tan²θ): ¡la raíz de un número negativo! Busca la identidad que simplifica 1 − (…)².',
      },
    }),
  },
  fracciones: {
    herramientas: ['fracciones'],
    atascos: {
      sustitucion: 'El numerador 5x + 7 no es múltiplo de la derivada del denominador (2x + 3): la sustitución no encaja.',
      partes: 'Por partes, un cociente así se complica cada vez más.',
      trigonometrica: NO_ES_TRIGONOMETRICA,
    },
    pasos: [{
      tipo: 'cubrir',
      instruccion: 'Tapa cada factor del denominador: la máquina evalúa el resto en la raíz de ese factor y revela su coeficiente.',
      tex: () => `\\int \\frac{${pieza('num', '5x+7')}}{${pieza('f1', '(x+1)')}\\,${pieza('f2', '(x+2)')}}\\,dx`,
      opciones: { num: 'el numerador 5x + 7', f1: 'el factor (x + 1)', f2: 'el factor (x + 2)' },
      revelar: {
        f1: 'A = \\frac{5(-1)+7}{(-1)+2} = 2',
        f2: 'B = \\frac{5(-2)+7}{(-2)+1} = 3',
      },
      aviso: { num: 'El numerador no se tapa: tapa los factores del denominador.' },
    }],
    revisar: () => ({
      ok: true,
      tex: '\\int \\left(\\frac{2}{x+1} + \\frac{3}{x+2}\\right)dx',
      nota: '5x+7 = A(x+2) + B(x+1)',
    }),
  },
});

const PENDIENTE = Object.freeze({
  pieza: 'Señala en la integral la parte que pide la máquina.',
  carta: 'Elige una de las cartas.',
  cubrir: 'Tapa todos los factores del denominador.',
});

/** ¿El jugador ya completó este paso? En 'cubrir' deben quedar tapadas todas las partes que revelan algo. */
function pasoCompleto(paso, eleccion) {
  if (paso.tipo === 'cubrir') return Array.isArray(eleccion) && Object.keys(paso.revelar).every((id) => eleccion.includes(id));
  return typeof eleccion === 'string' && Object.hasOwn(paso.opciones, eleccion);
}

const mensajeDe = (mensajes, herramienta) => (mensajes && Object.hasOwn(mensajes, herramienta) ? mensajes[herramienta] : null);

/**
 * Revisa lo que el jugador armó en la máquina. Tolera valores dañados de una partida guardada (los trata como incompletos).
 * Nada se juzga hasta que el reto está completo: así una herramienta equivocada no se cobra sin haber señalado las partes.
 * @param {{herramienta?: string, elecciones?: Array}|null} valor
 * @returns {{estado: 'incompleta'|'herramienta'|'eleccion'|'desvio'|'correcta', mensaje?: string, tex?: string, nota?: string}}
 */
export function revisarMaquina(maquina, valor) {
  const herramienta = typeof valor?.herramienta === 'string' ? valor.herramienta : null;
  const elecciones = Array.isArray(valor?.elecciones) ? valor.elecciones : [];
  if (!herramienta) return { estado: 'incompleta', mensaje: 'Elige una herramienta del tablero antes de encender la máquina.' };
  const pendiente = maquina.pasos.find((paso, i) => !pasoCompleto(paso, elecciones[i]));
  if (pendiente) return { estado: 'incompleta', mensaje: pendiente.pendiente ?? PENDIENTE[pendiente.tipo] };
  const desvio = mensajeDe(maquina.desvios, herramienta);
  if (!desvio && !maquina.herramientas.includes(herramienta)) {
    return { estado: 'herramienta', mensaje: mensajeDe(maquina.atascos, herramienta) ?? 'Esa herramienta no encaja en esta integral.' };
  }
  const { ok, ...resto } = maquina.revisar(elecciones);
  if (!ok) return { estado: 'eleccion', ...resto };
  return desvio ? { estado: 'desvio', mensaje: desvio } : { estado: 'correcta', ...resto };
}
