// Misión 1 del capítulo 1: el jugador pilotea el dron. En cada franja elige con un clic (o un toque)
// dónde mide la altura; el dron vuela hasta ahí y aparece el rectángulo. La suma de los rectángulos
// es la estimación del área: la suma de Riemann construida a mano, franja por franja.

import { crearGrafica, svg } from '../../ui/grafica.js';
import { indiceDeFranja, puntosMuestra, paso } from '../../core/riemann.js';
import { sonar, SONIDO } from '../../ui/sonido.js';

const DOMINIO = [0, 4.25];
const RANGO = [0, 7];
const ALTURA_DRON = 0.85; // hm por encima del punto medido, donde se dibuja el dron

/** Dron visto de lado: cuerpo, brazos con hélices y el haz de medición. */
function crearMarcadorDron() {
  const grupo = svg('g', { class: 'dron-vuelo', 'aria-hidden': 'true' });
  grupo.append(
    svg('line', { x1: 0, y1: 6, x2: 0, y2: 28, class: 'dron-haz' }),
    svg('rect', { x: -11, y: -4, width: 22, height: 9, rx: 3, class: 'dron-cuerpo' }),
    svg('line', { x1: -20, y1: -7, x2: -6, y2: -7, class: 'dron-helice' }),
    svg('line', { x1: 6, y1: -7, x2: 20, y2: -7, class: 'dron-helice' }),
    svg('line', { x1: -13, y1: -7, x2: -9, y2: -2, class: 'dron-brazo' }),
    svg('line', { x1: 13, y1: -7, x2: 9, y2: -2, class: 'dron-brazo' }),
  );
  return grupo;
}

/**
 * @param {{ f:(x:number)=>number, a:number, b:number }} terreno
 * @param {() => void} alMedir  se llama cada vez que cambian las mediciones
 */
export function crearVuelo(terreno, alMedir) {
  const { f, a, b } = terreno;
  const grafica = crearGrafica({
    dominio: DOMINIO, rango: RANGO, etiquetaX: 'x (hm)', etiquetaY: 'y (hm)',
    descripcion: 'Perfil de la ladera: haz clic en cada franja para que el dron mida su altura',
  });
  grafica.curva(f, { desde: a, hasta: b });
  const capaFranjas = svg('g', { class: 'franjas-vuelo' });
  const dron = crearMarcadorDron();
  grafica.capa.append(capaFranjas, dron);
  grafica.nodo.classList.add('grafica-vuelo');

  let puntos = [];
  let bloqueado = false;

  const franja = (i) => {
    const dx = paso(a, b, puntos.length);
    return { x0: a + i * dx, x1: a + (i + 1) * dx };
  };

  function rectangulo(x0, x1, alto, clase) {
    const arriba = grafica.aSvg(x0, alto);
    const abajo = grafica.aSvg(x1, 0);
    return svg('rect', { x: arriba.x, y: arriba.y, width: abajo.x - arriba.x, height: abajo.y - arriba.y, class: clase });
  }

  function dibujar() {
    capaFranjas.replaceChildren(...puntos.flatMap((xm, i) => {
      const { x0, x1 } = franja(i);
      if (xm == null) return [rectangulo(x0, x1, RANGO[1], 'franja-pendiente')];
      const muestra = grafica.aSvg(xm, f(xm));
      return [
        rectangulo(x0, x1, f(xm), 'g-rect franja-medida'),
        svg('circle', { cx: muestra.x, cy: muestra.y, r: 4, class: 'g-muestra' }),
      ];
    }));
  }

  function volarA(x) {
    const destino = grafica.aSvg(x, f(x) + ALTURA_DRON);
    dron.style.transform = `translate(${destino.x}px, ${destino.y}px)`;
    dron.classList.add('dron-visible');
  }

  function medirEn(x) {
    const i = indiceDeFranja(a, b, puntos.length, x);
    if (i == null) return;
    const { x0, x1 } = franja(i);
    puntos[i] = Math.min(x1, Math.max(x0, x));
    volarA(puntos[i]);
    sonar(SONIDO.MEDIDA);
    dibujar();
    alMedir();
  }

  grafica.nodo.addEventListener('click', (evento) => {
    if (!bloqueado && puntos.length > 0) medirEn(grafica.xDeEvento(evento));
  });

  return {
    nodo: grafica.nodo,

    /** Puntos medidos (null en las franjas que faltan). */
    get puntos() { return [...puntos]; },

    /** Cambia el número de pasadas: las franjas quedan sin medir. */
    cambiarFranjas(n) {
      puntos = Array.from({ length: n }, () => null);
      dron.classList.remove('dron-visible');
      dibujar();
      alMedir();
    },

    /** Mide todas las franjas en el mismo lugar (extremo izquierdo, punto medio o extremo derecho). */
    medirTodoCon(metodo) {
      puntos = puntosMuestra(a, b, puntos.length, metodo);
      volarA(puntos.at(-1));
      sonar(SONIDO.MEDIDA);
      dibujar();
      alMedir();
    },

    /** Muestra mediciones guardadas (al retomar el capítulo). */
    poner(guardados) {
      puntos = [...guardados];
      const ultimo = puntos.findLast((x) => x != null);
      if (ultimo != null) volarA(ultimo);
      dibujar();
      alMedir();
    },

    bloquear() {
      bloqueado = true;
      grafica.nodo.classList.add('grafica-bloqueada');
    },
  };
}
