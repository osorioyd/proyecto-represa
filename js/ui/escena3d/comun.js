// Lo que comparten las piezas de la escena 3D: colores, materiales, mallas, techos y texturas dibujadas en un lienzo.

import * as THREE from 'three';

export const COLORES = {
  pasto: new THREE.Color('#6f9450'),
  ladera: new THREE.Color('#93a86a'),
  roca: new THREE.Color('#a39b84'),
  cauce: new THREE.Color('#6b6a55'),
  agua: '#2f7fa8',
  concreto: '#b9bcb4',
  concretoOscuro: '#8f938b',
  marca: '#e0a526',
  acero: '#3d4b55',
  techo: '#2f6f8f',
  ventana: '#ffd27a',
};

export const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9, ...extra });

export function malla(geo, material, { sombra = true } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = sombra;
  m.receiveShadow = true;
  return m;
}

/** Bloque de `ancho` × `alto` × `fondo` con su centro en `posicion`. */
export function bloque([ancho, alto, fondo], posicion, material, opciones) {
  const m = malla(new THREE.BoxGeometry(ancho, alto, fondo), material, opciones);
  m.position.set(...posicion);
  return m;
}

/** Techo a dos aguas: prisma triangular con la cumbrera a lo largo del eje x. */
export function geometriaTejado(frente, fondo, alto) {
  const perfil = new THREE.Shape([new THREE.Vector2(-fondo / 2, 0), new THREE.Vector2(fondo / 2, 0), new THREE.Vector2(0, alto)]);
  const geo = new THREE.ExtrudeGeometry(perfil, { depth: frente, bevelEnabled: false });
  geo.translate(0, 0, -frente / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

/** Textura repetible en tonos claros: se multiplica por el color del material. */
function textura(ancho, alto, pintar, [repetirX, repetirY]) {
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  const pincel = lienzo.getContext('2d');
  pincel.fillStyle = '#ffffff';
  pincel.fillRect(0, 0, ancho, alto);
  pintar(pincel);
  const mapa = new THREE.CanvasTexture(lienzo);
  mapa.colorSpace = THREE.SRGBColorSpace;
  mapa.wrapS = THREE.RepeatWrapping;
  mapa.wrapT = THREE.RepeatWrapping;
  mapa.repeat.set(repetirX, repetirY);
  mapa.anisotropy = 4;
  return mapa;
}

/** Lámina acanalada: cada onda tiene un lado con luz y otro con sombra. */
export const texturaLamina = (repetirX, repetirY = 1) => textura(16, 4, (pincel) => {
  pincel.fillStyle = '#c4c4c4';
  pincel.fillRect(8, 0, 6, 4);
  pincel.fillStyle = '#9a9a9a';
  pincel.fillRect(14, 0, 2, 4);
}, [repetirX, repetirY]);

/** Grano de tierra o concreto: manchas de gris muy claro. */
export function texturaGrano(rand, repetirX, repetirY) {
  const lado = 64;
  return textura(lado, lado, (pincel) => {
    for (let i = 0; i < 700; i += 1) {
      const gris = Math.round(222 + rand() * 33);
      pincel.fillStyle = `rgb(${gris}, ${gris}, ${gris})`;
      pincel.fillRect(rand() * lado, rand() * lado, 1 + rand() * 3, 1 + rand() * 3);
    }
  }, [repetirX, repetirY]);
}

/** Libera la geometría, los materiales y las texturas de todo lo que cuelga de `raiz`. */
export function liberar(raiz) {
  raiz.traverse(({ geometry, material }) => {
    geometry?.dispose();
    for (const m of [material].flat().filter(Boolean)) {
      m.map?.dispose();
      m.dispose();
    }
  });
}
