// Punto de entrada: portada, mapa de la obra, carga de capítulos y fin de partida.

import { crearEstado, FONDO_INICIAL } from './core/estado.js';
import { crearJugadores } from './core/jugadores.js';
import { crearRanking } from './core/ranking.js';
import { crearCompilador } from './core/respuestas.js';
import { CAPITULOS } from './capitulos/index.js';
import { ETAPAS, ETAPA_FINAL, avanceDeObra, porcentajeObra } from './core/obra.js';
import { ESTADO_CAPITULO, estadoCapitulo, leerDesbloqueoDev, sePuedeJugar, esPractica, CLAVE_DESBLOQUEO_DEV } from './core/progreso.js';
import { el, millones } from './ui/dom.js';
import { iniciarTema } from './ui/tema.js';
import { iniciarHud } from './ui/hud.js';
import { iniciarNavegacion, LUGAR } from './ui/navegacion.js';
import { icono } from './ui/iconos.js';
import { estrellasNodo } from './ui/mision.js';
import { crearPanelObra } from './ui/panelObra.js';
import { iniciarCarrera, seccionCarrera, bloqueCertificado } from './ui/carrera.js';
import { anunciarRacha, leerRacha } from './ui/racha.js';
import { crearTablero } from './ui/extras.js';
import { crearSeccionRanking } from './ui/ranking.js';
import { crearSelectorJugador, SIN_NOMBRE } from './ui/jugadores.js';
import { librerias } from './ui/librerias.js';
import { botonReintentar, importarConReintento } from './ui/reintento.js';
import { estrellasTotales } from './core/recompensas.js';

// ---------- Escenas 3D (se cargan aparte: si Three.js falla, el juego sigue sin 3D) ----------
let escenas = [];
let alDejarLaPantalla = []; // relojes y suscripciones de la pantalla actual
let pantallaActual = 0; // cambia con cada pantalla: así una carga lenta sabe si el jugador ya se fue
let repintarPantalla = () => {}; // vuelve a mostrar la pantalla actual (cuando se recuperan las librerías)

function limpiarPantalla() {
  pantallaActual += 1;
  alDejarLaPantalla.forEach((tarea) => tarea());
  alDejarLaPantalla = [];
  escenas.forEach(({ obra }) => obra?.destruir());
  escenas = [];
  document.querySelectorAll('.fondo-3d').forEach((n) => n.remove());
}

/** Monta la obra en 3D dentro de `contenedor`. Devuelve el controlador o null si no hay WebGL. */
async function montarObra(contenedor, opciones) {
  const importar = () => import('./ui/obra3d.js');
  const esFondo = opciones?.modo === 'fondo'; // el fondo de la portada es un adorno: si falla, no se avisa
  try {
    const { crearObra3D } = esFondo ? await importar() : await importarConReintento(importar, contenedor, 'No cargó la vista 3D. El juego funciona igual.');
    if (!contenedor.isConnected) return null; // el jugador ya cambió de pantalla
    const obra = crearObra3D(contenedor, opciones);
    escenas.push({ obra, nodo: contenedor });
    if (!esFondo) {
      contenedor.append(el('button', { type: 'button', class: 'btn btn-sec visor-camara', onclick: () => obra.restablecerCamara() }, 'Restablecer cámara'));
    }
    return obra;
  } catch (error) {
    console.warn('Vista 3D no disponible:', error);
    contenedor.classList.add('sin-3d');
    if (!esFondo) {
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

const almacen = almacenSeguro();
const ranking = crearRanking(almacen); // común a todos los jugadores del navegador
const jugadores = crearJugadores(almacen);
// Un solo estado para toda la página: al cambiar de jugador carga la partida de ese jugador (sin recargar).
// Sin jugador elegido, la partida vive en memoria y la portada pide elegir o crear uno antes de jugar.
const estado = crearEstado(almacen, { clave: jugadores.activo?.clave ?? null, ranking });
const app = document.getElementById('app');

const ctxBase = {
  estado,
  // math.js se lee al usarlo: puede llegar después, con «Reintentar».
  get math() { return window.math; },
  compilar: (expr) => crearCompilador(window.math)(expr),
  montarObra,
};

const navegacion = iniciarNavegacion({ alInicio: () => portada(), alMapa: () => mapa() });

const estadoDeCapitulo = (indice) => estadoCapitulo(CAPITULOS, indice, estado.capitulos, { desbloqueoTotal: leerDesbloqueoDev(almacen) });

// ---------- Jugadores ----------
const nombreDelJugador = () => estado.perfil.nombre || SIN_NOMBRE;

/** Nombre y avance de cada jugador (el estado los conoce aunque el almacenamiento esté bloqueado). */
const resumenDeJugadores = () => jugadores.lista.map((jugador) => ({
  id: jugador.id,
  activo: jugador.id === jugadores.activo?.id,
  ...estado.resumenDePartida(jugador.clave),
}));

function jugarComo(jugador, nombreNuevo = null) {
  estado.cambiarPartida(jugador.clave);
  if (nombreNuevo) estado.ponerNombre(nombreNuevo);
  mapa();
}

function borrarJugador(id) {
  const eraElQueJugaba = jugadores.activo?.id === id;
  jugadores.borrar(id);
  if (eraElQueJugaba) estado.cambiarPartida(null);
  portada({ elegirJugador: true });
}

function mostrarSelectorJugador(zona) {
  const selector = crearSelectorJugador(resumenDeJugadores(), {
    totalFases: CAPITULOS.length,
    elegir: (id) => jugarComo(jugadores.elegir(id)),
    crear: (nombre) => jugarComo(jugadores.nuevo(), nombre),
    borrar: borrarJugador,
    cancelar: jugadores.activo ? () => { zona.hidden = true; } : null,
  });
  zona.hidden = false;
  zona.replaceChildren(selector.nodo);
  selector.enfocar();
}

// ---------- Portada ----------
function portada({ elegirJugador = false } = {}) {
  repintarPantalla = () => {}; // la portada no tiene fórmulas, y repintarla borraría el nombre a medio escribir
  anunciarRacha(null);
  limpiarPantalla();
  navegacion.marcar(LUGAR.INICIO);
  const hayJugador = Boolean(jugadores.activo);
  const enCurso = hayJugador && (estado.reputacion > 0 || Object.keys(estado.capitulos).length > 0);
  const zonaReinicio = el('div', { class: 'confirmacion', hidden: true });
  const zonaJugadores = el('div', { class: 'zona-jugadores', hidden: true });
  const elegir = () => mostrarSelectorJugador(zonaJugadores);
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
        el('div', {}, el('dt', {}, 'Victoria'), el('dd', {}, 'Completa las 6 fases de la obra con fondo mayor que cero e inaugura la represa. Cada misión resuelta levanta una parte de la obra.')),
      ),
      hayJugador ? el('p', { class: 'jugador-actual' }, 'Jugando como ', el('strong', {}, nombreDelJugador())) : null,
      el('div', { class: 'acciones' },
        el('button', { type: 'button', class: 'btn btn-pri btn-grande', onclick: hayJugador ? mapa : elegir }, enCurso ? 'Continuar la obra' : 'Empezar la obra'),
        hayJugador ? el('button', { type: 'button', class: 'btn btn-sec', onclick: elegir }, 'Cambiar de jugador') : null,
        enCurso ? el('button', { type: 'button', class: 'btn btn-sec', onclick: () => pedirReinicio(zonaReinicio) }, 'Reiniciar partida') : null,
      ),
      zonaReinicio,
      zonaJugadores,
    ),
  );
  window.scrollTo({ top: 0 });
  if (elegirJugador) elegir();
}

function pedirReinicio(zona) {
  zona.hidden = false;
  zona.replaceChildren(
    el('p', {}, `Se borrarán el fondo, la reputación, las estrellas y el tablero del pueblo de la partida de ${nombreDelJugador()}. Sus insignias y las mejores obras se conservan.`),
    el('div', { class: 'acciones' },
      el('button', { type: 'button', class: 'btn btn-peligro', onclick: () => { estado.reiniciar(); portada(); } }, 'Sí, reiniciar'),
      el('button', { type: 'button', class: 'btn btn-sec', onclick: () => { zona.hidden = true; } }, 'Cancelar'),
    ),
  );
}

// ---------- Mapa de la obra ----------
function cabeceraMapa(completados, avance) {
  const porcentaje = Math.round(porcentajeObra(avance.etapa, avance.fraccion));
  return el('header', { class: 'mapa-cab' },
    el('div', {},
      el('h1', {}, 'Mapa de la obra'),
      el('p', {}, `${completados} de ${CAPITULOS.length} fases completadas`),
    ),
    el('div', {
      class: 'progreso-obra',
      role: 'progressbar',
      'aria-label': 'Avance de la obra',
      'aria-valuemin': 0,
      'aria-valuemax': 100,
      'aria-valuenow': porcentaje,
    },
    el('span', { class: 'progreso-etiqueta' }, 'Obra'),
    el('span', { class: 'barra-obra' }, el('span', { class: 'barra-obra-relleno', style: `width: ${porcentaje}%` })),
    el('strong', {}, `${porcentaje} %`)),
  );
}

function avisoModoDesarrollo() {
  return el('p', { class: 'aviso-dev' },
    icono('herramienta'),
    `Modo desarrollador: todos los capítulos están desbloqueados (localStorage "${CLAVE_DESBLOQUEO_DEV}").`);
}

const AVANCE_REAL = 'avance'; // vista del visor: la obra tal como va, con la fase a medias; las demás son números de fase

/**
 * Visor 3D del avance real, con botones para ver cada fase completa.
 * @param {{ etapa: number, fraccion: number }} avance
 */
function crearVisorAvance(avance) {
  const visor = el('div', { class: 'visor-3d' }, el('span', { class: 'visor-ayuda' }, 'Arrastra para girar · zoom: rueda o dos dedos'));
  const titulo = el('h2', {});
  const texto = el('p', {});
  const etiqueta = el('span', { class: 'etiqueta-vista' });
  const botonVolver = el('button', { type: 'button', class: 'btn btn-texto', hidden: true, onclick: () => ver(AVANCE_REAL) }, 'Volver a mi avance');
  const faseAMedias = avance.fraccion < 1;
  let obra = null;
  let vista = AVANCE_REAL;
  const chips = ETAPAS.map((e) => el('button', {
    type: 'button',
    class: 'chip-etapa',
    'aria-pressed': 'false',
    onclick: () => ver(e.n, { construir: true }),
  }, e.n === 0 ? 'Inicio' : `Fase ${e.n}`));

  function describir(n) {
    if (n === AVANCE_REAL) return { tipo: 'actual', texto: faseAMedias ? `Tu avance actual: fase ${avance.etapa} en obra` : 'Tu avance actual' };
    if (n > avance.etapa || (n === avance.etapa && faseAMedias)) return { tipo: 'previa', texto: 'Vista previa: aún no construido' };
    return { tipo: 'hecha', texto: 'Fase ya construida' };
  }

  /** Pone en el 3D la vista elegida; con `construir`, las piezas de esa fase salen del suelo. */
  function dibujarVista({ construir = false } = {}) {
    const { etapa, fraccion } = vista === AVANCE_REAL ? avance : { etapa: vista, fraccion: 1 };
    if (construir && etapa > 0) obra?.ponerEtapa(etapa - 1);
    obra?.ponerAvance(etapa, fraccion, { animar: construir });
  }

  function ver(n, opciones) {
    vista = n === avance.etapa && !faseAMedias ? AVANCE_REAL : n; // la última fase completa es el avance mismo
    const { tipo, texto: rotulo } = describir(vista);
    const etapa = vista === AVANCE_REAL ? avance.etapa : vista;
    titulo.textContent = ETAPAS[etapa].titulo;
    texto.textContent = ETAPAS[etapa].construye;
    etiqueta.textContent = rotulo;
    etiqueta.dataset.tipo = tipo;
    const marcada = vista === AVANCE_REAL && faseAMedias ? null : etapa; // a medias, ningún botón muestra lo que se ve
    chips.forEach((c, i) => c.setAttribute('aria-pressed', String(i === marcada)));
    botonVolver.hidden = vista === AVANCE_REAL;
    dibujarVista(opciones);
  }

  const nodo = el('section', { class: 'avance', 'aria-label': 'Avance de la obra en 3D' },
    visor,
    el('div', { class: 'avance-leyenda' },
      etiqueta,
      titulo,
      texto,
      el('div', { class: 'chips-etapa', role: 'group', 'aria-label': 'Ver la obra en cada fase' }, chips),
      botonVolver,
    ),
  );

  function mostrarFase(n) {
    ver(n, { construir: true });
    visor.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function iniciar() {
    ver(AVANCE_REAL);
    montarObra(visor, { ...avance, modo: 'visor' }).then((o) => {
      obra = o;
      dibujarVista(); // por si eligió otra fase mientras cargaba
    });
  }

  return { nodo, iniciar, mostrarFase };
}

function estadoVisualFase(capitulo, estadoFase) {
  const anterior = CAPITULOS[capitulo.numero - 2];
  switch (estadoFase) {
    case ESTADO_CAPITULO.HECHO:
      return estrellasNodo(estado.capitulos[capitulo.id].estrellas);
    case ESTADO_CAPITULO.DISPONIBLE:
      return el('span', { class: 'insignia insignia-siguiente' }, 'Siguiente fase');
    case ESTADO_CAPITULO.BLOQUEADO:
      return el('span', { class: 'insignia insignia-bloqueada' }, icono('candado'), `Termina «${anterior.titulo}»`);
    default:
      return el('span', { class: 'pendiente' }, 'En construcción');
  }
}

function tarjetaFase(capitulo, estadoFase, visorAvance) {
  const jugable = sePuedeJugar(estadoFase);
  const textoJugar = esPractica(estadoFase) ? 'Practicar' : 'Jugar';
  return el('li', { class: `fase fase-${estadoFase}` },
    el('span', { class: 'fase-num' },
      estadoFase === ESTADO_CAPITULO.BLOQUEADO ? icono('candado', { clase: 'icono-grande' }) : String(capitulo.numero).padStart(2, '0')),
    el('div', { class: 'fase-cuerpo' },
      el('h2', {}, capitulo.titulo),
      el('p', { class: 'fase-meta' }, capitulo.fase),
      el('ul', { class: 'etiquetas' }, capitulo.temas.map((t) => el('li', {}, t))),
    ),
    el('div', { class: 'fase-estado' },
      estadoVisualFase(capitulo, estadoFase),
      el('div', { class: 'acciones' },
        el('button', { type: 'button', class: 'btn btn-sec', onclick: () => visorAvance.mostrarFase(capitulo.numero) }, 'Ver en 3D'),
        jugable ? el('button', { type: 'button', class: 'btn btn-pri', onclick: () => abrirCapitulo(capitulo) }, textoJugar) : null,
      ),
    ),
  );
}

/** Tarjeta de la represa inaugurada; `actualizar` refresca las cifras si llegan bonos con el mapa abierto. */
function crearTarjetaVictoria() {
  const resumen = el('p', {});
  const actualizar = () => {
    resumen.textContent = `San Rafael del Río tiene energía. Reputación final: ${estado.reputacion.toLocaleString('es-CO')}. Fondo restante: ${millones(estado.fondo)}.`;
  };
  actualizar();
  return { nodo: el('div', { class: 'victoria' }, el('h2', {}, '¡Represa inaugurada!'), resumen, bloqueCertificado(estado)), actualizar };
}

/** Vitrina «Tu carrera»; `actualizar` la rehace para que el rango y su barra sigan a los bonos del tablero. */
function crearVitrinaCarrera() {
  let nodo = seccionCarrera(estado);
  return {
    get nodo() { return nodo; },
    actualizar() {
      const nueva = seccionCarrera(estado);
      nodo.replaceWith(nueva);
      nodo = nueva;
    },
  };
}

const obraInaugurada = () => CAPITULOS.every((c) => estado.capitulos[c.id]) && !estado.enQuiebra;

/** Una obra inaugurada entra al ranking local; si ya estaba, su fila se actualiza (bonos, nombre). */
function registrarEnRanking() {
  if (obraInaugurada()) estado.actualizarRanking(estrellasTotales(estado));
}

function mapa() {
  if (!jugadores.activo) {
    portada({ elegirJugador: true }); // se juega siempre como alguien: así la partida queda guardada con su nombre
    return;
  }
  repintarPantalla = mapa;
  limpiarPantalla();
  navegacion.marcar(LUGAR.MAPA);
  anunciarRacha(null); // la racha es de cada capítulo: en el mapa no se muestra
  registrarEnRanking();
  const completados = CAPITULOS.filter((c) => estado.capitulos[c.id]).length;
  const avance = avanceDeObra(estado.capitulos, estado.avanceDeFase);
  const visorAvance = crearVisorAvance(avance);
  const victoria = obraInaugurada() ? crearTarjetaVictoria() : null;
  const seccionRanking = crearSeccionRanking();
  const carrera = crearVitrinaCarrera();
  // Sin las librerías no se puede leer ninguna respuesta: el tablero espera, para que no corra el reloj de un imprevisto.
  const tablero = librerias.completas ? crearTablero(estado, ctxBase, { alTerminar: registrarEnRanking }) : null;
  const repintar = () => {
    seccionRanking.pintar(estado.ranking, estado.partida);
    victoria?.actualizar();
    carrera.actualizar();
  };
  seccionRanking.pintar(estado.ranking, estado.partida);
  alDejarLaPantalla.push(estado.suscribir(repintar), () => tablero?.detener());

  app.replaceChildren(
    el('section', { class: 'mapa' },
      cabeceraMapa(completados, avance),
      leerDesbloqueoDev(almacen) ? avisoModoDesarrollo() : null,
      visorAvance.nodo,
      victoria?.nodo,
      seccionRanking.nodo,
      carrera.nodo,
      tablero?.nodo,
      el('ol', { class: 'fases' }, CAPITULOS.map((c, i) => tarjetaFase(c, estadoDeCapitulo(i), visorAvance))),
    ),
  );
  visorAvance.iniciar();
  window.scrollTo({ top: 0 });
}

// ---------- Capítulos ----------
function avisoPractica() {
  return el('p', { class: 'aviso-practica', role: 'note' },
    el('strong', {}, 'Modo práctica. '),
    'Esta fase ya está construida: lo que hagas aquí no cobra del fondo, no suma reputación ni cambia tus estrellas.');
}

/** Pantalla para cuando el capítulo no se puede mostrar: se reintenta aquí mismo o se vuelve al mapa. */
function capituloNoDisponible(texto, reintentar) {
  app.replaceChildren(
    el('div', { class: 'aviso-error' },
      el('h2', {}, 'No se pudo cargar el capítulo'),
      el('p', {}, texto),
      el('div', { class: 'acciones' },
        botonReintentar(reintentar),
        el('button', { type: 'button', class: 'btn btn-sec', onclick: mapa }, 'Volver al mapa'))),
  );
}

async function abrirCapitulo(capitulo) {
  const estadoFase = estadoDeCapitulo(CAPITULOS.indexOf(capitulo));
  if (!sePuedeJugar(estadoFase)) {
    mapa();
    return;
  }
  repintarPantalla = () => abrirCapitulo(capitulo);
  const practica = esPractica(estadoFase);
  // En práctica el capítulo juega con un estado aparte, en memoria: la partida real no cambia.
  const estadoDelCapitulo = practica ? crearEstado(null) : estado;
  limpiarPantalla();
  navegacion.marcar(LUGAR.FASE, capitulo);
  const estaPantalla = pantallaActual;
  const yaSeFue = () => estaPantalla !== pantallaActual; // usó la barra mientras el capítulo cargaba
  if (!librerias.completas) {
    // Sin fórmulas hay retos que no se pueden resolver: mejor no abrir el capítulo que cobrar errores.
    capituloNoDisponible('Faltan las librerías de fórmulas y sin ellas los ejercicios no funcionan. Revisa tu conexión.', recuperarLibrerias);
    return;
  }
  app.replaceChildren(el('p', { class: 'cargando' }, 'Cargando capítulo…'));
  try {
    const { default: modulo } = await capitulo.cargar();
    if (yaSeFue()) return;
    const panel = crearPanelObra(ctxBase, { etapa: capitulo.numero, misiones: modulo.misiones });
    const columna = el('div', { class: 'columna-capitulo' });
    app.replaceChildren(
      ...(practica ? [avisoPractica()] : []), // replaceChildren, a diferencia de el(), escribiría «null»
      el('div', { class: 'vista-capitulo' }, columna, panel.nodo),
    );
    const completarMision = (indice, opciones) => {
      panel.completarMision(indice, opciones);
      if (!practica) estado.anotarAvance(capitulo.id, panel.fraccion());
    };
    modulo.montar(columna, { ...ctxBase, estado: estadoDelCapitulo, practica, alSalir: mapa, completarMision });
    anunciarRacha(leerRacha(estadoDelCapitulo.capituloEnCurso(capitulo.id)));
    panel.iniciar();
    window.scrollTo({ top: 0 });
  } catch (error) {
    console.error(error);
    if (yaSeFue()) return;
    capituloNoDisponible('Revisa tu conexión. Si sigue igual, recarga la página: tu avance está guardado.', () => abrirCapitulo(capitulo));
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

// ---------- Librerías de fórmulas ----------
const avisoLibrerias = document.getElementById('aviso-librerias');
const textoAvisoLibrerias = el('p', {});
avisoLibrerias.append(textoAvisoLibrerias, botonReintentar(recuperarLibrerias));

function mostrarAvisoLibrerias(texto) {
  textoAvisoLibrerias.textContent = texto;
  avisoLibrerias.hidden = false;
}

/** Pide otra vez lo que falta; si llega todo, quita el aviso y vuelve a pintar la pantalla con sus fórmulas. */
async function recuperarLibrerias() {
  if (await librerias.reintentar()) {
    avisoLibrerias.hidden = true;
    repintarPantalla();
  } else {
    mostrarAvisoLibrerias('Las librerías de fórmulas siguen sin cargar. Revisa tu conexión y prueba otra vez en un momento.');
  }
}

// ---------- Arranque ----------
if (!librerias.completas) mostrarAvisoLibrerias('No cargaron las librerías de fórmulas: el mapa funciona, pero los ejercicios y el tablero del pueblo no.');
iniciarTema();
iniciarHud(estado, { alQuebrar: mostrarQuiebra });
iniciarCarrera(estado);
portada();
