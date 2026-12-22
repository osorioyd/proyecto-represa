import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sumaRiemann } from '../js/core/riemann.js';
import {
  VASO,
  CANAL,
  CAMINO,
  CABLE,
  PEDIDO,
  COSTO_METRO_SOBRANTE,
  COSTO_METRO_FALTANTE,
  COSTO_PEDIDO_URGENTE,
  REP_PEDIDO_OPTIMO,
  cableRequerido,
  pedidoOptimo,
  liquidarPedido,
  reputacionPedido,
  ajustarARejilla,
  NIVELES,
  revisarNivel,
  CINTA,
  TOLERANCIA_LONGITUD,
  puntosDeCinta,
  longitudPoligonal,
  revisarCinta,
  TENDIDO,
  catenariaConFlecha,
  revisarTendido,
} from '../js/capitulos/cap4-embalse/logica.js';

const cerca = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const integralNumerica = (f, a, b, n = 20000) => sumaRiemann(f, a, b, n, 'medio');
const longitudDeArco = (derivada, a, b) => integralNumerica((x) => Math.sqrt(1 + derivada(x) ** 2), a, b);
const derivadaNumerica = (f, x, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h);

test('el vaso del embalse: el agua (y = 9) corta el valle en x = ±6 y el área entre ambos es 72 m²', () => {
  const { piso, nivel, a, b, area } = VASO;
  assert.equal(piso(a), nivel);
  assert.equal(piso(b), nivel);
  assert.equal(area, 72);
  assert.ok(cerca(integralNumerica((x) => nivel - piso(x), a, b), area));
});

test('el canal: la superficie interior queda sobre la exterior entre x = ±4 y el concreto mide 16/3 m²', () => {
  const { interior, exterior, a, b, area } = CANAL;
  assert.equal(interior(a), exterior(a));
  assert.equal(interior(b), exterior(b));
  for (const x of [-3.5, 0, 2.2]) assert.ok(interior(x) > exterior(x));
  assert.ok(cerca(integralNumerica((x) => interior(x) - exterior(x), a, b), area));
  assert.ok(cerca(area, 16 / 3, 1e-12));
});

test('el camino de las torres: f\'(x) = √x y su longitud de arco es 14/3, más que la cuerda', () => {
  const { f, derivada, a, b, longitud, cuerda } = CAMINO;
  for (const x of [0.4, 1.7, 2.9]) assert.ok(cerca(derivadaNumerica(f, x), derivada(x), 1e-6));
  assert.ok(cerca(longitudDeArco(derivada, a, b), longitud, 1e-5));
  assert.ok(cerca(longitud, 14 / 3, 1e-12));
  assert.ok(cerca(cuerda, Math.hypot(b - a, f(b) - f(a)), 1e-12));
  assert.ok(cuerda < longitud);
});

test('el cable: cada vano mide 20(e − 1/e) ≈ 47,008 m y 1 + f\'² es un cuadrado perfecto', () => {
  const { f, derivada, desde, hasta, longitudVano, vano } = CABLE;
  for (const x of [-13, 4, 17]) {
    assert.ok(cerca(derivadaNumerica(f, x), derivada(x), 1e-6));
    assert.ok(cerca(1 + derivada(x) ** 2, ((Math.exp(x / 20) + Math.exp(-x / 20)) / 2) ** 2, 1e-12));
  }
  assert.ok(cerca(longitudDeArco(derivada, desde, hasta), longitudVano, 1e-5));
  assert.ok(cerca(longitudVano, 20 * (Math.E - 1 / Math.E), 1e-12));
  assert.equal(vano, hasta - desde);
  assert.equal(f(desde), f(hasta), 'las dos torres quedan a la misma altura');
});

test('el pedido óptimo es la longitud de arco de los 3 vanos redondeada hacia arriba (142 m)', () => {
  assert.ok(cerca(cableRequerido(), 3 * CABLE.longitudVano, 1e-12));
  assert.equal(pedidoOptimo(), 142);
  assert.ok(pedidoOptimo() >= PEDIDO.min && pedidoOptimo() <= PEDIDO.max);
});

test('pedir el óptimo no cuesta nada y da reputación', () => {
  const liq = liquidarPedido(142);
  assert.equal(liq.tipo, 'justo');
  assert.equal(liq.costo, 0);
  assert.equal(liq.esOptimo, true);
  assert.equal(reputacionPedido(liq), REP_PEDIDO_OPTIMO);
});

test('si falta cable se paga el pedido urgente más cada metro faltante', () => {
  const liq = liquidarPedido(120); // la distancia en línea recta entre las torres
  assert.equal(liq.tipo, 'falta');
  assert.ok(cerca(liq.diferencia, cableRequerido() - 120, 1e-12));
  assert.ok(cerca(liq.costo, COSTO_PEDIDO_URGENTE + liq.diferencia * COSTO_METRO_FALTANTE, 1e-12));
  assert.equal(reputacionPedido(liq), 0);
  assert.equal(liquidarPedido(141).tipo, 'falta', 'redondear hacia abajo deja el cable corto');
  assert.ok(liquidarPedido(141).costo > COSTO_PEDIDO_URGENTE);
});

test('si sobra cable se pagan los metros por encima del pedido óptimo', () => {
  const liq = liquidarPedido(160);
  assert.equal(liq.tipo, 'sobra');
  assert.equal(liq.diferencia, 18);
  assert.ok(cerca(liq.costo, 18 * COSTO_METRO_SOBRANTE, 1e-12));
  assert.equal(liq.esOptimo, false);
});

test('el pedido debe ser un número entero de metros dentro del rango', () => {
  for (const malo of [PEDIDO.min - 1, PEDIDO.max + 1, 141.5, Number.NaN, '142']) {
    assert.throws(() => liquidarPedido(malo), RangeError);
  }
});

/** Valores de una rejilla { min, max, paso }, redondeados para no arrastrar errores de punto flotante. */
const rejilla = ({ min, max, paso }) => {
  const valores = [];
  for (let k = 0; min + k * paso <= max + 1e-9; k += 1) valores.push(Math.round((min + k * paso) * 1000) / 1000);
  return valores;
};

test('un valor arrastrado se ajusta al punto más cercano de la rejilla, sin salirse de ella', () => {
  const nivel = NIVELES.vaso.nivel;
  assert.equal(ajustarARejilla(8.88, nivel), 9);
  assert.equal(ajustarARejilla(9.12, nivel), 9);
  assert.equal(ajustarARejilla(-3, nivel), nivel.min);
  assert.equal(ajustarARejilla(40, nivel), nivel.max);
  assert.equal(ajustarARejilla(10.86, TENDIDO.flecha), 10.9);
  for (const v of [0.3, 5.07, 11.99]) assert.equal(revisarNivel(NIVELES.vaso, ajustarARejilla(v, nivel)).estado === 'incompleta', false);
});

// ---------- Misiones 1 y 2: el nivel del agua ----------

test('el nivel correcto es el más alto que no pasa el límite (la primera casa, el borde del revestimiento)', () => {
  for (const [nombre, config] of Object.entries(NIVELES)) {
    assert.ok(cerca(config.piso(config.limiteX), config.correcto), `${nombre}: el agua llega justo al límite`);
    const aciertan = [];
    for (const h of rejilla(config.nivel)) {
      const { estado, mensaje } = revisarNivel(config, h);
      if (estado === 'correcta') aciertan.push(h);
      else {
        assert.equal(estado, h > config.correcto ? 'desborda' : 'falta', `${nombre} h=${h}`);
        assert.match(mensaje, /\S/);
      }
      assert.ok(cerca(config.piso(config.ancho(h)), h), 'el agua llega a x = ±ancho(h)');
    }
    assert.deepEqual(aciertan, [config.correcto], nombre);
  }
});

test('la reserva del vaso es el área entre el nivel y el fondo, y a nivel 9 da los 72 m² del vaso', () => {
  const { vaso } = NIVELES;
  assert.equal(vaso.correcto, VASO.nivel);
  assert.ok(cerca(vaso.reserva(vaso.correcto), VASO.area));
  for (const h of [2, 5.5, 11]) {
    const a = vaso.ancho(h);
    assert.ok(cerca(vaso.reserva(h), integralNumerica((x) => h - vaso.piso(x), -a, a)));
  }
  assert.ok(vaso.reserva(8) < vaso.reserva(9), 'la reserva crece con el nivel');
});

test('el borde del canal es donde se cruzan las dos caras del revestimiento', () => {
  const { canal } = NIVELES;
  assert.equal(canal.limiteX, CANAL.b);
  assert.ok(cerca(CANAL.interior(canal.limiteX), CANAL.exterior(canal.limiteX)));
  assert.equal(canal.correcto, 4);
});

test('un nivel sin mover, fuera de la rejilla o de otro tipo es un aviso gratis', () => {
  for (const h of [null, undefined, Number.NaN, '9', 9.1, 0, 12.25, Infinity]) {
    const r = revisarNivel(NIVELES.vaso, h);
    assert.equal(r.estado, 'incompleta', String(h));
    assert.match(r.mensaje, /\S/);
  }
});

// ---------- Misión 3: la cinta métrica ----------

const rejillaCinta = rejilla({ min: CINTA.paso, max: CINTA.hasta - CINTA.paso, paso: CINTA.paso });
const errorRelativo = (medida) => (CAMINO.longitud - medida) / CAMINO.longitud;

test('la cinta por tramos rectos siempre se queda corta y mejora al poner más puntos', () => {
  assert.ok(cerca(longitudPoligonal([]), CAMINO.cuerda), 'sin puntos, la cinta es la línea recta');
  let puntos = [];
  let anterior = longitudPoligonal(puntos);
  for (const x of [1.5, 0.75, 2.25, 0.3, 1.1, 2.7]) {
    puntos = [...puntos, x];
    const medida = longitudPoligonal(puntos);
    assert.ok(medida >= anterior - 1e-12, 'agregar un punto nunca acorta la cinta');
    assert.ok(medida < CAMINO.longitud);
    anterior = medida;
  }
});

test('con un punto la medida nunca entra en el margen; con dos bien repartidos sí, y mal puestos no', () => {
  for (const x of rejillaCinta) assert.equal(revisarCinta({ puntos: [x] }).estado, 'corta', `x=${x}`);
  const pareja = revisarCinta({ puntos: [1, 2] });
  assert.equal(pareja.estado, 'correcta');
  assert.ok(cerca(pareja.medida, longitudPoligonal([1, 2])));
  assert.equal(revisarCinta({ puntos: [2.5, 2.9] }).estado, 'corta');
  const corta = revisarCinta({ puntos: [0.85] });
  assert.ok(corta.error > CINTA.margen && cerca(corta.error, errorRelativo(corta.medida)));
});

test('ni ocho puntos de cinta pasan como el valor exacto de la firma', () => {
  // Codicioso: cada punto nuevo va donde más alarga la cinta.
  let puntos = [];
  for (let k = 0; k < CINTA.maxPuntos; k += 1) {
    const mejor = rejillaCinta.filter((x) => !puntos.includes(x))
      .reduce((a, b) => (longitudPoligonal([...puntos, a]) >= longitudPoligonal([...puntos, b]) ? a : b));
    puntos = [...puntos, mejor];
  }
  assert.ok(errorRelativo(longitudPoligonal(puntos)) > TOLERANCIA_LONGITUD);
  // La mejor cinta de 8 puntos en la rejilla (búsqueda exhaustiva por programación dinámica): 4,66523.
  const mejorCinta = [0.1, 0.25, 0.45, 0.7, 1, 1.35, 1.8, 2.35];
  assert.ok(cerca(longitudPoligonal(mejorCinta), 4.66523, 1e-5));
  assert.ok(errorRelativo(longitudPoligonal(mejorCinta)) > TOLERANCIA_LONGITUD);
  assert.ok(Math.abs(4.667 - CAMINO.longitud) / CAMINO.longitud < TOLERANCIA_LONGITUD, '4,667 sí pasa');
});

test('los puntos guardados se sanean: rejilla, dentro del camino, sin repetidos, ordenados y hasta el máximo', () => {
  assert.deepEqual(puntosDeCinta([2, 0.5, 0.5, 0, 3, -1, 1.23, 'x', null, 1.5]), [0.5, 1.5, 2]);
  assert.deepEqual(puntosDeCinta('nada'), []);
  assert.equal(puntosDeCinta(rejillaCinta).length, CINTA.maxPuntos);
  for (const valor of [null, {}, { puntos: [] }, { puntos: 'x' }]) {
    const r = revisarCinta(valor);
    assert.equal(r.estado, 'incompleta');
    assert.match(r.mensaje, /\S/);
  }
});

// ---------- Misión 4: tender el cable ----------

test('la flecha de diseño reproduce el cable f(x) = 10(e^(x/20) + e^(−x/20))', () => {
  assert.ok(cerca(TENDIDO.flechaDiseno, 10 * (Math.E + 1 / Math.E) - 20));
  assert.ok(cerca(TENDIDO.alturaTorre, CABLE.f(CABLE.hasta)));
  const { a, y } = catenariaConFlecha(TENDIDO.flechaDiseno);
  assert.ok(cerca(a, 20, 1e-6));
  for (const x of [-20, -7, 0, 12, 20]) assert.ok(cerca(y(x), CABLE.f(x), 1e-6), `x=${x}`);
});

test('con cualquier flecha el cable cuelga de las torres y baja justo esa flecha en el centro', () => {
  for (const flecha of [1, 4.3, 15, 20]) {
    const { y } = catenariaConFlecha(flecha);
    assert.ok(cerca(y(CABLE.desde), TENDIDO.alturaTorre, 1e-6));
    assert.ok(cerca(y(CABLE.hasta), TENDIDO.alturaTorre, 1e-6));
    assert.ok(cerca(TENDIDO.alturaTorre - y(0), flecha, 1e-6));
  }
});

test('solo las flechas a 0,1 m de la de diseño tienden bien el cable', () => {
  const aciertan = [];
  for (const flecha of rejilla(TENDIDO.flecha)) {
    const { estado, mensaje } = revisarTendido(flecha);
    if (estado === 'correcta') aciertan.push(flecha);
    else {
      assert.equal(estado, flecha < TENDIDO.flechaDiseno ? 'tensa' : 'floja', `flecha=${flecha}`);
      assert.match(mensaje, /\S/);
    }
  }
  assert.deepEqual(aciertan, [10.8, 10.9]);
  for (const malo of [null, Number.NaN, '10.9', 0.5, 25, 10.85]) assert.equal(revisarTendido(malo).estado, 'incompleta', String(malo));
});
