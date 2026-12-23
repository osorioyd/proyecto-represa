// Navegación de la barra superior: Inicio · Mapa · Fase N. Siempre está a la vista, así que ninguna pantalla necesita
// su propio botón para volver. main.js dice en qué lugar está el jugador con `marcar`.

export const LUGAR = Object.freeze({ INICIO: 'inicio', MAPA: 'mapa', FASE: 'fase' });

function marcarActual(nodo, esActual) {
  if (esActual) nodo.setAttribute('aria-current', 'page');
  else nodo.removeAttribute('aria-current');
}

/**
 * @param {{ alInicio: () => void, alMapa: () => void }} acciones
 * @returns {{ marcar: (lugar: string, capitulo?: { numero: number, titulo: string }) => void }}
 */
export function iniciarNavegacion({ alInicio, alMapa }) {
  const botones = {
    [LUGAR.INICIO]: document.getElementById('nav-inicio'),
    [LUGAR.MAPA]: document.getElementById('nav-mapa'),
  };
  const fase = document.getElementById('nav-fase');
  let lugarActual = null;

  /** Pulsar el lugar donde ya se está solo sube al principio: no vuelve a armar la pantalla. */
  const conectar = (lugar, ir) => botones[lugar].addEventListener('click', () => {
    if (lugar === lugarActual) window.scrollTo({ top: 0, behavior: 'smooth' });
    else ir();
  });
  conectar(LUGAR.INICIO, alInicio);
  conectar(LUGAR.MAPA, alMapa);

  return {
    marcar(lugar, capitulo = null) {
      lugarActual = lugar;
      Object.entries(botones).forEach(([nombre, boton]) => marcarActual(boton, nombre === lugar));
      fase.hidden = lugar !== LUGAR.FASE;
      marcarActual(fase, lugar === LUGAR.FASE);
      fase.textContent = capitulo ? `Fase ${capitulo.numero}` : '';
      fase.title = capitulo?.titulo ?? '';
    },
  };
}
