// El torno (capítulo 5). `crearEditor` es el editor 2D del perfil: los puntos de control se arrastran en vertical
// (arriba o en el reflejo de abajo), o se eligen con ◀ ▶ y se ajustan con ▲ ▼ o las flechas del teclado. El sólido se
// ve en el corte y, en 3D, como una pila de discos. `retoTorno` usa el editor para fabricar una pieza siguiendo su
// fórmula (reto para crearPregunta con tipo 'reto'); el diseño libre del tanque está en tanque.js.

import { el, numero } from '../../ui/dom.js';
import { crearGrafica, svg } from '../../ui/grafica.js';
import { sonar, SONIDO } from '../../ui/sonido.js';
import { ajustarARejilla } from '../../core/rejilla.js';
import { permitirArrastre, crearBandeja, sacudir } from '../../ui/arrastre.js';
import { revisarPieza, radiosDePerfil, valorFijo, radioDelPerfil } from './logica.js';
import { crearVista3D } from './torno3d.js';

const DISCOS_2D = 20;
const TECLAS = new Map([['ArrowLeft', ['elegir', -1]], ['ArrowRight', ['elegir', 1]], ['ArrowDown', ['mover', -1]], ['ArrowUp', ['mover', 1]]]);
const clave = (perfil, indice) => `${perfil.id}:${indice}`;

/**
 * @param {object} cfg
 * @param {object} cfg.grafica  opciones de crearGrafica
 * @param {{min:number, max:number, paso:number}} cfg.rejilla  radios posibles
 * @param {() => number[]} cfg.xs  posiciones x de los puntos (el tanque las cambia con su largo)
 * @param {Array<{id:string, etiqueta:string, fijos:number[], radios:number[]}>} cfg.perfiles  estado: el editor cambia `radios`
 * @param {() => boolean} cfg.bloqueado
 * @param {() => void} cfg.alCambiar
 */
export function crearEditor({ grafica: opciones, rejilla, xs, perfiles, bloqueado, alCambiar }) {
  const grafica = crearGrafica(opciones);
  grafica.nodo.classList.add('grafica-arrastre');
  const puntos = perfiles.flatMap((perfil) => perfil.radios.map((_, indice) => ({ perfil, indice })))
    .filter(({ perfil, indice }) => !perfil.fijos.includes(indice));
  let seleccion = 0;
  let errados = new Set();
  let trazos = [];

  const lectura = el('output', { class: 'torno-lectura', 'aria-live': 'polite' });
  const boton = (simbolo, etiqueta, accion) => el('button', { type: 'button', class: 'btn btn-sec girar', 'aria-label': etiqueta, onclick: accion }, simbolo);
  const controles = el('div', { class: 'torno-controles', onkeydown: alTeclear },
    boton('◀', 'Punto anterior', () => elegir(seleccion - 1)),
    boton('▼', 'Bajar el punto', () => mover(-1)),
    lectura,
    boton('▲', 'Subir el punto', () => mover(1)),
    boton('▶', 'Punto siguiente', () => elegir(seleccion + 1)),
  );
  const nodo = el('div', { class: 'torno-editor' }, el('div', { class: 'lienzo' }, grafica.nodo), controles);

  permitirArrastre(grafica.nodo, {
    bloqueado,
    alMover: (evento) => {
      if (evento.type === 'pointerdown') {
        seleccion = masCercano(evento);
        pintar(); // la selección se ve aunque el radio no cambie
      }
      fijarRadio(puntos[seleccion], ajustarARejilla(Math.abs(grafica.yDeEvento(evento)), rejilla));
    },
  });

  /** El punto arrastrable más cercano al puntero (en pantalla), contando el reflejo de abajo como la misma altura. */
  function masCercano(evento) {
    const x = grafica.xDeEvento(evento);
    const y = Math.abs(grafica.yDeEvento(evento));
    const tocado = grafica.aSvg(x, y);
    const distancia = ({ perfil, indice }) => {
      const p = grafica.aSvg(xs()[indice], perfil.radios[indice]);
      return Math.hypot(p.x - tocado.x, p.y - tocado.y);
    };
    return puntos.reduce((mejor, punto, i) => (distancia(punto) < distancia(puntos[mejor]) ? i : mejor), 0);
  }

  function alTeclear(evento) {
    if (!TECLAS.has(evento.key)) return;
    evento.preventDefault();
    const [accion, paso] = TECLAS.get(evento.key);
    if (accion === 'elegir') elegir(seleccion + paso);
    else mover(paso);
  }

  function elegir(i) {
    seleccion = (i + puntos.length) % puntos.length;
    pintar();
  }

  function mover(pasos) {
    const { perfil, indice } = puntos[seleccion];
    fijarRadio(puntos[seleccion], ajustarARejilla(perfil.radios[indice] + pasos * rejilla.paso, rejilla));
  }

  function fijarRadio({ perfil, indice }, radio) {
    if (bloqueado() || radio === perfil.radios[indice]) return;
    perfil.radios[indice] = radio;
    errados.delete(clave(perfil, indice));
    sonar(SONIDO.CLIC);
    pintar();
    alCambiar();
  }

  const quitar = (lista) => lista.forEach((trazo) => trazo.remove());

  /** Corte del sólido: región, discos (o arandelas), perfiles reflejados y puntos de control. */
  function pintar() {
    quitar(trazos);
    trazos = [];
    const posiciones = xs();
    const [desde, hasta] = [posiciones[0], posiciones.at(-1)];
    const radio = (perfil) => (x) => radioDelPerfil(posiciones, perfil.radios, x);
    const [exterior, interior] = [radio(perfiles[0]), perfiles[1] ? radio(perfiles[1]) : () => 0];
    const negativo = (f) => (x) => -f(x);
    trazos.push(
      grafica.region(exterior, { g: interior, desde, hasta, clase: 'torno-solido' }),
      grafica.region(negativo(interior), { g: negativo(exterior), desde, hasta, clase: 'torno-solido' }),
    );
    const ancho = (hasta - desde) / DISCOS_2D;
    for (let i = 0; i < DISCOS_2D; i += 1) {
      const medio = desde + (i + 0.5) * ancho;
      const [afuera, adentro] = [exterior(medio), Math.min(exterior(medio), interior(medio))];
      for (const signo of [1, -1]) {
        const a = grafica.aSvg(desde + i * ancho, signo * afuera);
        const b = grafica.aSvg(desde + (i + 1) * ancho, signo * adentro);
        const disco = svg('rect', { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y), class: 'torno-disco' });
        grafica.capa.append(disco);
        trazos.push(disco);
      }
    }
    for (const perfil of perfiles) {
      for (const signo of [1, -1]) {
        trazos.push(grafica.curva((x) => signo * radio(perfil)(x), { desde, hasta, clase: `torno-perfil torno-perfil-${perfil.id}`, pasos: 2 * posiciones.length }));
      }
      perfil.radios.forEach((r, indice) => {
        const p = grafica.aSvg(posiciones[indice], r);
        const elegido = puntos[seleccion]?.perfil === perfil && puntos[seleccion].indice === indice;
        const clases = perfil.fijos.includes(indice) ? 'torno-fijo'
          : ['torno-punto', elegido ? 'torno-punto-elegido' : '', errados.has(clave(perfil, indice)) ? 'torno-punto-errado' : ''].join(' ');
        const marca = svg('circle', { cx: p.x, cy: p.y, r: perfil.fijos.includes(indice) ? 4 : 7, class: clases.trim() });
        grafica.capa.append(marca);
        trazos.push(marca);
      });
    }
    const { perfil, indice } = puntos[seleccion];
    lectura.textContent = `x = ${numero(posiciones[indice], 2)} · ${perfil.etiqueta}: ${numero(perfil.radios[indice], 2)} m`;
  }

  pintar();
  return {
    nodo,
    pintar,
    marcarErrados(lista) {
      errados = new Set(lista.map(({ perfil, indice }) => `${perfil}:${indice}`));
      pintar();
    },
    bloquear() { grafica.nodo.classList.add('grafica-bloqueada'); },
  };
}

/** Configuración completa de un reto de fabricación en el torno. */
export function retoTorno({ id, pieza, grafica, enunciado, pista, solucion }) {
  return {
    id,
    tipo: 'reto',
    enunciado,
    montar: (zona, { alEditar }) => montarTorno(zona, { pieza, grafica, alEditar }),
    verificar: (valor) => verificarTorno(pieza, valor),
    pista,
    solucion,
  };
}

function verificarTorno(pieza, valor) {
  const revision = revisarPieza(pieza, valor);
  if (revision.estado === 'correcta') return { ok: true, ...revision };
  if (revision.estado === 'incompleta') return { ok: false, noCobrar: true, mensaje: revision.mensaje };
  return { ok: false, ...revision };
}

const ETIQUETAS = Object.freeze({ exterior: 'radio', interior: 'radio interior' });

function montarTorno(zona, { pieza, grafica, alEditar }) {
  let tocado = false;
  let bloqueada = false;
  const perfiles = pieza.perfiles.map((p) => ({
    id: p.id,
    etiqueta: pieza.perfiles.length > 1 && p.id === 'exterior' ? 'radio exterior' : ETIQUETAS[p.id],
    fijos: p.fijos,
    radios: pieza.xs.map((_, i) => (p.fijos.includes(i) ? valorFijo(pieza, p, i) : p.inicial)),
  }));
  const radiosDe = (id) => perfiles.find((p) => p.id === id)?.radios;
  const vista = crearVista3D();
  const actualizar3D = () => vista.actualizar({ xs: pieza.xs, exterior: radiosDe('exterior'), interior: radiosDe('interior') });
  const bandeja = crearBandeja('Pieza fabricada: su integral queda planteada');
  const editor = crearEditor({
    grafica,
    rejilla: { min: pieza.rango[0], max: pieza.rango[1], paso: pieza.paso },
    xs: () => pieza.xs,
    perfiles,
    bloqueado: () => bloqueada,
    alCambiar: () => {
      tocado = true;
      bandeja.ocultar();
      actualizar3D();
      alEditar();
    },
  });

  zona.append(el('div', { class: 'reto-torno' }, el('div', { class: 'torno-mesa' }, editor.nodo, vista.nodo), bandeja.nodo));
  actualizar3D();

  const valor = () => (tocado ? Object.fromEntries(perfiles.map((p) => [p.id, [...p.radios]])) : null);
  return {
    valor,
    /** Retoma el perfil guardado (también el de una pista pedida sin comprobar): sin bandeja. */
    mostrar(guardado) {
      const guardados = pieza.perfiles.map((p) => radiosDePerfil(pieza, p, guardado?.[p.id]));
      if (guardados.includes(null)) return;
      perfiles.forEach((p, i) => { p.radios.splice(0, p.radios.length, ...guardados[i]); });
      tocado = true;
      editor.pintar();
      actualizar3D();
    },
    bloquear() {
      bloqueada = true;
      editor.bloquear();
      const revision = revisarPieza(pieza, valor());
      if (!bandeja.visible && revision.estado === 'correcta') bandeja.mostrar(revision);
    },
    alCalificar(resultado) {
      if (resultado.ok) {
        bandeja.mostrar(resultado);
        return;
      }
      editor.marcarErrados(resultado.errados ?? []);
      sacudir(editor.nodo);
    },
  };
}
