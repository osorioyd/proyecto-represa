// Chrome sin ventana para las pruebas de navegador. Sin dependencias: habla el protocolo de depuración por WebSocket.
// Usa el Chrome (o Edge) instalado; para otra ruta: CHROME=/ruta/al/navegador npm run test:navegador

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const RUTAS = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];
const PAUSA_MS = 50;
const LIMITE_MS = 15000;

export const rutaDelNavegador = () => RUTAS.find((ruta) => ruta && existsSync(ruta)) ?? null;
const pausa = (ms) => new Promise((resolver) => { setTimeout(resolver, ms); });

/** Repite `probar` hasta que devuelva algo verdadero; así las pruebas no dependen de pausas fijas. */
async function esperarA(probar, descripcion) {
  const limite = Date.now() + LIMITE_MS;
  for (;;) {
    const valor = await probar();
    if (valor) return valor;
    if (Date.now() > limite) throw new Error(`No ocurrió a tiempo: ${descripcion}`);
    await pausa(PAUSA_MS);
  }
}

async function conectar(url) {
  const socket = new WebSocket(url);
  await new Promise((resolver, rechazar) => { socket.onopen = resolver; socket.onerror = rechazar; });
  const pendientes = new Map();
  const oyentes = [];
  let ultimoId = 0;
  socket.onmessage = ({ data }) => {
    const mensaje = JSON.parse(data);
    if (!mensaje.id) { oyentes.forEach((oyente) => oyente(mensaje)); return; }
    const { resolver, rechazar } = pendientes.get(mensaje.id);
    pendientes.delete(mensaje.id);
    if (mensaje.error) rechazar(new Error(mensaje.error.message));
    else resolver(mensaje.result);
  };
  return {
    alRecibir: (oyente) => oyentes.push(oyente),
    enviar: (method, params = {}, sessionId = undefined) => new Promise((resolver, rechazar) => {
      ultimoId += 1;
      pendientes.set(ultimoId, { resolver, rechazar });
      socket.send(JSON.stringify({ id: ultimoId, method, params, sessionId }));
    }),
  };
}

/** El navegador escribe en su perfil el puerto que eligió. */
async function conectarAlPerfil(perfil) {
  const [puerto, ruta] = await esperarA(async () => {
    const lineas = (await readFile(join(perfil, 'DevToolsActivePort'), 'utf8').catch(() => '')).split('\n');
    return lineas[1] ? lineas : null;
  }, 'arranque del navegador');
  return conectar(`ws://127.0.0.1:${puerto}${ruta}`);
}

export async function abrirNavegador() {
  const perfil = await mkdtemp(join(tmpdir(), 'represa-pruebas-'));
  const proceso = spawn(rutaDelNavegador(), [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--disable-3d-apis', 'about:blank',
  ], { stdio: 'ignore' });
  const cerrado = new Promise((resolver) => { proceso.once('exit', resolver); });
  const limpiar = async () => {
    await cerrado;
    await rm(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  };
  const conexion = await conectarAlPerfil(perfil).catch(async (error) => {
    proceso.kill(); // que no quede un navegador abierto sin nadie que lo cierre
    await limpiar();
    throw error;
  });

  return {
    /** Página nueva, con su propio almacenamiento, que se comporta como un celular de `ancho` × `alto`. */
    async paginaCelular({ ancho = 390, alto = 844 } = {}) {
      const { browserContextId } = await conexion.enviar('Target.createBrowserContext');
      const { targetId } = await conexion.enviar('Target.createTarget', { url: 'about:blank', browserContextId });
      const { sessionId } = await conexion.enviar('Target.attachToTarget', { targetId, flatten: true });
      const pagina = crearPagina((metodo, params) => conexion.enviar(metodo, params, sessionId));
      conexion.alRecibir((mensaje) => { if (mensaje.sessionId === sessionId) pagina.anotar(mensaje); });
      await pagina.preparar();
      await pagina.pantalla(ancho, alto);
      return pagina;
    },
    async cerrar() {
      await conexion.enviar('Browser.close').catch(() => proceso.kill());
      await limpiar();
    },
  };
}

function crearPagina(enviar) {
  const errores = [];

  async function evaluar(expresion) {
    const { result, exceptionDetails } = await enviar('Runtime.evaluate', { expression: expresion, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(`${expresion}\n→ ${exceptionDetails.exception?.description ?? exceptionDetails.text}`);
    return result.value;
  }
  const esperar = (expresion) => esperarA(() => evaluar(expresion).catch(() => false), expresion);

  /** Centro visible del elemento, comprobando que nada lo tape: un dedo no puede tocar lo que está cubierto. */
  const puntoDe = (selector, texto) => evaluar(`(() => {
    const nodo = [...document.querySelectorAll(${JSON.stringify(selector)})].find((n) => n.textContent.includes(${JSON.stringify(texto)}));
    if (!nodo) return null;
    nodo.scrollIntoView({ block: 'center', behavior: 'instant' });
    const { left, top, width, height } = nodo.getBoundingClientRect();
    const x = left + width / 2, y = top + height / 2;
    return nodo.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
  })()`);

  return {
    errores,
    evaluar,
    esperar,
    async preparar() {
      await Promise.all(['Runtime.enable', 'Page.enable', 'Network.enable'].map((metodo) => enviar(metodo)));
      await enviar('Emulation.setTouchEmulationEnabled', { enabled: true });
    },
    anotar({ method, params }) {
      if (method === 'Runtime.exceptionThrown') errores.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
    },
    pantalla: (width, height) => enviar('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true }),
    /** Simula que esos archivos no cargan ('*texto*'); con [] vuelve la conexión. */
    bloquear: (urls) => enviar('Network.setBlockedURLs', { urls }),
    async abrir(url) {
      await enviar('Page.navigate', { url });
      await esperar(`location.href.startsWith(${JSON.stringify(url)}) && document.readyState === 'complete'`);
    },
    /** Toque real de un dedo sobre el elemento del selector que contenga `texto`. */
    async tocar(selector, texto = '') {
      const punto = await esperarA(() => puntoDe(selector, texto), `poder tocar ${selector} «${texto}»`);
      await enviar('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [punto] });
      await enviar('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    },
    async escribir(selector, texto) {
      await esperar(`Boolean(document.querySelector(${JSON.stringify(selector)}))`);
      await evaluar(`document.querySelector(${JSON.stringify(selector)}).focus()`);
      await enviar('Input.insertText', { text: texto });
    },
  };
}
