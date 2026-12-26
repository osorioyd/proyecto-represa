// Servidor local para desarrollo: `npm start` → http://localhost:8080
// A diferencia de `python -m http.server`, le pide al navegador no guardar copias (Cache-Control: no-store),
// así nunca se mezclan módulos viejos con nuevos después de editar el código. Sin dependencias.

import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PUERTO_POR_DEFECTO = 8080;
const RAIZ_DEL_JUEGO = resolve(fileURLToPath(new URL('..', import.meta.url)));

export const CABECERAS_SIN_CACHE = Object.freeze({ 'Cache-Control': 'no-store' });

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

export const tipoDeContenido = (ruta) => TIPOS[extname(ruta).toLowerCase()] ?? 'application/octet-stream';

/** Ruta del archivo pedido dentro de `raiz`, o null si la URL es inválida o intenta salir de la carpeta. */
export function resolverArchivo(raiz, urlRuta) {
  let ruta;
  try {
    ruta = decodeURIComponent(urlRuta.split('?')[0]);
  } catch {
    return null;
  }
  if (ruta.endsWith('/')) ruta += 'index.html';
  const archivo = resolve(raiz, `.${ruta}`);
  return archivo.startsWith(raiz + sep) ? archivo : null;
}

async function archivoAServir(urlRuta) {
  const archivo = resolverArchivo(RAIZ_DEL_JUEGO, urlRuta);
  if (!archivo) return null;
  try {
    const info = await stat(archivo);
    return info.isDirectory() ? join(archivo, 'index.html') : archivo;
  } catch {
    return null;
  }
}

function responder(peticion, respuesta) {
  archivoAServir(peticion.url).then((archivo) => {
    if (!archivo) {
      respuesta.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...CABECERAS_SIN_CACHE });
      respuesta.end('No encontrado');
      return;
    }
    const flujo = createReadStream(archivo);
    flujo.once('open', () => respuesta.writeHead(200, { 'Content-Type': tipoDeContenido(archivo), ...CABECERAS_SIN_CACHE }));
    flujo.once('error', () => {
      if (!respuesta.headersSent) respuesta.writeHead(404, CABECERAS_SIN_CACHE);
      respuesta.end();
    });
    flujo.pipe(respuesta);
  });
}

/** Con puerto 0, el sistema elige uno libre (lo usan las pruebas de navegador). */
export function iniciar(puerto) {
  const servidor = createServer(responder);
  servidor.on('error', (error) => {
    if (error.code !== 'EADDRINUSE') throw error;
    console.error(`El puerto ${puerto} ya está en uso: quizá el juego ya está corriendo en otra terminal.`);
    console.error('Ciérrala con Ctrl + C, o usa otro puerto: PORT=3000 npm start');
    process.exitCode = 1;
  });
  servidor.listen(puerto, '127.0.0.1', () => {
    console.log(`Proyecto Represa en http://localhost:${servidor.address().port}  (Ctrl + C para detener)`);
  });
  return servidor;
}

const seEjecutaDirecto = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (seEjecutaDirecto) iniciar(Number(process.env.PORT) || PUERTO_POR_DEFECTO);
