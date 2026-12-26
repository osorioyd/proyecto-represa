// La máquina de integrales (reto para crearPregunta con tipo 'reto').
// La integral viaja en una banda: el jugador elige la herramienta en el tablero y señala en la integral la parte clave
// (u, dv, el factor que tapa…). Al comprobar, la bandeja de salida muestra la integral simplificada o, si la máquina
// se atasca, la integral complicada que produjo la mala elección.

import { el, tex } from '../../ui/dom.js';
import { sonar, SONIDO } from '../../ui/sonido.js';
import { HERRAMIENTAS, revisarMaquina } from './logica.js';

const DURACION_BANDA_MS = 1400;

/** Configuración completa de una pregunta-reto que pasa una integral por la máquina. */
export function retoMaquina({ id, maquina, enunciado, pista, solucion }) {
  return {
    id,
    tipo: 'reto',
    enunciado,
    montar: (zona, { alEditar }) => montarMaquina(zona, maquina, alEditar),
    verificar: (valor) => verificarMaquina(maquina, valor),
    pista,
    solucion,
  };
}

const ESTADOS_SIN_COBRO = ['incompleta', 'desvio'];

/** Traduce la revisión de la máquina al contrato de crearPregunta: lo incompleto y los desvíos no se cobran; un atasco sí. */
function verificarMaquina(maquina, valor) {
  const revision = revisarMaquina(maquina, valor);
  if (revision.estado === 'correcta') return { ok: true, ...revision };
  if (ESTADOS_SIN_COBRO.includes(revision.estado)) return { ok: false, noCobrar: true, mensaje: revision.mensaje };
  return { ok: false, ...revision, mensaje: `La máquina se atascó: ${revision.mensaje}` };
}

const eleccionVacia = (paso) => (paso.tipo === 'cubrir' ? [] : null);
const copiaEleccion = (eleccion) => (Array.isArray(eleccion) ? [...eleccion] : eleccion);

/** Elección guardada saneada: lo que no corresponde al paso (una partida dañada) se descarta. */
function eleccionGuardada(paso, guardada) {
  if (paso.tipo === 'cubrir') return Array.isArray(guardada) ? guardada.filter((id) => Object.hasOwn(paso.revelar, id)) : [];
  return typeof guardada === 'string' && Object.hasOwn(paso.opciones, guardada) ? guardada : null;
}
const alternar = (lista, id) => (lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id]);
const activarConTeclado = (accion) => (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault(); // dentro del formulario, Enter no debe enviar la respuesta
  e.stopPropagation(); // una parte anidada (t² + 16 dentro de la raíz) no debe activar también a la que la contiene
  accion();
};

function montarMaquina(zona, maquina, alEditar) {
  let herramienta = null;
  let elecciones = maquina.pasos.map(eleccionVacia);
  let aviso = null; // aviso del paso actual (p. ej. "el numerador no se tapa")
  let foco = null; // parte o carta que tenía el foco antes de redibujar
  let bloqueada = false;

  const botonesHerramienta = HERRAMIENTAS.map((h) => el('button', {
    type: 'button', class: 'herramienta', 'data-herramienta': h.id, 'aria-pressed': 'false',
    onclick: () => { herramienta = h.id; foco = null; aviso = null; cambiar(); }, // el foco se queda en el botón
  }, el('span', { class: 'herramienta-simbolo', 'aria-hidden': 'true' }, tex(h.simbolo)), el('span', {}, h.nombre)));
  const pasosNodo = el('div', { class: 'maquina-pasos' });
  const bandeja = el('div', { class: 'maquina-bandeja', hidden: true });
  const raiz = el('div', { class: 'maquina' },
    el('div', { class: 'tablero', role: 'group', 'aria-label': 'Tablero de herramientas' },
      el('span', { class: 'control-etiqueta' }, 'Herramienta'), el('div', { class: 'tablero-botones' }, botonesHerramienta)),
    el('div', { class: 'banda' }, el('span', { class: 'maquina-luz', 'aria-hidden': 'true' }), pasosNodo),
    bandeja,
  );
  zona.append(raiz);

  const pasoListo = (i) => i < 0 || (Array.isArray(elecciones[i]) ? elecciones[i].length > 0 : elecciones[i] != null);

  function elegir(paso, i, id) {
    if (bloqueada) return;
    aviso = paso.aviso?.[id] ?? null;
    if (!aviso && paso.tipo === 'cubrir') elecciones[i] = alternar(elecciones[i], id);
    if (!aviso && paso.tipo !== 'cubrir' && elecciones[i] !== id) {
      elecciones[i] = id;
      // Las pasadas siguientes dependen de esta: se vacían para no quedar con una elección sobre otra fórmula.
      for (let k = i + 1; k < maquina.pasos.length; k += 1) elecciones[k] = eleccionVacia(maquina.pasos[k]);
    }
    foco = { paso: i, id };
    cambiar();
  }

  /** Vuelve señalables las partes marcadas con \htmlData en la fórmula del paso. */
  function activarPiezas(formula, paso, i) {
    for (const nodo of formula.querySelectorAll('[data-pieza]')) {
      const { pieza } = nodo.dataset;
      const elegida = paso.tipo === 'cubrir' ? elecciones[i].includes(pieza) : elecciones[i] === pieza;
      nodo.classList.add('pieza');
      nodo.classList.toggle('pieza-elegida', elegida);
      nodo.tabIndex = bloqueada ? -1 : 0;
      nodo.setAttribute('role', 'button');
      nodo.setAttribute('aria-pressed', String(elegida));
      nodo.setAttribute('aria-disabled', String(bloqueada));
      nodo.setAttribute('aria-label', paso.opciones[pieza] ?? pieza);
      nodo.addEventListener('click', (e) => { e.stopPropagation(); elegir(paso, i, pieza); }); // la parte interior gana
      nodo.addEventListener('keydown', activarConTeclado(() => elegir(paso, i, pieza)));
    }
  }

  function cartas(paso, i) {
    return el('div', { class: 'maquina-cartas' }, Object.entries(paso.opciones).map(([id, texto]) => el('button', {
      type: 'button', class: 'carta', 'data-opcion': id, 'aria-pressed': String(elecciones[i] === id), 'aria-label': texto, disabled: bloqueada,
      onclick: () => elegir(paso, i, id),
    }, tex(paso.formulas[id]))));
  }

  function resumen(paso, i) {
    if (paso.tipo === 'cubrir') {
      const revelados = elecciones[i].map((id) => tex(paso.revelar[id]));
      return el('div', { class: 'maquina-eleccion' }, revelados.length ? revelados : 'Aún no has tapado ningún factor.');
    }
    const elegida = paso.opciones[elecciones[i]];
    return el('p', { class: 'maquina-eleccion' }, elegida ? `Elegiste: ${elegida}` : 'Aún no has elegido.');
  }

  function nodoPaso(paso, i) {
    if (!pasoListo(i - 1)) return null; // cada pasada aparece cuando la anterior ya tiene elección
    const formula = tex(paso.tex(elecciones), { bloque: true, piezas: true });
    if (paso.tipo !== 'carta') activarPiezas(formula, paso, i);
    const esUltimoTocado = foco?.paso === i;
    return el('div', { class: 'maquina-paso', 'data-paso': i },
      el('p', { class: 'maquina-instruccion' }, paso.instruccion),
      el('div', { class: 'maquina-pieza' }, formula),
      paso.tipo === 'carta' ? cartas(paso, i) : null,
      resumen(paso, i),
      aviso && esUltimoTocado ? el('p', { class: 'maquina-aviso' }, aviso) : null,
    );
  }

  function pintar() {
    botonesHerramienta.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.herramienta === herramienta)));
    raiz.classList.toggle('maquina-bloqueada', bloqueada);
    pasosNodo.replaceChildren(...maquina.pasos.map(nodoPaso).filter(Boolean));
    if (foco) {
      const selector = `[data-paso="${foco.paso}"] [data-pieza="${foco.id}"], [data-paso="${foco.paso}"] [data-opcion="${foco.id}"]`;
      pasosNodo.querySelector(selector)?.focus({ preventScroll: true });
    }
  }

  function limpiarSalida() {
    raiz.classList.remove('maquina-lista', 'maquina-atascada');
    bandeja.hidden = true;
  }

  function cambiar() {
    sonar(SONIDO.CLIC);
    alEditar();
    limpiarSalida();
    pintar();
  }

  /** Bandeja de salida: la integral simplificada (acierto) o la complicación que dejó la mala elección (atasco). */
  function mostrarSalida({ ok, tex: formula, nota }) {
    limpiarSalida();
    raiz.classList.add(ok ? 'maquina-lista' : 'maquina-atascada');
    if (ok) {
      raiz.classList.add('banda-corriendo');
      setTimeout(() => raiz.classList.remove('banda-corriendo'), DURACION_BANDA_MS);
    }
    if (!formula) return; // una herramienta equivocada no llega a transformar la integral
    bandeja.hidden = false;
    const partes = [
      el('p', { class: 'bandeja-titulo' }, ok ? 'La integral se simplificó:' : 'La integral se complicó:'),
      tex(formula, { bloque: true }),
    ];
    if (nota) partes.push(el('p', { class: 'bandeja-nota' }, tex(nota)));
    bandeja.replaceChildren(...partes); // replaceChildren, a diferencia de el(), escribiría «null»
  }

  pintar();

  return {
    valor: () => ({ herramienta, elecciones: elecciones.map(copiaEleccion) }),
    // Lo guardado puede venir de un intento calificado o de "Pedir pista": aquí solo se muestran las elecciones.
    mostrar(guardado) {
      herramienta = typeof guardado?.herramienta === 'string' ? guardado.herramienta : null;
      const guardadas = Array.isArray(guardado?.elecciones) ? guardado.elecciones : [];
      elecciones = maquina.pasos.map((paso, i) => eleccionGuardada(paso, guardadas[i]));
      pintar();
    },
    // Se llama cuando la pregunta se cierra (también al restaurarla): un reto resuelto muestra su integral simplificada.
    bloquear() {
      bloqueada = true;
      foco = null;
      pintar();
      const revision = revisarMaquina(maquina, { herramienta, elecciones });
      if (bandeja.hidden && revision.estado === 'correcta') mostrarSalida({ ok: true, ...revision });
    },
    alCalificar: mostrarSalida,
  };
}
