// Panel "Obra en vivo" del capítulo: cada misión resuelta hace aparecer una parte de la represa.
// En pantallas anchas es una columna fija con el visor 3D; en el celular es una barra compacta
// con un botón para desplegar el visor (que solo se monta si el jugador lo abre).

import { el } from './dom.js';
import { mostrarAviso } from './aviso.js';
import { ETAPAS, DESCRIPCION_PIEZA, piezasReveladas, porcentajeObra } from '../core/obra.js';
import { sonar, SONIDO } from './sonido.js';

const CONSULTA_ESCRITORIO = '(min-width: 980px)';
const formatoPorcentaje = (valor) => `${Math.round(valor)} %`;

function crearPaso(titulo, indice) {
  return el('li', { class: 'paso', 'data-estado': 'pendiente' },
    el('span', { class: 'paso-marca', 'aria-hidden': 'true' }, String(indice + 1)),
    el('span', { class: 'paso-titulo' }, titulo));
}

/**
 * @param {{ montarObra: Function }} ctx
 * @param {{ etapa: number, misiones: string[] }} capitulo
 */
export function crearPanelObra({ montarObra }, { etapa, misiones }) {
  const resueltas = new Set();
  const fraccion = () => resueltas.size / misiones.length;

  const visor = el('div', { class: 'visor-3d visor-panel' }, el('span', { class: 'visor-ayuda' }, 'Arrastra para girar'));
  const marcoVisor = el('div', { class: 'panel-visor', id: `visor-fase-${etapa}` }, visor);
  const pasos = misiones.map(crearPaso);
  const valorPorcentaje = el('strong', { class: 'panel-porcentaje' });
  const rellenoBarra = el('span', { class: 'barra-obra-relleno' });
  const hito = el('p', { class: 'panel-hito' }, `Resuelve las misiones para construir: ${ETAPAS[etapa].titulo.toLowerCase()}.`);
  const botonVisor = el('button', {
    type: 'button',
    class: 'btn btn-sec panel-boton-visor',
    'aria-controls': marcoVisor.id,
    'aria-expanded': 'false',
    onclick: () => alternarVisor(),
  }, 'Ver obra 3D');

  const nodo = el('aside', { class: 'panel-obra', 'aria-label': 'Obra en vivo' },
    el('div', { class: 'panel-cabecera' },
      el('span', { class: 'etiqueta-vista', 'data-tipo': 'actual' }, 'Obra en vivo'),
      el('span', { class: 'panel-fase' }, `Fase ${etapa} · ${ETAPAS[etapa].titulo}`),
      valorPorcentaje,
    ),
    el('span', { class: 'barra-obra', 'aria-hidden': 'true' }, rellenoBarra),
    el('ol', { class: 'pasos' }, pasos),
    marcoVisor,
    hito,
    botonVisor,
  );

  let obra = null;
  let montaje = null;
  const escritorio = window.matchMedia?.(CONSULTA_ESCRITORIO);

  function montarVisor() {
    montaje ??= montarObra(visor, { etapa, fraccion: fraccion(), modo: 'visor', acercar: true }).then((o) => {
      obra = o;
      obra?.ponerAvance(etapa, fraccion()); // por si se resolvió una misión mientras cargaba Three.js
      return o;
    });
    return montaje;
  }

  function alternarVisor(abrir = botonVisor.getAttribute('aria-expanded') !== 'true') {
    botonVisor.setAttribute('aria-expanded', String(abrir));
    botonVisor.textContent = abrir ? 'Ocultar obra 3D' : 'Ver obra 3D';
    nodo.classList.toggle('visor-abierto', abrir);
    if (abrir) montarVisor();
  }

  function pintarProgreso() {
    const primeraPendiente = misiones.findIndex((_, i) => !resueltas.has(i));
    pasos.forEach((paso, i) => {
      let estadoPaso = 'pendiente';
      if (resueltas.has(i)) estadoPaso = 'hecha';
      else if (i === primeraPendiente) estadoPaso = 'actual';
      paso.dataset.estado = estadoPaso;
    });
    const porcentaje = porcentajeObra(etapa, fraccion());
    valorPorcentaje.textContent = formatoPorcentaje(porcentaje);
    rellenoBarra.style.width = `${porcentaje}%`;
    nodo.classList.toggle('fase-terminada', resueltas.size === misiones.length);
  }

  function celebrar() {
    nodo.classList.remove('celebra');
    void nodo.offsetWidth; // reinicia la animación
    nodo.classList.add('celebra');
  }

  /**
   * Marca la misión como resuelta, construye lo que le corresponde y lo anuncia.
   * Con `silencioso` (misión ya resuelta en una visita anterior) solo actualiza, sin animar ni avisar.
   */
  function completarMision(indice, { silencioso = false } = {}) {
    if (resueltas.has(indice)) return;
    const antes = fraccion();
    resueltas.add(indice);
    const nuevas = piezasReveladas(etapa, antes, fraccion()).map((p) => DESCRIPCION_PIEZA[p]);
    const texto = nuevas.join(' · ') || 'La obra sigue avanzando';
    hito.textContent = texto;
    pintarProgreso();
    obra?.ponerAvance(etapa, fraccion(), { animar: !silencioso });
    if (silencioso) return;
    celebrar();
    sonar(SONIDO.PIEZA);
    mostrarAviso({
      titulo: `Misión ${indice + 1} completada · obra al ${formatoPorcentaje(porcentajeObra(etapa, fraccion()))}`,
      texto,
      accion: escritorio?.matches ? null : { texto: 'Ver', alHacer: () => { alternarVisor(true); nodo.scrollIntoView({ behavior: 'smooth', block: 'start' }); } },
    });
  }

  /** Si la ventana se agranda hasta el ancho de escritorio, el visor se muestra y debe montarse. */
  function alCambiarAncho(evento) {
    if (!nodo.isConnected) {
      escritorio.removeEventListener('change', alCambiarAncho);
      return;
    }
    if (evento.matches) montarVisor();
  }

  /** Llamar después de insertar `nodo` en la página. */
  function iniciar() {
    pintarProgreso();
    if (escritorio?.matches) montarVisor();
    escritorio?.addEventListener?.('change', alCambiarAncho);
  }

  return { nodo, iniciar, completarMision, fraccion };
}
