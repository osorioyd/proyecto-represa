// Dron de topografía: cuerpo amarillo de obra, cuatro brazos con hélices que giran, patas y cámara.
// Por dónde vuela según la misión está en core/vueloDron.js.

import * as THREE from 'three';
import { posicionDron } from '../../core/vueloDron.js';
import { COLORES, bloque, malla, mat } from './comun.js';

const ESCALA = 3; // a la distancia del visor, un dron a escala real sería un punto
const VELOCIDAD_HELICES = 18; // radianes por segundo
const AGILIDAD = 1.6; // qué tan rápido alcanza el recorrido nuevo cuando cambia de tarea
const MIRAR_ADELANTE_S = 0.5;

function crearModelo() {
  const modelo = new THREE.Group();
  modelo.scale.setScalar(ESCALA);
  const oscuro = mat('#28333b');
  modelo.add(bloque([1.4, 0.45, 1.4], [0, 0, 0], mat(COLORES.marca)), bloque([0.9, 0.2, 0.9], [0, 0.32, 0], oscuro));
  const helices = [];
  for (const [dx, dz] of [[1.2, 1.2], [-1.2, 1.2], [1.2, -1.2], [-1.2, -1.2]]) {
    const brazo = bloque([Math.hypot(dx, dz), 0.14, 0.18], [dx / 2, 0.1, dz / 2], oscuro);
    brazo.rotation.y = -Math.atan2(dz, dx);
    const motor = malla(new THREE.CylinderGeometry(0.18, 0.18, 0.3, 10), oscuro);
    motor.position.set(dx, 0.2, dz);
    const helice = bloque([1.5, 0.04, 0.16], [dx, 0.38, dz], mat('#eef3f5'), { sombra: false });
    helices.push(helice);
    modelo.add(brazo, motor, helice);
  }
  for (const dx of [-0.5, 0.5]) modelo.add(bloque([0.08, 0.08, 1.4], [dx, -0.45, 0], oscuro));
  const camara = malla(new THREE.SphereGeometry(0.22, 10, 8), oscuro);
  camara.position.set(0, -0.32, 0.45);
  const luz = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshStandardMaterial({ color: '#ff5a3c', emissive: '#ff5a3c' }));
  luz.position.set(0, 0.1, -0.72);
  modelo.add(camara, luz);
  return { modelo, helices };
}

export function crearDron() {
  const g = new THREE.Group();
  const { modelo, helices } = crearModelo();
  g.add(modelo);
  const meta = new THREE.Vector3();
  let fraccion = 1;

  /** Pone el dron en su recorrido; con `dt` llega a él volando, sin `dt` aparece ya en su sitio. */
  function volar(t, dt = Infinity) {
    const { x, y, z } = posicionDron(t, fraccion);
    const adelante = posicionDron(t + MIRAR_ADELANTE_S, fraccion);
    const cuanto = 1 - Math.exp(-AGILIDAD * dt);
    modelo.position.lerp(meta.set(x, y, z), cuanto);
    const rumbo = Math.atan2(adelante.x - x, adelante.z - z);
    const falta = Math.atan2(Math.sin(rumbo - modelo.rotation.y), Math.cos(rumbo - modelo.rotation.y)); // por el lado corto
    modelo.rotation.y += falta * cuanto;
    helices.forEach((helice, i) => { helice.rotation.y = t * VELOCIDAD_HELICES * (i % 2 ? 1 : -1); });
  }

  g.userData.animar = volar;
  g.userData.ajustar = (obra) => { fraccion = obra.etapa === 1 ? obra.fraccion : 1; };
  volar(0);
  return g;
}
