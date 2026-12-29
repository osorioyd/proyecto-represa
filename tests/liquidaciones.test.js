// El cierre de cada fase cobra una liquidación. Aquí se comprueba, en las seis, que lo cobrado cuadra con lo que se
// muestra y que la partida se recupera igual al recargar la página justo después.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearEstado, FONDO_INICIAL } from '../js/core/estado.js';
import { enDecimas } from '../js/core/dinero.js';
import { sumaRiemann } from '../js/core/riemann.js';
import { TERRENO, liquidarMedicion } from '../js/capitulos/cap1-topografia/logica.js';
import { liquidarContrato } from '../js/capitulos/cap2-taller/logica.js';
import { liquidarNivel } from '../js/capitulos/cap3-planos/logica.js';
import { liquidarPedido } from '../js/capitulos/cap4-embalse/logica.js';
import { liquidarOferta } from '../js/capitulos/cap6-negocio/logica.js';

const almacenFalso = () => {
  const datos = new Map();
  return { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, String(v)) };
};

const medicion = liquidarMedicion({ estimado: sumaRiemann(TERRENO.f, TERRENO.a, TERRENO.b, 5, 'medio'), n: 5 });

/** Cobros del cierre de cada fase con decisiones que cuestan, para que haya algo que redondear. */
const LIQUIDACIONES = {
  cap1: [medicion.costoMediciones, medicion.penalizacion],
  cap2: [liquidarContrato('andes').sobrecosto],
  cap3: [liquidarNivel(2.35).costo],
  cap4: [liquidarPedido(141).costo],
  cap5: [6 * Math.PI * 0.2], // cilindro compacto: 42π − 36π m² de lámina extra a $0,2 M
  cap6: [liquidarOferta('contrato-creciente').perdida],
};

const comoSeMuestra = (millones) => Number(millones.toFixed(1));

test('el fondo baja exactamente lo que se muestra en cada liquidación, de la fase 1 a la 6', () => {
  const estado = crearEstado(almacenFalso());
  let mostrado = FONDO_INICIAL;
  for (const [capitulo, cobros] of Object.entries(LIQUIDACIONES)) {
    for (const monto of cobros) {
      estado.gastar(monto, 'Liquidación', capitulo);
      mostrado = enDecimas(mostrado - comoSeMuestra(monto));
      assert.equal(estado.fondo, mostrado, capitulo);
      assert.equal(estado.bitacora.at(-1).monto, comoSeMuestra(monto), 'la bitácora guarda lo cobrado');
    }
  }
});

for (const [capitulo, cobros] of Object.entries(LIQUIDACIONES)) {
  test(`recargar después de la liquidación de ${capitulo} recupera la partida y no vuelve a cobrar`, () => {
    const almacen = almacenFalso();
    const estado = crearEstado(almacen);
    estado.capituloEnCurso(capitulo).guardar('decision', 'tomada');
    cobros.forEach((monto) => estado.gastar(monto, 'Liquidación', capitulo));
    estado.ganarReputacion(150, 'Decisión', capitulo);
    const perdidas = enDecimas(FONDO_INICIAL - estado.fondo);
    estado.completarCapitulo(capitulo, { estrellas: 2, perdidas, reputacion: 150, aciertos: 5, preguntas: 5, decisionOptima: false });

    const recargada = crearEstado(almacen);
    assert.equal(recargada.fondo, estado.fondo);
    assert.equal(recargada.reputacion, 150);
    assert.deepEqual(recargada.bitacora, estado.bitacora);
    assert.equal(recargada.capitulos[capitulo].perdidas, perdidas);
    assert.equal(recargada.capituloEnCurso(capitulo).leer('decision'), undefined, 'no queda nada por liquidar otra vez');
  });
}

test('una partida guardada con centésimas por una versión anterior queda en décimas con el siguiente cobro', () => {
  const almacen = almacenFalso();
  almacen.setItem('represa.v1', JSON.stringify({ fondo: 90.72, reputacion: 0, capitulos: {}, bitacora: [] }));
  const estado = crearEstado(almacen);
  assert.equal(estado.fondo, 90.72);
  estado.gastar(3, 'Revisión técnica', 'cap2');
  assert.equal(estado.fondo, 87.7);
});
