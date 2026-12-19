// Retos interactivos del capítulo 1 (widgets para crearPregunta con tipo 'reto').
// Misión 2: armar con fichas la sumatoria del abogado; la gráfica y el valor cambian en vivo.
// Misión 3: emparejar cada término de f(x) con su antiderivada; al final se arma F(x).

import { el, tex, numero } from '../../ui/dom.js';
import { crearGrafica } from '../../ui/grafica.js';
import { sonar, SONIDO } from '../../ui/sonido.js';
import { SECTOR, FICHAS_SIGMA, N_ABOGADO, CIFRA_ABOGADO, valorSumatoria, TERMINOS_F, CARTAS_F } from './logica.js';

const TIPOS_FICHA = Object.freeze([
  { tipo: 'fin', nombre: 'Hasta' },
  { tipo: 'inicio', nombre: 'Desde' },
  { tipo: 'termino', nombre: 'Término' },
]);

const boton = (atributos, ...hijos) => el('button', { type: 'button', ...atributos }, ...hijos);
/** Fórmula a tamaño completo: en fichas y cartas las fracciones se leen mejor que en línea. */
const formula = (codigo) => tex(`\\displaystyle ${codigo}`);
const buscarFicha = (tipo, id) => FICHAS_SIGMA[tipo].find((f) => f.id === id);

/** Rectángulos de la suma armada: con i desde 0 el término usa el extremo izquierdo; con i desde 1, el derecho. */
function rectangulosDeLaSuma(eleccion, n) {
  const dx = (SECTOR.b - SECTOR.a) / n;
  const desde = buscarFicha('inicio', eleccion.inicio).valor;
  const hasta = n + buscarFicha('fin', eleccion.fin).desfase;
  const { valor } = buscarFicha('termino', eleccion.termino);
  const lista = [];
  for (let i = desde; i <= hasta; i += 1) {
    const xi = SECTOR.a + i * dx;
    const [x0, x1] = desde === 0 ? [xi, xi + dx] : [xi - dx, xi];
    lista.push({ x0, x1, xm: desde === 0 ? x0 : x1, altura: valor(i, n) / dx });
  }
  return lista;
}

/** Misión 2: Σ con tres espacios (desde, hasta, término) que se llenan tocando las fichas. */
export function crearFichasSigma(zona, { alEditar }) {
  const eleccion = { inicio: null, fin: null, termino: null };
  const grafica = crearGrafica({ dominio: [0, 2.75], rango: [0, 5], etiquetaX: 'x (hm)', etiquetaY: 'y', descripcion: 'Sector y = x² con los rectángulos de tu sumatoria', pasoX: 0.5 });
  grafica.curva(SECTOR.f, { desde: 0, hasta: 2.2 });
  const lecturaSuma = el('span', { class: 'dato dato-grande' }, '—');
  const espacios = {};

  function espacio(tipo) {
    espacios[tipo] = boton({
      class: `espacio-sigma espacio-${tipo}`,
      'aria-label': `Espacio de la sumatoria: ${TIPOS_FICHA.find((t) => t.tipo === tipo).nombre}`,
      onclick: () => { eleccion[tipo] = null; cambiar(); },
    }, '?');
    return espacios[tipo];
  }

  function pintar() {
    for (const { tipo } of TIPOS_FICHA) {
      const ficha = buscarFicha(tipo, eleccion[tipo]);
      espacios[tipo].replaceChildren(ficha ? formula(ficha.tex) : '?');
      espacios[tipo].classList.toggle('espacio-lleno', Boolean(ficha));
    }
    zona.querySelectorAll('.ficha').forEach((f) => f.setAttribute('aria-pressed', String(eleccion[f.dataset.tipo] === f.dataset.id)));
    const completa = TIPOS_FICHA.every(({ tipo }) => eleccion[tipo]);
    grafica.rectangulos(completa ? rectangulosDeLaSuma(eleccion, N_ABOGADO) : []);
    lecturaSuma.textContent = completa ? `${numero(valorSumatoria(eleccion, N_ABOGADO), 2)} ha` : '—';
  }

  function cambiar() {
    sonar(SONIDO.CLIC);
    alEditar();
    pintar();
  }

  const banco = TIPOS_FICHA.map(({ tipo, nombre }) => el('div', { class: 'grupo-fichas' },
    el('span', { class: 'control-etiqueta' }, nombre),
    el('div', { class: 'fichas' }, FICHAS_SIGMA[tipo].map((f) => boton({
      class: 'ficha', 'data-tipo': tipo, 'data-id': f.id, 'aria-pressed': 'false',
      onclick: () => { eleccion[tipo] = f.id; cambiar(); },
    }, formula(f.tex)))),
  ));

  zona.append(el('div', { class: 'reto-sigma' },
    el('div', { class: 'sumatoria-armable' },
      el('div', { class: 'sigma-limites' }, espacio('fin'), el('span', { class: 'sigma-simbolo', 'aria-hidden': 'true' }, 'Σ'), espacio('inicio')),
      espacio('termino'),
    ),
    el('div', { class: 'banco-fichas' }, banco),
    el('dl', { class: 'lecturas' },
      el('div', { class: 'lectura-principal' }, el('dt', {}, `Tu suma con n = ${N_ABOGADO}`), el('dd', {}, lecturaSuma)),
      el('div', {}, el('dt', {}, 'Cifra del abogado'), el('dd', { class: 'dato' }, `${numero(CIFRA_ABOGADO, 2)} ha`)),
    ),
    el('div', { class: 'lienzo lienzo-chico' }, grafica.nodo),
  ));
  pintar();

  return {
    valor: () => ({ ...eleccion }),
    mostrar(guardada) {
      Object.assign(eleccion, guardada);
      pintar();
    },
  };
}

/** Misión 3: tocar un término de f y luego la carta con su antiderivada. */
export function crearCartas(zona, { alEditar }) {
  let parejas = {};
  let seleccionado = TERMINOS_F[0].id;
  let erradas = [];
  const filas = {};
  const vistaF = el('div', { class: 'f-armada' });
  const cartaDe = (id) => CARTAS_F.find((c) => c.id === id);
  const primerTerminoLibre = () => TERMINOS_F.find((t) => !parejas[t.id])?.id ?? seleccionado;

  function pintar() {
    for (const t of TERMINOS_F) {
      const carta = cartaDe(parejas[t.id]);
      filas[t.id].querySelector('.pareja-carta').replaceChildren(carta ? formula(carta.tex) : '?');
      filas[t.id].classList.toggle('pareja-seleccionada', t.id === seleccionado);
      filas[t.id].classList.toggle('pareja-errada', erradas.includes(t.id));
      filas[t.id].setAttribute('aria-pressed', String(t.id === seleccionado));
    }
    const usadas = new Set(Object.values(parejas));
    zona.querySelectorAll('.carta').forEach((c) => c.classList.toggle('carta-usada', usadas.has(c.dataset.id)));
    const terminos = TERMINOS_F.map((t) => cartaDe(parejas[t.id])?.tex ?? '\\square');
    vistaF.replaceChildren(formula(`F(x) = ${terminos.join(' + ').replace(/\+ -/g, '- ')} + C`));
  }

  function elegirCarta(idCarta) {
    for (const [termino, carta] of Object.entries(parejas)) if (carta === idCarta) delete parejas[termino];
    parejas[seleccionado] = idCarta;
    erradas = [];
    seleccionado = primerTerminoLibre();
    sonar(SONIDO.CLIC);
    alEditar();
    pintar();
  }

  const columnaTerminos = el('div', { class: 'columna-terminos', role: 'group', 'aria-label': 'Términos de f(x)' },
    TERMINOS_F.map((t) => {
      filas[t.id] = boton({
        class: 'pareja', 'data-termino': t.id, 'aria-pressed': 'false',
        onclick: () => { seleccionado = t.id; pintar(); },
      }, el('span', { class: 'pareja-termino' }, formula(t.tex)), el('span', { class: 'pareja-flecha', 'aria-hidden': 'true' }, '→'), el('span', { class: 'pareja-carta' }, '?'));
      return filas[t.id];
    }));

  const mazo = el('div', { class: 'mazo', role: 'group', 'aria-label': 'Cartas de antiderivadas' },
    CARTAS_F.map((c) => boton({ class: 'carta', 'data-id': c.id, onclick: () => elegirCarta(c.id) }, formula(c.tex))));

  zona.append(el('div', { class: 'reto-cartas' },
    el('div', { class: 'cartas-mesa' }, columnaTerminos, mazo),
    vistaF,
  ));
  pintar();

  return {
    valor: () => ({ ...parejas }),
    mostrar(guardadas) {
      parejas = { ...guardadas };
      seleccionado = primerTerminoLibre();
      pintar();
    },
    alCalificar(resultado) {
      erradas = resultado.erradas ?? [];
      pintar();
    },
  };
}
