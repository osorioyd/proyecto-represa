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
function textura(ancho, alto, pintar, [repetirX, repetirY], espacioDeColor = THREE.SRGBColorSpace) {
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  const pincel = lienzo.getContext('2d');
  pincel.fillStyle = '#ffffff';
  pincel.fillRect(0, 0, ancho, alto);
  pintar(pincel);
  const mapa = new THREE.CanvasTexture(lienzo);
  mapa.colorSpace = espacioDeColor;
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

export const METROS_POR_TEXTURA = 8; // lado del concreto que cubre cada repetición de su textura
const VACIADOS_POR_TEXTURA = 4; // juntas horizontales: el concreto se vacía en capas de 2 m

/** Concreto visto: manchas suaves, escurrimientos y la junta entre un vaciado y el siguiente. */
export function texturaConcreto(rand) {
  const lado = 256;
  return textura(lado, lado, (pincel) => {
    const mancha = (gris, alfa, ancho, alto) => {
      pincel.fillStyle = `rgba(${gris}, ${gris}, ${gris}, ${alfa})`;
      pincel.fillRect(rand() * lado, rand() * lado, ancho, alto);
    };
    for (let i = 0; i < 90; i += 1) mancha(205, 0.16, 20 + rand() * 60, 12 + rand() * 40);
    for (let i = 0; i < 26; i += 1) mancha(170, 0.14, 2 + rand() * 4, 40 + rand() * 90);
    for (let i = 0; i < 900; i += 1) mancha(190, 0.25, 1 + rand() * 2, 1 + rand() * 2);
    pincel.fillStyle = 'rgba(120, 120, 120, 0.5)';
    for (let k = 0; k < VACIADOS_POR_TEXTURA; k += 1) pincel.fillRect(0, (k * lado) / VACIADOS_POR_TEXTURA, lado, 2);
  }, [1, 1]);
}

/** Estelas verticales de agua que cae, casi blancas. */
export function texturaCaida(rand) {
  const [ancho, alto] = [128, 256];
  return textura(ancho, alto, (pincel) => {
    pincel.fillStyle = '#cfe4ec';
    pincel.fillRect(0, 0, ancho, alto);
    for (let i = 0; i < 150; i += 1) {
      pincel.fillStyle = rand() < 0.7 ? 'rgba(255, 255, 255, 0.5)' : 'rgba(110, 168, 194, 0.4)';
      pincel.fillRect(rand() * ancho, rand() * alto, 1 + rand() * 3, 30 + rand() * 90);
    }
  }, [1, 1]);
}

/** Espuma sobre fondo transparente: densa a la izquierda, donde cae el agua, y suelta hacia la derecha. */
export function texturaEspuma(rand) {
  const [ancho, alto] = [256, 128];
  return textura(ancho, alto, (pincel) => {
    pincel.clearRect(0, 0, ancho, alto);
    for (let i = 0; i < 420; i += 1) {
      const avance = rand() ** 1.8;
      const [x, y, radio] = [avance * ancho * 0.92, rand() * alto, (1 - 0.75 * avance) * (4 + rand() * 11)];
      const copo = pincel.createRadialGradient(x, y, 0, x, y, radio);
      copo.addColorStop(0, `rgba(248, 252, 253, ${0.75 * (1 - avance)})`);
      copo.addColorStop(1, 'rgba(248, 252, 253, 0)');
      pincel.fillStyle = copo;
      pincel.fillRect(x - radio, y - radio, 2 * radio, 2 * radio);
    }
  }, [1, 1]);
}

/** Mapa de normales de un oleaje corto: suma de ondas que encajan en los bordes para que la repetición no se note. */
export function texturaOndas() {
  const lado = 128;
  const ONDAS = [[1, 2, 0.5], [3, -1, 0.3], [2, 5, 0.18], [-5, 3, 0.14]]; // [ciclos en x, ciclos en y, amplitud]
  return textura(lado, lado, (pincel) => {
    const imagen = pincel.createImageData(lado, lado);
    for (let i = 0; i < lado * lado; i += 1) {
      const [u, v] = [(i % lado) / lado, Math.floor(i / lado) / lado];
      let [dx, dy] = [0, 0];
      for (const [cx, cy, amplitud] of ONDAS) {
        const pendiente = amplitud * Math.cos(2 * Math.PI * (cx * u + cy * v));
        dx += pendiente * Math.sign(cx);
        dy += pendiente * Math.sign(cy);
      }
      const norma = Math.hypot(dx, dy, 1);
      imagen.data.set([-dx / norma, -dy / norma, 1 / norma].map((n) => 127.5 * (n + 1)).concat(255), i * 4);
    }
    pincel.putImageData(imagen, 0, 0);
  }, [1, 1], THREE.NoColorSpace);
}

/** Reparte la textura en metros según hacia dónde mira cada cara: así no se estira en piezas de distinto tamaño. */
export function texturaEnMetros(geo) {
  const { position, normal, uv } = geo.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const [nx, ny, nz] = [normal.getX(i), normal.getY(i), normal.getZ(i)].map(Math.abs);
    const [u, v] = ny > nx && ny > nz ? [x, z] : [nx > nz ? z : x, y];
    uv.setXY(i, u / METROS_POR_TEXTURA, v / METROS_POR_TEXTURA);
  }
  uv.needsUpdate = true;
  return geo;
}

const ANGULO_DE_ARISTA = 35; // grados: solo se marcan los quiebres del volumen, no los triángulos de la malla

/** Agrega a la malla una línea fina en sus aristas. Es para las piezas que deben leerse de lejos. */
export function conContorno(objeto, material) {
  objeto.add(new THREE.LineSegments(new THREE.EdgesGeometry(objeto.geometry, ANGULO_DE_ARISTA), material));
  return objeto;
}

/** Copias de una misma pieza en `posiciones`: se dibujan de una sola vez. */
export function repetir(geo, material, posiciones, { sombra = true } = {}) {
  const copias = new THREE.InstancedMesh(geo, material, posiciones.length);
  const matriz = new THREE.Matrix4();
  posiciones.forEach(([x, y, z], i) => copias.setMatrixAt(i, matriz.makeTranslation(x, y, z)));
  copias.castShadow = sombra;
  copias.receiveShadow = true;
  return copias;
}

/** Materiales de la represa. Cada escena crea los suyos una vez y todas las piezas los comparten. */
export function crearMaterialesObra(rand) {
  const grano = texturaConcreto(rand);
  const concreto = (color) => mat(color, { map: grano, roughnessMap: grano, roughness: 1 });
  const metal = (color, extra) => mat(color, { roughness: 0.5, metalness: 0.35, ...extra });
  return {
    concreto: concreto('#c6c8c0'),
    concretoOscuro: concreto(COLORES.concretoOscuro),
    concretoLiso: concreto('#d6d8d1'), // el de la rampa y la corona, con mejor acabado
    junta: mat('#6f736c'),
    acero: metal('#5a6b76'),
    aceroOscuro: metal(COLORES.acero),
    compuerta: metal('#c0472f'),
    tuberia: metal('#8199a6', { flatShading: false }),
    motor: metal(COLORES.marca),
    contorno: new THREE.LineBasicMaterial({ color: '#2a3238', transparent: true, opacity: 0.4 }),
  };
}

/** Libera la geometría, los materiales y las texturas de todo lo que cuelga de `raiz`. */
export function liberar(raiz) {
  raiz.traverse(({ geometry, material }) => {
    geometry?.dispose();
    for (const m of [material].flat().filter(Boolean)) {
      Object.values(m).filter((valor) => valor?.isTexture).forEach((mapa) => mapa.dispose());
      m.dispose();
    }
  });
}
