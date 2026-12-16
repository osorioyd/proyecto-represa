// Motor de preguntas reutilizable para TODOS los capítulos.
// Maneja intentos, pistas, cobros al fondo, reputación y la vista previa de fórmulas.

import { el, tex, millones } from './dom.js';

export const COSTO_ERROR = 3; // M COP por respuesta incorrecta (revisión técnica)
export const COSTO_PISTA = 1.5; // M COP por pista
export const INTENTOS_MAX = 3;
export const REP_PRIMER_INTENTO = 100;
export const REP_CON_REINTENTOS = 50;

const MENSAJES = {
  formato: 'No entendí el número. Escribe, por ejemplo, 8/3 o 2.667.',
  sintaxis: 'La expresión tiene un error de escritura. Revisa paréntesis y operadores (usa * y ^).',
  'no-coincide': 'El cálculo no coincide.',
};

/**
 * @param {object} cfg
 * @param {string} cfg.id
 * @param {Node|Node[]} cfg.enunciado
 * @param {'numero'|'expresion'|'opcion'} cfg.tipo
 * @param {(valor:string) => {ok:boolean, motivo?:string}} cfg.verificar  (numero / expresion)
 * @param {{texto: string|Node, correcta?: boolean}[]} [cfg.opciones]     (opcion)
 * @param {string} [cfg.marcador]   placeholder del campo
 * @param {string} [cfg.prefijo]    LaTeX que antecede al campo, p. ej. 'Δx ='
 * @param {Node|string} cfg.pista
 * @param {Node|string} cfg.solucion   explicación mostrada al resolver o agotar intentos
 * @param {object} ctx  { estado, capitulo, math }
 * @param {(r:{acierto:boolean, intentos:number}) => void} alTerminar
 */
export function crearPregunta(cfg, ctx, alTerminar) {
  let intentos = 0;
  let terminada = false;
  const { estado, capitulo } = ctx;

  const retro = el('div', { class: 'retro', role: 'status', 'aria-live': 'polite' });
  const zonaSolucion = el('div', { class: 'solucion', hidden: true });
  const contadorIntentos = el('span', { class: 'intentos' }, `Intentos: 0/${INTENTOS_MAX}`);

  const botonPista = el(
    'button',
    { type: 'button', class: 'btn btn-sec', onclick: () => mostrarPista() },
    `Pedir pista (−${millones(COSTO_PISTA)})`,
  );
  const zonaPista = el('div', { class: 'pista', hidden: true }, el('strong', {}, 'Pista: '), cfg.pista);

  let campo;
  let vistaPrevia;
  let enviar;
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
    enviar = () => {
      const marcada = formulario.querySelector('input:checked');
      if (!marcada) {
        retro.className = 'retro retro-aviso';
        retro.textContent = 'Elige una opción antes de comprobar.';
        return;
      }
      evaluar(cfg.opciones[Number(marcada.value)].correcta ? { ok: true } : { ok: false, motivo: 'no-coincide' });
    };
  } else {
    campo = el('input', {
      type: 'text',
      id: `${cfg.id}-campo`,
      class: 'campo',
      autocomplete: 'off',
      spellcheck: 'false',
      inputmode: cfg.tipo === 'numero' ? 'decimal' : 'text',
      placeholder: cfg.marcador ?? '',
      'aria-label': 'Tu respuesta',
    });
    vistaPrevia = el('div', { class: 'vista-previa', 'aria-hidden': 'true' });
    if (cfg.tipo === 'expresion') {
      campo.addEventListener('input', () => actualizarVista());
    }
    const fila = el('div', { class: 'fila-campo' }, cfg.prefijo ? tex(cfg.prefijo) : null, campo);
    formulario.append(fila, vistaPrevia);
    enviar = () => evaluar(cfg.verificar(campo.value));
  }

  const botonComprobar = el('button', { type: 'submit', class: 'btn btn-pri' }, 'Comprobar');
  formulario.append(el('div', { class: 'acciones' }, botonComprobar, botonPista, contadorIntentos));

  function actualizarVista() {
    const m = ctx.math;
    if (!m || !campo.value.trim()) {
      vistaPrevia.replaceChildren();
      return;
    }
    try {
      const normal = campo.value.replace(/\bln\s*\(/g, 'log(').replace(/\bsen\s*\(/g, 'sin(');
      const latex = m.parse(normal).toTex({ parenthesis: 'auto', implicit: 'hide' });
      vistaPrevia.replaceChildren(el('span', { class: 'vp-etiqueta' }, 'Así lo leo: '), tex(latex));
    } catch {
      vistaPrevia.replaceChildren(el('span', { class: 'vp-etiqueta' }, 'Expresión incompleta…'));
    }
  }

  function mostrarPista() {
    if (!zonaPista.hidden || terminada) return;
    estado.gastar(COSTO_PISTA, `Pista: ${cfg.id}`, capitulo);
    zonaPista.hidden = false;
    botonPista.disabled = true;
    botonPista.textContent = 'Pista usada';
  }

  function cerrar(acierto) {
    terminada = true;
    formulario.querySelectorAll('input, button').forEach((n) => { n.disabled = true; });
    zonaSolucion.hidden = false;
    zonaSolucion.replaceChildren(el('strong', {}, acierto ? 'Solución: ' : 'Así se resolvía: '), cfg.solucion);
    alTerminar({ acierto, intentos });
  }

  function evaluar(res) {
    if (terminada) return;
    if (!res.ok && (res.motivo === 'formato' || res.motivo === 'sintaxis')) {
      retro.className = 'retro retro-aviso';
      retro.textContent = `${MENSAJES[res.motivo]} No se cobró este intento.`;
      return;
    }
    intentos += 1;
    contadorIntentos.textContent = `Intentos: ${intentos}/${INTENTOS_MAX}`;
    if (res.ok) {
      const puntos = intentos === 1 ? REP_PRIMER_INTENTO : REP_CON_REINTENTOS;
      estado.ganarReputacion(puntos, `Acierto: ${cfg.id}`, capitulo);
      retro.className = 'retro retro-ok';
      retro.textContent = `¡Correcto! +${puntos} de reputación.`;
      cerrar(true);
      return;
    }
    estado.gastar(COSTO_ERROR, `Revisión técnica: ${cfg.id}`, capitulo);
    retro.className = 'retro retro-error';
    if (intentos >= INTENTOS_MAX) {
      retro.textContent = `${MENSAJES['no-coincide']} Se agotaron los intentos (−${millones(COSTO_ERROR)}).`;
      cerrar(false);
    } else {
      retro.textContent = `${MENSAJES['no-coincide']} La revisión técnica cuesta ${millones(COSTO_ERROR)}. Te quedan ${INTENTOS_MAX - intentos} intento(s).`;
    }
  }

  return el('section', { class: 'pregunta', id: cfg.id },
    el('div', { class: 'enunciado' }, cfg.enunciado),
    formulario,
    retro,
    zonaPista,
    zonaSolucion,
  );
}
