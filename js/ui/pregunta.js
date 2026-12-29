// Motor de preguntas reutilizable para TODOS los capítulos.
// Maneja intentos, pistas, cobros al fondo, reputación (con la racha) y la vista previa de fórmulas.

import { el, tex, millones } from './dom.js';
import { crearVistaPrevia } from './vistaPrevia.js';
import { crearProcedimiento } from './procedimiento.js';
import { aplicarRacha, multiplicadorRacha, siguienteRacha, MOTIVO_PISTA } from '../core/recompensas.js';
import { leerRacha, cambiarRacha } from './racha.js';
import { sonar, SONIDO } from './sonido.js';

export const COSTO_ERROR = 3; // M COP por respuesta incorrecta (revisión técnica)
export const COSTO_PISTA = 1.5; // M COP por pista
export const INTENTOS_MAX = 3;
export const REP_PRIMER_INTENTO = 100;
export const REP_CON_REINTENTOS = 50;

const MENSAJES = {
  formato: 'No entendí el número. Escribe, por ejemplo, 7/2 o 3,5.', // un ejemplo que no sea respuesta de ninguna pregunta
  sintaxis: 'La expresión tiene un error de escritura. Revisa paréntesis y operadores (usa * y ^).',
  'no-coincide': 'El cálculo no coincide.',
  incompleto: 'Completa el reto antes de comprobar.',
};

/**
 * @param {object} cfg
 * @param {string} cfg.id
 * @param {Node|Node[]} cfg.enunciado
 * @param {'numero'|'expresion'|'opcion'|'reto'} cfg.tipo
 * @param {(valor:any) => {ok:boolean, motivo?:string, mensaje?:string, noCobrar?:boolean}} cfg.verificar
 *   (numero / expresion / reto). Con `noCobrar`, el intento no cuenta y se muestra `mensaje` como aviso.
 *   En un intento fallido, `mensaje` reemplaza a "El cálculo no coincide.".
 * @param {{texto: string|Node, correcta?: boolean}[]} [cfg.opciones]     (opcion)
 * @param {(zona:HTMLElement, api:{alEditar:() => void}) => Widget} [cfg.montar]  (reto)
 *   Widget interactivo: { valor(): any (serializable), mostrar(valor), bloquear?(), alCalificar?(resultado) }.
 *   La pregunta se encarga de intentos, cobros, pistas, racha, guardado y restauración.
 * @param {string} [cfg.marcador]   placeholder del campo
 * @param {string} [cfg.prefijo]    LaTeX que antecede al campo, p. ej. 'Δx ='
 * @param {Node|string} cfg.pista
 * @param {Node|string} cfg.solucion   explicación mostrada al resolver o agotar intentos
 * @param {{texto: string, formula?: string}[]} [cfg.pasos]  paso a paso; por defecto, el de `ctx.procedimientos` con ese id
 * @param {object} ctx  { estado, capitulo, math, memoria?, practica?, procedimientos? }
 *   memoria: { leer(id), guardar(id, registro) } del capítulo en curso. Con ella la pregunta recuerda
 *   intentos, pista, respuesta y resultado; al volver se muestra como quedó, sin cobrar ni sumar otra vez.
 * @param {(r:{acierto:boolean, intentos:number, restaurada:boolean}) => void} alTerminar
 */
export function crearPregunta(cfg, ctx, alTerminar) {
  let intentos = 0;
  let terminada = false;
  let acertada = false;
  const { estado, capitulo, memoria } = ctx;
  // En práctica el capítulo juega con un estado aparte: nada de lo que pase aquí cambia el HUD.
  const practica = Boolean(ctx.practica);

  const retro = el('div', { class: 'retro', role: 'status', 'aria-live': 'polite' });
  const zonaSolucion = el('div', { class: 'solucion', hidden: true });
  const contadorIntentos = el('span', { class: 'intentos' }, `Intentos: 0/${INTENTOS_MAX}`);
  let avisoDeEdicion = false; // el aviso actual se quita en cuanto el jugador corrige su respuesta

  const botonPista = el(
    'button',
    { type: 'button', class: 'btn btn-sec', onclick: () => mostrarPista() },
    practica ? 'Pedir pista' : `Pedir pista (−${millones(COSTO_PISTA)})`,
  );

  function avisarHastaQueEdite(texto) {
    retro.className = 'retro retro-aviso';
    retro.textContent = texto;
    avisoDeEdicion = true;
  }

  function quitarAvisoDeEdicion() {
    if (!avisoDeEdicion) return;
    avisoDeEdicion = false;
    retro.className = 'retro';
    retro.textContent = '';
  }

  function mostrarResultado(clase, texto) {
    avisoDeEdicion = false;
    retro.className = `retro ${clase}`;
    retro.textContent = texto;
  }

  function textoAcierto(puntos, racha) {
    const multiplicador = multiplicadorRacha(racha);
    const bono = multiplicador > 1 ? ` (racha ×${multiplicador.toLocaleString('es-CO')})` : '';
    return practica ? `¡Correcto!${bono} En práctica no se suma reputación.` : `¡Correcto! +${puntos} de reputación${bono}.`;
  }

  function textoError(quedan, motivo = MENSAJES['no-coincide']) {
    if (quedan === 0) return `${motivo} Se agotaron los intentos${practica ? '.' : ` (−${millones(COSTO_ERROR)}).`}`;
    const cobro = practica ? 'En práctica no se cobra.' : `La revisión técnica cuesta ${millones(COSTO_ERROR)}.`;
    return `${motivo} ${cobro} Te quedan ${quedan} intento(s).`;
  }
  const zonaPista = el('div', { class: 'pista', hidden: true }, el('strong', {}, 'Pista: '), cfg.pista);

  let campo;
  let vistaPrevia;
  let widget = null; // reto: interacción propia del capítulo
  let enviar;
  const avisoDeCobro = el('p', { class: 'aviso-cobro' }, practica
    ? 'En práctica no se cobra nada.'
    : `Cada respuesta incorrecta cuesta ${millones(COSTO_ERROR)}. Lo incompleto o mal escrito no se cobra.`);
  const formulario = el('form', { class: 'respuesta', onsubmit: (e) => { e.preventDefault(); enviar(); } });

  if (cfg.tipo === 'opcion') {
    const grupo = el('div', { class: 'opciones', role: 'radiogroup' });
    cfg.opciones.forEach((op, i) => {
      const id = `${cfg.id}-op${i}`;
      grupo.append(
        el('label', { class: 'opcion', for: id },
          el('input', { type: 'radio', name: cfg.id, id, value: String(i) }),
          typeof op.texto === 'string' ? tex(op.texto) : op.texto),
      );
    });
    formulario.append(grupo);
    grupo.addEventListener('change', () => quitarAvisoDeEdicion());
    enviar = () => {
      const marcada = formulario.querySelector('input:checked');
      if (!marcada) {
        avisarHastaQueEdite('Elige una opción antes de comprobar.');
        return;
      }
      evaluar(cfg.opciones[Number(marcada.value)].correcta ? { ok: true } : { ok: false, motivo: 'no-coincide' });
    };
  } else if (cfg.tipo === 'reto') {
    const zona = el('div', { class: 'reto-zona' });
    formulario.append(zona);
    widget = cfg.montar(zona, { alEditar: () => quitarAvisoDeEdicion() });
    enviar = () => evaluar(cfg.verificar(widget.valor()));
  } else {
    campo = el('input', {
      type: 'text',
      id: `${cfg.id}-campo`,
      class: 'campo',
      autocomplete: 'off',
      spellcheck: 'false',
      placeholder: cfg.marcador ?? '',
      'aria-label': 'Tu respuesta',
    });
    vistaPrevia = crearVistaPrevia(ctx.math);
    campo.addEventListener('input', () => {
      quitarAvisoDeEdicion();
      actualizarVista();
    });
    const fila = el('div', { class: 'fila-campo' }, cfg.prefijo ? tex(cfg.prefijo) : null, campo);
    formulario.append(fila, vistaPrevia.nodo);
    enviar = () => evaluar(cfg.verificar(campo.value));
  }

  const botonComprobar = el('button', { type: 'submit', class: 'btn btn-pri' }, 'Comprobar');
  formulario.append(el('div', { class: 'acciones' }, botonComprobar, botonPista, contadorIntentos), avisoDeCobro);

  function actualizarVista() {
    vistaPrevia.actualizar(campo.value);
  }

  function respuestaActual() {
    if (widget) return widget.valor();
    return cfg.tipo === 'opcion' ? formulario.querySelector('input:checked')?.value ?? null : campo.value;
  }

  function escribirRespuesta(respuesta) {
    if (respuesta == null) return;
    if (widget) {
      widget.mostrar(respuesta);
    } else if (cfg.tipo === 'opcion') {
      const opcion = formulario.querySelector(`input[value="${respuesta}"]`);
      if (opcion) opcion.checked = true;
    } else {
      campo.value = respuesta;
      actualizarVista();
    }
  }

  function recordar() {
    memoria?.guardar(cfg.id, { intentos, pista: !zonaPista.hidden, terminada, acierto: acertada, respuesta: respuestaActual() });
  }

  function revelarPista() {
    zonaPista.hidden = false;
    botonPista.disabled = true;
    botonPista.textContent = 'Pista usada';
  }

  function mostrarPista() {
    if (!zonaPista.hidden || terminada) return;
    estado.gastar(COSTO_PISTA, `${MOTIVO_PISTA}: ${cfg.id}`, capitulo);
    cambiarRacha(memoria, estado, 0); // pedir ayuda corta la racha
    revelarPista();
    recordar();
  }

  function reiniciarAnimacion(nodo, clase) {
    nodo.classList.remove(clase);
    void nodo.offsetWidth; // fuerza a repetir la animación en errores seguidos
    nodo.classList.add(clase);
  }

  function cerrar(acierto, { restaurada = false } = {}) {
    terminada = true;
    acertada = acierto;
    seccion.classList.add(acierto ? 'pregunta-resuelta' : 'pregunta-fallida');
    formulario.querySelectorAll('input, button').forEach((n) => { n.disabled = true; });
    avisoDeCobro.hidden = true;
    widget?.bloquear?.();
    zonaSolucion.hidden = false;
    const pasos = cfg.pasos ?? ctx.procedimientos?.[cfg.id];
    zonaSolucion.replaceChildren(
      el('strong', {}, acierto ? 'Solución: ' : 'Así se resolvía: '),
      cfg.solucion,
      ...(pasos ? [crearProcedimiento(pasos, { abierto: !acierto })] : []),
    );
    if (!restaurada) recordar();
    const avisar = () => alTerminar({ acierto, intentos, restaurada });
    // Al restaurar, la pregunta aún no está en la página: se avisa cuando termine de insertarse.
    if (restaurada) queueMicrotask(avisar);
    else avisar();
  }

  function evaluar(res) {
    if (terminada) return;
    if (!res.ok && (res.noCobrar || res.motivo === 'formato' || res.motivo === 'sintaxis')) {
      avisarHastaQueEdite(`${res.mensaje ?? MENSAJES[res.motivo] ?? MENSAJES.incompleto} No se cobró este intento.`);
      return;
    }
    intentos += 1;
    contadorIntentos.textContent = `Intentos: ${intentos}/${INTENTOS_MAX}`;
    recordar();
    if (res.ok) {
      const rachaAnterior = leerRacha(memoria);
      const racha = siguienteRacha(rachaAnterior, { acierto: true, intentos, pista: !zonaPista.hidden });
      const puntos = aplicarRacha(intentos === 1 ? REP_PRIMER_INTENTO : REP_CON_REINTENTOS, racha);
      estado.ganarReputacion(puntos, `Acierto: ${cfg.id}`, capitulo);
      cambiarRacha(memoria, estado, racha);
      sonar(multiplicadorRacha(racha) > multiplicadorRacha(rachaAnterior) ? SONIDO.RACHA : SONIDO.ACIERTO);
      mostrarResultado('retro-ok', textoAcierto(puntos, racha));
      widget?.alCalificar?.(res);
      cerrar(true);
      return;
    }
    estado.gastar(COSTO_ERROR, `Revisión técnica: ${cfg.id}`, capitulo);
    cambiarRacha(memoria, estado, 0);
    sonar(SONIDO.ERROR);
    reiniciarAnimacion(formulario, 'sacudir');
    widget?.alCalificar?.(res);
    mostrarResultado('retro-error', textoError(INTENTOS_MAX - intentos, res.mensaje));
    if (intentos >= INTENTOS_MAX) cerrar(false);
  }

  /** Muestra la pregunta como quedó la última vez: intentos, pista, respuesta y, si terminó, la solución. */
  function restaurar(registro) {
    intentos = registro.intentos ?? 0;
    contadorIntentos.textContent = `Intentos: ${intentos}/${INTENTOS_MAX}`;
    if (registro.pista) revelarPista();
    escribirRespuesta(registro.respuesta);
    if (registro.terminada) {
      retro.className = registro.acierto ? 'retro retro-ok' : 'retro retro-error';
      retro.textContent = registro.acierto ? 'Ya la resolviste.' : 'Ya se agotaron los intentos de esta pregunta.';
      cerrar(registro.acierto, { restaurada: true });
    } else if (intentos > 0) {
      retro.className = 'retro retro-aviso';
      retro.textContent = `Retomas esta pregunta: te quedan ${INTENTOS_MAX - intentos} intento(s).`;
    }
  }

  const seccion = el('section', { class: 'pregunta', id: cfg.id },
    el('div', { class: 'enunciado' }, cfg.enunciado),
    formulario,
    retro,
    zonaPista,
    zonaSolucion,
  );
  const registro = memoria?.leer(cfg.id);
  if (registro) restaurar(registro);
  return seccion;
}
