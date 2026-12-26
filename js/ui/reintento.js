// Aviso con botón «Reintentar» para lo que no cargó.

import { el } from './dom.js';

const CARGANDO = 'Cargando…';
const REINTENTAR = 'Reintentar';

/**
 * Botón que vuelve a intentar una carga y se bloquea mientras tanto.
 * @param {() => Promise<unknown>} reintentar
 */
export function botonReintentar(reintentar) {
  const boton = el('button', { type: 'button', class: 'btn btn-pri', onclick: async () => {
    boton.disabled = true;
    boton.textContent = CARGANDO;
    await reintentar();
    boton.disabled = false;
    boton.textContent = REINTENTAR;
  } }, REINTENTAR);
  return boton;
}

/** Muestra el aviso dentro de `contenedor` y espera el clic; después deja el contenedor como estaba. */
function pedirReintento(contenedor, mensaje) {
  const contenido = [...contenedor.childNodes];
  return new Promise((resolver) => {
    contenedor.classList.add('sin-3d');
    contenedor.replaceChildren(el('div', { class: 'aviso-3d' },
      el('p', {}, mensaje),
      el('button', { type: 'button', class: 'btn btn-sec', onclick: () => {
        contenedor.classList.remove('sin-3d');
        contenedor.replaceChildren(...contenido);
        resolver();
      } }, REINTENTAR)));
  });
}

/**
 * Importa un módulo; si falla, ofrece reintentar dentro de `contenedor` las veces que haga falta.
 * La promesa se cumple cuando por fin carga (si el jugador sale de la pantalla, queda pendiente y no pasa nada).
 */
export async function importarConReintento(importar, contenedor, mensaje) {
  for (let aviso = mensaje; ; aviso = `${mensaje} Si sigue igual, recarga la página.`) {
    try {
      return await importar();
    } catch (error) {
      console.warn(mensaje, error);
      await pedirReintento(contenedor, aviso);
    }
  }
}
