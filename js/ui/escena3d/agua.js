// Agua de la escena: el embalse y el río. El color cambia con la profundidad y la superficie se mueve apenas.

import * as THREE from 'three';
import { altura } from '../../core/terreno.js';
import { texturaOndas } from './comun.js';

const COLOR_ORILLA = new THREE.Color('#6fb3ad');
const COLOR_HONDO = new THREE.Color('#1d6590');
const METROS_POR_ONDA = 9;
const RELIEVE = 0.1; // oleaje apenas insinuado: de lejos el agua se ve lisa

/**
 * Lámina de agua horizontal.
 * @param {{ x0:number, x1:number, ancho:number, celda:number, hondura:number, corriente:number }} medidas
 *   `hondura`: metros de agua a los que ya se ve el color profundo; `corriente`: metros por segundo aguas abajo.
 * @returns {THREE.Mesh} con `userData.ponerNivel(cota)` y `userData.animar(reloj)`
 */
export function crearLamina({ x0, x1, ancho, celda, hondura, corriente }) {
  const largo = x1 - x0;
  const geo = new THREE.PlaneGeometry(largo, ancho, Math.ceil(largo / celda), Math.ceil(ancho / celda));
  geo.rotateX(-Math.PI / 2);
  geo.translate((x0 + x1) / 2, 0, 0);
  const { position, uv } = geo.attributes;
  const fondo = Float32Array.from({ length: position.count }, (_, i) => altura(position.getX(i), position.getZ(i)));
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, position.getX(i) / METROS_POR_ONDA, position.getZ(i) / METROS_POR_ONDA);
  const colores = new THREE.Float32BufferAttribute(position.count * 3, 3);
  geo.setAttribute('color', colores);

  const ondas = texturaOndas();
  const lamina = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.38, metalness: 0.05, transparent: true, opacity: 0.93,
    normalMap: ondas, normalScale: new THREE.Vector2(RELIEVE, RELIEVE),
  }));
  lamina.receiveShadow = true;

  const color = new THREE.Color();
  let nivel = null;
  lamina.userData.ponerNivel = (cota) => {
    if (cota === nivel) return;
    nivel = cota;
    lamina.position.y = cota;
    fondo.forEach((suelo, i) => {
      color.copy(COLOR_ORILLA).lerp(COLOR_HONDO, Math.min(1, Math.max(0, (cota - suelo) / hondura)));
      colores.setXYZ(i, color.r, color.g, color.b);
    });
    colores.needsUpdate = true;
  };
  lamina.userData.animar = (reloj) => ondas.offset.set((-corriente * reloj) / METROS_POR_ONDA, 0.02 * Math.sin(reloj * 0.4));
  return lamina;
}
