// Punto de entrada: portada, mapa de la obra, carga de capítulos, HUD y fin de partida.

import { crearEstado, FONDO_INICIAL } from './core/estado.js';
import { crearCompilador } from './core/respuestas.js';
import { CAPITULOS } from './capitulos/index.js';
import { ETAPAS, ETAPA_FINAL, etapaDeAvance } from './core/obra.js';
import { el, millones } from './ui/dom.js';

// ---------- Escenas 3D (se cargan aparte: si Three.js falla, el juego sigue sin 3D) ----------
let escenas = [];

function limpiarEscenas() {
  escenas.forEach(({ obra }) => obra?.destruir());
  escenas = [];
  document.querySelectorAll('.fondo-3d').forEach((n) => n.remove());
}

/** Monta la obra en 3D dentro de `contenedor`. Devuelve el controlador o null si no hay WebGL. */
async function montarObra(contenedor, opciones) {
  try {
    const { crearObra3D } = await import('./ui/obra3d.js');
    if (!contenedor.isConnected) return null; // el jugador ya cambió de pantalla
    const obra = crearObra3D(contenedor, opciones);
    escenas.push({ obra, nodo: contenedor });
    return obra;
  } catch (error) {
    console.warn('Vista 3D no disponible:', error);
    contenedor.classList.add('sin-3d');
    if (opciones?.modo !== 'fondo') {
      contenedor.replaceChildren(el('p', { class: 'aviso-3d' }, 'Tu navegador no pudo mostrar la vista 3D. El juego funciona igual.'));
    }
    return null;
  }
}

function almacenSeguro() {
  try {
    const prueba = '__represa__';
    window.localStorage.setItem(prueba, '1');
    window.localStorage.removeItem(prueba);
    return window.localStorage;
  } catch {
    return null; // modo privado o bloqueado: se juega en memoria
  }
}

const estado = crearEstado(almacenSeguro());
const app = document.getElementById('app');
const hudFondo = document.getElementById('hud-fondo');
const hudBarra = document.getElementById('hud-barra');
const hudRep = document.getElementById('hud-reputacion');

const ctxBase = {
  estado,
  math: window.math,
  compilar: window.math ? crearCompilador(window.math) : () => { throw new Error('math.js no cargó'); },
  montarObra,
};

function pintarHud() {
  hudFondo.textContent = millones(estado.fondo);
  const pct = Math.max(0, Math.min(100, (estado.fondo / FONDO_INICIAL) * 100));
  hudBarra.style.width = `${pct}%`;
  hudBarra.dataset.nivel = pct > 50 ? 'alto' : pct > 20 ? 'medio' : 'bajo';
  hudRep.textContent = estado.reputacion.toLocaleString('es-CO');
  if (estado.enQuiebra) mostrarQuiebra();
}
estado.suscribir(pintarHud);

// ---------- Portada ----------
function portada() {
  limpiarEscenas();
  const enCurso = estado.reputacion > 0 || Object.keys(estado.capitulos).length > 0;
  const zonaReinicio = el('div', { class: 'confirmacion', hidden: true });
  // Fondo: la represa terminada, con la cámara girando despacio alrededor del valle.
  const fondo = el('div', { class: 'fondo-3d', 'aria-hidden': 'true' });
  document.body.prepend(fondo);
  montarObra(fondo, { etapa: ETAPA_FINAL, modo: 'fondo' });
  app.replaceChildren(
    el('section', { class: 'portada' },
      el('span', { class: 'sello' }, 'Cálculo Integral · Aprendizaje Basado en Juegos'),
      el('h1', { class: 'titulo-juego' }, 'Proyecto Represa', el('span', {}, 'Ingenieros del Río')),
      el('p', { class: 'lead' },
        'Una creciente arrasó San Rafael del Río. La alcaldía contrató a tu firma para diseñar, construir y financiar una mini hidroeléctrica. ',
        'Tú eres la ingeniera o el ingeniero jefe: cada decisión de la obra depende de una integral bien hecha.'),
      el('dl', { class: 'reglas-portada' },
        el('div', {}, el('dt', {}, 'Fondo de contingencia'), el('dd', {}, `Empiezas con ${millones(FONDO_INICIAL)}. Los errores, las pistas y las malas decisiones lo gastan. Si llega a cero, la alcaldía cancela el proyecto.`)),
        el('div', {}, el('dt', {}, 'Reputación'), el('dd', {}, 'Es tu puntaje: +100 por acertar al primer intento, +50 con reintentos y bonos por decisiones eficientes.')),
        el('div', {}, el('dt', {}, 'Victoria'), el('dd', {}, 'Completa las 6 fases de la obra con fondo mayor que cero e inaugura la represa. Cada fase da de 1 a 3 estrellas.')),
      ),
      el('div', { class: 'acciones' },
        el('button', { type: 'button', class: 'btn btn-pri btn-grande', onclick: mapa }, enCurso ? 'Continuar la obra' : 'Empezar la obra'),
        enCurso ? el('button', { type: 'button', class: 'btn btn-sec', onclick: () => pedirReinicio(zonaReinicio) }, 'Reiniciar partida') : null,
      ),
      zonaReinicio,
    ),
  );
}

function pedirReinicio(zona) {
  zona.hidden = false;
  zona.replaceChildren(
    el('p', {}, 'Se borrarán el fondo, la reputación y las estrellas de esta partida.'),
    el('div', { class: 'acciones' },
      el('button', { type: 'button', class: 'btn btn-peligro', onclick: () => { estado.reiniciar(); portada(); } }, 'Sí, reiniciar'),
      el('button', { type: 'button', class: 'btn btn-sec', onclick: () => { zona.hidden = true; } }, 'Cancelar'),
    ),
  );
}

// ---------- Mapa de la obra ----------
function mapa() {
  limpiarEscenas();
  const completados = CAPITULOS.filter((c) => estado.capitulos[c.id]).length;
  const victoria = completados === CAPITULOS.length && !estado.enQuiebra;
  const avance = etapaDeAvance(estado.capitulos);

  // Visor 3D del avance: muestra la obra según las fases completadas y permite previsualizar cada fase.
  const visor = el('div', { class: 'visor-3d' }, el('span', { class: 'visor-ayuda' }, 'Arrastra para girar · rueda para acercar'));
  const leyendaTitulo = el('h2', {});
  const leyendaTexto = el('p', {});
  const etiquetaVista = el('span', { class: 'etiqueta-vista' });
  let obra = null;
  const chips = ETAPAS.map((e) => el('button', {
    type: 'button',
    class: 'chip-etapa',
    'aria-pressed': 'false',
    onclick: () => verEtapa(e.n, { construir: true }),
  }, e.n === 0 ? 'Inicio' : `Fase ${e.n}`));

  function verEtapa(n, { construir = false } = {}) {
    const e = ETAPAS[n];
    leyendaTitulo.textContent = e.titulo;
    leyendaTexto.textContent = e.construye;
    etiquetaVista.textContent = n === avance ? 'Tu avance actual' : n > avance ? 'Vista previa: aún no construido' : 'Fase ya construida';
    etiquetaVista.dataset.tipo = n === avance ? 'actual' : n > avance ? 'previa' : 'hecha';
    chips.forEach((c, i) => c.setAttribute('aria-pressed', String(i === n)));
    if (!obra) return;
    if (construir && n > 0) {
      obra.ponerEtapa(n - 1);
      obra.ponerEtapa(n, { animar: true });
    } else {
      obra.ponerEtapa(n);
    }
  }

  app.replaceChildren(
    el('section', { class: 'mapa' },
      el('header', { class: 'mapa-cab' },
        el('h1', {}, 'Mapa de la obra'),
        el('p', {}, `${completados} de ${CAPITULOS.length} fases completadas.`),
      ),
      el('section', { class: 'avance', 'aria-label': 'Avance de la obra en 3D' },
        visor,
        el('div', { class: 'avance-leyenda' },
          etiquetaVista,
          leyendaTitulo,
          leyendaTexto,
          el('div', { class: 'chips-etapa', role: 'group', 'aria-label': 'Ver la obra en cada fase' }, chips),
          avance < ETAPA_FINAL
            ? el('button', { type: 'button', class: 'btn btn-texto', onclick: () => verEtapa(avance) }, 'Volver a mi avance')
            : null,
        ),
      ),
      victoria ? el('div', { class: 'victoria' },
        el('h2', {}, '¡Represa inaugurada!'),
        el('p', {}, `San Rafael del Río tiene energía. Reputación final: ${estado.reputacion.toLocaleString('es-CO')}. Fondo restante: ${millones(estado.fondo)}.`)) : null,
      el('ol', { class: 'fases' },
        CAPITULOS.map((c) => {
          const hecho = estado.capitulos[c.id];
          const disponible = Boolean(c.cargar);
          return el('li', { class: `fase ${disponible ? 'fase-activa' : 'fase-bloqueada'} ${hecho ? 'fase-hecha' : ''}` },
            el('span', { class: 'fase-num' }, String(c.numero).padStart(2, '0')),
            el('div', { class: 'fase-cuerpo' },
              el('h2', {}, c.titulo),
              el('p', { class: 'fase-meta' }, c.fase),
              el('ul', { class: 'etiquetas' }, c.temas.map((t) => el('li', {}, t))),
            ),
            el('div', { class: 'fase-estado' },
              hecho ? el('span', { class: 'estrellas', 'aria-label': `${hecho.estrellas} de 3 estrellas` }, '★'.repeat(hecho.estrellas), el('span', { class: 'apagadas' }, '★'.repeat(3 - hecho.estrellas))) : null,
              el('div', { class: 'acciones' },
                el('button', {
                  type: 'button',
                  class: 'btn btn-sec',
                  onclick: () => { verEtapa(c.numero, { construir: true }); visor.scrollIntoView({ behavior: 'smooth', block: 'center' }); },
                }, 'Ver en 3D'),
                disponible
                  ? el('button', { type: 'button', class: 'btn btn-pri', onclick: () => abrirCapitulo(c) }, hecho ? 'Repetir' : 'Jugar')
                  : el('span', { class: 'pendiente' }, 'En construcción'),
              ),
            ),
          );
        }),
      ),
      el('div', { class: 'acciones' }, el('button', { type: 'button', class: 'btn btn-sec', onclick: portada }, 'Volver a la portada')),
    ),
  );
  verEtapa(avance);
  montarObra(visor, { etapa: avance, modo: 'visor' }).then((o) => { obra = o; });
  window.scrollTo({ top: 0 });
}

// ---------- Capítulos ----------
async function abrirCapitulo(c) {
  limpiarEscenas();
  app.replaceChildren(el('p', { class: 'cargando' }, 'Cargando capítulo…'));
  try {
    const modulo = await c.cargar();
    const contenedor = el('div', {});
    app.replaceChildren(
      el('nav', { class: 'migas' }, el('button', { type: 'button', class: 'btn btn-texto', onclick: mapa }, '← Mapa de la obra')),
      contenedor,
    );
    modulo.default.montar(contenedor, { ...ctxBase, alSalir: mapa });
    window.scrollTo({ top: 0 });
  } catch (error) {
    console.error(error);
    app.replaceChildren(
      el('div', { class: 'aviso-error' },
        el('h2', {}, 'No se pudo cargar el capítulo'),
        el('p', {}, 'Revisa tu conexión a internet y recarga la página.'),
        el('button', { type: 'button', class: 'btn btn-pri', onclick: mapa }, 'Volver al mapa')),
    );
  }
}

// ---------- Fin de partida ----------
let quiebraMostrada = false;
function mostrarQuiebra() {
  if (quiebraMostrada) return;
  quiebraMostrada = true;
  const capa = el('div', { class: 'capa-fin', role: 'alertdialog', 'aria-labelledby': 'fin-titulo' },
    el('div', { class: 'tarjeta-fin' },
      el('h2', { id: 'fin-titulo' }, 'Proyecto cancelado'),
      el('p', {}, 'El fondo de contingencia llegó a cero y la alcaldía suspendió la obra. Revisa la bitácora de errores y vuelve a intentarlo.'),
      el('button', {
        type: 'button',
        class: 'btn btn-pri',
        onclick: () => { estado.reiniciar(); quiebraMostrada = false; capa.remove(); portada(); },
      }, 'Empezar de nuevo'),
    ),
  );
  document.body.append(capa);
}

if (!window.katex || !window.math) {
  document.getElementById('aviso-librerias').hidden = false;
}
pintarHud();
portada();
