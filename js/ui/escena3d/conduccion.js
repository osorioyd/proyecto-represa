// Conducción del agua: bocatoma → canal → tanque de carga → tubería de presión → casa de máquinas.
// Todo queda aguas abajo del muro, donde el embalse no inunda, salvo la bocatoma, que toma el agua en la cara del
// embalse por debajo de su nivel final. El canal baja con pendiente suave, nunca sube.

import * as THREE from 'three';
import { altura } from '../../core/terreno.js';
import { bloque, COLORES, conContorno, malla, mat, repetir, texturaEnMetros } from './comun.js';
import { CASA_MAQUINAS, NIVEL_FINAL_EMBALSE, TANQUE } from './medidas.js';

// ---------- Bocatoma y canal ----------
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
const REJILLA = { barrotes: 9, alto: 2.6, ancho: CANAL.ancho - 0.3, inclinacion: 0.22 };

const cotaCanal = (x) =>
  CANAL.cotaInicio + ((x - CANAL.desdeX) / (CANAL.hastaX - CANAL.desdeX)) * (CANAL.cotaFin - CANAL.cotaInicio);

const concretoEnMetros = (...medidas) => {
  const pieza = bloque(...medidas);
  texturaEnMetros(pieza.geometry);
  return pieza;
};

function tramoDeCanal(x, largo, materiales) {
  const { z, ancho, alto, grosor, holguraApoyo } = CANAL;
  const y = cotaCanal(x);
  const tramo = new THREE.Group();
  tramo.add(
    concretoEnMetros([largo, grosor, ancho], [x, y, z], materiales.concreto),
    ...[-1, 1].map((lado) => concretoEnMetros([largo, alto, grosor], [x, y + alto / 2, z + (lado * (ancho - grosor)) / 2], materiales.concreto)),
  );
  const suelo = altura(x, z);
  if (y - suelo > holguraApoyo) tramo.add(concretoEnMetros([0.8, y - suelo + 1, ancho * 0.7], [x, (y + suelo - 1) / 2, z], materiales.concretoOscuro));
  return tramo;
}

/** Rejilla que detiene ramas y basura: un marco inclinado con barrotes verticales. */
function crearRejilla(materiales) {
  const { barrotes, alto, ancho, inclinacion } = REJILLA;
  const rejilla = new THREE.Group();
  const paso = ancho / (barrotes - 1);
  rejilla.add(
    repetir(new THREE.BoxGeometry(0.1, alto, 0.09), materiales.aceroOscuro, Array.from({ length: barrotes }, (_, i) => [0, 0, -ancho / 2 + paso * i])),
    ...[-alto / 2, 0, alto / 2].map((y) => bloque([0.16, 0.16, ancho + 0.2], [0, y, 0], materiales.acero)),
  );
  rejilla.rotation.z = -inclinacion;
  return rejilla;
}

/** Bocatoma en la cara del embalse: una torre con la rejilla al frente, que queda medio sumergida con el embalse lleno. */
function crearBocatoma(materiales) {
  const x = CANAL.desdeX - 1.4;
  const { z, ancho } = CANAL;
  const suelo = altura(x, z);
  const tope = NIVEL_FINAL_EMBALSE + 1.6;
  const g = new THREE.Group();
  const alto = tope - suelo + 1;
  const rejilla = crearRejilla(materiales);
  rejilla.position.set(x - 1.5, NIVEL_FINAL_EMBALSE - 0.1, z);
  g.add(
    conContorno(concretoEnMetros([1.6, alto, ancho + 1], [x + 0.4, (tope + suelo - 1) / 2, z], materiales.concretoOscuro), materiales.contorno),
    ...[-1, 1].map((lado) => concretoEnMetros([1.8, alto, 0.5], [x - 0.9, (tope + suelo - 1) / 2, z + (lado * (ancho + 0.5)) / 2], materiales.concretoOscuro)),
    concretoEnMetros([3.8, 0.3, ancho + 1.4], [x - 0.3, tope + 0.15, z], materiales.concretoLiso),
    rejilla,
    bloque([0.7, 0.8, 0.9], [x + 0.2, tope + 0.7, z], materiales.motor), // actuador de la compuerta de la toma
    bloque([0.14, 1.5, 0.14], [x - 0.6, tope + 1, z], materiales.acero),
  );
  return g;
}

/** @returns {THREE.Group} con `userData.agua`: solo corre cuando el embalse llega a la bocatoma (central en operación) */
export function crearCanal(materiales) {
  const g = new THREE.Group();
  const largoTotal = CANAL.hastaX - CANAL.desdeX;
  const largo = largoTotal / CANAL.tramos;
  for (let i = 0; i < CANAL.tramos; i += 1) g.add(tramoDeCanal(CANAL.desdeX + largo * (i + 0.5), largo, materiales));
  g.add(crearBocatoma(materiales));

  const xMedio = (CANAL.desdeX + CANAL.hastaX) / 2;
  const materialAgua = mat(COLORES.agua, { transparent: true, opacity: 0.85, roughness: 0.2 });
  const agua = bloque([largoTotal, 0.12, CANAL.ancho - 2 * CANAL.grosor], [xMedio, cotaCanal(xMedio) + AGUA_EN_CANAL, CANAL.z], materialAgua, { sombra: false });
  agua.rotation.z = Math.atan2(CANAL.cotaFin - CANAL.cotaInicio, largoTotal);
  agua.visible = false;
  g.add(agua);
  g.userData.agua = agua;
  return g;
}

// ---------- Tanque de carga ----------
/** Al final del canal, sobre un pedestal de concreto que baja hasta la ladera: el lado de abajo quedaría en el aire. */
export function crearTanque(materiales) {
  const { x, z, radio, alto, base, pedestal: altoPedestal } = TANQUE;
  const g = new THREE.Group();
  const cilindro = (radioArriba, radioAbajo, altura3d, y, material) => {
    const pieza = malla(new THREE.CylinderGeometry(radioArriba, radioAbajo, altura3d, 24), material);
    pieza.position.set(x, y, z);
    return pieza;
  };
  const techo = mat(COLORES.techo);
  const tapa = malla(new THREE.ConeGeometry(radio + 0.3, 1.8, 24), techo);
  tapa.position.set(x, base + alto + 0.9, z);
  g.add(
    cilindro(radio + 0.4, radio + 0.8, altoPedestal, base - altoPedestal / 2, materiales.concretoOscuro),
    cilindro(radio, radio, alto, base + alto / 2, mat('#d4d8d0')),
    ...[0.25, 0.75].map((parte) => cilindro(radio + 0.2, radio + 0.2, 0.6, base + alto * parte, techo)),
    tapa,
  );
  return g;
}

// ---------- Tubería de presión ----------
const TUBERIA = { radio: 1.05, sobreElSuelo: 2.6 };
const BRIDAS = [0.13, 0.34, 0.58, 0.8, 0.95]; // en qué parte del recorrido va cada unión
const SILLAS = [0.24, 0.46, 0.7];

/** Eje de la tubería: sale horizontal del pie del tanque, dobla para bajar por la ladera y dobla otra vez al entrar a la casa. */
export function ejeDeTuberia() {
  const salida = { x: TANQUE.x + 1, z: TANQUE.z - TANQUE.radio - 0.4 };
  const entrada = { x: CASA_MAQUINAS.x - 7.6, z: CASA_MAQUINAS.z - 3 };
  const puntos = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    const [x, z] = [salida.x + (entrada.x - salida.x) * t, salida.z + (entrada.z - salida.z) * t];
    return new THREE.Vector3(x, altura(x, z) + TUBERIA.sobreElSuelo, z);
  });
  const [primero, ultimo] = [puntos[0], puntos.at(-1)];
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(primero.x - 0.6, primero.y + 0.1, primero.z + 1.6),
    ...puntos,
    new THREE.Vector3(ultimo.x + 1.4, ultimo.y - 0.1, ultimo.z),
  ]);
}

const EJE_CILINDRO = new THREE.Vector3(0, 1, 0);

/** Anillo de acero alrededor de la tubería, atravesado al sentido del agua. */
function crearAnillo(eje, t, { sobresale, grosor }, material) {
  const radio = TUBERIA.radio + sobresale;
  const anillo = malla(new THREE.CylinderGeometry(radio, radio, grosor, 18), material);
  anillo.position.copy(eje.getPointAt(t));
  anillo.quaternion.setFromUnitVectors(EJE_CILINDRO, eje.getTangentAt(t));
  return anillo;
}

/** Silla de concreto: baja hasta el terreno y abraza la tubería con un zuncho. */
function crearSilla(eje, t, materiales) {
  const { x, y, z } = eje.getPointAt(t);
  const pie = altura(x, z) - 0.8;
  const direccion = eje.getTangentAt(t);
  const base = concretoEnMetros([1, y - pie, 2.8], [x, (y + pie) / 2, z], materiales.concretoOscuro);
  base.rotation.y = -Math.atan2(direccion.z, direccion.x);
  return [base, crearAnillo(eje, t, { sobresale: 0.1, grosor: 0.4 }, materiales.acero)];
}

export function crearTuberia(materiales) {
  const g = new THREE.Group();
  const eje = ejeDeTuberia();
  g.add(
    malla(new THREE.TubeGeometry(eje, 72, TUBERIA.radio, 16), materiales.tuberia),
    ...BRIDAS.flatMap((t) => [-0.008, 0.008].map((dt) => crearAnillo(eje, t + dt, { sobresale: 0.28, grosor: 0.18 }, materiales.acero))),
    ...SILLAS.flatMap((t) => crearSilla(eje, t, materiales)),
  );
  return g;
}
