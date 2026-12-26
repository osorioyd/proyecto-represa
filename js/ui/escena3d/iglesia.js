// Iglesia del pueblo, frente a la plaza: nave con contrafuertes y vitrales, portada de piedra y torre con campanario.

import * as THREE from 'three';
import { altura } from '../../core/terreno.js';
import { bloque, geometriaTejado, malla, mat } from './comun.js';

export const IGLESIA = { x: 50, z: 26.5, ancho: 7, fondo: 11, alto: 7 };
const CIMIENTO = 3; // entra en la tierra, como el de las casas
const TORRE = { lado: 2.8, alto: 14 };
const VITRAL = { ancho: 0.95, alto: 2.6, base: 2.2 };
const CAMPANARIO = { ancho: 1.2, alto: 2.4 };
const RELIEVE = 0.12; // lo que sobresalen las molduras

/** Silueta con arco de medio punto, apoyada en y = 0 y centrada en x. */
function geometriaArco(ancho, alto, grosor) {
  const radio = ancho / 2;
  const forma = new THREE.Shape();
  forma.moveTo(-radio, 0);
  forma.lineTo(radio, 0);
  forma.lineTo(radio, alto - radio);
  forma.absarc(0, alto - radio, radio, 0, Math.PI, false);
  forma.closePath();
  return new THREE.ExtrudeGeometry(forma, { depth: grosor, bevelEnabled: false, curveSegments: 10 });
}

/** Hueco con arco y su marco de piedra, sobre una pared que mira a +z en su propio grupo. */
function crearVano({ ancho, alto }, relleno, piedra) {
  const vano = new THREE.Group();
  const marco = malla(geometriaArco(ancho + 0.4, alto + 0.2, RELIEVE), piedra, { sombra: false });
  const fondo = malla(geometriaArco(ancho, alto, RELIEVE + 0.04), relleno, { sombra: false });
  vano.add(marco, fondo);
  return vano;
}

function crearFachada({ piedra, madera, vidrio }) {
  const { ancho, fondo, alto } = IGLESIA;
  const fachada = new THREE.Group();
  const centro = -TORRE.lado / 2; // la torre ocupa la esquina derecha: la portada va al centro de lo que queda
  const portada = crearVano({ ancho: 1.7, alto: 3.2 }, madera, piedra);
  portada.position.set(centro, 0.3, 0);
  const rosetonMarco = malla(new THREE.CylinderGeometry(0.95, 0.95, RELIEVE, 16), piedra, { sombra: false });
  const roseton = malla(new THREE.CylinderGeometry(0.72, 0.72, RELIEVE + 0.06, 16), vidrio, { sombra: false });
  for (const disco of [rosetonMarco, roseton]) {
    disco.rotation.x = Math.PI / 2;
    disco.position.set(centro, 5.3, RELIEVE / 2);
  }
  fachada.add(portada, rosetonMarco, roseton);
  for (let k = 0; k < 2; k += 1) fachada.add(bloque([3.4 - k * 0.7, 0.16, 1.2 - k * 0.5], [centro, 0.08 + k * 0.16, 0.6 - k * 0.25], piedra));
  fachada.position.z = fondo / 2;
  fachada.add(bloque([ancho + 0.3, 0.22, 0.3], [0, alto - 0.1, 0], piedra, { sombra: false }));
  return fachada;
}

/** Lado de la nave (sentido ±1 en x): vitrales entre contrafuertes. */
function crearCostado(sentido, { piedra, blanco, vidrio }) {
  const { ancho, fondo } = IGLESIA;
  const costado = new THREE.Group();
  for (const z of [-3.6, -0.9, 1.8]) {
    const vitral = crearVano(VITRAL, vidrio, piedra);
    vitral.position.set(z, VITRAL.base, 0);
    costado.add(vitral);
  }
  for (const z of [-5, -2.25, 0.45, 3.15]) {
    const contrafuerte = bloque([0.5, 4.6, 0.7], [z, 2.3, 0.35], blanco);
    costado.add(contrafuerte, bloque([0.62, 0.18, 0.82], [z, 4.66, 0.35], piedra));
  }
  costado.position.x = sentido * (ancho / 2);
  costado.rotation.y = (sentido * Math.PI) / 2;
  costado.scale.x = -sentido; // las medidas z quedan iguales en los dos lados
  costado.add(bloque([fondo, 0.7, RELIEVE], [0, 0.35, RELIEVE / 2], piedra, { sombra: false }));
  return costado;
}

function crearTorre({ piedra, blanco, teja, oscuro }) {
  const { lado, alto } = TORRE;
  const torre = new THREE.Group();
  torre.add(bloque([lado, alto + CIMIENTO, lado], [0, (alto - CIMIENTO) / 2, 0], blanco));
  for (const [y, sobra] of [[0.35, 0.16], [IGLESIA.alto, 0.24], [alto - 3.4, 0.24], [alto, 0.4]]) {
    torre.add(bloque([lado + sobra, y < 1 ? 0.7 : 0.24, lado + sobra], [0, y, 0], piedra));
  }
  const bronce = mat('#b9892f', { metalness: 0.5, roughness: 0.4 });
  for (let k = 0; k < 4; k += 1) {
    const cara = new THREE.Group();
    cara.rotation.y = (k * Math.PI) / 2;
    const vano = crearVano(CAMPANARIO, oscuro, piedra);
    vano.position.set(0, alto - 3, lado / 2);
    const campana = malla(new THREE.CylinderGeometry(0.16, 0.4, 0.6, 10), bronce, { sombra: false });
    campana.position.set(0, alto - 1.7, lado / 2 + RELIEVE + 0.05);
    cara.add(vano, campana);
    torre.add(cara);
  }
  const remate = malla(new THREE.ConeGeometry(2.05, 3, 4), teja);
  remate.rotation.y = Math.PI / 4;
  remate.position.y = alto + 1.6;
  torre.add(remate, bloque([0.16, 1.5, 0.16], [0, alto + 3.7, 0], bronce), bloque([0.8, 0.16, 0.16], [0, alto + 3.95, 0], bronce));
  torre.position.set(IGLESIA.ancho / 2 - lado / 2, 0, IGLESIA.fondo / 2 - lado / 2 + RELIEVE);
  return torre;
}

/** Vitrales y rosetón encendidos: la misma silueta, un poco por delante del vidrio apagado. */
function crearLuces(fuente, materialLuz) {
  const luces = [];
  fuente.updateMatrixWorld(true);
  fuente.traverse((objeto) => {
    if (objeto.material !== fuente.userData.vidrio) return;
    const luz = new THREE.Mesh(objeto.geometry, materialLuz);
    luz.applyMatrix4(objeto.matrixWorld);
    luz.scale.multiplyScalar(1.05);
    luces.push(luz);
  });
  return luces;
}

/**
 * @param {{ teja: string }} colores
 * @param {THREE.Material} materialLuz  el de las ventanas encendidas del pueblo
 * @returns {{ iglesia: THREE.Group, luces: THREE.Mesh[] }}  las luces se muestran al inaugurar
 */
export function crearIglesia({ teja }, materialLuz) {
  const { x, z, ancho, fondo, alto } = IGLESIA;
  const materiales = {
    blanco: mat('#f4f1ea'),
    piedra: mat('#c9b58f'),
    madera: mat('#5f3d24'),
    vidrio: mat('#3c5f86', { roughness: 0.3 }),
    oscuro: mat('#3a332c'),
    teja: mat(teja),
  };
  const iglesia = new THREE.Group();
  iglesia.position.set(x, altura(x, z - fondo / 2), z);
  iglesia.rotation.y = Math.PI; // la fachada mira a la plaza
  const tejado = malla(geometriaTejado(fondo + 0.6, ancho + 0.9, 2.8), materiales.teja);
  tejado.rotation.y = Math.PI / 2;
  tejado.position.y = alto;
  iglesia.add(
    bloque([ancho, alto + CIMIENTO, fondo], [0, (alto - CIMIENTO) / 2, 0], materiales.blanco),
    tejado,
    crearFachada(materiales),
    crearCostado(1, materiales),
    crearCostado(-1, materiales),
    crearTorre(materiales),
  );
  iglesia.userData.vidrio = materiales.vidrio;
  return { iglesia, luces: crearLuces(iglesia, materialLuz) };
}
