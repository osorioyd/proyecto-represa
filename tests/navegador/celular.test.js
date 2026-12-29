// El juego en un celular, con toques reales: navegación, ejercicios, guardado, visualización y fallas de carga.
// Se corre aparte (npm run test:navegador) porque necesita Chrome o Edge instalado.

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { iniciar } from '../../scripts/servidor.mjs';
import { abrirNavegador, rutaDelNavegador } from './chrome.js';

const CAPITULOS = 6;
const PANTALLAS = [[320, 568], [390, 844], [844, 390]];
const opciones = { skip: rutaDelNavegador() ? false : 'No encontré Chrome ni Edge: usa CHROME=/ruta/al/navegador' };

let servidor;
let navegador;
let url;

before(async () => {
  if (opciones.skip) return;
  servidor = iniciar(0);
  await new Promise((resolver) => { servidor.once('listening', resolver); });
  url = `http://127.0.0.1:${servidor.address().port}/`;
  navegador = await abrirNavegador();
});

after(async () => {
  await navegador?.cerrar();
  servidor?.close();
});

const CAPITULO_HECHO = { estrellas: 3, perdidas: 0, reputacion: 500, aciertos: 5, preguntas: 5, decisionOptima: true };

/** Deja guardada una partida con las primeras `hechas` fases terminadas (y otras a medias) y abre el juego. */
async function abrirConPartida(pagina, hechas, enCurso = {}) {
  const capitulos = Object.fromEntries(Array.from({ length: hechas }, (_, i) => [`cap${i + 1}`, CAPITULO_HECHO]));
  const partida = { fondo: 100, reputacion: 1000, bitacora: [], capitulos, enCurso, perfil: { nombre: 'Prueba' } };
  await pagina.abrir(url);
  await pagina.evaluar(`localStorage.setItem('represa.v1', ${JSON.stringify(JSON.stringify(partida))})`);
  await pagina.abrir(url);
}

const irAlMapa = async (pagina) => { await pagina.tocar('#nav-mapa'); await pagina.esperar('document.querySelector(".mapa")'); };
const abrirFase = async (pagina, numero) => {
  await pagina.tocar(`.fase:nth-child(${numero}) .btn-pri`);
  await pagina.esperar('document.querySelector(".vista-capitulo .pregunta, .vista-capitulo .mision")');
};
const texto = (pagina, selector) => pagina.evaluar(`document.querySelector(${JSON.stringify(selector)})?.textContent ?? null`);
const avisoVisible = (pagina, id) => pagina.evaluar(`document.getElementById('${id}').getBoundingClientRect().height > 0`);
const seSaleDeLaPantalla = (pagina) => pagina.evaluar('document.documentElement.scrollWidth > window.innerWidth');

test('se navega con el dedo: jugador nuevo, mapa, fase y regreso al inicio', opciones, async () => {
  const pagina = await navegador.paginaCelular();
  await pagina.abrir(url);
  await pagina.tocar('.portada .btn-pri', 'Empezar la obra');
  await pagina.escribir('.jugador-nuevo .campo', 'Ana');
  await pagina.tocar('.jugador-nuevo button[type=submit]');
  await pagina.esperar('document.querySelector(".mapa")');
  await abrirFase(pagina, 1);
  assert.equal(await texto(pagina, '#nav-fase'), 'Fase 1');
  await irAlMapa(pagina);
  await pagina.tocar('#nav-inicio');
  await pagina.esperar('document.querySelector(".portada .jugador-actual")?.textContent.includes("Ana")');
  assert.deepEqual(pagina.errores, []);
});

test('se resuelve un ejercicio tocando la integral, y todo sigue igual al recargar', opciones, async () => {
  const pagina = await navegador.paginaCelular();
  await abrirConPartida(pagina, 1);
  await irAlMapa(pagina);
  await abrirFase(pagina, 2);
  const RETO = '#cap2-maquina-rio';
  await pagina.esperar(`document.querySelector('${RETO} .aviso-cobro')`);
  assert.match(await texto(pagina, `${RETO} .aviso-cobro`), /incorrecta cuesta \$3,0 M/, 'el cobro se explica antes de responder');
  await pagina.tocar(`${RETO} [data-herramienta="fracciones"]`);
  await pagina.tocar(`${RETO} [data-pieza="den"]`);
  await pagina.tocar(`${RETO} button[type=submit]`);
  await pagina.esperar(`document.querySelector('${RETO} .retro-error')`);
  await pagina.tocar(`${RETO} [data-herramienta="sustitucion"]`);
  await pagina.tocar(`${RETO} button[type=submit]`);
  await pagina.esperar(`document.querySelector('${RETO}.pregunta-resuelta')`);
  assert.equal(await pagina.evaluar(`document.querySelector('${RETO} .aviso-cobro').hidden`), true, 'resuelta, ya no hay nada que cobrar');
  await pagina.tocar(`${RETO} .procedimiento summary`);
  await pagina.esperar(`document.querySelector('${RETO} .procedimiento').open`);
  assert.equal(await pagina.evaluar(`[...document.querySelectorAll('${RETO} .procedimiento p')].some((p) => p.scrollWidth > p.clientWidth + 1)`), false, 'el paso a paso no se corta');

  const cifras = 'document.getElementById("hud-fondo").textContent + " · " + document.getElementById("hud-reputacion").textContent';
  await pagina.esperar(`(${cifras}) === '$97,0 M · 1.050'`);
  await pagina.abrir(url);
  await pagina.esperar(`(${cifras}) === '$97,0 M · 1.050'`);
  await irAlMapa(pagina);
  await abrirFase(pagina, 2);
  await pagina.esperar(`document.querySelector('${RETO}.pregunta-resuelta')`);
  assert.equal(await texto(pagina, `${RETO} .intentos`), 'Intentos: 2/3');
  assert.deepEqual(pagina.errores, []);
});

test('el mapa muestra la fase a medias: porcentaje, etiqueta y vista previa de cómo quedará', opciones, async () => {
  const pagina = await navegador.paginaCelular();
  await abrirConPartida(pagina, 1, { cap2: { inicio: { fondo: 100, reputacion: 0 }, registros: {}, avance: 0.5 } });
  await irAlMapa(pagina);
  assert.equal(await texto(pagina, '.progreso-obra strong'), '25 %');
  assert.equal(await texto(pagina, '.avance .etiqueta-vista'), 'Tu avance actual: fase 2 en obra');
  await pagina.tocar('.chip-etapa', 'Fase 2');
  assert.equal(await texto(pagina, '.avance .etiqueta-vista'), 'Vista previa: aún no construido');
  await pagina.tocar('.chip-etapa', 'Fase 1');
  assert.equal(await texto(pagina, '.avance .etiqueta-vista'), 'Fase ya construida');
  await pagina.tocar('.avance .btn-texto', 'Volver a mi avance');
  assert.equal(await texto(pagina, '.avance .etiqueta-vista'), 'Tu avance actual: fase 2 en obra');
  assert.deepEqual(pagina.errores, []);
});

test('ninguna pantalla se sale por los lados, ni acostada ni en un celular angosto', opciones, async () => {
  const pagina = await navegador.paginaCelular();
  const revisar = async (donde) => {
    for (const [ancho, alto] of PANTALLAS) {
      await pagina.pantalla(ancho, alto);
      await pagina.esperar(`window.innerWidth === ${ancho}`);
      assert.equal(await seSaleDeLaPantalla(pagina), false, `${donde} en ${ancho} × ${alto}`);
    }
    assert.equal(await pagina.evaluar('document.querySelectorAll(".katex-error").length'), 0, `${donde}: fórmulas rotas`);
  };
  await abrirConPartida(pagina, CAPITULOS);
  await revisar('la portada');
  for (let fase = 1; fase <= CAPITULOS; fase += 1) {
    await irAlMapa(pagina);
    if (fase === 1) await revisar('el mapa');
    await abrirFase(pagina, fase);
    await revisar(`la fase ${fase}`);
  }
  assert.deepEqual(pagina.errores, []);
});

test('sin las librerías de fórmulas se avisa, no se abre un capítulo a medias y «Reintentar» lo recupera', opciones, async () => {
  const pagina = await navegador.paginaCelular();
  await abrirConPartida(pagina, 1);
  await pagina.bloquear(['*/lib/katex/*', '*/lib/mathjs/*']);
  await pagina.abrir(url);
  assert.equal(await avisoVisible(pagina, 'aviso-librerias'), true);
  await irAlMapa(pagina);
  assert.equal(await pagina.evaluar('document.querySelectorAll(".extra").length'), 0, 'no corre el reloj de un imprevisto que no se puede responder');
  await pagina.tocar('.fase:nth-child(2) .btn-pri');
  await pagina.esperar('document.querySelector("#app .aviso-error")');
  assert.equal(await pagina.evaluar('document.querySelectorAll(".pregunta").length'), 0);

  await pagina.tocar('#app .aviso-error .btn', 'Reintentar'); // todavía sin conexión
  await pagina.esperar('document.getElementById("aviso-librerias").textContent.includes("siguen sin cargar")');

  await pagina.bloquear([]);
  await pagina.tocar('#aviso-librerias .btn', 'Reintentar');
  await pagina.esperar('document.querySelector("#cap2-maquina-rio [data-pieza]")');
  assert.equal(await avisoVisible(pagina, 'aviso-librerias'), false);
  // Sin los estilos de KaTeX cada fórmula se ve dos veces («uu»): su versión para lectores de pantalla queda a la vista.
  assert.equal(await pagina.evaluar('getComputedStyle(document.querySelector(".katex-mathml")).position'), 'absolute', 'también vuelven los estilos');
  await irAlMapa(pagina);
  assert.equal(await pagina.evaluar('document.querySelectorAll(".extra").length > 0'), true, 'el tablero vuelve');
  assert.deepEqual(pagina.errores, []);
});

test('recuperar las librerías no borra el nombre que se está escribiendo en la portada', opciones, async () => {
  const pagina = await navegador.paginaCelular();
  await pagina.bloquear(['*/lib/mathjs/*']);
  await pagina.abrir(url);
  await pagina.tocar('.portada .btn-pri', 'Empezar la obra');
  await pagina.escribir('.jugador-nuevo .campo', 'Ana');
  await pagina.bloquear([]);
  await pagina.tocar('#aviso-librerias .btn', 'Reintentar');
  await pagina.esperar('document.getElementById("aviso-librerias").hidden');
  assert.equal(await pagina.evaluar('document.querySelector(".jugador-nuevo .campo")?.value'), 'Ana');
});

test('si no carga un capítulo o el torno 3D, cada uno se reintenta desde su propio aviso', opciones, async () => {
  const pagina = await navegador.paginaCelular();
  await abrirConPartida(pagina, 4);
  await pagina.bloquear(['*/cap5-tanques/capitulo.js', '*/lib/three/*']);
  await pagina.abrir(url);
  await irAlMapa(pagina);
  await pagina.tocar('.fase:nth-child(5) .btn-pri');
  await pagina.esperar('document.querySelector("#app .aviso-error")');
  await pagina.bloquear(['*/lib/three/*']);
  await pagina.tocar('#app .aviso-error .btn', 'Reintentar');
  await pagina.esperar('document.querySelector(".torno-3d .aviso-3d")?.textContent.includes("No cargó la vista 3D")');
  await pagina.bloquear([]);
  await pagina.tocar('.torno-3d .aviso-3d .btn', 'Reintentar');
  await pagina.esperar('document.querySelector(".torno-3d")?.textContent.includes("no está disponible en este navegador")');
  assert.deepEqual(pagina.errores, []);
});

test('si no carga la vista 3D el capítulo se puede jugar, y se reintenta desde el mismo recuadro', opciones, async () => {
  const pagina = await navegador.paginaCelular();
  await abrirConPartida(pagina, 1);
  await pagina.bloquear(['*/lib/three/*']);
  await pagina.abrir(url);
  await irAlMapa(pagina);
  await pagina.esperar('document.querySelector(".avance .aviso-3d")?.textContent.includes("No cargó la vista 3D")');
  await pagina.bloquear([]);
  await pagina.tocar('.avance .aviso-3d .btn', 'Reintentar');
  // Aquí Three.js ya cargó: estas pruebas corren sin WebGL y lo que se ve es el otro aviso.
  await pagina.esperar('document.querySelector(".avance .aviso-3d")?.textContent.includes("Tu navegador no pudo")');
  await abrirFase(pagina, 2);
  assert.deepEqual(pagina.errores, []);
});

test('si falla un módulo del juego, la página lo dice en vez de quedar en blanco', opciones, async () => {
  const pagina = await navegador.paginaCelular();
  await pagina.bloquear(['*/js/ui/hud.js']);
  await pagina.abrir(url);
  await pagina.esperar('document.getElementById("aviso-arranque").getBoundingClientRect().height > 0');
  await pagina.bloquear([]);
  await pagina.tocar('#aviso-arranque .btn', 'Reintentar');
  await pagina.esperar('document.querySelector(".portada")');
  assert.equal(await avisoVisible(pagina, 'aviso-arranque'), false);
});
