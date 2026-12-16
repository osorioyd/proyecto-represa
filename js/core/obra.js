// Avance de la obra por fase: qué piezas de la mini hidroeléctrica existen en cada etapa.
// Módulo puro (sin Three.js): la escena 3D solo lee estas reglas.

export const ETAPAS = [
  { n: 0, titulo: 'Terreno virgen', construye: 'El valle del río antes de la obra.' },
  { n: 1, capitulo: 'cap1', titulo: 'Lote medido', construye: 'Estacas topográficas, lindero del lote y vuelo del dron.' },
  { n: 2, capitulo: 'cap2', titulo: 'Campamento de obra', construye: 'Taller, contenedores, materiales y grúa torre.' },
  { n: 3, capitulo: 'cap3', titulo: 'Cimientos', construye: 'Excavación y cimentación del muro sobre el cauce.' },
  { n: 4, capitulo: 'cap4', titulo: 'Embalse y línea eléctrica', construye: 'El muro sube, el embalse empieza a llenarse y se tienden las torres y el cable hacia el pueblo.' },
  { n: 5, capitulo: 'cap5', titulo: 'Tanque y casa de máquinas', construye: 'Tanque de carga, tubería de presión y casa de máquinas con las turbinas.' },
  { n: 6, capitulo: 'cap6', titulo: 'Represa inaugurada', construye: 'Muro completo con compuertas, embalse lleno y el pueblo con luz.' },
];

export const ETAPA_FINAL = ETAPAS.length - 1;

/** Pieza → [etapa en que aparece, etapa en que se retira (exclusiva)]. */
const PIEZAS = {
  estacas: [1, 4],
  lindero: [1, 3],
  dron: [1, 3],
  campamento: [2, 6],
  grua: [2, 6],
  cimientos: [3, Infinity],
  muro: [3, Infinity],
  torres: [4, Infinity],
  cable: [4, Infinity],
  tanque: [5, Infinity],
  tuberia: [5, Infinity],
  casaMaquinas: [5, Infinity],
  compuertas: [6, Infinity],
  vertedero: [6, Infinity],
  lucesPueblo: [6, Infinity],
};

const ALTURA_MURO = [0, 0, 0, 3, 10, 12, 18]; // metros
const NIVEL_EMBALSE = [-1, -1, -1, -1, 6, 9, 15]; // −1 = solo el cauce del río

const acotar = (n) => Math.max(0, Math.min(ETAPA_FINAL, Math.trunc(Number(n) || 0)));

export function partesVisibles(etapa) {
  const n = acotar(etapa);
  return Object.entries(PIEZAS)
    .filter(([, [desde, hasta]]) => n >= desde && n < hasta)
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

/** Etapa alcanzada: fases completadas en orden desde la 1, sin saltos. */
export function etapaDeAvance(capitulosCompletados = {}) {
  let n = 0;
  while (n < ETAPA_FINAL && capitulosCompletados[ETAPAS[n + 1].capitulo]) n += 1;
  return n;
}
