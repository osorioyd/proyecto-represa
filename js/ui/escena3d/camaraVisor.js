// Cámara del visor que el jugador gira y acerca. Los controles guardan lo que él pidió; al dibujar, si una loma
// taparía la vista, la cámara mira desde más arriba. Lo pedido no cambia: pasada la loma, vuelve sola a su ángulo.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { crearElevacionMinima, RADIO_MAXIMO, RADIO_MINIMO } from '../../core/camaraObra.js';
import { altura } from '../../core/terreno.js';

const INCLINACION_MAXIMA = 1.12; // radianes desde la vertical
const VELOCIDAD_DE_GIRO = 0.45;

/** Vista aérea desde aguas abajo, relativa al punto de mira: se ven el pueblo, la casa de máquinas, el muro y el embalse. */
const DIRECCION_INICIAL = new THREE.Vector3(84, 86, 66).normalize();
const DISTANCIA_INICIAL = { cerca: 82, lejos: 112 };
const ASPECTO_COMODO = 4 / 3; // en cuadros más angostos hay que alejarse para que la represa quepa a lo ancho

/** Ubica la cámara al abrir el visor, según la forma del cuadro. */
export function ubicarCamaraInicial(camara, objetivo, { acercar }) {
  const distancia = (acercar ? DISTANCIA_INICIAL.cerca : DISTANCIA_INICIAL.lejos) * Math.max(1, ASPECTO_COMODO / camara.aspect);
  camara.position.copy(DIRECCION_INICIAL).multiplyScalar(Math.min(distancia, RADIO_MAXIMO)).add(objetivo);
  camara.lookAt(objetivo);
}

/**
 * @param {THREE.PerspectiveCamera} camara  ya ubicada en su posición inicial
 * @param {{ lienzo: HTMLElement, objetivo: THREE.Vector3, girar: boolean }} opciones
 */
export function crearCamaraVisor(camara, { lienzo, objetivo, girar }) {
  const elevacionMinima = crearElevacionMinima(altura, objetivo);
  const pedida = new THREE.Vector3();
  const vista = new THREE.Vector3().copy(camara.position);
  const giro = new THREE.Spherical();

  const controles = new OrbitControls(camara, lienzo);
  controles.target.copy(objetivo);
  controles.enableDamping = true;
  controles.enablePan = false;
  controles.minDistance = RADIO_MINIMO;
  controles.maxDistance = RADIO_MAXIMO;
  controles.maxPolarAngle = INCLINACION_MAXIMA;
  controles.autoRotate = girar;
  controles.autoRotateSpeed = VELOCIDAD_DE_GIRO;
  controles.saveState();
  // Al tocar, el movimiento parte de lo que se está viendo y no de un ángulo escondido tras la loma.
  controles.addEventListener('start', () => camara.position.copy(vista));

  /** Ubica la cámara, llama a `dibujar` y la devuelve a donde la pidió el jugador. */
  function mostrar(dibujar) {
    controles.update();
    pedida.copy(camara.position);
    giro.setFromVector3(vista.subVectors(pedida, objetivo));
    giro.phi = Math.min(giro.phi, Math.PI / 2 - elevacionMinima(giro.theta));
    camara.position.copy(vista.setFromSpherical(giro).add(objetivo));
    camara.lookAt(objetivo);
    dibujar();
    camara.position.copy(pedida);
  }

  return {
    mostrar,
    restablecer() {
      controles.enableDamping = false; // sin inercia, esta actualización gasta el impulso que quedara del último giro
      controles.update();
      controles.enableDamping = true;
      controles.reset();
    },
    destruir: () => controles.dispose(),
  };
}
