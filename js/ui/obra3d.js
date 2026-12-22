// Escena 3D de la mini hidroeléctrica (Three.js, estilo low-poly).
// Las reglas de qué existe en cada etapa están en core/obra.js; aquí solo se dibuja y se anima.
//
// Uso:
//   const obra = crearObra3D(contenedor, { etapa: 3, modo: 'visor' });   // 'visor' = girable con el mouse
//   obra.ponerEtapa(4, { animar: true });                                // las piezas nuevas emergen
//   obra.ponerAvance(2, 0.5, { animar: true });                          // fase 2 con la mitad de sus misiones
//   obra.destruir();                                                     // libera WebGL al cambiar de pantalla

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { estadoObra, ETAPA_FINAL } from '../core/obra.js';
import { EVENTO_TEMA, TEMA, temaActual } from './tema.js';

const COLORES = {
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
const CIELO_DIA = new THREE.Color('#cfe3ec');
const CIELO_DIA_OSCURO = new THREE.Color('#16303c');
const CIELO_TARDE = new THREE.Color('#f4d3b4');
const CIELO_TARDE_OSCURO = new THREE.Color('#3a2a3e');

// ---------- Terreno ----------
const suave = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Relieve natural: valle en V suave a lo largo del río (eje x) con cauce en z ≈ 0. */
function alturaNatural(x, z) {
  const az = Math.abs(z);
  let h = 26 * suave(5, 36, az) + 14 * suave(70, 150, az); // valle + cordillera al fondo
  h += 2.2 * Math.sin(0.09 * x + 0.4) * suave(8, 30, az);
  h += 1.3 * Math.sin(0.21 * z + 0.13 * x) * suave(6, 20, az);
  if (az < 4.5) h -= 2 * (1 - (az / 4.5) ** 2);
  return h;
}

/**
 * Explanaciones: terrazas planas donde se asienta el pueblo, para que calles, plaza y casas queden a nivel.
 * Fuera del rectángulo el terreno vuelve a su relieve natural a lo largo de `borde` metros de talud.
 */
const EXPLANACIONES = [
  // Terraza principal junto al río: calle del río, plaza, calle alta, iglesia y la línea eléctrica.
  { x0: 27, x1: 80, z0: 6.5, z1: 33, nivel: 1.6, borde: { oeste: 3, este: 4, sur: 2.5, norte: 10 } },
  // Barrio al otro lado del puente.
  { x0: 32, x1: 76, z0: -16, z1: -6.5, nivel: 1.3, borde: { oeste: 4, este: 4, sur: 5, norte: 2.5 } },
];

/** 1 dentro de [desde, hasta]; baja suavemente a 0 en `antes` metros por debajo y `despues` metros por encima. */
const pesoEnTramo = (v, desde, hasta, antes, despues) => suave(desde - antes, desde, v) * (1 - suave(hasta, hasta + despues, v));

/** Altura del terreno: el relieve natural con el pueblo explanado. */
export function altura(x, z) {
  let h = alturaNatural(x, z);
  for (const { x0, x1, z0, z1, nivel, borde } of EXPLANACIONES) {
    const peso = pesoEnTramo(x, x0, x1, borde.oeste, borde.este) * pesoEnTramo(z, z0, z1, borde.sur, borde.norte);
    if (peso > 0) h += (nivel - h) * peso;
  }
  return h;
}

function aleatorio(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9, ...extra });

function malla(geo, material, { sombra = true } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = sombra;
  m.receiveShadow = true;
  return m;
}

function crearTerreno() {
  const geo = new THREE.PlaneGeometry(440, 340, 200, 150);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colores = [];
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = altura(x, z);
    pos.setY(i, h);
    if (h < -0.6) c.copy(COLORES.cauce);
    else if (h < 14) c.copy(COLORES.pasto).lerp(COLORES.ladera, h / 14);
    else c.copy(COLORES.ladera).lerp(COLORES.roca, Math.min(1, (h - 14) / 12));
    colores.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colores, 3));
  geo.computeVertexNormals();
  return malla(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }), { sombra: false });
}

function crearArboles(rand) {
  const posiciones = [];
  for (let k = 0; posiciones.length < 280 && k < 4000; k += 1) {
    const x = -170 + rand() * 340;
    const z = (rand() < 0.5 ? -1 : 1) * (9 + rand() * 105);
    const h = altura(x, z);
    if (Math.abs(x) < 30 && Math.abs(z) < 40) continue; // zona de la represa y casa de máquinas
    if (x > 26 && x < 80 && z > -18 && z < 34) continue; // pueblo
    if (x < 0 && h < 17) continue; // lo que inunda el embalse
    posiciones.push([x, h, z, 0.7 + rand() * 0.6]);
  }
  const copa = new THREE.InstancedMesh(new THREE.ConeGeometry(1.8, 5, 6), mat('#3f6b3a'), posiciones.length);
  const tronco = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.3, 1.4, 5), mat('#6b4f33'), posiciones.length);
  const m = new THREE.Matrix4();
  posiciones.forEach(([x, y, z, s], i) => {
    m.compose(new THREE.Vector3(x, y + 0.7 * s, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s));
    tronco.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(x, y + 3.6 * s, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s));
    copa.setMatrixAt(i, m);
  });
  copa.castShadow = true;
  const g = new THREE.Group();
  g.add(copa, tronco);
  return g;
}

// ---------- Pueblo: San Rafael del Río ----------
// Pueblo andino aguas abajo de la represa: calle principal junto al río, calles que suben por la
// ladera, plaza con iglesia y kiosco, casas en hilera de fachada encalada y teja de barro, y un
// barrio pequeño al otro lado del puente. Las luces (ventanas y faroles) se encienden al inaugurar.

const ANCHO_CALLE = 3;
const SOBRE_TERRENO = 0.25; // las superficies planas flotan un poco para no hundirse en el terreno
const CIMIENTO = 3; // las casas en ladera se apoyan en un zócalo que entra en la tierra

const CALLES = [
  [[28, 9], [78, 9]], // calle principal, junto al río
  [[32, 20], [74, 20]], // calle alta
  [[40, 9], [40, 26]], // carreras que suben a la loma
  [[60, 9], [60, 26]],
  [[34, -9], [74, -9]], // barrio al otro lado del puente
];
const PUENTE = { x: 48, desdeZ: -8, hastaZ: 8, ancho: 3.4 };
const PLAZA = { x: 50, z: 14.75, ancho: 12, fondo: 6.5 };
const IGLESIA = { x: 50, z: 26.5, ancho: 7, fondo: 11, alto: 7 };

/** Hileras de casas: z de la hilera, tramos [x inicial, x final] y hacia dónde mira la fachada. */
const HILERAS = [
  { z: 12.4, tramos: [[29, 38.3], [61.7, 78]], mira: -1 },
  { z: 16.6, tramos: [[29, 38.3], [61.7, 74]], mira: 1 },
  { z: 24, tramos: [[29, 38.3], [41.7, 47], [53.8, 58.4], [61.7, 76]], mira: -1 },
  { z: -13, tramos: [[35.5, 46.3], [49.7, 74]], mira: 1 },
];
const CASA = { frente: 4.4, fondo: 4.2, paso: 4.7, altoMin: 3, altoVariacion: 0.7 };
const FAROLES = [
  ...[31, 39, 47, 55, 63, 71].map((x) => [x, 7.2]),
  [PLAZA.x - 6.4, PLAZA.z - 3.5], [PLAZA.x + 6.4, PLAZA.z - 3.5],
  [PLAZA.x - 6.4, PLAZA.z + 3.5], [PLAZA.x + 6.4, PLAZA.z + 3.5],
  ...[40, 56, 68].map((x) => [x, -7.2]),
];

const COLORES_PUEBLO = {
  calle: '#8d8779',
  plaza: '#7fa35a',
  sendero: '#d8cfbd',
  teja: ['#a5533b', '#b4633f', '#94472f'],
  fachada: ['#f2efe6', '#f2efe6', '#f3e3b5', '#cfe3d4', '#f1d1c4', '#d7e4ee'],
  zocalo: ['#2f6f8f', '#9b3d2e', '#3f6b3a', '#c48a1a'],
  puerta: '#6b4a2f',
  vidrio: '#3b4650',
  poste: '#2e3a40',
  luz: { color: COLORES.ventana, emissive: COLORES.ventana, emissiveIntensity: 1.4 },
};

const elegir = (lista, rand) => lista[Math.floor(rand() * lista.length)];

/** Alturas del terreno en las esquinas y el centro de un rectángulo (para apoyar edificios en ladera). */
function alturasBajo(x, z, ancho, fondo) {
  const puntos = [[0, 0], [-1, -1], [-1, 1], [1, -1], [1, 1]];
  return puntos.map(([sx, sz]) => altura(x + (sx * ancho) / 2, z + (sz * fondo) / 2));
}
const cotaMinimaBajo = (...rect) => Math.min(...alturasBajo(...rect));
const cotaMaximaBajo = (...rect) => Math.max(...alturasBajo(...rect));

/** Ajusta cada vértice de una superficie horizontal a la altura del terreno. */
function pegarAlTerreno(geo) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) pos.setY(i, altura(pos.getX(i), pos.getZ(i)) + SOBRE_TERRENO);
  geo.computeVertexNormals();
  return geo;
}

/** Franja que sigue el terreno entre dos puntos (calles y senderos). */
function crearFranja([x0, z0], [x1, z1], ancho, material) {
  const largo = Math.hypot(x1 - x0, z1 - z0);
  const geo = new THREE.PlaneGeometry(largo, ancho, Math.ceil(largo / 1.5), 2);
  geo.rotateX(-Math.PI / 2);
  geo.rotateY(-Math.atan2(z1 - z0, x1 - x0));
  geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  return malla(pegarAlTerreno(geo), material, { sombra: false });
}

/** Techo a dos aguas: prisma triangular con la cumbrera a lo largo del eje x. */
function geometriaTejado(frente, fondo, alto) {
  const perfil = new THREE.Shape([new THREE.Vector2(-fondo / 2, 0), new THREE.Vector2(fondo / 2, 0), new THREE.Vector2(0, alto)]);
  const geo = new THREE.ExtrudeGeometry(perfil, { depth: frente, bevelEnabled: false });
  geo.translate(0, 0, -frente / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

const VENTANA = { lado: 0.9, marco: 0.14, separacion: 1.35 };
const PUERTA = { ancho: 0.95, alto: 1.9, marco: 0.12 };

/** Ventana con marco y alféizar. `sentido` = +1 en la fachada delantera (z local positiva), −1 en la trasera. */
function crearVentana(casa, x, y, cara, sentido, materiales, acento) {
  const { lado, marco } = VENTANA;
  const vidrio = malla(new THREE.BoxGeometry(lado, lado, 0.06), materiales.vidrio, { sombra: false });
  vidrio.position.set(x, y, cara + sentido * 0.03);
  const contorno = malla(new THREE.BoxGeometry(lado + 2 * marco, lado + 2 * marco, 0.05), acento, { sombra: false });
  contorno.position.set(x, y, cara);
  const alfeizar = malla(new THREE.BoxGeometry(lado + 0.4, 0.1, 0.24), acento, { sombra: false });
  alfeizar.position.set(x, y - lado / 2 - marco, cara + sentido * 0.1);
  casa.add(contorno, vidrio, alfeizar);
}

/** Puerta con marco, escalón y un pequeño alero encima. */
function crearPuerta(casa, cara, materiales, acento) {
  const { ancho, alto, marco } = PUERTA;
  const contorno = malla(new THREE.BoxGeometry(ancho + 2 * marco, alto + marco, 0.05), acento, { sombra: false });
  contorno.position.set(0, (alto + marco) / 2, cara);
  const hoja = malla(new THREE.BoxGeometry(ancho, alto, 0.06), materiales.puerta, { sombra: false });
  hoja.position.set(0, alto / 2, cara + 0.03);
  const escalon = malla(new THREE.BoxGeometry(ancho + 0.5, 0.2, 0.5), materiales.piedra, { sombra: false });
  escalon.position.set(0, 0.1, cara + 0.25);
  const alero = malla(new THREE.BoxGeometry(ancho + 0.7, 0.1, 0.6), materiales.puerta);
  alero.position.set(0, alto + 0.35, cara + 0.3);
  alero.rotation.x = 0.18;
  casa.add(contorno, hoja, escalon, alero);
}

/**
 * Fachadas de la casa: adelante dos ventanas y la puerta; atrás dos ventanas.
 * Marcos y alféizares van del color del zócalo, como en los pueblos de la región.
 * Devuelve las posiciones locales de las ventanas delanteras (se encienden al inaugurar).
 */
function abrirFachada(casa, alto, materiales, acento) {
  const cara = CASA.fondo / 2 + 0.03;
  const y = alto * 0.55;
  const columnas = [-VENTANA.separacion, VENTANA.separacion];
  for (const sentido of [1, -1]) {
    for (const x of columnas) crearVentana(casa, x, y, sentido * cara, sentido, materiales, acento);
  }
  crearPuerta(casa, cara, materiales, acento);
  return columnas.map((x) => new THREE.Vector3(x, y, cara + 0.07));
}

function crearCasa(x, z, mira, rand, materiales) {
  const alto = CASA.altoMin + rand() * CASA.altoVariacion;
  const casa = new THREE.Group();
  casa.position.set(x, altura(x, z), z);
  casa.rotation.y = mira > 0 ? 0 : Math.PI;
  const cuerpo = malla(new THREE.BoxGeometry(CASA.frente, alto + CIMIENTO, CASA.fondo), mat(elegir(COLORES_PUEBLO.fachada, rand)));
  cuerpo.position.y = (alto - CIMIENTO) / 2;
  const acento = mat(elegir(COLORES_PUEBLO.zocalo, rand));
  const zocalo = malla(new THREE.BoxGeometry(CASA.frente + 0.06, 0.7, CASA.fondo + 0.06), acento, { sombra: false });
  zocalo.position.y = 0.35;
  const tejado = malla(materiales.geoTejado, mat(elegir(COLORES_PUEBLO.teja, rand)));
  tejado.position.y = alto;
  casa.add(cuerpo, zocalo, tejado);
  const ventanas = abrirFachada(casa, alto, materiales, acento);
  casa.updateMatrix();
  return { casa, ventanas: ventanas.map((v) => v.applyMatrix4(casa.matrix)), rotacion: casa.rotation.y };
}

function crearIglesia(materiales) {
  const { x, z, ancho, fondo, alto } = IGLESIA;
  const base = altura(x, z - fondo / 2);
  const iglesia = new THREE.Group();
  iglesia.position.set(x, base, z);
  iglesia.rotation.y = Math.PI; // la fachada mira a la plaza
  const blanco = mat('#f4f1ea');
  const nave = malla(new THREE.BoxGeometry(ancho, alto + CIMIENTO * 2, fondo), blanco);
  nave.position.y = (alto - CIMIENTO * 2) / 2;
  const tejado = malla(geometriaTejado(fondo + 0.6, ancho + 0.8, 2.6), mat(COLORES_PUEBLO.teja[0]));
  tejado.rotation.y = Math.PI / 2;
  tejado.position.y = alto;
  const torre = malla(new THREE.BoxGeometry(2.6, alto + 7 + CIMIENTO, 2.6), blanco);
  torre.position.set(ancho / 2 - 1.3, (alto + 7 - CIMIENTO) / 2, fondo / 2 - 1.3);
  const cupula = malla(new THREE.ConeGeometry(2.1, 3, 4), mat(COLORES_PUEBLO.teja[2]));
  cupula.rotation.y = Math.PI / 4;
  cupula.position.set(ancho / 2 - 1.3, alto + 7 + 1.5, fondo / 2 - 1.3);
  const portal = malla(new THREE.BoxGeometry(1.8, 3, 0.1), materiales.puerta, { sombra: false });
  portal.position.set(-0.8, 1.5, fondo / 2 + 0.05);
  iglesia.add(nave, tejado, torre, cupula, portal);
  return iglesia;
}

function crearPlaza() {
  const { x, z, ancho, fondo } = PLAZA;
  const plaza = new THREE.Group();
  const prado = new THREE.PlaneGeometry(ancho, fondo, 12, 7);
  prado.rotateX(-Math.PI / 2);
  prado.translate(x, 0, z);
  const materialSendero = mat(COLORES_PUEBLO.sendero, { polygonOffset: true, polygonOffsetFactor: -2 });
  plaza.add(
    malla(pegarAlTerreno(prado), mat(COLORES_PUEBLO.plaza, { polygonOffset: true, polygonOffsetFactor: -1 }), { sombra: false }),
    crearFranja([x - ancho / 2, z], [x + ancho / 2, z], 1.2, materialSendero),
    crearFranja([x, z - fondo / 2], [x, z + fondo / 2], 1.2, materialSendero),
  );
  const kiosco = new THREE.Group();
  kiosco.position.set(x, altura(x, z) + SOBRE_TERRENO, z);
  const piso = malla(new THREE.CylinderGeometry(1.7, 1.7, 0.4, 8), mat('#e9e4d8'));
  piso.position.y = 0.2;
  const techo = malla(new THREE.ConeGeometry(2, 1.3, 8), mat(COLORES_PUEBLO.teja[1]));
  techo.position.y = 2.9;
  for (let k = 0; k < 4; k += 1) {
    const columna = malla(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 5), mat('#f4f1ea'));
    columna.position.set(1.3 * Math.cos((k * Math.PI) / 2 + Math.PI / 4), 1.4, 1.3 * Math.sin((k * Math.PI) / 2 + Math.PI / 4));
    kiosco.add(columna);
  }
  kiosco.add(piso, techo);
  plaza.add(kiosco);
  for (const [dx, dz] of [[-3.8, -1.8], [3.8, -1.8], [-3.8, 1.8], [3.8, 1.8]]) {
    const [ax, az] = [x + dx, z + dz];
    const arbol = new THREE.Group();
    arbol.position.set(ax, altura(ax, az), az);
    const tronco = malla(new THREE.CylinderGeometry(0.18, 0.24, 1.6, 5), mat('#6b4f33'));
    tronco.position.y = 0.8;
    const copa = malla(new THREE.IcosahedronGeometry(1.5, 0), mat('#4f7a3a'));
    copa.position.y = 2.4;
    arbol.add(tronco, copa);
    plaza.add(arbol);
  }
  return plaza;
}

function crearPuente() {
  const { x, desdeZ, hastaZ, ancho } = PUENTE;
  const largo = hastaZ - desdeZ;
  const y = Math.max(altura(x, desdeZ), altura(x, hastaZ)) + SOBRE_TERRENO - 0.25; // tablero al ras de las calles
  const puente = new THREE.Group();
  const concreto = mat(COLORES.concreto);
  const tablero = malla(new THREE.BoxGeometry(ancho, 0.5, largo), concreto);
  tablero.position.set(x, y, 0);
  puente.add(tablero);
  for (const lado of [-1, 1]) {
    const baranda = malla(new THREE.BoxGeometry(0.15, 0.8, largo), mat(COLORES.concretoOscuro));
    baranda.position.set(x + lado * (ancho / 2 - 0.1), y + 0.6, 0);
    const pila = malla(new THREE.BoxGeometry(ancho * 0.8, y + 2.5, 0.9), concreto);
    pila.position.set(x, (y - 2.5) / 2, lado * 3.5);
    puente.add(baranda, pila);
  }
  return puente;
}

/** Postes de alumbrado: el poste siempre está; la bombilla pertenece a las luces del pueblo. */
function crearFaroles(luces) {
  const postes = new THREE.Group();
  const material = mat(COLORES_PUEBLO.poste);
  const bombilla = new THREE.MeshStandardMaterial(COLORES_PUEBLO.luz);
  for (const [x, z] of FAROLES) {
    const y = altura(x, z);
    const poste = malla(new THREE.CylinderGeometry(0.1, 0.13, 3.2, 5), material);
    poste.position.set(x, y + 1.6, z);
    postes.add(poste);
    const luz = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), bombilla);
    luz.position.set(x, y + 3.35, z);
    luces.add(luz);
  }
  return postes;
}

function crearPueblo(rand) {
  const pueblo = new THREE.Group();
  const ventanas = new THREE.Group();
  const materiales = {
    vidrio: mat(COLORES_PUEBLO.vidrio),
    puerta: mat(COLORES_PUEBLO.puerta),
    piedra: mat(COLORES_PUEBLO.sendero),
    geoTejado: geometriaTejado(CASA.frente + 0.5, CASA.fondo + 0.7, 1.5),
  };
  const materialCalle = mat(COLORES_PUEBLO.calle, { polygonOffset: true, polygonOffsetFactor: -1 });
  const materialLuz = new THREE.MeshStandardMaterial(COLORES_PUEBLO.luz);

  CALLES.forEach(([desde, hasta]) => pueblo.add(crearFranja(desde, hasta, ANCHO_CALLE, materialCalle)));
  pueblo.add(crearPlaza(), crearIglesia(materiales), crearPuente(), crearFaroles(ventanas));

  for (const { z, tramos, mira } of HILERAS) {
    for (const [desde, hasta] of tramos) {
      for (let x = desde + CASA.frente / 2; x + CASA.frente / 2 <= hasta; x += CASA.paso) {
        const { casa, ventanas: posiciones, rotacion } = crearCasa(x, z, mira, rand, materiales);
        pueblo.add(casa);
        for (const posicion of posiciones) {
          const luz = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.04), materialLuz);
          luz.position.copy(posicion);
          luz.rotation.y = rotacion;
          ventanas.add(luz);
        }
      }
    }
  }
  return { pueblo, ventanas };
}

// ---------- Piezas de la obra ----------
function crearEstacas() {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.18, 0.18, 2.4, 6);
  const punta = new THREE.ConeGeometry(0.35, 0.6, 6);
  const amarillo = mat(COLORES.marca);
  const rojo = mat('#c0472f');
  const puntos = [];
  const borde = (x0, z0, x1, z1, n) => {
    for (let i = 0; i < n; i += 1) puntos.push([x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n]);
  };
  borde(-14, -26, 14, -26, 7);
  borde(14, -26, 14, 26, 12);
  borde(14, 26, -14, 26, 7);
  borde(-14, 26, -14, -26, 12);
  for (const [x, z] of puntos) {
    const y = altura(x, z);
    const e = malla(geo, amarillo);
    e.position.set(x, y + 1.2, z);
    const p = malla(punta, rojo);
    p.position.set(x, y + 2.7, z);
    g.add(e, p);
  }
  return g;
}

function crearLindero() {
  const pts = [];
  const tramo = (x0, z0, x1, z1) => {
    for (let i = 0; i <= 40; i += 1) {
      const x = x0 + ((x1 - x0) * i) / 40;
      const z = z0 + ((z1 - z0) * i) / 40;
      pts.push(new THREE.Vector3(x, altura(x, z) + 0.35, z));
    }
  };
  tramo(-14, -26, 14, -26);
  tramo(14, -26, 14, 26);
  tramo(14, 26, -14, 26);
  tramo(-14, 26, -14, -26);
  const g = new THREE.Group();
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: COLORES.marca })));
  // Franjas de Riemann sobre el lote (guiño al capítulo 1).
  for (let i = 1; i < 6; i += 1) {
    const x = -14 + (28 * i) / 6;
    const linea = [];
    for (let k = 0; k <= 30; k += 1) {
      const z = -26 + (52 * k) / 30;
      linea.push(new THREE.Vector3(x, altura(x, z) + 0.3, z));
    }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(linea), new THREE.LineDashedMaterial({ color: COLORES.marca, dashSize: 1.2, gapSize: 0.8 })).computeLineDistances());
  }
  return g;
}

const ESCALA_DRON = 3; // a la distancia del visor, un dron a escala real sería un punto
const VELOCIDAD_HELICES = 18; // radianes por segundo

/** Dron de topografía: cuerpo amarillo de obra, cuatro brazos con hélices que giran, patas y cámara. */
function crearDron() {
  const g = new THREE.Group();
  const modelo = new THREE.Group();
  modelo.scale.setScalar(ESCALA_DRON);
  g.add(modelo);
  const oscuro = mat('#28333b');
  const cuerpo = malla(new THREE.BoxGeometry(1.4, 0.45, 1.4), mat(COLORES.marca));
  const tapa = malla(new THREE.BoxGeometry(0.9, 0.2, 0.9), oscuro);
  tapa.position.y = 0.32;
  modelo.add(cuerpo, tapa);
  const helices = [];
  for (const [dx, dz] of [[1.2, 1.2], [-1.2, 1.2], [1.2, -1.2], [-1.2, -1.2]]) {
    const brazo = malla(new THREE.BoxGeometry(Math.hypot(dx, dz), 0.14, 0.18), oscuro);
    brazo.position.set(dx / 2, 0.1, dz / 2);
    brazo.rotation.y = -Math.atan2(dz, dx);
    const motor = malla(new THREE.CylinderGeometry(0.18, 0.18, 0.3, 10), oscuro);
    motor.position.set(dx, 0.2, dz);
    const helice = malla(new THREE.BoxGeometry(1.5, 0.04, 0.16), mat('#eef3f5'), { sombra: false });
    helice.position.set(dx, 0.38, dz);
    helices.push(helice);
    modelo.add(brazo, motor, helice);
  }
  for (const dx of [-0.5, 0.5]) {
    const pata = malla(new THREE.BoxGeometry(0.08, 0.08, 1.4), oscuro);
    pata.position.set(dx, -0.45, 0);
    modelo.add(pata);
  }
  const camara = malla(new THREE.SphereGeometry(0.22, 10, 8), oscuro);
  camara.position.set(0, -0.32, 0.45);
  const luz = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshStandardMaterial({ color: '#ff5a3c', emissive: '#ff5a3c' }));
  luz.position.set(0, 0.1, -0.72);
  modelo.add(camara, luz);
  g.userData.animar = (t) => {
    g.position.set(Math.cos(t * 0.5) * 16, 22 + Math.sin(t * 1.3) * 0.8, Math.sin(t * 0.5) * 20);
    g.rotation.y = -t * 0.5;
    helices.forEach((h, i) => { h.rotation.y = t * VELOCIDAD_HELICES * (i % 2 ? 1 : -1); });
  };
  return g;
}

function crearContenedores() {
  const g = new THREE.Group();
  const contenedores = [[17, -14, 0.1, '#c4562c'], [17, -19, 0.1, '#2f6f8f'], [24, -16, 1.4, COLORES.marca]];
  for (const [x, z, rot, color] of contenedores) {
    const c = malla(new THREE.BoxGeometry(6, 2.6, 2.4), mat(color));
    c.position.set(x, altura(x, z) + 1.3, z);
    c.rotation.y = rot;
    g.add(c);
  }
  return g;
}

/** Pilas de arena y grava para el concreto del campamento. */
function crearMateriales() {
  const g = new THREE.Group();
  for (const [x, z, color] of [[25, -10, '#8a7a62'], [28, -13, '#a4a49c'], [21, -8, '#8a7a62']]) {
    const pila = malla(new THREE.ConeGeometry(2.2, 2, 7), mat(color));
    pila.position.set(x, altura(x, z) + 1, z);
    g.add(pila);
  }
  return g;
}

/** Galpón del taller de herramientas: muros claros y techo metálico a dos aguas. */
function crearTaller() {
  const g = new THREE.Group();
  const x = 27;
  const z = -24;
  const base = altura(x, z);
  const cuerpo = malla(new THREE.BoxGeometry(9, 4, 6), mat('#ded8c9'));
  cuerpo.position.set(x, base + 2, z);
  const techo = malla(new THREE.CylinderGeometry(0.01, 4.6, 2.2, 4, 1), mat('#6b7f8c'));
  techo.scale.set(1.45, 1, 1);
  techo.rotation.y = Math.PI / 4;
  techo.position.set(x, base + 5.1, z);
  const porton = malla(new THREE.BoxGeometry(3, 2.8, 0.2), mat(COLORES.concretoOscuro));
  porton.position.set(x, base + 1.4, z + 3.05);
  g.add(cuerpo, techo, porton);
  g.rotation.y = 0.1;
  return g;
}

const GRUA = { x: 9, z: -11, alto: 32, radioGancho: 18, cableMaximo: 16, altoCarga: 1.2, holgura: 2 };

function crearGrua() {
  const { x, z, alto, radioGancho, cableMaximo, altoCarga, holgura } = GRUA;
  const g = new THREE.Group();
  const base = altura(x, z);
  const amarillo = mat(COLORES.marca);
  const torre = malla(new THREE.BoxGeometry(1.3, alto, 1.3), amarillo);
  torre.position.set(x, base + alto / 2, z);
  const giro = new THREE.Group();
  giro.position.set(x, base + alto, z);
  const pluma = malla(new THREE.BoxGeometry(28, 0.9, 0.9), amarillo);
  pluma.position.x = 9;
  const contra = malla(new THREE.BoxGeometry(2.2, 1.6, 1.6), mat(COLORES.concretoOscuro));
  contra.position.x = -4.6;
  const cabina = malla(new THREE.BoxGeometry(1.6, 1.4, 1.6), mat('#e8e2d4'));
  cabina.position.set(0.6, -1.2, 0);
  const cable = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(radioGancho, 0, 0), new THREE.Vector3(radioGancho, -cableMaximo, 0)]),
    new THREE.LineBasicMaterial({ color: '#28333b' }),
  );
  const carga = malla(new THREE.BoxGeometry(2, altoCarga, 2), mat(COLORES.concreto));
  giro.add(pluma, contra, cabina, cable, carga);
  g.add(torre, giro);

  /** Largo del cable: el gancho sube la carga cuando la pluma pasa sobre terreno alto, para que nunca toque la loma. */
  function largoDelCable(angulo) {
    const xCarga = x + radioGancho * Math.cos(angulo);
    const zCarga = z - radioGancho * Math.sin(angulo);
    const libre = alto + base - altura(xCarga, zCarga) - altoCarga - holgura;
    return Math.max(1, Math.min(cableMaximo, libre));
  }

  g.userData.animar = (t) => {
    const angulo = Math.sin(t * 0.25) * 1.1 + 0.4;
    giro.rotation.y = angulo;
    const largo = largoDelCable(angulo);
    cable.geometry.attributes.position.setY(1, -largo);
    cable.geometry.attributes.position.needsUpdate = true;
    carga.position.set(radioGancho, -largo - altoCarga / 2, 0);
  };
  g.userData.animar(0);
  return g;
}

/** Excavadora junto al eje del muro y montículos de la tierra removida. */
const ESCALA_MAQUINARIA = 1.6; // la maquinaria se exagera un poco para que se lea a la distancia del visor

function crearExcavacion() {
  const g = new THREE.Group();
  const [x, z] = [7, -9];
  const base = altura(x, z);
  const amarillo = mat(COLORES.marca);
  const oruga = mat('#2e3438');
  const maquina = new THREE.Group();
  maquina.position.set(x, base, z);
  maquina.rotation.y = -0.6;
  maquina.scale.setScalar(ESCALA_MAQUINARIA);
  for (const lado of [-1, 1]) {
    const cadena = malla(new THREE.BoxGeometry(4, 0.9, 0.9), oruga);
    cadena.position.set(0, 0.45, lado * 1.1);
    maquina.add(cadena);
  }
  const cuerpo = malla(new THREE.BoxGeometry(3, 1.3, 2.4), amarillo);
  cuerpo.position.y = 1.55;
  const cabina = malla(new THREE.BoxGeometry(1.3, 1.3, 1.2), mat('#cfd8d6'));
  cabina.position.set(-0.6, 2.8, 0.5);
  const brazo = malla(new THREE.BoxGeometry(3.6, 0.45, 0.45), amarillo);
  brazo.position.set(2.2, 3, -0.3);
  brazo.rotation.z = 0.55;
  const antebrazo = malla(new THREE.BoxGeometry(2.6, 0.4, 0.4), amarillo);
  antebrazo.position.set(4.1, 2.5, -0.3);
  antebrazo.rotation.z = -0.9;
  const cucharon = malla(new THREE.BoxGeometry(0.9, 0.8, 1), oruga);
  cucharon.position.set(4.8, 1.3, -0.3);
  maquina.add(cuerpo, cabina, brazo, antebrazo, cucharon);
  g.add(maquina);
  for (const [mx, mz, radio] of [[2.5, -13, 2.4], [9, -15, 1.9], [4, -17, 1.6]]) {
    const monticulo = malla(new THREE.ConeGeometry(radio, radio * 0.9, 7), mat('#7a5c3e'));
    monticulo.position.set(mx, altura(mx, mz) + radio * 0.4, mz);
    g.add(monticulo);
  }
  return g;
}

/** Estación topográfica en su trípode y limnímetro (regla de nivel) dentro del río. */
function crearInstrumentos() {
  const g = new THREE.Group();
  const [x, z] = [9, 10];
  const base = altura(x, z);
  const pata = new THREE.CylinderGeometry(0.06, 0.06, 2.2, 4);
  const metal = mat('#3d4b55');
  for (let k = 0; k < 3; k += 1) {
    const angulo = (k * 2 * Math.PI) / 3;
    const p = malla(pata, metal, { sombra: false });
    p.position.set(x + 0.45 * Math.cos(angulo), base + 1, z + 0.45 * Math.sin(angulo));
    p.rotation.set(0.22 * Math.sin(angulo), 0, -0.22 * Math.cos(angulo));
    g.add(p);
  }
  const estacion = malla(new THREE.BoxGeometry(0.6, 0.7, 0.5), mat(COLORES.marca));
  estacion.position.set(x, base + 2.3, z);
  g.add(estacion);
  g.children.forEach((pieza) => {
    pieza.position.sub(new THREE.Vector3(x, base, z)).multiplyScalar(ESCALA_MAQUINARIA).add(new THREE.Vector3(x, base, z));
    pieza.scale.multiplyScalar(ESCALA_MAQUINARIA);
  });
  // Limnímetro: franjas rojas y blancas de 0,5 m para leer el nivel del agua.
  const [lx, lz] = [12, 3.8];
  for (let k = 0; k < 10; k += 1) {
    const franja = malla(new THREE.BoxGeometry(0.3, 0.5, 0.12), mat(k % 2 === 0 ? '#c43b2b' : '#f4f1ea'), { sombra: false });
    franja.position.set(lx, -1.75 + k * 0.5, lz);
    g.add(franja);
  }
  return g;
}

/** Armadura: varillas de acero y pernos de anclaje que asoman antes del vaciado. */
function crearArmadura() {
  const g = new THREE.Group();
  const varilla = new THREE.CylinderGeometry(0.1, 0.1, 4, 4);
  const acero = mat('#6d5a4a');
  for (let z = -14; z <= 14; z += 2) {
    for (const x of [-2, 2]) {
      const v = malla(varilla, acero, { sombra: false });
      v.position.set(x, 1, z); // asoman sobre el agua del cauce
      g.add(v);
    }
  }
  return g;
}

/** Losa de cimentación vaciada en el cauce. */
function crearCimientos() {
  const g = new THREE.Group();
  const losa = malla(new THREE.BoxGeometry(16, 1.6, 34), mat(COLORES.concretoOscuro));
  losa.position.set(0, -1.2, 0); // su cara superior queda medio metro sobre el agua del río
  g.add(losa);
  return g;
}

function crearMuro() {
  const g = new THREE.Group();
  const cuerpo = malla(new THREE.BoxGeometry(6, 1, 76), mat(COLORES.concreto));
  g.add(cuerpo);
  g.userData.cuerpo = cuerpo;
  return g;
}

// ---------- Conducción del agua: bocatoma → canal → tanque de carga → tubería → casa de máquinas ----------
// Todo queda aguas abajo del muro (x > 3), donde el embalse no inunda, salvo la bocatoma, que toma el agua
// en la cara del embalse por debajo de su nivel final (15 m). El canal baja con pendiente suave, nunca sube.

const NIVEL_FINAL_EMBALSE = 15;
const CASA_MAQUINAS = { x: 21, z: 13 };
const TANQUE = { x: 8, z: 21.5, radio: 4.2, alto: 10, base: 13.4 };
const CANAL = {
  z: 21.3,
  desdeX: -3.5, // atraviesa el estribo del muro
  hastaX: TANQUE.x - TANQUE.radio,
  cotaInicio: 14, // cota del fondo: el agua del canal queda bajo el nivel final del embalse
  cotaFin: 13.8,
  tramos: 6,
  ancho: 3,
  alto: 1.3,
  grosor: 0.3,
  holguraApoyo: 0.3, // si el fondo queda más alto que esto sobre el terreno, el tramo lleva un apoyo
};
const AGUA_EN_CANAL = 0.8; // altura del agua sobre el fondo del canal

const cotaCanal = (x) =>
  CANAL.cotaInicio + ((x - CANAL.desdeX) / (CANAL.hastaX - CANAL.desdeX)) * (CANAL.cotaFin - CANAL.cotaInicio);

function tramoDeCanal(x, largo, materiales) {
  const { z, ancho, alto, grosor, holguraApoyo } = CANAL;
  const y = cotaCanal(x);
  const tramo = new THREE.Group();
  const fondo = malla(new THREE.BoxGeometry(largo, grosor, ancho), materiales.concreto);
  fondo.position.set(x, y, z);
  tramo.add(fondo);
  for (const lado of [-1, 1]) {
    const pared = malla(new THREE.BoxGeometry(largo, alto, grosor), materiales.concreto);
    pared.position.set(x, y + alto / 2, z + lado * (ancho - grosor) / 2);
    tramo.add(pared);
  }
  const suelo = altura(x, z);
  if (y - suelo > holguraApoyo) {
    const apoyo = malla(new THREE.BoxGeometry(0.8, y - suelo + 1, ancho * 0.7), materiales.apoyo);
    apoyo.position.set(x, (y + suelo - 1) / 2, z);
    tramo.add(apoyo);
  }
  return tramo;
}

/** Bocatoma en la cara del embalse: una caja con rejilla que queda medio sumergida cuando el embalse se llena. */
function crearBocatoma(materiales) {
  const x = CANAL.desdeX - 1.4;
  const suelo = altura(x, CANAL.z);
  const tope = NIVEL_FINAL_EMBALSE + 1.2;
  const bocatoma = new THREE.Group();
  const cuerpo = malla(new THREE.BoxGeometry(2.4, tope - suelo + 1, CANAL.ancho + 1), materiales.apoyo);
  cuerpo.position.set(x, (tope + suelo - 1) / 2, CANAL.z);
  const rejilla = malla(new THREE.BoxGeometry(0.2, 1.6, CANAL.ancho - 0.4), mat(COLORES.acero));
  rejilla.position.set(x - 1.25, cotaCanal(CANAL.desdeX) + 0.8, CANAL.z);
  bocatoma.add(cuerpo, rejilla);
  return bocatoma;
}

function crearCanal() {
  const g = new THREE.Group();
  const materiales = {
    concreto: mat(COLORES.concreto),
    apoyo: mat(COLORES.concretoOscuro),
    agua: mat(COLORES.agua, { transparent: true, opacity: 0.85, roughness: 0.2 }),
  };
  const largo = (CANAL.hastaX - CANAL.desdeX) / CANAL.tramos;
  for (let i = 0; i < CANAL.tramos; i += 1) g.add(tramoDeCanal(CANAL.desdeX + largo * (i + 0.5), largo, materiales));
  g.add(crearBocatoma(materiales));

  // El agua solo corre por el canal cuando el embalse llega a la bocatoma (central en operación).
  const largoTotal = CANAL.hastaX - CANAL.desdeX;
  const agua = malla(new THREE.BoxGeometry(largoTotal, 0.12, CANAL.ancho - 2 * CANAL.grosor), materiales.agua, { sombra: false });
  const xMedio = (CANAL.desdeX + CANAL.hastaX) / 2;
  agua.position.set(xMedio, cotaCanal(xMedio) + AGUA_EN_CANAL, CANAL.z);
  agua.rotation.z = Math.atan2(CANAL.cotaFin - CANAL.cotaInicio, largoTotal);
  agua.visible = false;
  g.add(agua);
  g.userData.agua = agua;
  return g;
}

function crearCompuertas() {
  const g = new THREE.Group();
  for (const z of [-7, 0, 7]) {
    const marco = malla(new THREE.BoxGeometry(1.2, 4.6, 5.2), mat(COLORES.acero));
    marco.position.set(-3.3, 14.2, z);
    const hoja = malla(new THREE.BoxGeometry(0.6, 3.6, 4.2), mat('#c0472f'));
    hoja.position.set(-3.8, 14, z);
    g.add(marco, hoja);
  }
  const baranda = malla(new THREE.BoxGeometry(0.3, 1, 76), mat(COLORES.acero));
  baranda.position.set(2.8, 16, 0); // corona del muro: base −2,5 + 18 m
  g.add(baranda);
  return g;
}

function crearVertedero() {
  const g = new THREE.Group();
  const largo = Math.hypot(12, 17);
  const rampa = malla(new THREE.BoxGeometry(largo, 0.5, 9), mat('#dfe9ef', { transparent: true, opacity: 0.85, roughness: 0.3 }), { sombra: false });
  rampa.position.set(3 + 6, 15.5 - 8.5, 0);
  rampa.rotation.z = -Math.atan2(17, 12);
  const espuma = malla(new THREE.CylinderGeometry(5, 6, 1.2, 10), mat('#eef6f9', { transparent: true, opacity: 0.8 }), { sombra: false });
  espuma.position.set(16, -1, 0);
  g.add(rampa, espuma);
  return g;
}

const PEDESTAL_TANQUE = 9; // metros de pedestal bajo el tanque: la ladera es empinada y el lado de abajo quedaría en el aire

/** Tanque de carga al final del canal, sobre un pedestal de concreto que baja hasta la ladera. */
function crearTanque() {
  const { x, z, radio, alto, base } = TANQUE;
  const g = new THREE.Group();
  const pedestal = malla(new THREE.CylinderGeometry(radio + 0.4, radio + 0.8, PEDESTAL_TANQUE, 24), mat(COLORES.concretoOscuro));
  pedestal.position.set(x, base - PEDESTAL_TANQUE / 2, z);
  const cuerpo = malla(new THREE.CylinderGeometry(radio, radio, alto, 24), mat('#d4d8d0'));
  cuerpo.position.set(x, base + alto / 2, z);
  const anillo = malla(new THREE.CylinderGeometry(radio + 0.2, radio + 0.2, 0.6, 24), mat(COLORES.techo));
  anillo.position.set(x, base + alto * 0.75, z);
  const tapa = malla(new THREE.ConeGeometry(radio + 0.3, 1.8, 24), mat(COLORES.techo));
  tapa.position.set(x, base + alto + 0.9, z);
  g.add(pedestal, cuerpo, anillo, tapa);
  return g;
}

/** Tubería de presión: baja por la ladera desde el pie del tanque hasta el costado de la casa de máquinas. */
function crearTuberia() {
  const pts = [];
  const desde = { x: TANQUE.x + 1, z: TANQUE.z - TANQUE.radio - 0.4 };
  const hasta = { x: CASA_MAQUINAS.x - 7.6, z: CASA_MAQUINAS.z - 3 };
  for (let i = 0; i <= 24; i += 1) {
    const t = i / 24;
    const x = desde.x + (hasta.x - desde.x) * t;
    const z = desde.z + (hasta.z - desde.z) * t;
    pts.push(new THREE.Vector3(x, altura(x, z) + 2.6, z));
  }
  const acero = mat('#2b3a44', { roughness: 0.45, metalness: 0.4 });
  const tubo = malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 1.1, 12), acero);
  const g = new THREE.Group();
  g.add(tubo);
  // Apoyos de concreto bajo la tubería.
  for (let i = 3; i < 24; i += 5) {
    const p = pts[i];
    const apoyo = malla(new THREE.BoxGeometry(1.6, 2.6, 1.6), mat(COLORES.concretoOscuro));
    apoyo.position.set(p.x, p.y - 1.9, p.z);
    g.add(apoyo);
  }
  return g;
}

/** Desplazamientos en x de los tres grupos turbina-generador respecto al centro de la casa de máquinas. */
const GRUPOS_TURBINA = [-3.6, 0, 3.6];

function crearCasaMaquinas() {
  const { x, z } = CASA_MAQUINAS;
  const y = altura(x, z);
  const g = new THREE.Group();
  const cuerpo = malla(new THREE.BoxGeometry(14, 7, 9), mat('#e4e7e0'));
  cuerpo.position.set(x, y + 3.5, z);
  // Cimentación y subestructura de turbinas en un solo bloque: va del fondo de la casa hasta la cara que mira al río
  // (bajo los generadores) y baja hasta el punto más bajo del terreno que cubre, porque la ladera cae hacia el río.
  const caraRio = z - 8.1;
  const caraFondo = z + 4.6;
  const largo = caraFondo - caraRio;
  const centroZ = (caraFondo + caraRio) / 2;
  const fondoCimiento = cotaMinimaBajo(x, centroZ, 14, largo) - 1;
  const cimiento = malla(new THREE.BoxGeometry(14.2, y - fondoCimiento, largo), mat(COLORES.concretoOscuro));
  cimiento.position.set(x, (y + fondoCimiento) / 2, centroZ);
  g.add(cimiento);
  const techo = malla(new THREE.BoxGeometry(15, 0.9, 10), mat('#5b4a63')); // contrasta con el río
  techo.position.set(x, y + 7.4, z);
  g.add(cuerpo, techo);
  for (const dx of GRUPOS_TURBINA) {
    const generador = malla(new THREE.CylinderGeometry(1.4, 1.4, 2.6, 14), mat(COLORES.marca));
    generador.position.set(x + dx, y + 1.3, z - 5.8);
    g.add(generador);
  }
  g.add(crearDescarga(x, caraRio));
  return g;
}

/** Descarga: el agua sale por las bocas de los tubos de aspiración, al pie de la subestructura, y baja por una losa hasta el río. */
function crearDescarga(x, caraRio) {
  const g = new THREE.Group();
  const ancho = 12;
  const hastaZ = caraRio - 3.2; // termina dentro del cauce, bajo la lámina del río
  const losa = crearFranja([x, caraRio], [x, hastaZ], ancho + 1.2, mat(COLORES.concretoOscuro));
  const agua = crearFranja([x, caraRio - 0.05], [x, hastaZ], ancho, mat(COLORES.agua, { roughness: 0.25, transparent: true, opacity: 0.85 }));
  agua.position.y = 0.08; // la lámina de agua va sobre la losa
  g.add(losa, agua);
  const piso = altura(x, caraRio) + SOBRE_TERRENO;
  for (const dx of GRUPOS_TURBINA) {
    const boca = malla(new THREE.BoxGeometry(2.2, 1.3, 0.12), mat('#1c262b'), { sombra: false });
    boca.position.set(x + dx, piso + 0.65, caraRio - 0.06);
    g.add(boca);
  }
  return g;
}

/** Subestación detrás de la casa de máquinas: eleva el voltaje antes de que la energía salga por la línea. */
const SUBESTACION = { x: 22, z: 20.2, ancho: 6.4, fondo: 3.6 };

function crearSubestacion() {
  const { x, z, ancho, fondo } = SUBESTACION;
  const base = cotaMaximaBajo(x, z, ancho, fondo) + 0.2;
  const pedestal = base - cotaMinimaBajo(x, z, ancho, fondo) + 1; // el pedestal llega hasta el suelo en todas las esquinas
  const g = new THREE.Group();
  const losa = malla(new THREE.BoxGeometry(ancho, pedestal, fondo), mat(COLORES.concretoOscuro));
  losa.position.set(x, base - pedestal / 2, z);
  g.add(losa);
  const acero = mat(COLORES.acero);
  const porcelana = mat('#d9d4c7');
  for (const dx of [-1.6, 1.6]) {
    const transformador = malla(new THREE.BoxGeometry(1.8, 1.8, 1.5), acero);
    transformador.position.set(x + dx, base + 0.9, z);
    g.add(transformador);
    for (const dz of [-0.45, 0, 0.45]) {
      const aislador = malla(new THREE.CylinderGeometry(0.12, 0.16, 0.8, 8), porcelana);
      aislador.position.set(x + dx, base + 2.2, z + dz);
      g.add(aislador);
    }
  }
  // Pórtico de salida hacia la primera torre.
  for (const dx of [-ancho / 2 + 0.3, ancho / 2 - 0.3]) {
    const poste = malla(new THREE.BoxGeometry(0.3, 4.2, 0.3), acero);
    poste.position.set(x + dx, base + 2.1, z + fondo / 2 - 0.3);
    g.add(poste);
  }
  const viga = malla(new THREE.BoxGeometry(ancho - 0.3, 0.3, 0.3), acero);
  viga.position.set(x, base + 4.2, z + fondo / 2 - 0.3);
  g.add(viga);
  return g;
}

const TORRES = [[30, 29], [42, 33], [55, 33], [70, 29]];

function cimaTorre([x, z]) {
  return new THREE.Vector3(x, altura(x, z) + 13, z);
}

function crearTorres() {
  const g = new THREE.Group();
  const acero = mat('#8a949a');
  for (const p of TORRES) {
    const [x, z] = p;
    const y = altura(x, z);
    const poste = malla(new THREE.CylinderGeometry(0.25, 1.3, 14, 4), acero);
    poste.position.set(x, y + 7, z);
    const brazo = malla(new THREE.BoxGeometry(0.4, 0.4, 6), acero);
    brazo.position.set(x, y + 13, z);
    g.add(poste, brazo);
  }
  return g;
}

/** Cable entre torres: parábola con flecha (aprox. de catenaria; su longitud es una longitud de arco). */
function crearCable() {
  const g = new THREE.Group();
  const material = new THREE.LineBasicMaterial({ color: '#28333b' });
  const inicio = new THREE.Vector3(CASA_MAQUINAS.x + 7, altura(CASA_MAQUINAS.x, CASA_MAQUINAS.z) + 7.5, CASA_MAQUINAS.z + 3);
  const apoyos = [inicio, ...TORRES.map(cimaTorre)];
  for (const dz of [-2.6, 2.6]) {
    const pts = [];
    for (let i = 0; i < apoyos.length - 1; i += 1) {
      const a = apoyos[i].clone();
      const b = apoyos[i + 1].clone();
      if (i > 0) a.z += dz;
      b.z += dz;
      const flecha = 0.06 * a.distanceTo(b);
      for (let k = 0; k <= 20; k += 1) {
        const t = k / 20;
        const p = a.clone().lerp(b, t);
        p.y -= 4 * flecha * t * (1 - t);
        pts.push(p);
      }
    }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), material));
  }
  return g;
}

// ---------- Escena ----------
// Las piezas nuevas suben desde debajo del terreno, una tras otra.
const PROFUNDIDAD_EMERGER = 30; // metros bajo su posición final
const DURACION_EMERGER_S = 1.6;
const ESCALONADO_EMERGER_S = 0.35; // retardo entre una pieza y la siguiente

const HOLGURA_CAMARA = 6; // metros mínimos entre el terreno y la cámara (y su línea de vista)
const MUESTRAS_LINEA_DE_VISTA = [0, 0.15, 0.3, 0.45, 0.6, 0.75]; // fracciones del camino de la cámara al punto de mira

/** Vista aérea desde aguas abajo, relativa al punto de mira: se ven el pueblo, la casa de máquinas, el muro y el embalse. */
const DIRECCION_VISOR = new THREE.Vector3(84, 86, 66);

export function crearObra3D(contenedor, { etapa = 0, fraccion = 1, modo = 'visor', acercar = false } = {}) {
  const reducirMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const temaOscuro = () => temaActual() === TEMA.OSCURO;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.classList.add('lienzo-3d');
  contenedor.append(renderer.domElement);

  const escena = new THREE.Scene();
  escena.fog = new THREE.Fog(CIELO_DIA, 170, 420);
  escena.background = CIELO_DIA.clone();

  const camara = new THREE.PerspectiveCamera(modo === 'fondo' ? 34 : 38, 1, 1, 600);
  // Punto de mira entre la represa y el pueblo, para que ambos entren en cuadro.
  const objetivo = new THREE.Vector3(16, 5, 5);

  const hemi = new THREE.HemisphereLight('#dbeef7', '#4f6b3a', 1.1);
  const sol = new THREE.DirectionalLight('#fff3df', 2.2);
  sol.position.set(60, 80, 40);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 10, far: 260 });
  escena.add(hemi, sol);

  const rand = aleatorio(20261215);
  escena.add(crearTerreno(), crearArboles(rand));
  const { pueblo, ventanas } = crearPueblo(rand);
  escena.add(pueblo, ventanas);

  const rio = new THREE.Mesh(new THREE.PlaneGeometry(440, 10), mat(COLORES.agua, { roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.92 }));
  rio.rotation.x = -Math.PI / 2;
  rio.position.y = -0.9;
  rio.receiveShadow = true;
  escena.add(rio);

  const embalse = new THREE.Mesh(new THREE.PlaneGeometry(214, 320), mat(COLORES.agua, { roughness: 0.2, metalness: 0.15, transparent: true, opacity: 0.9 }));
  embalse.rotation.x = -Math.PI / 2;
  embalse.position.set(-3 - 107, 0, 0);
  embalse.receiveShadow = true;
  escena.add(embalse);

  const piezas = {
    estacas: crearEstacas(),
    lindero: crearLindero(),
    dron: crearDron(),
    materiales: crearMateriales(),
    grua: crearGrua(),
    contenedores: crearContenedores(),
    taller: crearTaller(),
    excavacion: crearExcavacion(),
    instrumentos: crearInstrumentos(),
    armadura: crearArmadura(),
    cimientos: crearCimientos(),
    muro: crearMuro(),
    canal: crearCanal(),
    torres: crearTorres(),
    cable: crearCable(),
    tanque: crearTanque(),
    tuberia: crearTuberia(),
    casaMaquinas: crearCasaMaquinas(),
    compuertas: crearCompuertas(),
    vertedero: crearVertedero(),
    subestacion: crearSubestacion(),
    lucesPueblo: ventanas,
  };
  for (const [nombre, obj] of Object.entries(piezas)) {
    if (nombre !== 'lucesPueblo') escena.add(obj);
    obj.visible = false;
    obj.userData.base = obj.position.y;
  }

  // Estado animable.
  const actual = { muro: 0, agua: -1, tarde: 0 };
  const meta = { muro: 0, agua: -1, tarde: 0 };
  const emergiendo = []; // { obj, inicio }
  let etapaActual = -1;
  let reloj = 0;

  function aplicarAmbiente() {
    const oscuro = temaOscuro();
    const cielo = (oscuro ? CIELO_DIA_OSCURO : CIELO_DIA).clone().lerp(oscuro ? CIELO_TARDE_OSCURO : CIELO_TARDE, actual.tarde);
    escena.background.copy(cielo);
    escena.fog.color.copy(cielo);
    hemi.intensity = (oscuro ? 0.7 : 1.1) - 0.35 * actual.tarde;
    sol.intensity = (oscuro ? 1.3 : 2.2) - 0.5 * actual.tarde;
    sol.color.set('#fff3df').lerp(new THREE.Color('#ffc08a'), actual.tarde);
    sol.position.set(60, 80 - 30 * actual.tarde, 40);
  }

  function aplicarMuro() {
    const h = actual.muro;
    const muro = piezas.muro;
    muro.userData.cuerpo.scale.y = Math.max(0.001, h);
    muro.userData.cuerpo.position.y = -2.5 + h / 2;
    embalse.visible = actual.agua > -0.5;
    embalse.position.y = actual.agua;
  }

  /** Muestra la obra de `etapa` con `fraccion` (0 a 1) de sus misiones resueltas. */
  function ponerAvance(etapa, fraccion, { animar = false } = {}) {
    const destino = Math.max(0, Math.min(ETAPA_FINAL, etapa));
    const obra = estadoObra(destino, fraccion);
    const visibles = new Set(obra.partes);
    const animarDeVerdad = animar && !reducirMovimiento;
    let retardo = 0;
    for (const [nombre, obj] of Object.entries(piezas)) {
      const debe = visibles.has(nombre);
      if (debe && !obj.visible && animarDeVerdad && nombre !== 'muro') {
        obj.visible = true;
        obj.position.y = obj.userData.base - PROFUNDIDAD_EMERGER;
        emergiendo.push({ obj, inicio: reloj + retardo });
        retardo += ESCALONADO_EMERGER_S;
      } else {
        obj.visible = debe;
        if (!emergiendo.some((e) => e.obj === obj)) obj.position.y = obj.userData.base;
      }
    }
    meta.muro = obra.muro;
    meta.agua = obra.agua;
    meta.tarde = obra.inaugurada ? 1 : 0;
    piezas.canal.userData.agua.visible = obra.inaugurada;
    if (!animarDeVerdad) {
      Object.assign(actual, meta);
      emergiendo.length = 0;
      for (const obj of Object.values(piezas)) obj.position.y = obj.userData.base;
    }
    aplicarMuro();
    aplicarAmbiente();
    etapaActual = destino;
  }

  const ponerEtapa = (n, opciones) => ponerAvance(n, 1, opciones);

  // Cámara y controles.
  let controles = null;
  if (modo === 'visor') {
    // Vista aérea desde aguas abajo: se ven a la vez el pueblo, la casa de máquinas, el muro y el embalse.
    camara.position.copy(DIRECCION_VISOR).multiplyScalar(acercar ? 0.6 : 0.82).add(objetivo);
    controles = new OrbitControls(camara, renderer.domElement);
    controles.target.copy(objetivo);
    controles.enableDamping = true;
    controles.enablePan = false;
    controles.minDistance = 55;
    controles.maxDistance = 240;
    controles.maxPolarAngle = 1.12;
    controles.autoRotate = !reducirMovimiento;
    controles.autoRotateSpeed = 0.45;
    controles.update();
  }

  /**
   * Evita que la cámara atraviese el terreno: revisa la línea entre la cámara y el punto que mira
   * y, si alguna loma la tapa, sube la cámara lo justo para despejarla.
   */
  function despejarVista() {
    const desde = camara.position;
    const hacia = controles.target;
    let subir = 0;
    for (const t of MUESTRAS_LINEA_DE_VISTA) {
      const x = desde.x + (hacia.x - desde.x) * t;
      const z = desde.z + (hacia.z - desde.z) * t;
      const y = desde.y + (hacia.y - desde.y) * t;
      const falta = altura(x, z) + HOLGURA_CAMARA - y;
      if (falta > 0) subir = Math.max(subir, falta / (1 - t)); // subir la cámara Δ sube ese punto Δ·(1 − t)
    }
    if (subir > 0) desde.y += subir;
  }

  // Fondo: la cámara oscila alrededor de la vista aérea desde aguas abajo.
  const ANG_FONDO = 0.62;
  function camaraFondo(t) {
    const ang = ANG_FONDO + 0.5 * Math.sin(t * 0.05);
    camara.position.set(objetivo.x + Math.cos(ang) * 150, 96, objetivo.z + Math.sin(ang) * 150);
    camara.lookAt(objetivo);
  }

  function ajustarTamano() {
    const ancho = contenedor.clientWidth || 1;
    const alto = contenedor.clientHeight || 1;
    renderer.setSize(ancho, alto, false);
    camara.aspect = ancho / alto;
    // En pantallas anchas, el fondo corre la represa hacia la derecha para no quedar detrás del texto.
    if (modo === 'fondo' && ancho > 760) camara.setViewOffset(ancho, alto, -ancho * 0.2, 0, ancho, alto);
    else camara.clearViewOffset();
    camara.updateProjectionMatrix();
  }
  const observadorTamano = new ResizeObserver(ajustarTamano);
  observadorTamano.observe(contenedor);
  ajustarTamano();

  let visible = true;
  const observadorVista = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
  observadorVista.observe(contenedor);
  const alCambiarTema = () => aplicarAmbiente();
  document.addEventListener(EVENTO_TEMA, alCambiarTema);

  const facilitar = (t) => 1 - (1 - t) ** 3;
  let ultimo = performance.now();
  let rafId = 0;

  function cuadro(ahora) {
    rafId = requestAnimationFrame(cuadro);
    const dt = Math.min(0.05, (ahora - ultimo) / 1000);
    ultimo = ahora;
    if (!visible || document.hidden) return;
    reloj += dt;

    // Emergen las piezas nuevas.
    for (let i = emergiendo.length - 1; i >= 0; i -= 1) {
      const { obj, inicio } = emergiendo[i];
      const t = Math.min(1, Math.max(0, (reloj - inicio) / DURACION_EMERGER_S));
      obj.position.y = obj.userData.base - PROFUNDIDAD_EMERGER * (1 - facilitar(t));
      if (t >= 1) emergiendo.splice(i, 1);
    }
    // Muro, agua y luz se acercan a su meta.
    const k = 1 - Math.exp(-dt * 1.6);
    let cambio = false;
    for (const clave of ['muro', 'agua', 'tarde']) {
      if (Math.abs(actual[clave] - meta[clave]) > 0.001) {
        actual[clave] += (meta[clave] - actual[clave]) * k;
        cambio = true;
      }
    }
    if (cambio) {
      aplicarMuro();
      aplicarAmbiente();
    }
    for (const obj of Object.values(piezas)) {
      if (obj.visible && obj.userData.animar && !reducirMovimiento) obj.userData.animar(reloj);
    }
    if (controles) {
      controles.update();
      despejarVista();
    } else if (!reducirMovimiento) {
      camaraFondo(reloj);
    }
    renderer.render(escena, camara);
  }

  ponerAvance(etapa, fraccion);
  if (modo === 'fondo') camaraFondo(0);
  rafId = requestAnimationFrame(cuadro);

  return {
    ponerEtapa,
    ponerAvance,
    get etapa() { return etapaActual; },
    destruir() {
      cancelAnimationFrame(rafId);
      observadorTamano.disconnect();
      observadorVista.disconnect();
      document.removeEventListener(EVENTO_TEMA, alCambiarTema);
      controles?.dispose();
      escena.traverse((o) => {
        o.geometry?.dispose();
        const m = o.material;
        if (Array.isArray(m)) m.forEach((x) => x.dispose());
        else m?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
