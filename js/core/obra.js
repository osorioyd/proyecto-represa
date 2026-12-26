// Avance de la obra: qué piezas de la mini hidroeléctrica existen en cada etapa y en cada misión.
// Módulo puro (sin Three.js): la escena 3D solo lee estas reglas.

export const ETAPAS = [
  { n: 0, titulo: 'Terreno virgen', construye: 'El valle del río antes de la obra.' },
  { n: 1, capitulo: 'cap1', titulo: 'Lote medido', construye: 'Vuelo del dron, estacas topográficas y lindero del lote.' },
  { n: 2, capitulo: 'cap2', titulo: 'Campamento de obra', construye: 'Materiales, grúa torre, contenedores y taller.' },
  { n: 3, capitulo: 'cap3', titulo: 'Cimientos', construye: 'Excavación, instrumentos calibrados, armadura de acero y cimentación del muro sobre el cauce.' },
  { n: 4, capitulo: 'cap4', titulo: 'Embalse y línea eléctrica', construye: 'El muro sube, el embalse empieza a llenarse, se reviste el canal de conducción y se tienden las torres y el cable hacia el pueblo.' },
  { n: 5, capitulo: 'cap5', titulo: 'Tanque y casa de máquinas', construye: 'Tanque de carga, tubería de presión y casa de máquinas con las turbinas.' },
  { n: 6, capitulo: 'cap6', titulo: 'Represa inaugurada', construye: 'Muro completo con compuertas y vertedero, subestación conectada, embalse lleno y el pueblo con luz.' },
];

export const ETAPA_FINAL = ETAPAS.length - 1;

/** Cuándo se retira una pieza en la etapa `hasta`: apenas empieza o cuando se completa. */
const SALIDA = Object.freeze({ AL_EMPEZAR: 'al-empezar', AL_COMPLETAR: 'al-completar' });
const PERMANENTE = Infinity;

/**
 * Pieza → etapa en que aparece (`desde`) y etapa en que se retira (`hasta`, exclusiva).
 * Dentro de una etapa, el orden de las claves es el orden en que las misiones las revelan.
 */
const PIEZAS = {
  dron: { desde: 1, hasta: 2, salida: SALIDA.AL_EMPEZAR }, // termina su vuelo con el lote medido
  estacas: { desde: 1, hasta: 4 },
  lindero: { desde: 1, hasta: 3 },
  materiales: { desde: 2, hasta: 6 },
  grua: { desde: 2, hasta: 6 }, // se desmonta al inaugurar, después de levantar el muro
  contenedores: { desde: 2, hasta: 6 },
  taller: { desde: 2, hasta: 6 },
  excavacion: { desde: 3, hasta: 4, salida: SALIDA.AL_EMPEZAR }, // termina su trabajo con la plataforma lista
  instrumentos: { desde: 3, hasta: PERMANENTE }, // el limnímetro se queda midiendo el río
  armadura: { desde: 3, hasta: 4 }, // las varillas quedan dentro del muro cuando este sube
  cimientos: { desde: 3, hasta: PERMANENTE },
  muro: { desde: 4, hasta: PERMANENTE },
  canal: { desde: 4, hasta: PERMANENTE }, // lleva el agua del embalse al tanque de carga
  torres: { desde: 4, hasta: PERMANENTE },
  cable: { desde: 4, hasta: PERMANENTE },
  tanque: { desde: 5, hasta: PERMANENTE },
  tuberia: { desde: 5, hasta: PERMANENTE },
  casaMaquinas: { desde: 5, hasta: PERMANENTE },
  compuertas: { desde: 6, hasta: PERMANENTE },
  vertedero: { desde: 6, hasta: PERMANENTE },
  subestacion: { desde: 6, hasta: PERMANENTE },
  lucesPueblo: { desde: 6, hasta: PERMANENTE },
};

const seRetiraAlEmpezar = (nombre, etapa) => {
  const { hasta, salida = SALIDA.AL_COMPLETAR } = PIEZAS[nombre];
  return hasta === etapa && salida === SALIDA.AL_EMPEZAR;
};

/** Texto que ve el jugador cuando una misión hace aparecer la pieza. */
export const DESCRIPCION_PIEZA = {
  estacas: 'Estacas topográficas clavadas en el lote',
  lindero: 'Lindero del lote trazado con las franjas de Riemann',
  dron: 'Dron de topografía sobrevolando el valle',
  materiales: 'Llegaron las pilas de arena y grava para el concreto',
  grua: 'Grúa torre instalada y certificada',
  contenedores: 'Contenedores de bodega en su lugar',
  taller: 'Taller de herramientas montado',
  excavacion: 'Excavación al nivel de la plataforma',
  instrumentos: 'Estación topográfica y limnímetro calibrados',
  armadura: 'Armadura de acero y pernos de anclaje',
  cimientos: 'Losa de cimentación vaciada sobre el cauce',
  muro: 'El muro empieza a levantarse',
  canal: 'Canal de conducción revestido en concreto',
  torres: 'Torres de la línea eléctrica en pie',
  cable: 'Cable tendido hacia el pueblo',
  tanque: 'Tanque de carga construido',
  tuberia: 'Tubería de presión instalada',
  casaMaquinas: 'Casa de máquinas con sus turbinas',
  compuertas: 'Compuertas del muro instaladas',
  vertedero: 'Vertedero de excesos listo',
  subestacion: 'Subestación eléctrica conectada a la línea',
  lucesPueblo: '¡El pueblo se ilumina!',
};

const ALTURA_MURO = [0, 0, 0, 0, 10, 12, 18]; // metros: el muro empieza a subir en la fase 4
const NIVEL_EMBALSE = [-1, -1, -1, -1, 6, 9, 15]; // −1 = solo el cauce del río

const acotar = (n) => Math.max(0, Math.min(ETAPA_FINAL, Math.trunc(Number(n) || 0)));
const acotarFraccion = (f) => Math.max(0, Math.min(1, Number(f) || 0));
const interpolar = (desde, hasta, f) => desde + (hasta - desde) * f;

export function partesVisibles(etapa) {
  const n = acotar(etapa);
  return Object.entries(PIEZAS)
    .filter(([, { desde, hasta }]) => n >= desde && n < hasta)
    .map(([nombre]) => nombre);
}

export function partesNuevas(etapa) {
  const n = acotar(etapa);
  if (n === 0) return [];
  const antes = new Set(partesVisibles(n - 1));
  return partesVisibles(n).filter((p) => !antes.has(p));
}

export const alturaMuro = (etapa) => ALTURA_MURO[acotar(etapa)];
export const nivelEmbalse = (etapa) => NIVEL_EMBALSE[acotar(etapa)];

/**
 * Cómo se ve la obra en `etapa` cuando se ha resuelto `fraccion` (0 a 1) de sus misiones.
 * Las piezas nuevas aparecen en orden; el muro y el agua suben en proporción.
 * Lo que se retira en la etapa sigue en pie hasta completarla, salvo lo que se va al empezarla.
 */
export function estadoObra(etapa, fraccion = 1) {
  const n = acotar(etapa);
  const f = acotarFraccion(fraccion);
  const completa = f === 1 || n === 0;
  if (completa) {
    return { partes: partesVisibles(n), muro: alturaMuro(n), agua: nivelEmbalse(n), inaugurada: n === ETAPA_FINAL };
  }
  const nuevas = partesNuevas(n);
  const reveladas = nuevas.slice(0, Math.ceil(f * nuevas.length));
  const siguenEnPie = partesVisibles(n - 1).filter((p) => !seRetiraAlEmpezar(p, n));
  return {
    partes: [...siguenEnPie, ...reveladas],
    muro: interpolar(alturaMuro(n - 1), alturaMuro(n), f),
    agua: interpolar(nivelEmbalse(n - 1), nivelEmbalse(n), f),
    inaugurada: false,
  };
}

/** Piezas que aparecen al pasar de `fraccionAntes` a `fraccionDespues` de las misiones de la etapa. */
export function piezasReveladas(etapa, fraccionAntes, fraccionDespues) {
  const antes = new Set(estadoObra(etapa, fraccionAntes).partes);
  return estadoObra(etapa, fraccionDespues).partes.filter((p) => !antes.has(p));
}

/** Avance global de la obra en porcentaje (cada etapa pesa lo mismo). */
export function porcentajeObra(etapa, fraccion = 1) {
  const fasesCompletas = acotar(etapa) - 1 + acotarFraccion(fraccion);
  return Math.max(0, (fasesCompletas * 100) / ETAPA_FINAL);
}

/**
 * Avance real de la partida, con las misiones de la fase a medias.
 * @param {(idCapitulo: string) => number} fraccionDe  parte (0 a 1) de las misiones resueltas de un capítulo empezado
 * @returns {{ etapa: number, fraccion: number }}  listo para `estadoObra` y `porcentajeObra`
 */
export function avanceDeObra(capitulosCompletados, fraccionDe) {
  const etapa = etapaDeAvance(capitulosCompletados);
  const siguiente = ETAPAS[etapa + 1];
  const fraccion = siguiente ? acotarFraccion(fraccionDe(siguiente.capitulo)) : 0;
  return fraccion > 0 ? { etapa: siguiente.n, fraccion } : { etapa, fraccion: 1 };
}

/** Etapa alcanzada: fases completadas en orden desde la 1, sin saltos. */
export function etapaDeAvance(capitulosCompletados = {}) {
  let n = 0;
  while (n < ETAPA_FINAL && capitulosCompletados[ETAPAS[n + 1].capitulo]) n += 1;
  return n;
}
