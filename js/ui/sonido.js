// Efectos de sonido sintetizados con Web Audio: no hay archivos de audio, cada sonido es una
// partitura corta de notas. El jugador puede apagarlos; la preferencia se guarda en el navegador.
// El módulo no toca globales del navegador al importarse, así que también carga en Node (pruebas).

export const CLAVE_SONIDO = 'represa.sonido';
export const EVENTO_SONIDO = 'represa:sonido';
export const SONIDO = Object.freeze({
  ACIERTO: 'acierto',
  ERROR: 'error',
  PIEZA: 'pieza',
  ESTRELLA: 'estrella',
  LOGRO: 'logro',
  RANGO: 'rango',
  RACHA: 'racha',
  MEDIDA: 'medida',
  CLIC: 'clic',
});

const ENCENDIDO = 'on';
const APAGADO = 'off';

const VOLUMEN_GENERAL = 0.2;
const ATAQUE_S = 0.012; // subida rápida: sin chasquido al empezar
const COLA_S = 0.03; // el oscilador se detiene un poco después de apagarse la envolvente
const SILENCIO = 0.0001; // la rampa exponencial no puede llegar a 0
const MARGEN_INICIO_S = 0.02; // se programa un instante adelante para no recortar la primera nota

const ONDA = Object.freeze({ SENO: 'sine', TRIANGULO: 'triangle', CUADRADA: 'square', SIERRA: 'sawtooth' });

/** Frecuencias (Hz) de las notas usadas, con su nombre en solfeo y octava. */
const HZ = Object.freeze({
  MI3: 164.81, SOL3: 196, LA3: 220,
  SOL4: 392,
  DO5: 523.25, MI5: 659.25, SOL5: 783.99, LA5: 880, SI5: 987.77,
  DO6: 1046.5, MI6: 1318.51, SOL6: 1567.98, SI6: 1975.53,
});

const nota = (frecuencia, inicio, duracion, onda, volumen) => Object.freeze({ frecuencia, inicio, duracion, onda, volumen });
const partitura = (...notas) => Object.freeze(notas);

/** Notas de cada sonido: inicio y duración en segundos desde que suena; volumen relativo (0 a 1). */
export const PARTITURAS = Object.freeze({
  // Pitido corto del dron al tomar una medida.
  [SONIDO.MEDIDA]: partitura(
    nota(HZ.SOL5, 0, 0.06, ONDA.SENO, 0.35),
    nota(HZ.DO6, 0.05, 0.08, ONDA.SENO, 0.3),
  ),
  // Toque suave al colocar una ficha o una carta.
  [SONIDO.CLIC]: partitura(
    nota(HZ.SOL4, 0, 0.05, ONDA.TRIANGULO, 0.35),
  ),
  // Campanita brillante que sube.
  [SONIDO.ACIERTO]: partitura(
    nota(HZ.MI5, 0, 0.12, ONDA.TRIANGULO, 0.6),
    nota(HZ.SI5, 0.09, 0.24, ONDA.TRIANGULO, 0.6),
  ),
  // Golpe grave y suave, que avisa sin regañar.
  [SONIDO.ERROR]: partitura(
    nota(HZ.LA3, 0, 0.16, ONDA.SENO, 0.7),
    nota(HZ.MI3, 0.12, 0.26, ONDA.SENO, 0.7),
  ),
  // Arpegio de tres notas que sube, como una pieza que encaja.
  [SONIDO.PIEZA]: partitura(
    nota(HZ.DO5, 0, 0.14, ONDA.TRIANGULO, 0.55),
    nota(HZ.MI5, 0.09, 0.14, ONDA.TRIANGULO, 0.55),
    nota(HZ.SOL5, 0.18, 0.3, ONDA.TRIANGULO, 0.55),
  ),
  // Destellos agudos.
  [SONIDO.ESTRELLA]: partitura(
    nota(HZ.MI6, 0, 0.14, ONDA.SENO, 0.45),
    nota(HZ.SOL6, 0.07, 0.14, ONDA.SENO, 0.45),
    nota(HZ.SI6, 0.14, 0.32, ONDA.SENO, 0.4),
  ),
  // Fanfarria corta.
  [SONIDO.LOGRO]: partitura(
    nota(HZ.SOL4, 0, 0.12, ONDA.TRIANGULO, 0.5),
    nota(HZ.DO5, 0.1, 0.12, ONDA.TRIANGULO, 0.5),
    nota(HZ.MI5, 0.2, 0.12, ONDA.TRIANGULO, 0.5),
    nota(HZ.SOL5, 0.3, 0.14, ONDA.TRIANGULO, 0.5),
    nota(HZ.DO6, 0.42, 0.5, ONDA.TRIANGULO, 0.5),
  ),
  // Fanfarria mayor: tres llamadas, un salto y el acorde final.
  [SONIDO.RANGO]: partitura(
    nota(HZ.DO5, 0, 0.1, ONDA.TRIANGULO, 0.5),
    nota(HZ.DO5, 0.12, 0.1, ONDA.TRIANGULO, 0.5),
    nota(HZ.DO5, 0.24, 0.1, ONDA.TRIANGULO, 0.5),
    nota(HZ.SOL5, 0.36, 0.3, ONDA.TRIANGULO, 0.55),
    nota(HZ.DO5, 0.7, 0.7, ONDA.TRIANGULO, 0.3),
    nota(HZ.MI5, 0.7, 0.7, ONDA.TRIANGULO, 0.3),
    nota(HZ.SOL5, 0.7, 0.7, ONDA.TRIANGULO, 0.3),
    nota(HZ.DO6, 0.7, 0.7, ONDA.TRIANGULO, 0.3),
  ),
  // Chispazo rápido hacia arriba.
  [SONIDO.RACHA]: partitura(
    nota(HZ.LA5, 0, 0.06, ONDA.TRIANGULO, 0.5),
    nota(HZ.MI6, 0.05, 0.12, ONDA.TRIANGULO, 0.5),
  ),
});

// ── Preferencia ──────────────────────────────────────────────────────────────

let eleccionEnMemoria = null; // la elección de esta sesión manda, aunque no se pueda guardar

function leerGuardada() {
  try {
    const valor = globalThis.localStorage?.getItem?.(CLAVE_SONIDO);
    return valor === ENCENDIDO || valor === APAGADO ? valor : null;
  } catch {
    return null; // almacenamiento bloqueado: se usa el valor por defecto
  }
}

function guardar(valor) {
  try {
    globalThis.localStorage?.setItem?.(CLAVE_SONIDO, valor);
  } catch {
    // Sin almacenamiento la elección dura hasta recargar la página.
  }
}

function avisarCambio(activo) {
  try {
    globalThis.document?.dispatchEvent(new CustomEvent(EVENTO_SONIDO, { detail: { activo } }));
  } catch {
    // Sin documento no hay a quién avisar.
  }
}

/** true si el jugador no ha apagado el sonido (por defecto está encendido). */
export const sonidoActivo = () => (eleccionEnMemoria ?? leerGuardada() ?? ENCENDIDO) === ENCENDIDO;

/** Enciende o apaga el sonido, guarda la elección y la anuncia; devuelve el nuevo estado. */
export function alternarSonido() {
  const activo = !sonidoActivo();
  eleccionEnMemoria = activo ? ENCENDIDO : APAGADO;
  guardar(eleccionEnMemoria);
  avisarCambio(activo);
  return activo;
}

// ── Síntesis ─────────────────────────────────────────────────────────────────

let contexto = null;
let salida = null;

/** Crea el contexto de audio la primera vez que se necesita (después de un clic del jugador). */
function contextoDeAudio() {
  if (contexto) return contexto;
  const ContextoDeAudio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!ContextoDeAudio) return null;
  contexto = new ContextoDeAudio();
  salida = contexto.createGain();
  salida.gain.value = VOLUMEN_GENERAL;
  salida.connect(contexto.destination);
  return contexto;
}

/** Un oscilador con envolvente: subida corta y caída exponencial, para que no chasquee. */
function tocarNota({ frecuencia, inicio, duracion, onda, volumen }, origen) {
  const comienzo = origen + inicio;
  const fin = comienzo + duracion;
  const oscilador = contexto.createOscillator();
  const envolvente = contexto.createGain();
  oscilador.type = onda;
  oscilador.frequency.setValueAtTime(frecuencia, comienzo);
  envolvente.gain.setValueAtTime(SILENCIO, comienzo);
  envolvente.gain.linearRampToValueAtTime(volumen, comienzo + Math.min(ATAQUE_S, duracion / 2));
  envolvente.gain.exponentialRampToValueAtTime(SILENCIO, fin);
  oscilador.connect(envolvente).connect(salida);
  oscilador.onended = () => envolvente.disconnect();
  oscilador.start(comienzo);
  oscilador.stop(fin + COLA_S);
}

function tocarPartitura(notas) {
  try {
    const origen = contexto.currentTime + MARGEN_INICIO_S;
    notas.forEach((n) => tocarNota(n, origen));
  } catch {
    // Un fallo de audio nunca interrumpe el juego.
  }
}

/** Reproduce un sonido del catálogo SONIDO; no hace nada si está apagado o no hay audio. */
export function sonar(tipo) {
  if (!Object.hasOwn(PARTITURAS, tipo) || !sonidoActivo()) return;
  try {
    if (!contextoDeAudio()) return;
    const notas = PARTITURAS[tipo];
    if (contexto.state === 'suspended') {
      contexto.resume().then(() => tocarPartitura(notas), () => {});
    } else {
      tocarPartitura(notas);
    }
  } catch {
    // Sin audio el juego sigue igual.
  }
}
