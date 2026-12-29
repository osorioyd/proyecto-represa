// Muro de la represa: bloques con juntas, contrafuertes y, al terminarlo, la corona con parapeto y barandas.
// Mientras se construye solo cambia su altura: la cara de aguas abajo conserva siempre la inclinación final.

import * as THREE from 'three';
import { altura } from '../../core/terreno.js';
import { bloque, conContorno, malla, repetir, texturaEnMetros } from './comun.js';
import { caraDelMuro, caraDelVano, COTA_CORONA, MURO, VERTEDERO } from './medidas.js';

const BLOQUES_POR_LADO = 3;
const BLOQUES_DEL_VANO = 3;
const JUNTA = { ancho: 0.16, hondura: 0.2 };
const CONTRAFUERTES = { z: [-19.5, -15, 15], grosor: 1.3, talud: 0.4, bajoLaCorona: 2 };
const TONOS = [1, 0.95, 1.03, 0.97, 1.02, 0.94]; // cada bloque se vació otro día: el gris cambia apenas

/** Tramo de muro cuya altura se puede cambiar. `cara(y)` da su borde de aguas abajo a cada cota. */
function crearTramo(largo, cara, retiro = 0) {
  const geo = new THREE.BoxGeometry(1, 1, largo);
  const { position } = geo.attributes;
  const esquinas = Array.from({ length: position.count }, (_, i) => ({ abajo: position.getX(i) > 0, arriba: position.getY(i) > 0 }));
  function ponerAltura(alto) {
    const tope = MURO.base + Math.max(0.01, alto - retiro);
    esquinas.forEach(({ abajo, arriba }, i) => {
      const y = arriba ? tope : MURO.base;
      position.setX(i, abajo ? cara(y) - retiro : MURO.xEmbalse + retiro);
      position.setY(i, y);
    });
    position.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    texturaEnMetros(geo);
  }
  return { geo, ponerAltura };
}

/** Bloques iguales a lo largo de z, separados por juntas; el núcleo oscuro es lo que se ve en el fondo de cada junta. */
function crearHilera({ desdeZ, hastaZ, bloques, cara }, materiales) {
  const largo = (hastaZ - desdeZ) / bloques;
  const tramo = crearTramo(largo - JUNTA.ancho, cara);
  const nucleo = crearTramo(hastaZ - desdeZ, cara, JUNTA.hondura);
  const cuerpo = repetir(tramo.geo, materiales.concreto, Array.from({ length: bloques }, (_, i) => [0, 0, desdeZ + largo * (i + 0.5)]));
  const tono = new THREE.Color();
  for (let i = 0; i < bloques; i += 1) cuerpo.setColorAt(i, tono.setScalar(TONOS[i % TONOS.length]));
  cuerpo.frustumCulled = false; // su tamaño cambia con la altura
  const relleno = malla(nucleo.geo, materiales.junta, { sombra: false });
  relleno.position.z = (desdeZ + hastaZ) / 2;
  return {
    mallas: [cuerpo, relleno],
    ponerAltura: (alto) => [tramo, nucleo].forEach((t) => t.ponerAltura(alto)),
  };
}

function crearContrafuertes(materiales) {
  const { z, grosor, talud, bajoLaCorona } = CONTRAFUERTES;
  const cota = COTA_CORONA - bajoLaCorona;
  const tramo = crearTramo(grosor, (y) => caraDelMuro(cota) + (cota - y) * talud);
  const mallas = repetir(tramo.geo, materiales.concreto, z.map((posicion) => [0, 0, posicion]));
  mallas.frustumCulled = false;
  return { mallas: [mallas], ponerAltura: (alto) => tramo.ponerAltura(Math.min(alto, cota - MURO.base)) };
}

const LOSA_CORONA = { alto: 0.5, vuelo: 0.6, bisel: 0.15 };
const LARGO_VISIBLE = 27; // más allá, la corona ya está dentro de la ladera
const BARANDA = { alto: 1.1, separacion: 2, barras: [0.55, 1.1] };

/** Losa de la corona entre dos valores de x, con las aristas biseladas. */
function crearLosa(x0, x1, z0, z1, materiales) {
  const { alto, bisel } = LOSA_CORONA;
  const perfil = new THREE.Shape([
    [x0, 0], [x1, 0], [x1, alto - bisel], [x1 - bisel, alto], [x0 + bisel, alto], [x0, alto - bisel],
  ].map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(perfil, { depth: z1 - z0, bevelEnabled: false });
  geo.translate(0, COTA_CORONA, z0);
  return conContorno(malla(texturaEnMetros(geo), materiales.concretoLiso), materiales.contorno);
}

/** Baranda de postes y dos barras a lo largo de z. */
function crearBaranda(x, z0, z1, materiales) {
  const piso = COTA_CORONA + LOSA_CORONA.alto;
  const vanos = Math.round((z1 - z0) / BARANDA.separacion);
  const postes = Array.from({ length: vanos + 1 }, (_, i) => [x, piso + BARANDA.alto / 2, z0 + ((z1 - z0) * i) / vanos]);
  const barras = BARANDA.barras.map((y) => bloque([0.1, 0.1, z1 - z0], [x, piso + y, (z0 + z1) / 2], materiales.aceroOscuro));
  return [repetir(new THREE.BoxGeometry(0.12, BARANDA.alto, 0.12), materiales.aceroOscuro, postes), ...barras];
}

function crearCorona(materiales) {
  const g = new THREE.Group();
  const { vuelo, alto } = LOSA_CORONA;
  const [atras, adelante] = [MURO.xEmbalse - vuelo, MURO.xCorona + vuelo];
  const borde = VERTEDERO.medioAncho;
  const finDeBaranda = Math.min(LARGO_VISIBLE, ...[-1, 1].map((lado) => {
    let z = borde;
    while (z < MURO.largo / 2 && altura(MURO.xCorona, lado * z) < COTA_CORONA) z += 0.5;
    return z;
  }));
  const xPuente = -0.6; // sobre el vertedero la corona es un puente: deja libre el sitio de las compuertas
  for (const lado of [-1, 1]) {
    const [z0, z1] = [lado * borde, lado * LARGO_VISIBLE].sort((a, b) => a - b);
    const [p0, p1] = [lado * borde, lado * finDeBaranda].sort((a, b) => a - b);
    g.add(
      crearLosa(atras, adelante, z0, z1, materiales),
      conContorno(bloque([0.3, 1, p1 - p0], [atras + 0.25, COTA_CORONA + alto + 0.5, (p0 + p1) / 2], materiales.concretoLiso), materiales.contorno),
    );
  }
  g.add(
    crearLosa(xPuente, adelante, -borde, borde, materiales),
    ...crearBaranda(adelante - 0.2, -finDeBaranda, finDeBaranda, materiales),
    ...crearBaranda(xPuente + 0.2, -borde, borde, materiales),
  );
  return g;
}

/** @returns {THREE.Group} con `userData.ponerAltura({ muro, vano })`: metros levantados de los lados y del tramo central */
export function crearMuro(materiales) {
  const g = new THREE.Group();
  const lados = [-1, 1].map((lado) => {
    const [desdeZ, hastaZ] = [lado * VERTEDERO.medioAncho, (lado * MURO.largo) / 2].sort((a, b) => a - b);
    return crearHilera({ desdeZ, hastaZ, bloques: BLOQUES_POR_LADO, cara: caraDelMuro }, materiales);
  });
  const { medioAncho } = VERTEDERO;
  const vano = crearHilera({ desdeZ: -medioAncho, hastaZ: medioAncho, bloques: BLOQUES_DEL_VANO, cara: caraDelVano }, materiales);
  const contrafuertes = crearContrafuertes(materiales);
  const corona = crearCorona(materiales);
  for (const { mallas } of [...lados, vano, contrafuertes]) g.add(...mallas);
  g.add(corona);
  g.userData.ponerAltura = (alturas) => {
    [...lados, contrafuertes].forEach((parte) => parte.ponerAltura(alturas.muro));
    vano.ponerAltura(alturas.vano);
    corona.visible = MURO.altoFinal - alturas.muro < 0.05; // la corona remata el muro terminado
  };
  return g;
}
