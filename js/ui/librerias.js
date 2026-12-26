// Librerías de la página: se piden en index.html con `data-libreria` y aquí se comprueban y se vuelven a pedir.

import { crearLibrerias } from '../core/librerias.js';

const etiquetaDe = (id) => document.querySelector(`[data-libreria="${id}"]`);

/** Reemplaza la etiqueta por una copia para que el navegador la pida otra vez (sin usar la respuesta fallida). */
function volverAPedir(id, atributo) {
  return new Promise((resolver, rechazar) => {
    const anterior = etiquetaDe(id);
    const nueva = document.createElement(anterior.tagName);
    for (const { name, value } of anterior.attributes) nueva.setAttribute(name, value);
    const url = new URL(anterior[atributo]);
    url.searchParams.set('reintento', Date.now());
    nueva.addEventListener('load', () => resolver());
    nueva.addEventListener('error', () => rechazar(new Error(`No cargó ${id}`)));
    nueva[atributo] = url.href;
    anterior.replaceWith(nueva);
  });
}

const codigo = (id, global) => ({ id, estaLista: () => Boolean(window[global]), cargar: () => volverAPedir(id, 'src') });
/** Una hoja que no cargó puede existir igual, pero vacía o sin permiso para leer sus reglas. */
function tieneReglas(hoja) {
  try {
    return hoja.cssRules.length > 0;
  } catch {
    return false;
  }
}

const estilos = (id) => ({ id, estaLista: () => tieneReglas(etiquetaDe(id).sheet), cargar: () => volverAPedir(id, 'href') });

export const librerias = crearLibrerias([codigo('katex', 'katex'), codigo('mathjs', 'math'), estilos('katex-estilos')]);
