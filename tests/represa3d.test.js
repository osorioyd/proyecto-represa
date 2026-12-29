// Las piezas de la represa encajan: medidas del muro, el vertedero, las compuertas y la tubería, y encuadre de la cámara.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import modulos from 'node:module';
import { altura } from '../js/core/terreno.js';
import { alturaMuro, ETAPA_FINAL, nivelEmbalse } from '../js/core/obra.js';
import {
  ALTO_VANO, anchoRelativo, caraDelMuro, caraDelVano, CASA_MAQUINAS, COMPUERTA, COTA_CORONA, cotaDeRampa, cotaDelMuro, MURO, NIVEL_FINAL_EMBALSE,
  PERFIL_RAMPA, PILAS, TANQUE, VERTEDERO,
} from '../js/ui/escena3d/medidas.js';

// En el navegador «three» lo resuelve el importmap de index.html; aquí, los mismos archivos locales. Eso pide un Node
// reciente: en uno anterior se omiten las dos pruebas que usan Three.js.
const conThree = { skip: modulos.registerHooks ? false : 'Necesita Node.js 22.15 o superior' };
const enLib = (ruta) => new URL(`../lib/three/${ruta}`, import.meta.url).href;
modulos.registerHooks?.({
  resolve(nombre, contexto, siguiente) {
    if (nombre === 'three') return siguiente(enLib('three.module.min.js'), contexto);
    return siguiente(nombre.startsWith('three/addons/') ? enLib(nombre.slice('three/'.length)) : nombre, contexto);
  },
});

const terminado = { muro: MURO.altoFinal, vano: ALTO_VANO };

test('el muro dibujado termina a la altura que fija la obra y por encima del embalse lleno', () => {
  assert.equal(alturaMuro(ETAPA_FINAL), MURO.altoFinal);
  assert.equal(nivelEmbalse(ETAPA_FINAL), NIVEL_FINAL_EMBALSE);
  assert.ok(COTA_CORONA > NIVEL_FINAL_EMBALSE);
});

test('el muro se ensancha hacia el pie y el agua nunca lo rebasa mientras se construye', () => {
  assert.ok(caraDelMuro(MURO.base) > caraDelMuro(0) && caraDelMuro(0) > MURO.xCorona);
  for (const etapa of [4, 5]) assert.ok(MURO.base + alturaMuro(etapa) > nivelEmbalse(etapa), `etapa ${etapa}`);
});

test('las hojas caben entre las pilas, cierran sobre la cresta y sobresalen del embalse lleno', () => {
  COMPUERTA.z.forEach((z, i) => {
    assert.ok(z - COMPUERTA.ancho / 2 >= PILAS.z[i] + PILAS.grosor / 2, `lado izquierdo del vano ${i + 1}`);
    assert.ok(z + COMPUERTA.ancho / 2 <= PILAS.z[i + 1] - PILAS.grosor / 2, `lado derecho del vano ${i + 1}`);
  });
  assert.ok(VERTEDERO.cresta < NIVEL_FINAL_EMBALSE, 'al abrir, el agua pasa sobre la cresta');
  assert.ok(VERTEDERO.cresta + COMPUERTA.alto > NIVEL_FINAL_EMBALSE, 'cerrada, la hoja retiene el embalse');
  assert.ok(COMPUERTA.x > PILAS.desdeX && COMPUERTA.x < PILAS.hastaX);
});

test('la rampa cubre la cara del tramo central, siempre baja hasta el labio y se estrecha hasta caber en el cauce', () => {
  for (let y = 0.8; y < 11.9; y += 0.1) assert.ok(cotaDeRampa(caraDelVano(y)) > y, `cota ${y.toFixed(1)}`);
  const caida = PERFIL_RAMPA.slice(2, -1);
  caida.slice(1).forEach(([, y], i) => assert.ok(y < caida[i][1]));
  assert.equal(anchoRelativo(PILAS.hastaX), 1);
  assert.ok(VERTEDERO.medioAncho * anchoRelativo(PERFIL_RAMPA.at(-1)[0]) < 6);
  assert.ok(PERFIL_RAMPA.at(-1)[0] < CASA_MAQUINAS.x - 7, 'no toca la casa de máquinas');
});

test('cotaDelMuro sigue la cara inclinada, el tramo central más bajo y el avance de la construcción', () => {
  assert.equal(cotaDelMuro(0, 20, terminado), COTA_CORONA);
  assert.equal(cotaDelMuro(0, 0, terminado), VERTEDERO.cresta);
  assert.equal(cotaDelMuro(0, 0, { muro: 10, vano: 10 }), MURO.base + 10);
  assert.equal(cotaDelMuro(-4, 0, terminado), -Infinity);
  assert.equal(cotaDelMuro(20, 0, terminado), -Infinity);
  const [x, y] = [caraDelMuro(5), 5];
  assert.ok(Math.abs(cotaDelMuro(x, 20, terminado) - y) < 1e-9);
});

test('la tubería va siempre sobre el terreno y nunca sube en el sentido del agua', conThree, async () => {
  const { ejeDeTuberia } = await import('../js/ui/escena3d/conduccion.js');
  const alAireLibre = ({ x, z }) => Math.hypot(x - TANQUE.x, z - TANQUE.z) > TANQUE.radio + 0.8 && x < CASA_MAQUINAS.x - 7;
  const puntos = ejeDeTuberia().getSpacedPoints(80).filter(alAireLibre); // los extremos quedan dentro del pedestal y de la casa
  assert.ok(puntos.length > 50);
  puntos.forEach((p, i) => {
    assert.ok(p.y - altura(p.x, p.z) > 1.05, `punto ${i}`);
    if (i > 0) assert.ok(p.y <= puntos[i - 1].y + 0.05, `sube en el punto ${i}`);
  });
});

test('al abrir el visor, la represa completa entra en el cuadro en escritorio y en celular', conThree, async () => {
  const THREE = await import('three');
  const { ubicarCamaraInicial } = await import('../js/ui/escena3d/camaraVisor.js');
  const esquinas = [-24, 24].flatMap((z) => [[MURO.xEmbalse, COTA_CORONA, z], [MURO.xCorona, COTA_CORONA, z]])
    .concat([[COMPUERTA.x, 21, -11], [COMPUERTA.x, 21, 11], [13, -1, 0]]);
  for (const aspecto of [16 / 9, 4 / 3, 1, 3 / 4]) {
    for (const acercar of [true, false]) {
      const camara = new THREE.PerspectiveCamera(38, aspecto, 1, 600);
      ubicarCamaraInicial(camara, new THREE.Vector3(16, 5, 5), { acercar });
      camara.updateMatrixWorld();
      for (const esquina of esquinas) {
        const { x, y } = new THREE.Vector3(...esquina).project(camara);
        assert.ok(Math.abs(x) < 0.95 && Math.abs(y) < 0.95, `aspecto ${aspecto.toFixed(2)}, acercar ${acercar}, ${esquina} → ${x.toFixed(2)}, ${y.toFixed(2)}`);
      }
    }
  }
});
