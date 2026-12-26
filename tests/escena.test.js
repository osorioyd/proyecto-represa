// Reglas de la escena 3D que no dependen de Three.js: relieve, cámara, grúa y dron.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { altura, CAMPAMENTO } from '../js/core/terreno.js';
import { crearElevacionMinima, RADIO_MAXIMO, RADIO_MINIMO } from '../js/core/camaraObra.js';
import { CICLO_GRUA, GRUA, posturaGrua } from '../js/core/movimientoGrua.js';
import { posicionDron } from '../js/core/vueloDron.js';

const OBJETIVO = { x: 16, y: 5, z: 5 };
const elevacionMinima = crearElevacionMinima(altura, OBJETIVO);
const VUELTA = Array.from({ length: 180 }, (_, i) => (i * 2 * Math.PI) / 180);

/** Punto a `distancia` horizontal del objetivo, en la línea que va hacia la cámara. */
const enLaLinea = (azimut, elevacion, distancia) => ({
  x: OBJETIVO.x + distancia * Math.sin(azimut),
  y: OBJETIVO.y + distancia * Math.tan(elevacion),
  z: OBJETIVO.z + distancia * Math.cos(azimut),
});

test('a la elevación mínima ninguna loma tapa la vista ni toca la cámara, desde cualquier lado y distancia', () => {
  for (let radio = RADIO_MINIMO; radio <= RADIO_MAXIMO; radio += 15) {
    for (const azimut of VUELTA) {
      const elevacion = elevacionMinima(azimut);
      const horizontal = radio * Math.cos(elevacion);
      for (let d = 12; d <= horizontal; d += 0.5) {
        const p = enLaLinea(azimut, elevacion, d);
        assert.ok(p.y > altura(p.x, p.z), `radio ${radio}, azimut ${azimut.toFixed(2)}, a ${d} m`);
      }
      const camara = enLaLinea(azimut, elevacion, horizontal);
      assert.ok(camara.y - altura(camara.x, camara.z) >= 5, 'la cámara guarda distancia con el suelo');
    }
  }
});

test('la elevación mínima cambia poco a poco al girar: la cámara no da saltos', () => {
  const elevaciones = VUELTA.map(elevacionMinima);
  elevaciones.forEach((e, i) => assert.ok(Math.abs(e - elevaciones.at(i - 1)) < 0.035, `paso ${i}`));
});

test('ni lo más lejos posible la cámara sale del terreno dibujado (440 × 340 m)', () => {
  const alcance = RADIO_MAXIMO * Math.cos(Math.PI / 2 - 1.12);
  assert.ok(OBJETIVO.z + alcance < 170);
  assert.ok(OBJETIVO.x + alcance < 220);
});

test('el campamento queda sobre terreno plano', () => {
  const cotas = [];
  for (let x = CAMPAMENTO.x0; x <= CAMPAMENTO.x1; x += 1) for (let z = CAMPAMENTO.z0; z <= CAMPAMENTO.z1; z += 1) cotas.push(altura(x, z));
  assert.ok(Math.max(...cotas) - Math.min(...cotas) < 0.6);
});

// ---------- Grúa ----------
const recorrido = (zona, hasta, paso = 0.05) => Array.from({ length: Math.round(hasta / paso) }, (_, i) => posturaGrua(i * paso, zona));

test('la grúa no repite el mismo movimiento: cada viaje recoge y deja en puntos distintos', () => {
  const viajes = Array.from({ length: 8 }, (_, i) => {
    const { angulo, radio } = posturaGrua((i + 0.99) * CICLO_GRUA, 'muro');
    return `${angulo.toFixed(2)}/${radio.toFixed(1)}`;
  });
  assert.ok(new Set(viajes).size >= 7, viajes.join(' '));
});

test('la grúa se mueve sin saltos y su carro no se sale de la pluma', () => {
  for (const zona of ['campamento', 'muro']) {
    const posturas = recorrido(zona, 6 * CICLO_GRUA);
    posturas.forEach((p, i) => {
      assert.ok(p.radio >= 4 && p.radio <= GRUA.radioMaximo, `radio ${p.radio}`);
      assert.ok(p.bajada >= 0 && p.bajada <= 1);
      if (i === 0) return;
      const antes = posturas[i - 1];
      assert.ok(Math.abs(p.angulo - antes.angulo) < 0.06 && Math.abs(p.radio - antes.radio) < 0.4 && Math.abs(p.bajada - antes.bajada) < 0.08, `${zona}: salto en ${(i * 0.05).toFixed(2)} s`);
    });
  }
});

test('la grúa solo gira con el gancho arriba, y engancha o suelta con el gancho abajo', () => {
  const posturas = recorrido('muro', 6 * CICLO_GRUA);
  posturas.slice(1).forEach((p, i) => {
    const antes = posturas[i];
    if (Math.abs(p.angulo - antes.angulo) > 1e-6) assert.ok(p.bajada < 0.01, 'gira con el gancho abajo');
    if (p.cargada !== antes.cargada) assert.ok(p.bajada > 0.99, 'la carga aparece o desaparece en el aire');
  });
  assert.ok(posturas.some((p) => p.cargada) && posturas.some((p) => !p.cargada));
});

// ---------- Dron ----------
test('el dron vuela distinto según la misión: reconoce el valle, repasa las estacas y barre las franjas', () => {
  const alcance = (hechas) => {
    const puntos = Array.from({ length: 400 }, (_, i) => posicionDron(i * 0.25, hechas));
    return { x: Math.max(...puntos.map((p) => Math.abs(p.x))), z: Math.max(...puntos.map((p) => Math.abs(p.z))), puntos };
  };
  const estacas = alcance(2 / 3);
  assert.ok(estacas.puntos.every(({ x, z }) => Math.abs(Math.abs(x) - 14) < 0.01 || Math.abs(Math.abs(z) - 26) < 0.01), 'sigue el borde del lote');
  const franjas = alcance(1);
  assert.ok(franjas.x < 14 && franjas.z <= 26, 'se queda dentro del lote');
  assert.ok(new Set(franjas.puntos.filter((p) => Math.abs(p.z) < 10).map((p) => p.x.toFixed(1))).size >= 6, 'pasa por las seis franjas');
  assert.ok(alcance(1 / 3).x > 14, 'el reconocimiento sale del lote');
});

test('el dron nunca toca el terreno ni da saltos', () => {
  for (const hechas of [1 / 3, 2 / 3, 1]) {
    let antes = null;
    for (let t = 0; t < 120; t += 0.05) {
      const p = posicionDron(t, hechas);
      assert.ok(p.y - altura(p.x, p.z) > 5, `misiones ${hechas.toFixed(2)}, t ${t.toFixed(1)}`);
      if (antes) assert.ok(Math.hypot(p.x - antes.x, p.y - antes.y, p.z - antes.z) < 1.2);
      antes = p;
    }
  }
});
