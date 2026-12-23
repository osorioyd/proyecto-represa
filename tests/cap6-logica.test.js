import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sumaRiemann } from '../js/core/riemann.js';
import {
  COMPUERTA,
  RESORTE,
  MERCADO,
  CONTRATOS,
  OFERTAS,
  REP_OFERTA_OPTIMA,
  valorPresente,
  valorNominal,
  ofertaOptima,
  liquidarOferta,
  reputacionOferta,
  VIGA,
  fuerzaHasta,
  revisarViga,
  RETO_RESORTE,
  trabajoEntre,
  revisarResorte,
  TARIFA,
  mercadoConPrecio,
  revisarTarifa,
  satisfaccion,
  TOLERANCIA_VP,
  pagosAnuales,
  valorHoy,
} from '../js/capitulos/cap6-negocio/logica.js';

const cerca = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
const integralNumerica = (f, a, b, n = 20000) => sumaRiemann(f, a, b, n, 'medio');
const relativo = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

test('la compuerta: cada franja empuja 49000·y N por metro de alto y la fuerza total es 220 500 N', () => {
  const { franja, alto, fuerza, fuerzaMitadInferior } = COMPUERTA;
  assert.ok(cerca(franja(2), 98000, 1e-9));
  assert.ok(relativo(integralNumerica(franja, 0, alto), fuerza));
  assert.equal(fuerza, 220500);
  assert.ok(relativo(integralNumerica(franja, alto / 2, alto), fuerzaMitadInferior));
  assert.equal(fuerzaMitadInferior, 165375);
  assert.ok(cerca(fuerzaMitadInferior / fuerza, 0.75, 1e-12), 'la mitad de abajo soporta tres cuartos de la fuerza');
});

test('el resorte del vertedero: k = 20 000 N/m y el trabajo de 0,2 a 0,4 m es 1200 J', () => {
  const { fuerzaReferencia, deformacionReferencia, k, desde, hasta, trabajo } = RESORTE;
  assert.equal(k, fuerzaReferencia / deformacionReferencia);
  assert.equal(k, 20000);
  assert.ok(relativo(integralNumerica((x) => k * x, desde, hasta), trabajo));
  assert.ok(cerca(trabajo, 1200, 1e-9));
});

test('el mercado del pueblo se equilibra en q = 20 a precio 30, con EC = 800/3 y EP = 640/3', () => {
  const { demanda, oferta, cantidad, precio, excedenteConsumidor, excedenteProductor } = MERCADO;
  assert.ok(cerca(demanda(cantidad), precio, 1e-12));
  assert.ok(cerca(oferta(cantidad), precio, 1e-12));
  assert.ok(relativo(integralNumerica((q) => demanda(q) - precio, 0, cantidad), excedenteConsumidor));
  assert.ok(relativo(integralNumerica((q) => precio - oferta(q), 0, cantidad), excedenteProductor));
  assert.ok(cerca(excedenteConsumidor, 800 / 3, 1e-12));
  assert.ok(cerca(excedenteProductor, 640 / 3, 1e-12));
});

test('el valor presente de un flujo a + b·t coincide con la integral de f(t)·e^(−rt)', () => {
  const { tasa, plazo } = CONTRATOS;
  for (const o of OFERTAS.filter((x) => x.tipo === 'flujo')) {
    const numerico = integralNumerica((t) => (o.base + o.crecimiento * t) * Math.exp(-tasa * t), 0, plazo);
    assert.ok(relativo(valorPresente(o), numerico), o.id);
  }
});

test('los dos contratos suman lo mismo en pesos (100 M) pero valen distinto hoy', () => {
  const fijo = OFERTAS.find((o) => o.id === 'contrato-fijo');
  const creciente = OFERTAS.find((o) => o.id === 'contrato-creciente');
  assert.ok(cerca(valorNominal(fijo), 100, 1e-9));
  assert.ok(cerca(valorNominal(creciente), 100, 1e-9));
  assert.ok(cerca(valorPresente(fijo), 100 - 100 / Math.E, 1e-9));
  assert.ok(cerca(valorPresente(creciente), 160 - 280 / Math.E, 1e-9));
  assert.equal(valorPresente(OFERTAS.find((o) => o.id === 'pago-unico')), 60);
});

test('la oferta óptima es el contrato fijo: no pierde valor y da reputación', () => {
  assert.equal(ofertaOptima().id, 'contrato-fijo');
  const liq = liquidarOferta('contrato-fijo');
  assert.equal(liq.perdida, 0);
  assert.equal(liq.esOptima, true);
  assert.equal(reputacionOferta(liq), REP_OFERTA_OPTIMA);
});

test('elegir otra oferta pierde la diferencia de valor presente', () => {
  const unico = liquidarOferta('pago-unico');
  assert.ok(cerca(unico.perdida, 100 - 100 / Math.E - 60, 1e-9));
  const creciente = liquidarOferta('contrato-creciente');
  assert.ok(cerca(creciente.perdida, (100 - 100 / Math.E) - (160 - 280 / Math.E), 1e-9));
  assert.equal(reputacionOferta(creciente), 0);
});

test('una oferta desconocida es un error', () => {
  assert.throws(() => liquidarOferta('trueque'), RangeError);
});

/** Valores de una rejilla { min, max, paso }, redondeados para no arrastrar errores de punto flotante. */
const rejilla = ({ min, max, paso }) => {
  const valores = [];
  for (let k = 0; min + k * paso <= max + 1e-9; k += 1) valores.push(Math.round((min + k * paso) * 1000) / 1000);
  return valores;
};

// ---------- Misión 1: el agua sube y la viga reparte la fuerza ----------

test('la viga reparte la fuerza en dos partes iguales a 3/√2 m de profundidad; solo 2,10 y 2,15 encajan', () => {
  assert.ok(cerca(VIGA.equilibrio, 3 / Math.sqrt(2), 1e-12));
  assert.ok(cerca(fuerzaHasta(VIGA.equilibrio), COMPUERTA.fuerza / 2, 1e-6));
  assert.ok(cerca(fuerzaHasta(3), COMPUERTA.fuerza, 1e-6));
  assert.ok(cerca(COMPUERTA.fuerza - fuerzaHasta(1.5), COMPUERTA.fuerzaMitadInferior, 1e-6), 'la mitad de abajo: 75 %');
  const aciertan = [];
  for (const viga of rejilla(VIGA.profundidad)) {
    const r = revisarViga({ agua: 3, viga });
    if (r.estado === 'correcta') aciertan.push(viga);
    else {
      assert.equal(r.estado, viga < VIGA.equilibrio ? 'alta' : 'baja', `viga=${viga}`);
      assert.match(r.mensaje, /%/);
    }
  }
  assert.deepEqual(aciertan, [2.1, 2.15]);
  assert.match(revisarViga({ agua: 3, viga: 1.5 }).mensaje, /75 %/);
});

test('sin el agua arriba o sin la viga en su lugar, comprobar es un aviso gratis', () => {
  for (const valor of [null, {}, { agua: 2.75, viga: 2.1 }, { agua: 3 }, { agua: 3, viga: 2.12 }, { agua: 3, viga: 0 }, { agua: '3', viga: 2.1 }]) {
    const r = revisarViga(valor);
    assert.equal(r.estado, 'incompleta', JSON.stringify(valor));
    assert.match(r.mensaje, /\S/);
  }
  assert.equal(revisarViga({ agua: 3, viga: 2.1 }).estado, 'correcta');
});

// ---------- Misión 2: comprimir el resorte ----------

test('el trabajo es el área bajo F(x) = 20000x: 500 J llevan el resorte de 0,2 m a 0,3 m, y solo ese valor encaja', () => {
  assert.ok(cerca(trabajoEntre(0.2, 0.4), RESORTE.trabajo, 1e-9));
  assert.ok(cerca(trabajoEntre(0.2, 0.3), RETO_RESORTE.trabajoCreciente, 1e-9));
  assert.ok(cerca(trabajoEntre(0.2, 0.35), integralNumerica((x) => RESORTE.k * x, 0.2, 0.35), 1e-6));
  const aciertan = [];
  for (const x of rejilla(RETO_RESORTE.compresion)) {
    const r = revisarResorte({ x });
    if (r.estado === 'correcta') aciertan.push(x);
    else {
      assert.equal(r.estado, x < 0.3 ? 'corto' : 'largo', `x=${x}`);
      assert.match(r.mensaje, /\S/);
    }
  }
  assert.deepEqual(aciertan, [0.3]);
  for (const valor of [null, {}, { x: 0.305 }, { x: 0.5 }, { x: 'x' }]) assert.equal(revisarResorte(valor).estado, 'incompleta', JSON.stringify(valor));
});

// ---------- Misión 3: el deslizador del precio ----------

test('con cualquier precio se vende lo menor entre oferta y demanda, y se pierde algo salvo en el equilibrio', () => {
  const equilibrio = mercadoConPrecio(MERCADO.precio);
  assert.ok(cerca(equilibrio.q, MERCADO.cantidad, 1e-9));
  assert.ok(cerca(equilibrio.ec, MERCADO.excedenteConsumidor, 1e-9));
  assert.ok(cerca(equilibrio.ep, MERCADO.excedenteProductor, 1e-9));
  assert.ok(cerca(equilibrio.perdida, 0, 1e-9));
  for (const p of rejilla(TARIFA.precio)) {
    const m = mercadoConPrecio(p);
    assert.ok(m.perdida >= -1e-9, `p=${p}`);
    assert.ok(cerca(m.ec, integralNumerica((q) => MERCADO.demanda(q) - p, 0, m.q), 1e-4), `EC p=${p}`);
    assert.ok(cerca(m.ep, integralNumerica((q) => p - MERCADO.oferta(q), 0, m.q), 1e-4), `EP p=${p}`);
  }
  assert.ok(mercadoConPrecio(25).ec > equilibrio.ec, 'al alcalde le gusta una tarifa más baja...');
  assert.ok(mercadoConPrecio(25).ep < equilibrio.ep, '...y a la empresa, una más alta');
});

test('la tarifa justa es el equilibrio P = 30; cualquier otra se cobra con su explicación', () => {
  const aciertan = rejilla(TARIFA.precio).filter((p) => revisarTarifa({ precio: p }).estado === 'correcta');
  assert.deepEqual(aciertan, [30]);
  assert.equal(revisarTarifa({ precio: 25 }).estado, 'baja');
  assert.equal(revisarTarifa({ precio: 35 }).estado, 'alta');
  for (const valor of [null, {}, { precio: 30.2 }, { precio: 60 }]) assert.equal(revisarTarifa(valor).estado, 'incompleta', JSON.stringify(valor));
});

test('la satisfacción sube con lo que cada uno gana frente al equilibrio', () => {
  assert.equal(satisfaccion(300, 266), 3);
  assert.equal(satisfaccion(266, 266), 2);
  assert.equal(satisfaccion(200, 266), 1);
  assert.equal(satisfaccion(100, 266), 0);
});

// ---------- Misión 4: la máquina del tiempo ----------

test('los pagos anuales suman lo nominal y, traídos al presente, se acercan al valor presente exacto', () => {
  for (const oferta of OFERTAS) {
    const pagos = pagosAnuales(oferta);
    assert.ok(cerca(pagos.reduce((s, p) => s + p.monto, 0), valorNominal(oferta), 1e-9), oferta.id);
    const hoy = pagos.reduce((s, p) => s + valorHoy(p), 0);
    assert.ok(Math.abs(hoy - valorPresente(oferta)) / valorPresente(oferta) < 1e-3, oferta.id);
  }
  assert.equal(valorHoy({ t: 10, monto: 10 }), 10 * Math.exp(-1));
});

test('la firma del contrato creciente pide el valor exacto: la aproximación de la máquina no pasa', () => {
  const creciente = OFERTAS.find((o) => o.id === 'contrato-creciente');
  const exacto = valorPresente(creciente);
  const maquina = pagosAnuales(creciente).reduce((s, p) => s + valorHoy(p), 0);
  assert.ok(Math.abs(maquina - exacto) / exacto > TOLERANCIA_VP);
  assert.ok(Math.abs(56.99 - exacto) / exacto < TOLERANCIA_VP, '56,99 sí pasa');
});
