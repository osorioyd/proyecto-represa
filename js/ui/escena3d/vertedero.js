// Vertedero del muro: pilas y compuertas metálicas con su izaje, y la rampa por la que el agua baja hasta el río.

import * as THREE from 'three';
import { bloque, conContorno, malla, repetir, texturaCaida, texturaEnMetros, texturaEspuma } from './comun.js';
import { anchoRelativo, COMPUERTA, COTA_CORONA, cotaDeRampa, PERFIL_RAMPA, PILAS, VERTEDERO } from './medidas.js';

// ---------- Compuertas ----------
const COTA_PORTICO = 19.4;
const TRAVESANOS = 4;
const COSTILLAS = [-1.6, 0, 1.6];

function crearPila(z, materiales) {
  const { grosor, desdeX, hastaX, fondo } = PILAS;
  const alto = COTA_CORONA - fondo;
  const g = new THREE.Group();
  const cuerpo = bloque([hastaX - desdeX, alto, grosor], [(desdeX + hastaX) / 2, fondo + alto / 2, z], materiales.concreto);
  const tajamar = malla(new THREE.CylinderGeometry(grosor / 2, grosor / 2, alto, 12), materiales.concreto); // parte el agua que llega
  tajamar.position.set(desdeX, fondo + alto / 2, z);
  [cuerpo, tajamar].forEach(({ geometry }) => texturaEnMetros(geometry));
  g.add(conContorno(cuerpo, materiales.contorno), tajamar);
  return g;
}

/** Hoja de acero con travesaños y costillas; se alza al abrir. */
function crearHoja(z, materiales) {
  const { x, ancho, alto } = COMPUERTA;
  const centro = VERTEDERO.cresta + alto / 2;
  const hoja = conContorno(bloque([0.25, alto, ancho], [x, centro, z], materiales.compuerta), materiales.contorno);
  const vigas = Array.from({ length: TRAVESANOS }, (_, i) => [x + 0.3, VERTEDERO.cresta + (alto * (i + 0.5)) / TRAVESANOS, z]);
  return [
    hoja,
    repetir(new THREE.BoxGeometry(0.4, 0.22, ancho), materiales.compuerta, vigas),
    repetir(new THREE.BoxGeometry(0.3, alto, 0.18), materiales.compuerta, COSTILLAS.map((dz) => [x + 0.25, centro, z + dz])),
  ];
}

/** Izaje de una compuerta: motor, eje con dos tambores y los cables que tiran de la hoja. */
function crearIzaje(z, materiales) {
  const { x, ancho, alto } = COMPUERTA;
  const y = COTA_PORTICO + 0.55;
  const separacion = ancho / 2 - 0.7;
  const eje = malla(new THREE.CylinderGeometry(0.12, 0.12, ancho, 8), materiales.acero);
  eje.position.set(x, y, z);
  eje.rotation.x = Math.PI / 2;
  const geoTambor = new THREE.CylinderGeometry(0.38, 0.38, 0.5, 12);
  geoTambor.rotateX(Math.PI / 2);
  const lados = [-separacion, separacion];
  const topeHoja = VERTEDERO.cresta + alto;
  return [
    eje,
    repetir(geoTambor, materiales.acero, lados.map((dz) => [x, y, z + dz])),
    repetir(new THREE.BoxGeometry(0.1, y - topeHoja, 0.1), materiales.aceroOscuro, lados.map((dz) => [x, (y + topeHoja) / 2, z + dz])),
    bloque([0.9, 0.8, 1.2], [x + 0.1, y + 0.05, z], materiales.motor),
  ];
}

/** Marco fijo: guías verticales a cada lado del vano, columnas sobre las pilas y el pórtico que sostiene el izaje. */
function crearMarco(materiales) {
  const { x, z: vanos } = COMPUERTA;
  const { cresta } = VERTEDERO;
  const altoGuia = COTA_PORTICO - cresta;
  const bordes = vanos.flatMap((z) => [z - 2.42, z + 2.42]);
  const guia = (dx) => repetir(new THREE.BoxGeometry(0.2, altoGuia, 0.24), materiales.acero, bordes.map((z) => [x + dx, cresta + altoGuia / 2, z]));
  const altoColumna = COTA_PORTICO - COTA_CORONA;
  const largo = PILAS.z.at(-1) - PILAS.z[0] + 1;
  return [
    guia(-0.35), guia(0.7),
    repetir(new THREE.BoxGeometry(0.5, altoColumna, 0.5), materiales.acero, PILAS.z.map((z) => [x, COTA_CORONA + altoColumna / 2, z])),
    conContorno(bloque([1.6, 0.35, largo], [x, COTA_PORTICO, 0], materiales.acero), materiales.contorno),
  ];
}

/** @returns {THREE.Group} con `userData.abrir(si)`: las hojas suben un poco cuando la represa entra en operación */
export function crearCompuertas(materiales) {
  const g = new THREE.Group();
  const hojas = new THREE.Group();
  for (const z of COMPUERTA.z) {
    hojas.add(...crearHoja(z, materiales));
    g.add(...crearIzaje(z, materiales));
  }
  g.add(...PILAS.z.map((z) => crearPila(z, materiales)), ...crearMarco(materiales), hojas);
  g.userData.abrir = (abierta) => { hojas.position.y = abierta ? COMPUERTA.abertura : 0; };
  return g;
}

// ---------- Rampa ----------
const CAJERO = { alto: 1.7, grosor: 0.5, desdeX: 2.8 }; // muros que encauzan el agua a los lados de la rampa
const DIVISOR = { alto: 1.1, grosor: 0.5 };
const ZAMPEADO = { desdeX: 12.4, hastaX: 17.5, cota: -1.35 }; // piso de concreto bajo el agua, donde rompe la caída
const PIE_DE_RAMPA = -3;

/** Estrecha en z una pieza de la rampa, de las pilas hacia el labio. */
function estrechar(geo) {
  const { position } = geo.attributes;
  for (let i = 0; i < position.count; i += 1) position.setZ(i, position.getZ(i) * anchoRelativo(position.getX(i)));
  geo.computeVertexNormals();
  return texturaEnMetros(geo);
}

/** Sólido con un contorno [x, y] dado, entre dos valores de z. */
function crearPrisma(contorno, z0, z1, material) {
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(contorno.map(([x, y]) => new THREE.Vector2(x, y))), { depth: z1 - z0, bevelEnabled: false });
  geo.translate(0, 0, z0);
  return malla(estrechar(geo), material);
}

function crearRampa(materiales) {
  const [inicio, fin] = [PERFIL_RAMPA[0], PERFIL_RAMPA.at(-1)];
  const contorno = [...PERFIL_RAMPA, [fin[0], PIE_DE_RAMPA], [inicio[0], PIE_DE_RAMPA]];
  return crearPrisma(contorno, -VERTEDERO.medioAncho, VERTEDERO.medioAncho, materiales.concretoLiso);
}

function crearMuroGuia(z, { alto, grosor }, material) {
  const base = PERFIL_RAMPA.filter(([x]) => x >= CAJERO.desdeX);
  const contorno = [...base.map(([x, y]) => [x, y + alto]), ...base.map(([x, y]) => [x, y - 0.5]).reverse()];
  return crearPrisma(contorno, z - grosor / 2, z + grosor / 2, material);
}

const PASOS_CAIDA = 26;
const COLUMNAS_CAIDA = 4;
const ESPESOR_AGUA = 0.32;
const METROS_POR_ESTELA = 7;

/** Lámina que sale por debajo de una compuerta y se abre hasta los muros guía en cuanto pasa las pilas. */
function crearCaida(zVano, material) {
  const [desdeX, hastaX] = [COMPUERTA.x, PERFIL_RAMPA.at(-1)[0] + 0.5];
  const enPilas = [zVano - 2.5, zVano + 2.5];
  const limites = [-VERTEDERO.medioAncho + 0.5, -3.25, 3.25, VERTEDERO.medioAncho - 0.5];
  const i = COMPUERTA.z.indexOf(zVano);
  const enRampa = i === 1 ? [limites[1], limites[2]] : i === 0 ? [limites[0], limites[1] - 0.5] : [limites[2] + 0.5, limites[3]];
  const posiciones = [];
  const uvs = [];
  const indices = [];
  let recorrido = 0;
  let anterior = null;
  for (let p = 0; p <= PASOS_CAIDA; p += 1) {
    const x = desdeX + ((hastaX - desdeX) * p) / PASOS_CAIDA;
    const y = cotaDeRampa(Math.max(PERFIL_RAMPA[1][0], Math.min(x, PERFIL_RAMPA.at(-1)[0]))) + ESPESOR_AGUA;
    if (anterior) recorrido += Math.hypot(x - anterior[0], y - anterior[1]);
    anterior = [x, y];
    const apertura = Math.min(1, Math.max(0, (x - PILAS.hastaX) / 1.5));
    const [z0, z1] = enPilas.map((z, k) => (z + (enRampa[k] - z) * apertura) * anchoRelativo(x));
    for (let c = 0; c <= COLUMNAS_CAIDA; c += 1) {
      const z = z0 + ((z1 - z0) * c) / COLUMNAS_CAIDA;
      posiciones.push(x, y, z);
      uvs.push((zVano + (c / COLUMNAS_CAIDA) * 6) / METROS_POR_ESTELA, -recorrido / METROS_POR_ESTELA);
      if (p === PASOS_CAIDA || c === COLUMNAS_CAIDA) continue;
      const a = p * (COLUMNAS_CAIDA + 1) + c;
      const b = a + COLUMNAS_CAIDA + 1;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return malla(geo, material, { sombra: false });
}

const REMOLINO = { desdeX: 12.6, hastaX: 24, ancho: 9.6, cota: -0.78 };
const SALPICADURAS = 16;

/** Espuma donde la caída entra al río: una capa que se deshace aguas abajo y un cordón de salpicaduras en el labio. */
function crearEspuma(rand) {
  const { desdeX, hastaX, ancho, cota } = REMOLINO;
  const capa = new THREE.Mesh(
    new THREE.PlaneGeometry(hastaX - desdeX, ancho),
    new THREE.MeshStandardMaterial({ map: texturaEspuma(rand), roughness: 0.9, transparent: true, depthWrite: false }),
  );
  capa.rotation.x = -Math.PI / 2;
  capa.position.set((desdeX + hastaX) / 2, cota, 0);
  const salpicaduras = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#f4fafb', roughness: 0.9, transparent: true, opacity: 0.45, depthWrite: false }), SALPICADURAS,
  );
  const matriz = new THREE.Matrix4();
  for (let i = 0; i < SALPICADURAS; i += 1) {
    const radio = 0.6 + 0.5 * rand();
    const lugar = new THREE.Vector3(13.1 + 1.1 * rand(), cota, ((i + 0.5) / SALPICADURAS - 0.5) * (ancho - 0.8));
    salpicaduras.setMatrixAt(i, matriz.compose(lugar, new THREE.Quaternion(), new THREE.Vector3(radio, radio * 0.28, radio)));
  }
  const g = new THREE.Group();
  g.add(capa, salpicaduras);
  return g;
}

/** @returns {THREE.Group} con `userData.agua` (visible cuando el embalse está lleno) y `userData.animar(reloj)` */
export function crearVertedero(materiales, rand) {
  const g = new THREE.Group();
  const bordeCajero = VERTEDERO.medioAncho - CAJERO.grosor / 2;
  const { desdeX, hastaX, cota } = ZAMPEADO;
  g.add(
    crearRampa(materiales),
    ...[-bordeCajero, bordeCajero].map((z) => conContorno(crearMuroGuia(z, CAJERO, materiales.concretoOscuro), materiales.contorno)),
    ...[-3.5, 3.5].map((z) => crearMuroGuia(z, DIVISOR, materiales.concretoOscuro)),
    bloque([hastaX - desdeX, 0.6, 9], [(desdeX + hastaX) / 2, cota, 0], materiales.concretoOscuro, { sombra: false }),
  );
  const estelas = texturaCaida(rand);
  const caida = new THREE.MeshStandardMaterial({ map: estelas, roughness: 0.35, transparent: true, opacity: 0.93, side: THREE.DoubleSide });
  const espuma = crearEspuma(rand);
  const agua = new THREE.Group();
  agua.add(...COMPUERTA.z.map((z) => crearCaida(z, caida)), espuma);
  agua.visible = false;
  g.add(agua);
  g.userData.agua = agua;
  g.userData.animar = (reloj) => {
    estelas.offset.y = (reloj * 0.5) % 1;
    espuma.position.y = 0.06 * Math.sin(reloj * 1.7);
  };
  return g;
}
