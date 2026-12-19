// Certificado "Ingeniero(a) del Río": textos (puros, probables en Node) y dibujo en canvas para descargarlo como PNG.
// El nombre lo escribe el jugador y solo vive en su navegador: aquí no se guarda ni se envía nada.
import { el, millones } from './dom.js';

// ---------- Textos ----------

const TITULO = 'Certificado de Ingeniero(a) del Río';
const SUBTITULO = 'Proyecto Represa · San Rafael del Río';
const TEXTO_LOGRO =
  'Por haber completado la construcción y la inauguración de la mini hidroeléctrica de San Rafael del Río ' +
  'aplicando el cálculo integral en cada decisión de la obra.';
const ETIQUETA_OTORGA = 'Se otorga a';
const PIE = 'ACA Cálculo Integral · CUN';
const NOMBRE_GENERICO = 'Ingeniero(a) sin nombre';
const MAX_CARACTERES_NOMBRE = 40;
const IDIOMA = 'es-CO';
const FORMATO_FECHA = Object.freeze({ day: 'numeric', month: 'long', year: 'numeric' });

/** Nombre sin espacios sobrantes, de máximo 40 caracteres y genérico si queda vacío. */
function limpiarNombre(nombre) {
  const compacto = String(nombre ?? '').replace(/\s+/g, ' ').trim();
  if (!compacto) return NOMBRE_GENERICO;
  return [...compacto].slice(0, MAX_CARACTERES_NOMBRE).join('').trimEnd();
}

/** Cantidad sobre total: "15 de 18". */
const deTotal = (cantidad, total) => `${cantidad} de ${total}`;

/** La fecha recibida si es válida; si no, la de hoy. */
const fechaValida = (fecha) => (fecha instanceof Date && !Number.isNaN(fecha.getTime()) ? fecha : new Date());

/**
 * Textos listos para dibujar (función pura, sin DOM).
 * @param {{ nombre: string, rango: string, estrellas: number, estrellasMaximas: number, reputacion: number,
 *   fondoFinal: number, insignias: number, insigniasTotales: number, fecha: Date }} datos fondoFinal en millones de COP.
 */
export function lineasCertificado(datos) {
  const {
    nombre, rango = '', estrellas = 0, estrellasMaximas = 0, reputacion = 0,
    fondoFinal = 0, insignias = 0, insigniasTotales = 0, fecha,
  } = datos ?? {};
  return {
    titulo: TITULO,
    subtitulo: SUBTITULO,
    nombre: limpiarNombre(nombre),
    texto: TEXTO_LOGRO,
    datos: [
      { etiqueta: 'Rango', valor: String(rango) },
      { etiqueta: 'Estrellas', valor: deTotal(estrellas, estrellasMaximas) },
      { etiqueta: 'Reputación', valor: Math.round(reputacion).toLocaleString(IDIOMA) },
      { etiqueta: 'Fondo final', valor: millones(fondoFinal) },
      { etiqueta: 'Insignias', valor: deTotal(insignias, insigniasTotales) },
    ],
    fecha: fechaValida(fecha).toLocaleDateString(IDIOMA, FORMATO_FECHA),
    pie: PIE,
  };
}

// ---------- Dibujo ----------

const ANCHO = 1600;
const ALTO = 1131; // proporción A4 horizontal
const CENTRO_X = ANCHO / 2;
const ANCHO_UTIL = 1200; // ancho máximo de cualquier línea de texto
const ANCHO_PARRAFO = 1120;
const INTERLINEA_PARRAFO = 42;
const TAMANO_MINIMO_LETRA = 14;

/** Paleta del tema claro del juego (css/estilos.css y obra3d.js). */
const COLOR = Object.freeze({
  papelAlto: '#f8fbfb',
  papelBajo: '#eaf3f3',
  tinta: '#13222c',
  tintaSuave: '#47596a',
  linea: '#c4d5d9',
  rio: '#1b6688',
  rioSuave: '#d3e7ef',
  agua: '#2f7fa8',
  ladera: '#4a7638',
  pasto: '#6f9450',
  laderaClara: '#93a86a',
  concreto: '#b9bcb4',
  concretoOscuro: '#8f938b',
  marca: '#d3921a',
});

/** Familias tipográficas del juego (index.html) con respaldo genérico. */
const FAMILIA = Object.freeze({
  display: "'Chakra Petch', 'Segoe UI', sans-serif",
  texto: "'IBM Plex Sans', 'Segoe UI', sans-serif",
  datos: "'IBM Plex Mono', Consolas, monospace",
});

/** Estilos de texto: solo pesos que index.html carga de Google Fonts. */
const ESTILO = Object.freeze({
  titulo: { peso: 700, tamano: 64, familia: FAMILIA.display, color: COLOR.tinta },
  subtitulo: { peso: 500, tamano: 28, familia: FAMILIA.texto, color: COLOR.rio },
  otorga: { peso: 400, tamano: 26, familia: FAMILIA.texto, color: COLOR.tintaSuave },
  nombre: { peso: 700, tamano: 84, familia: FAMILIA.display, color: COLOR.rio },
  parrafo: { peso: 400, tamano: 30, familia: FAMILIA.texto, color: COLOR.tinta },
  etiqueta: { peso: 600, tamano: 17, familia: FAMILIA.texto, color: COLOR.tintaSuave },
  valor: { peso: 600, tamano: 30, familia: FAMILIA.display, color: COLOR.tinta },
  fecha: { peso: 500, tamano: 24, familia: FAMILIA.texto, color: COLOR.tintaSuave },
  pie: { peso: 400, tamano: 18, familia: FAMILIA.datos, color: COLOR.tintaSuave },
});

/** Altura (centro vertical) de cada elemento; las tarjetas usan su borde superior. */
const Y = Object.freeze({
  emblema: 185, titulo: 350, subtitulo: 405, separador: 445, otorga: 495,
  nombre: 568, subrayado: 622, parrafo: 675, tarjetas: 815, fecha: 975, pie: 1022,
});

const MARCO = Object.freeze([
  { margen: 32, grosor: 8, color: COLOR.rio },
  { margen: 52, grosor: 2, color: COLOR.marca },
]);
const TAMANO_ROMBO_ESQUINA = 12;
const SEPARADOR = Object.freeze({ ancho: 160, grosor: 3 });
const SUBRAYADO = Object.freeze({ ancho: 840, grosor: 2 });
const TARJETA = Object.freeze({
  anchoMinimo: 200, anchoMaximo: 340, alto: 110, separacion: 20, radio: 10, borde: 2, acento: 4, relleno: 14, yEtiqueta: 36, yValor: 74,
});
const CURVAS = Object.freeze({ cantidad: 6, yInicial: 140, separacion: 170, amplitud: 36, opacidad: 0.08, grosor: 2 });
const EMBLEMA = Object.freeze({ radio: 100, anillo: 6, separacionAnillo: 12, anilloFino: 2 });

/** Emblema low-poly (coordenadas relativas a su centro): montañas, embalse, presa y río. */
const PIEZAS_EMBLEMA = Object.freeze([
  { color: COLOR.pasto, puntos: [[-120, 40], [-55, -50], [5, 40]] }, // montaña izquierda
  { color: COLOR.ladera, puntos: [[-55, -50], [-25, 40], [5, 40]] }, // su cara en sombra
  { color: COLOR.laderaClara, puntos: [[-5, 40], [60, -40], [125, 40]] }, // montaña derecha
  { color: COLOR.ladera, puntos: [[60, -40], [90, 40], [125, 40]] }, // su cara en sombra
  { color: COLOR.pasto, puntos: [[-120, 40], [120, 40], [120, 120], [-120, 120]] }, // valle
  { color: COLOR.agua, puntos: [[-120, 12], [-16, 12], [-24, 40], [-120, 40]] }, // embalse
  { color: COLOR.concreto, puntos: [[-16, 0], [16, 0], [28, 44], [-28, 44]] }, // presa
  { color: COLOR.concretoOscuro, puntos: [[6, 0], [16, 0], [28, 44], [12, 44]] }, // cara en sombra de la presa
  { color: COLOR.marca, puntos: [[-18, -4], [18, -4], [18, 2], [-18, 2]] }, // corona
  { color: COLOR.rio, puntos: [[-14, 44], [14, 44], [60, 120], [10, 120]] }, // río aguas abajo
]);

/** Fuente de canvas a partir de un estilo y un tamaño. */
const fuente = (estilo, tamano = estilo.tamano) => `${estilo.peso} ${tamano}px ${estilo.familia}`;

/** Escribe texto centrado; reduce la letra (y en último caso la comprime) si no cabe en el ancho. */
function escribir(ctx, texto, x, y, estilo, anchoMax = ANCHO_UTIL) {
  ctx.font = fuente(estilo);
  const ancho = ctx.measureText(texto).width;
  if (ancho > anchoMax) {
    ctx.font = fuente(estilo, Math.max(TAMANO_MINIMO_LETRA, Math.floor((estilo.tamano * anchoMax) / ancho)));
  }
  ctx.fillStyle = estilo.color;
  ctx.fillText(texto, x, y, anchoMax);
}

/** Parte el texto en líneas que caben en el ancho dado con la fuente actual del contexto. */
function partirEnLineas(ctx, texto, anchoMax) {
  const lineas = [];
  let actual = '';
  for (const palabra of texto.split(' ')) {
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (actual && ctx.measureText(prueba).width > anchoMax) {
      lineas.push(actual);
      actual = palabra;
    } else {
      actual = prueba;
    }
  }
  if (actual) lineas.push(actual);
  return lineas;
}

/** Rellena un polígono cerrado. */
function poligono(ctx, puntos, color) {
  ctx.beginPath();
  puntos.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

/** Línea horizontal centrada. */
function lineaCentrada(ctx, y, ancho, grosor, color) {
  ctx.beginPath();
  ctx.moveTo(CENTRO_X - ancho / 2, y);
  ctx.lineTo(CENTRO_X + ancho / 2, y);
  ctx.lineWidth = grosor;
  ctx.strokeStyle = color;
  ctx.stroke();
}

/** Circunferencia sin relleno. */
function anillo(ctx, x, y, radio, grosor, color) {
  ctx.beginPath();
  ctx.arc(x, y, radio, 0, Math.PI * 2);
  ctx.lineWidth = grosor;
  ctx.strokeStyle = color;
  ctx.stroke();
}

/** Papel claro con un degradado suave. */
function pintarPapel(ctx) {
  const degradado = ctx.createLinearGradient(0, 0, 0, ALTO);
  degradado.addColorStop(0, COLOR.papelAlto);
  degradado.addColorStop(1, COLOR.papelBajo);
  ctx.fillStyle = degradado;
  ctx.fillRect(0, 0, ANCHO, ALTO);
}

/** Curvas de nivel tenues, como el fondo del juego. */
function pintarCurvas(ctx) {
  ctx.save();
  ctx.globalAlpha = CURVAS.opacidad;
  ctx.lineWidth = CURVAS.grosor;
  ctx.strokeStyle = COLOR.rio;
  for (let i = 0; i < CURVAS.cantidad; i += 1) {
    const y = CURVAS.yInicial + i * CURVAS.separacion;
    const onda = i % 2 === 0 ? CURVAS.amplitud : -CURVAS.amplitud;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(ANCHO / 3, y - onda, (2 * ANCHO) / 3, y + onda, ANCHO, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** Marco doble con rombos en las esquinas del marco interior. */
function pintarMarco(ctx) {
  for (const { margen, grosor, color } of MARCO) {
    ctx.lineWidth = grosor;
    ctx.strokeStyle = color;
    ctx.strokeRect(margen, margen, ANCHO - 2 * margen, ALTO - 2 * margen);
  }
  const m = MARCO[MARCO.length - 1].margen;
  const s = TAMANO_ROMBO_ESQUINA;
  for (const [x, y] of [[m, m], [ANCHO - m, m], [m, ALTO - m], [ANCHO - m, ALTO - m]]) {
    poligono(ctx, [[x, y - s], [x + s, y], [x, y + s], [x - s, y]], COLOR.marca);
  }
}

/** Emblema circular con la represa entre montañas. */
function pintarEmblema(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, EMBLEMA.radio, 0, Math.PI * 2);
  ctx.fillStyle = COLOR.rioSuave;
  ctx.fill();
  ctx.clip();
  PIEZAS_EMBLEMA.forEach(({ color, puntos }) => poligono(ctx, puntos, color));
  ctx.restore();
  anillo(ctx, x, y, EMBLEMA.radio, EMBLEMA.anillo, COLOR.rio);
  anillo(ctx, x, y, EMBLEMA.radio + EMBLEMA.separacionAnillo, EMBLEMA.anilloFino, COLOR.marca);
}

/** Párrafo centrado y partido en líneas. */
function pintarParrafo(ctx, texto) {
  ctx.font = fuente(ESTILO.parrafo);
  partirEnLineas(ctx, texto, ANCHO_PARRAFO).forEach((linea, i) => {
    escribir(ctx, linea, CENTRO_X, Y.parrafo + i * INTERLINEA_PARRAFO, ESTILO.parrafo, ANCHO_PARRAFO);
  });
}

/** Rectángulo redondeado (rectángulo simple si el navegador no tiene roundRect). */
function trazarTarjeta(ctx, x, y, ancho) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, ancho, TARJETA.alto, TARJETA.radio);
  else ctx.rect(x, y, ancho, TARJETA.alto);
}

/** Ancho de la tarjeta según su valor a tamaño normal, entre el mínimo y el máximo. */
function anchoTarjeta(ctx, { valor }) {
  ctx.font = fuente(ESTILO.valor);
  const necesario = Math.ceil(ctx.measureText(valor).width) + 2 * TARJETA.relleno;
  return Math.min(TARJETA.anchoMaximo, Math.max(TARJETA.anchoMinimo, necesario));
}

/** Una tarjeta con su etiqueta arriba y el valor debajo. */
function pintarTarjeta(ctx, x, y, ancho, { etiqueta, valor }) {
  trazarTarjeta(ctx, x, y, ancho);
  ctx.fillStyle = COLOR.papelAlto;
  ctx.fill();
  ctx.lineWidth = TARJETA.borde;
  ctx.strokeStyle = COLOR.linea;
  ctx.stroke();
  ctx.fillStyle = COLOR.marca;
  ctx.fillRect(x + TARJETA.radio, y, ancho - 2 * TARJETA.radio, TARJETA.acento);
  const centro = x + ancho / 2;
  const anchoTexto = ancho - 2 * TARJETA.relleno;
  escribir(ctx, etiqueta.toUpperCase(), centro, y + TARJETA.yEtiqueta, ESTILO.etiqueta, anchoTexto);
  escribir(ctx, valor, centro, y + TARJETA.yValor, ESTILO.valor, anchoTexto);
}

/** Fila centrada de tarjetas con los datos de la partida. */
function pintarTarjetas(ctx, datos) {
  const anchos = datos.map((dato) => anchoTarjeta(ctx, dato));
  const anchoFila = anchos.reduce((suma, ancho) => suma + ancho, 0) + (datos.length - 1) * TARJETA.separacion;
  let x = CENTRO_X - anchoFila / 2;
  datos.forEach((dato, i) => {
    pintarTarjeta(ctx, x, Y.tarjetas, anchos[i], dato);
    x += anchos[i] + TARJETA.separacion;
  });
}

/**
 * Dibuja el certificado completo en el canvas (1600 × 1131, proporción A4 horizontal).
 * @param {HTMLCanvasElement} canvas
 * @param {Parameters<typeof lineasCertificado>[0]} datos
 */
export function dibujarCertificado(canvas, datos) {
  const lineas = lineasCertificado(datos);
  canvas.width = ANCHO;
  canvas.height = ALTO;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('El navegador no permite dibujar en canvas 2D.');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  pintarPapel(ctx);
  pintarCurvas(ctx);
  pintarMarco(ctx);
  pintarEmblema(ctx, CENTRO_X, Y.emblema);
  escribir(ctx, lineas.titulo, CENTRO_X, Y.titulo, ESTILO.titulo);
  escribir(ctx, lineas.subtitulo, CENTRO_X, Y.subtitulo, ESTILO.subtitulo);
  lineaCentrada(ctx, Y.separador, SEPARADOR.ancho, SEPARADOR.grosor, COLOR.marca);
  escribir(ctx, ETIQUETA_OTORGA, CENTRO_X, Y.otorga, ESTILO.otorga);
  escribir(ctx, lineas.nombre, CENTRO_X, Y.nombre, ESTILO.nombre);
  lineaCentrada(ctx, Y.subrayado, SUBRAYADO.ancho, SUBRAYADO.grosor, COLOR.linea);
  pintarParrafo(ctx, lineas.texto);
  pintarTarjetas(ctx, lineas.datos);
  escribir(ctx, lineas.fecha, CENTRO_X, Y.fecha, ESTILO.fecha);
  escribir(ctx, lineas.pie, CENTRO_X, Y.pie, ESTILO.pie);
}

// ---------- Descarga ----------

const NOMBRE_ARCHIVO = 'certificado-represa.png';
const ESPERA_MAXIMA_FUENTES_MS = 3000;
const RETRASO_REVOCAR_URL_MS = 1000;

/** Promesa que se cumple tras la espera indicada. */
const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

/** Carga las fuentes que usa el certificado, sin esperar más de lo razonable si no hay red. */
async function esperarFuentes() {
  const fuentes = globalThis.document?.fonts;
  if (!fuentes) return;
  const usadas = [...new Set(Object.values(ESTILO).map((estilo) => fuente(estilo)))];
  const cargar = Promise.allSettled(usadas.map((f) => fuentes.load(f))).then(() => fuentes.ready);
  await Promise.race([cargar, esperar(ESPERA_MAXIMA_FUENTES_MS)]);
}

/** Convierte el canvas en un PNG. */
function aPng(canvas) {
  return new Promise((resolver, rechazar) => {
    canvas.toBlob((png) => (png ? resolver(png) : rechazar(new Error('No se pudo generar el PNG.'))), 'image/png');
  });
}

/** Descarga el archivo con un enlace temporal y luego libera su URL. */
function guardarArchivo(archivo, nombre) {
  const url = URL.createObjectURL(archivo);
  const enlace = el('a', { href: url, download: nombre, hidden: true });
  document.body.append(enlace);
  try {
    enlace.click();
  } finally {
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), RETRASO_REVOCAR_URL_MS);
  }
}

/**
 * Genera el certificado y lo descarga como certificado-represa.png. Nunca lanza errores.
 * @param {Parameters<typeof lineasCertificado>[0]} datos
 * @returns {Promise<boolean>} true si la descarga arrancó; false si algo falló.
 */
export async function descargarCertificado(datos) {
  try {
    await esperarFuentes();
    const canvas = document.createElement('canvas');
    dibujarCertificado(canvas, datos);
    guardarArchivo(await aPng(canvas), NOMBRE_ARCHIVO);
    return true;
  } catch {
    return false;
  }
}
