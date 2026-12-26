// Vista 3D del torno (capítulo 5): el sólido aparece como una pila de discos (o de arandelas, si hay hueco) que se
// rearma en vivo mientras el jugador mueve los puntos del perfil. Three.js se carga aparte: si no está disponible
// (sin conexión o sin WebGL), la vista lo avisa, ofrece reintentar la carga y el reto sigue funcionando con el editor 2D.

import { el } from '../../ui/dom.js';
import { importarConReintento } from '../../ui/reintento.js';
import { radioDelPerfil } from './logica.js';

const DISCOS = 20;
const LADOS = 40; // segmentos de cada disco alrededor del eje
const ALTO_PX = 220;
const GIRO_POR_CUADRO = 0.006;
const COLORES = Object.freeze([0xd3921a, 0xb87710]);

function mostrarNoDisponible(nodo) {
  nodo.replaceChildren(el('p', { class: 'torno-3d-aviso' }, 'La vista 3D no está disponible en este navegador; el perfil sigue funcionando.'));
}

/**
 * @returns {{ nodo: HTMLElement, actualizar(forma: { xs:number[], exterior:number[], interior?:number[] }): void }}
 */
export function crearVista3D() {
  const nodo = el('div', { class: 'torno-3d' });
  let forma = null;
  let motor = null; // { renderizar(forma) } cuando Three.js ya cargó

  importarConReintento(() => import('three'), nodo, 'No cargó la vista 3D; el perfil sigue funcionando.')
    .then((THREE) => { motor = crearMotor(THREE, nodo); if (forma) motor.reconstruir(forma); })
    .catch((error) => { console.warn('Torno 3D no disponible:', error); mostrarNoDisponible(nodo); });

  return {
    nodo,
    actualizar(nueva) {
      forma = nueva;
      motor?.reconstruir(forma);
    },
  };
}

/** Escena, cámara y bucle de dibujo; solo dibuja mientras la vista está en pantalla, y se libera si sale de la página. */
function crearMotor(THREE, nodo) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    mostrarNoDisponible(nodo);
    return { reconstruir() {} };
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', 'Vista 3D de la pieza: una pila de discos que gira');
  nodo.replaceChildren(renderer.domElement);

  const escena = new THREE.Scene();
  escena.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6));
  const sol = new THREE.DirectionalLight(0xffffff, 1.4);
  sol.position.set(3, 5, 4);
  escena.add(sol);
  const camara = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  const giro = new THREE.Group(); // gira despacio alrededor de la vertical para mostrar la pieza en 3D
  const pila = new THREE.Group(); // los discos; el eje del torno queda horizontal
  pila.rotation.z = -Math.PI / 2;
  giro.add(pila);
  escena.add(giro);
  const materiales = COLORES.map((color) => new THREE.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.45, side: THREE.DoubleSide }));

  let visible = true;
  let pendiente = true;
  const observadorVista = new IntersectionObserver(([entrada]) => { visible = entrada.isIntersecting; });
  observadorVista.observe(nodo);
  const ajustarTamano = () => {
    const ancho = Math.max(160, nodo.clientWidth);
    renderer.setSize(ancho, ALTO_PX, false);
    camara.aspect = ancho / ALTO_PX;
    camara.updateProjectionMatrix();
    pendiente = true;
  };
  const observadorTamano = new ResizeObserver(ajustarTamano);
  observadorTamano.observe(nodo);
  ajustarTamano();

  /** Al salir del capítulo: suelta todo, incluido el contexto WebGL (dispose no lo libera; el navegador admite pocos). */
  const liberar = () => {
    observadorVista.disconnect();
    observadorTamano.disconnect();
    for (const disco of pila.children) disco.geometry.dispose();
    materiales.forEach((material) => material.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
  };

  const cuadro = () => {
    if (!nodo.isConnected) {
      liberar();
      return;
    }
    if (visible || pendiente) {
      giro.rotation.y += GIRO_POR_CUADRO;
      renderer.render(escena, camara);
      pendiente = false;
    }
    requestAnimationFrame(cuadro);
  };
  requestAnimationFrame(cuadro);

  return {
    /** Rehace la pila: un disco (o arandela) por franja, con el radio del perfil en el punto medio. */
    reconstruir({ xs, exterior, interior }) {
      for (const disco of pila.children) disco.geometry.dispose();
      pila.clear();
      const [desde, hasta] = [xs[0], xs.at(-1)];
      const ancho = (hasta - desde) / DISCOS;
      let radioMayor = 0;
      for (let i = 0; i < DISCOS; i += 1) {
        const medio = desde + (i + 0.5) * ancho;
        const afuera = radioDelPerfil(xs, exterior, medio);
        const adentro = interior ? Math.min(afuera, radioDelPerfil(xs, interior, medio)) : 0;
        radioMayor = Math.max(radioMayor, afuera);
        if (afuera <= 0) continue;
        const [y0, y1] = [desde + i * ancho - (desde + hasta) / 2, desde + (i + 1) * ancho - (desde + hasta) / 2];
        const contorno = [[adentro, y0], [afuera, y0], [afuera, y1], [adentro, y1], [adentro, y0]].map(([r, y]) => new THREE.Vector2(r, y));
        pila.add(new THREE.Mesh(new THREE.LatheGeometry(contorno, LADOS), materiales[i % 2]));
      }
      const tamano = Math.max(hasta - desde, 2 * radioMayor, 0.5);
      camara.position.set(0, tamano * 0.55, tamano * 2.1);
      camara.lookAt(0, 0, 0);
      pendiente = true;
    },
  };
}
