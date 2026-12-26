// Campamento de obra (fase 2): patio con materiales, grúa torre, contenedores de bodega y taller.
// Todo se apoya en el patio plano que define core/terreno.js.

import * as THREE from 'three';
import { altura, CAMPAMENTO } from '../../core/terreno.js';
import { FORMAS_DE_CARGA, GRUA, posturaGrua } from '../../core/movimientoGrua.js';
import { COLORES, bloque, geometriaTejado, malla, mat, texturaGrano, texturaLamina } from './comun.js';

const PISO = altura((CAMPAMENTO.x0 + CAMPAMENTO.x1) / 2, (CAMPAMENTO.z0 + CAMPAMENTO.z1) / 2);

// ---------- Patio y materiales ----------
const PILAS = [[28.6, '#c9ab74'], [25, '#a4a49c']]; // arena y grava
const DIVISIONES = [30.6, 26.8, 23.2];
const FRENTE_PILAS = -8.6;

function crearPatio(rand) {
  const { x0, x1, z0, z1 } = CAMPAMENTO;
  const patio = bloque([x1 - x0, 0.5, z1 - z0], [(x0 + x1) / 2, PISO, (z0 + z1) / 2], mat('#b7a27d', { map: texturaGrano(rand, 4, 3) }), { sombra: false });
  return patio; // su cara de arriba queda 25 cm sobre el terreno
}

/** Poste con dos reflectores que alumbran el patio. */
function crearReflector(x, z, haciaX) {
  const poste = new THREE.Group();
  poste.position.set(x, PISO, z);
  const acero = mat(COLORES.acero);
  poste.add(bloque([0.22, 8, 0.22], [0, 4, 0], acero), bloque([0.2, 0.2, 2.4], [0, 7.8, 0], acero));
  const luz = new THREE.MeshStandardMaterial({ color: '#fff4d6', emissive: '#ffe9b0', emissiveIntensity: 0.9 });
  for (const lado of [-0.7, 0.7]) {
    const foco = bloque([0.35, 0.6, 0.8], [haciaX * 0.25, 7.7, lado], luz);
    foco.rotation.z = -haciaX * 0.5;
    poste.add(foco);
  }
  return poste;
}

/** Patio con arena y grava en sus cajones de concreto, ladrillos y un atado de varillas. */
export function crearMateriales(rand) {
  const g = new THREE.Group();
  const concreto = mat(COLORES.concretoOscuro);
  g.add(crearPatio(rand), crearReflector(13.6, -16.4, 1), crearReflector(30.6, -16.6, -1));
  for (const [x, color] of PILAS) {
    const pila = malla(new THREE.ConeGeometry(1.7, 1.9, 9), mat(color, { map: texturaGrano(rand, 3, 1) }));
    pila.position.set(x, PISO + 1.15, FRENTE_PILAS);
    g.add(pila);
  }
  for (const x of DIVISIONES) g.add(bloque([0.3, 1.3, 3], [x, PISO + 0.8, FRENTE_PILAS], concreto));
  g.add(bloque([DIVISIONES[0] - DIVISIONES[2] + 0.3, 1.3, 0.3], [(DIVISIONES[0] + DIVISIONES[2]) / 2, PISO + 0.8, FRENTE_PILAS - 1.6], concreto));
  const ladrillo = mat('#a8553a');
  g.add(bloque([1.5, 1, 1.1], [21.4, PISO + 0.75, -12.6], ladrillo), bloque([1.5, 1, 1.1], [21.4, PISO + 0.75, -14.2], ladrillo));
  const varilla = new THREE.CylinderGeometry(0.09, 0.09, 5, 5);
  const oxido = mat('#7a5746');
  for (let k = 0; k < 6; k += 1) {
    const v = malla(varilla, oxido);
    v.rotation.z = Math.PI / 2;
    v.position.set(16.5, PISO + 0.35 + 0.18 * Math.floor(k / 3), -7.6 + 0.2 * (k % 3));
    g.add(v);
  }
  return g;
}

// ---------- Contenedores ----------
const CONTENEDOR = { largo: 6, alto: 2.6, fondo: 2.4 };
/** [x, z, piso (0 = en el patio, 1 = encima de otro), giro, color] */
const CONTENEDORES = [
  [17.2, -15.4, 0, 0, '#c4562c'],
  [17.5, -15.4, 1, 0.04, '#2f6f8f'],
  [17.2, -12.2, 0, 0, '#3f7a56'],
];

function crearContenedor(color) {
  const { largo, alto, fondo } = CONTENEDOR;
  const contenedor = new THREE.Group();
  const marco = mat(COLORES.acero);
  contenedor.add(bloque([largo, alto - 0.1, fondo], [0, alto / 2, 0], mat(color, { map: texturaLamina(14), metalness: 0.2, roughness: 0.6 })));
  for (const y of [0.08, alto - 0.08]) contenedor.add(bloque([largo + 0.06, 0.16, fondo + 0.06], [0, y, 0], marco, { sombra: false }));
  for (const z of [-0.75, -0.25, 0.25, 0.75]) contenedor.add(bloque([0.08, alto - 0.5, 0.08], [largo / 2 + 0.04, alto / 2, z], marco, { sombra: false }));
  return contenedor;
}

export function crearContenedores() {
  const g = new THREE.Group();
  for (const [x, z, nivel, giro, color] of CONTENEDORES) {
    const contenedor = crearContenedor(color);
    contenedor.position.set(x, PISO + 0.25 + nivel * CONTENEDOR.alto, z);
    contenedor.rotation.y = giro;
    g.add(contenedor);
  }
  return g;
}

// ---------- Taller ----------
/** Galpón del taller: zócalo de concreto, muros de lámina, techo a dos aguas y portón que mira al río. */
export function crearTaller() {
  const [ancho, alto, fondo] = [7.6, 4, 5];
  const taller = new THREE.Group();
  taller.position.set(26.8, PISO + 0.2, -14.2);
  const lamina = mat('#e4ddcb', { map: texturaLamina(18) });
  const techo = malla(geometriaTejado(ancho + 0.8, fondo + 0.9, 1.7), mat('#5f7d8c', { map: texturaLamina(1.2, 1), metalness: 0.35, roughness: 0.5 }));
  techo.position.y = alto;
  const marco = mat(COLORES.acero);
  const cara = fondo / 2;
  taller.add(
    bloque([ancho, alto, fondo], [0, alto / 2, 0], lamina),
    bloque([ancho + 0.12, 0.7, fondo + 0.12], [0, 0.35, 0], mat(COLORES.concretoOscuro), { sombra: false }),
    techo,
    bloque([3.3, 3.1, 0.12], [-1.3, 1.55, cara + 0.05], marco, { sombra: false }),
    bloque([2.9, 2.85, 0.16], [-1.3, 1.45, cara + 0.08], mat('#b8bfc1', { map: texturaLamina(1, 1) }), { sombra: false }),
    bloque([2.6, 0.55, 0.14], [-1.3, 3.45, cara + 0.08], mat(COLORES.marca), { sombra: false }),
  );
  for (const x of [1.4, 2.8]) {
    taller.add(bloque([1.1, 1.1, 0.1], [x, 2.3, cara + 0.05], marco, { sombra: false }), bloque([0.9, 0.9, 0.14], [x, 2.3, cara + 0.06], mat('#7fa6b8', { roughness: 0.3 }), { sombra: false }));
  }
  return taller;
}

// ---------- Grúa torre ----------
const CABLE_RECOGIDO = 6; // metros de cable con el gancho arriba
const PLUMA = { largo: 28, centro: 9 };
const AGILIDAD = 3; // qué tan rápido retoma el trabajo cuando cambia de zona

/** Lo que puede llevar el gancho: balde de concreto, atado de varillas o estiba de ladrillo. */
function crearCargas() {
  const balde = malla(new THREE.CylinderGeometry(1, 0.6, 1.6, 10), mat(COLORES.concreto));
  const varillas = malla(new THREE.BoxGeometry(5, 0.4, 0.5), mat('#7a5746'));
  const estiba = malla(new THREE.BoxGeometry(1.8, 1.2, 1.5), mat('#a8553a'));
  const altos = [1.6, 0.4, 1.2];
  const cargas = [balde, varillas, estiba].map((objeto, i) => {
    objeto.position.y = -altos[i] / 2 - 0.4; // cuelga de las eslingas
    return { objeto, alto: altos[i] + 0.4 };
  });
  if (cargas.length !== FORMAS_DE_CARGA) throw new Error('Cada forma de carga de la grúa necesita su modelo');
  return cargas;
}

/**
 * @param {(x: number, z: number) => number} suelo  altura de lo que haya debajo del gancho: terreno, losa o muro
 */
export function crearGrua(suelo) {
  const { x, z, alto } = GRUA;
  const base = altura(x, z);
  const amarillo = mat(COLORES.marca);
  const acero = mat(COLORES.acero);
  const contrapeso = mat(COLORES.concretoOscuro);

  const giro = new THREE.Group(); // todo lo que gira con la pluma
  giro.position.set(x, base + alto, z);
  giro.add(
    bloque([PLUMA.largo, 0.8, 0.9], [PLUMA.centro, 0, 0], amarillo),
    bloque([2.2, 1.6, 1.6], [-4.6, -0.3, 0], contrapeso),
    bloque([1.6, 1.4, 1.6], [0.8, -1.2, 1], mat('#e8e2d4')),
    bloque([0.7, 4, 0.7], [0, 2, 0], amarillo),
    new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints([[0, 4, 0], [17, 0.4, 0], [0, 4, 0], [-4.8, 0.4, 0]].map((p) => new THREE.Vector3(...p))),
      new THREE.LineBasicMaterial({ color: '#28333b' }),
    ),
  );
  const carro = bloque([1.4, 0.35, 1.3], [0, -0.55, 0], acero);
  const cable = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, -1, 0)]), new THREE.LineBasicMaterial({ color: '#28333b' }));
  const gancho = new THREE.Group();
  gancho.add(bloque([0.5, 0.6, 0.4], [0, 0.2, 0], acero));
  const cargas = crearCargas();
  cargas.forEach(({ objeto }) => gancho.add(objeto));
  giro.add(carro, cable, gancho);

  const g = new THREE.Group();
  const zapata = bloque([4, 3, 4], [x, base - 0.8, z], contrapeso); // entra en la tierra: el terreno allí tiene pendiente
  g.add(zapata, bloque([1.3, alto, 1.3], [x, base + alto / 2, z], amarillo), giro);

  let zona = 'campamento';
  const actual = posturaGrua(0, zona);

  function trabajar(t, dt = Infinity) {
    const meta = posturaGrua(t, zona);
    const cuanto = 1 - Math.exp(-AGILIDAD * dt);
    for (const clave of ['angulo', 'radio', 'bajada']) actual[clave] += (meta[clave] - actual[clave]) * cuanto;
    const { angulo, radio, bajada } = actual;
    const carga = cargas[meta.carga];
    const bajoElGancho = suelo(x + radio * Math.cos(angulo), z - radio * Math.sin(angulo));
    const cableHastaAbajo = Math.max(CABLE_RECOGIDO, base + alto - bajoElGancho - carga.alto);
    const largo = CABLE_RECOGIDO + (cableHastaAbajo - CABLE_RECOGIDO) * bajada;
    giro.rotation.y = angulo;
    carro.position.x = radio;
    cable.position.x = radio;
    cable.scale.y = largo;
    gancho.position.set(radio, -largo, 0);
    cargas.forEach(({ objeto }, i) => { objeto.visible = meta.cargada && i === meta.carga; });
  }

  g.userData.animar = trabajar;
  g.userData.ajustar = ({ partes }) => { zona = partes.has('cimientos') ? 'muro' : 'campamento'; };
  return g;
}
