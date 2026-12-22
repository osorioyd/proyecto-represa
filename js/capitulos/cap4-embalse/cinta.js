// La cinta métrica (reto para crearPregunta con tipo 'reto'): misión 3 del capítulo 4.
// El jugador toca el perfil del camino para poner (o quitar) puntos; la cinta se tiende en tramos rectos entre los
// extremos y esos puntos, y su largo se ve en vivo. Con más puntos la medida mejora, pero cada punto cuesta tiempo de
// cuadrilla en cada entrega. La interventoría acepta la medida si queda a menos del 0,5 % del largo real; entonces
// se revela la integral exacta como límite de las poligonales.

import { el, numero, millones } from '../../ui/dom.js';
import { crearGrafica, svg } from '../../ui/grafica.js';
import { sonar, SONIDO } from '../../ui/sonido.js';
import { CAMINO, CINTA, longitudPoligonal, puntosDeCinta, revisarCinta } from './logica.js';
import { crearBandeja, sacudir } from '../../ui/arrastre.js';

const MINUTOS_POR_PUNTO = 20;
const RADIO_TOQUE = 1.5 * CINTA.paso; // un toque así de cerca de un punto lo quita
const cientos = (v) => numero(v, 3);
const pesos = (puntos) => millones(puntos * CINTA.costoPunto);

/** @param {(puntos:number) => void} cfg.alEntregar  cobra el tiempo de cuadrilla de cada entrega */
export function retoCinta({ id, enunciado, pista, solucion, alEntregar }) {
  return {
    id,
    tipo: 'reto',
    enunciado,
    montar: (zona, { alEditar }) => montarCinta(zona, { id, alEditar, alEntregar }),
    verificar: verificarCinta,
    pista,
    solucion,
  };
}

function verificarCinta(valor) {
  const revision = revisarCinta(valor);
  if (revision.estado === 'correcta') return { ok: true, ...revision };
  if (revision.estado === 'incompleta') return { ok: false, noCobrar: true, mensaje: revision.mensaje };
  return {
    ok: false,
    ...revision,
    mensaje: `Tu medida de ${cientos(revision.medida)} quedó más de 0,5 % por debajo del largo real: la cinta por tramos rectos siempre mide menos que la curva.`,
  };
}

function montarCinta(zona, { id, alEditar, alEntregar }) {
  let puntos = [];
  let bloqueada = false;

  const grafica = crearGrafica({
    dominio: [0, 3.3], rango: [0, 4], etiquetaX: 'x (cientos de m)', etiquetaY: 'y',
    descripcion: 'Perfil del camino: toca el camino para poner o quitar puntos de la cinta',
  });
  grafica.curva(CAMINO.f, { desde: CINTA.desde, hasta: CINTA.hasta });
  grafica.nodo.classList.add('grafica-cinta');
  const capa = svg('g', { class: 'cinta' });
  grafica.capa.append(capa);

  const lecturas = { puntos: el('dd'), medida: el('dd'), tiempo: el('dd') };
  const idCampo = `${id}-x`;
  // Campo de texto (no numérico) para aceptar la coma decimal del español: un type="number" convierte 1,5 en 15.
  const campo = el('input', {
    type: 'text', id: idCampo, class: 'campo campo-corto', inputmode: 'decimal', autocomplete: 'off',
    placeholder: 'p. ej. 1,5', 'aria-label': 'Posición x del punto, en cientos de metros',
    // Enter pone el punto: no debe enviar el formulario, porque eso entregaría la medida (y la cobraría).
    onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); ponerDesdeCampo(); } },
  });
  const fichas = el('div', { class: 'cinta-fichas', 'aria-live': 'polite' });
  const aviso = el('p', { class: 'nivel-aviso', role: 'status' });
  const bandeja = crearBandeja('La medida quedó dentro del margen: la cinta se acerca a la integral exacta');
  const escenario = el('div', { class: 'lienzo' }, grafica.nodo);

  zona.append(el('div', { class: 'reto-cinta' },
    escenario,
    el('dl', { class: 'compuerta-lecturas cinta-lecturas' },
      el('dt', {}, 'Puntos de la cinta'), lecturas.puntos,
      el('dt', {}, 'Medida (cientos de m)'), lecturas.medida,
      el('dt', {}, 'Tiempo de cuadrilla al entregar'), lecturas.tiempo,
    ),
    el('div', { class: 'cinta-teclado' },
      el('label', { for: idCampo }, 'Poner un punto en ', el('em', {}, 'x'), ' ='),
      campo,
      el('button', { type: 'button', class: 'btn btn-sec', onclick: () => ponerDesdeCampo() }, 'Poner punto'),
    ),
    fichas,
    aviso,
    bandeja.nodo,
  ));

  grafica.nodo.addEventListener('click', (evento) => {
    if (!bloqueada) alternarPunto(grafica.xDeEvento(evento));
  });

  /** Un toque cerca de un punto lo quita; en otro lugar del camino pone uno nuevo (redondeado a la rejilla). */
  function alternarPunto(xTocado) {
    const cercano = puntos.find((x) => Math.abs(x - xTocado) <= RADIO_TOQUE);
    if (cercano != null) {
      cambiar(puntos.filter((x) => x !== cercano));
      return;
    }
    poner(xTocado);
  }

  /** Por qué no se puede poner un punto en x (ya en la rejilla), o null si se puede. */
  function motivoParaNoPoner(x) {
    if (!Number.isFinite(x)) return 'Escribe un número para x, por ejemplo 1,5.';
    if (x <= CINTA.desde || x >= CINTA.hasta) {
      return `El punto va dentro del camino: x entre ${numero(CINTA.paso, 2)} y ${numero(CINTA.hasta - CINTA.paso, 2)}.`;
    }
    if (puntos.some((p) => Math.abs(p - x) < 1e-9)) return `Ya hay un punto en x = ${numero(x, 2)}.`;
    if (puntos.length >= CINTA.maxPuntos) return `La cuadrilla solo alcanza a medir ${CINTA.maxPuntos} puntos: quita uno antes de poner otro.`;
    return null;
  }

  /** Pone un punto en x redondeada a la rejilla (de 0,05 en 0,05). Devuelve si lo puso. */
  function poner(x) {
    const enRejilla = Math.round((Math.round(x / CINTA.paso) * CINTA.paso) * 100) / 100;
    const motivo = motivoParaNoPoner(enRejilla);
    if (motivo) {
      aviso.textContent = motivo;
      return false;
    }
    cambiar(puntosDeCinta([...puntos, enRejilla]));
    return true;
  }

  function ponerDesdeCampo() {
    const texto = campo.value.trim();
    if (bloqueada || texto === '') return;
    if (poner(Number(texto.replace(',', '.')))) campo.value = ''; // si no se pudo, queda escrito para corregirlo
  }

  /** Quita el punto de una ficha y deja el foco en la ficha siguiente (o en el campo), para seguir con el teclado. */
  function quitarDesdeFicha(indice) {
    if (bloqueada) return;
    cambiar(puntos.filter((_, k) => k !== indice));
    (fichas.children[Math.min(indice, fichas.children.length - 1)] ?? campo).focus();
  }

  function cambiar(nuevos) {
    puntos = nuevos;
    aviso.textContent = '';
    bandeja.ocultar();
    sonar(SONIDO.MEDIDA);
    pintar();
    alEditar();
  }

  /** Tramos rectos de la cinta, sus puntos y las lecturas. */
  function pintar() {
    const nodos = [CINTA.desde, ...puntos, CINTA.hasta].map((x) => grafica.aSvg(x, CAMINO.f(x)));
    capa.replaceChildren(
      svg('path', { d: `M${nodos.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('L')}`, class: 'cinta-tramos' }),
      ...nodos.map((p, i) => svg('circle', {
        cx: p.x, cy: p.y, r: i === 0 || i === nodos.length - 1 ? 5 : 6, class: i === 0 || i === nodos.length - 1 ? 'cinta-extremo' : 'cinta-punto',
      })),
    );
    lecturas.puntos.textContent = `${puntos.length} de ${CINTA.maxPuntos}`;
    lecturas.medida.textContent = cientos(longitudPoligonal(puntos));
    lecturas.tiempo.textContent = `${puntos.length * MINUTOS_POR_PUNTO} min · ${pesos(puntos.length)}`;
    fichas.replaceChildren(...puntos.map((x, indice) => el('button', {
      type: 'button', class: 'ficha cinta-ficha', 'aria-label': `Quitar el punto en x = ${numero(x, 2)}`,
      onclick: () => quitarDesdeFicha(indice),
    }, `x = ${numero(x, 2)} ✕`)));
  }

  pintar();
  return {
    valor: () => ({ puntos: [...puntos] }),
    /** Retoma los puntos guardados (también los de una pista pedida sin comprobar): sin bandeja ni cobro. */
    mostrar(guardado) {
      puntos = puntosDeCinta(guardado?.puntos);
      pintar();
    },
    bloquear() {
      bloqueada = true;
      grafica.nodo.classList.add('grafica-bloqueada');
      const revision = revisarCinta({ puntos });
      if (!bandeja.visible && revision.estado === 'correcta') bandeja.mostrar(revision);
    },
    alCalificar(resultado) {
      alEntregar(puntos.length);
      if (resultado.ok) bandeja.mostrar(resultado);
      else sacudir(escenario);
    },
  };
}
