// Tema claro u oscuro. Si el jugador no ha elegido, se sigue la preferencia del sistema.
// El tema se marca en <html data-theme="…"> y se avisa con un evento para que la escena 3D se ajuste.
// index.html aplica la misma regla en línea antes de pintar, para evitar un destello de color.

export const CLAVE_TEMA = 'represa.tema';
export const EVENTO_TEMA = 'represa:tema';
export const TEMA = Object.freeze({ CLARO: 'light', OSCURO: 'dark' });

const esTemaValido = (valor) => valor === TEMA.CLARO || valor === TEMA.OSCURO;
const consultaSistema = () => window.matchMedia?.('(prefers-color-scheme: dark)');

function leerEleccion() {
  try {
    const valor = window.localStorage.getItem(CLAVE_TEMA);
    return esTemaValido(valor) ? valor : null;
  } catch {
    return null; // almacenamiento bloqueado: se usa el tema del sistema
  }
}

function guardarEleccion(tema) {
  try {
    window.localStorage.setItem(CLAVE_TEMA, tema);
  } catch {
    // Sin almacenamiento la elección dura hasta recargar la página.
  }
}

const temaDelSistema = () => (consultaSistema()?.matches ? TEMA.OSCURO : TEMA.CLARO);

export const temaActual = () => (document.documentElement.dataset.theme === TEMA.OSCURO ? TEMA.OSCURO : TEMA.CLARO);

function aplicarTema(tema) {
  document.documentElement.dataset.theme = tema;
  document.dispatchEvent(new CustomEvent(EVENTO_TEMA, { detail: { tema } }));
}

/** Aplica el tema guardado (o el del sistema) y sigue los cambios del sistema mientras no haya elección. */
export function iniciarTema() {
  aplicarTema(leerEleccion() ?? temaDelSistema());
  consultaSistema()?.addEventListener?.('change', () => {
    if (!leerEleccion()) aplicarTema(temaDelSistema());
  });
}

export function alternarTema() {
  const nuevo = temaActual() === TEMA.OSCURO ? TEMA.CLARO : TEMA.OSCURO;
  guardarEleccion(nuevo);
  aplicarTema(nuevo);
  return nuevo;
}
