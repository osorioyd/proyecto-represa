// Vista previa «Así lo leo»: muestra con KaTeX cómo entiende el juego lo que el jugador escribe en un campo.
// La usan las preguntas de los capítulos (pregunta.js) y los extras del mapa (extras.js).

import { el, tex } from './dom.js';
import { normalizarExpresion } from '../core/respuestas.js';

/** @param {object|undefined} math  math.js (sin él, la vista previa queda vacía) */
export function crearVistaPrevia(math) {
  const nodo = el('div', { class: 'vista-previa', 'aria-hidden': 'true' });
  return {
    nodo,
    actualizar(texto) {
      if (!math || !String(texto ?? '').trim()) {
        nodo.replaceChildren();
        return;
      }
      try {
        const latex = math.parse(normalizarExpresion(texto)).toTex({ parenthesis: 'auto', implicit: 'hide' });
        // \displaystyle: fracciones y raíces a tamaño completo, más fáciles de leer que en línea.
        nodo.replaceChildren(el('span', { class: 'vp-etiqueta' }, 'Así lo leo: '), tex(`\\displaystyle ${latex}`));
      } catch {
        nodo.replaceChildren(el('span', { class: 'vp-etiqueta' }, 'Expresión incompleta…'));
      }
    },
  };
}
