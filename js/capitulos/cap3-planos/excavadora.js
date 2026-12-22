// La excavadora de la misión 1 del capítulo 3. Al fijar el nivel h, barre el perfil del lecho de izquierda a derecha y
// lo deja a esa altura: lo que corta lo usa para rellenar. El contador lleva lo cortado, lo rellenado y el balance
// ∫₀ˢ (p − h) dx hasta donde va la máquina; al terminar, el balance es la tierra que sobra o que falta.

import { el, tex, numero } from '../../ui/dom.js';
import { svg } from '../../ui/grafica.js';
import { sonar, SONIDO } from '../../ui/sonido.js';
import { PERFIL, movimientoDeTierra } from './logica.js';

const DURACION_MS = 3600;
const prefiereMenosMovimiento = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
const metros2 = (v) => `${numero(v, 2)} m²`;

/** Excavadora vista de lado, apoyada en el origen y con el brazo hacia donde avanza. */
function crearSprite() {
  const grupo = svg('g', { class: 'excavadora', 'aria-hidden': 'true' });
  grupo.append(
    svg('rect', { x: -20, y: -9, width: 40, height: 9, rx: 4.5, class: 'excavadora-oruga' }),
    svg('rect', { x: -16, y: -21, width: 26, height: 12, rx: 2, class: 'excavadora-cuerpo' }),
    svg('rect', { x: -14, y: -32, width: 11, height: 11, rx: 1.5, class: 'excavadora-cabina' }),
    svg('path', { d: 'M8 -18 L26 -34 L38 -14', class: 'excavadora-brazo' }),
    svg('path', { d: 'M34 -16 L45 -16 L41 -6 Z', class: 'excavadora-cucharon' }),
  );
  return grupo;
}

function crearContador() {
  const celdas = { corte: el('dd'), relleno: el('dd'), balance: el('dd') };
  const nodo = el('div', { class: 'contador-balance', hidden: true },
    el('p', { class: 'contador-titulo' }, 'Contador de balance'),
    el('dl', {},
      el('dt', {}, 'Cortado'), celdas.corte,
      el('dt', {}, 'Rellenado'), celdas.relleno,
      el('dt', {}, 'Balance ', tex('\\int_0^s (p - h)\\,dx')), celdas.balance,
    ),
  );
  return {
    nodo,
    mostrar({ corte, relleno, balance }) {
      const enCentesimas = Math.round(balance * 100) / 100 || 0; // sin «+0,00» ni «−0,00» en el equilibrio
      celdas.corte.textContent = metros2(corte);
      celdas.relleno.textContent = metros2(relleno);
      celdas.balance.textContent = `${enCentesimas > 0 ? '+' : ''}${metros2(enCentesimas)}`;
    },
  };
}

/**
 * @param {ReturnType<import('../../ui/grafica.js').crearGrafica>} grafica  gráfica del perfil donde trabaja la máquina
 * @returns {{ contador: HTMLElement, excavar(h:number, opciones:{ inmediato?:boolean, alTerminar:() => void }): void }}
 */
export function crearExcavadora(grafica) {
  const sprite = crearSprite();
  const contador = crearContador();
  let trazos = [];

  /** Estado de la obra cuando la máquina va en s: a la izquierda la plataforma terminada, a la derecha lo pendiente. */
  function dibujar(h, s) {
    const { f, a, b } = PERFIL;
    trazos.forEach((t) => t.remove());
    trazos = [
      grafica.region(() => h, { g: (x) => Math.min(f(x), h), desde: a, hasta: s, clase: 'g-relleno-hecho' }),
      grafica.region((x) => Math.max(f(x), h), { g: () => h, desde: s, hasta: b, clase: 'g-corte' }),
      grafica.region(() => h, { g: (x) => Math.min(f(x), h), desde: s, hasta: b, clase: 'g-relleno' }),
      grafica.curva(() => h, { desde: a, hasta: s, clase: 'g-plataforma', pasos: 1 }),
      grafica.curva(() => h, { desde: s, hasta: b, clase: 'g-nivel', pasos: 1 }),
    ];
    const punto = grafica.aSvg(s, h);
    sprite.setAttribute('transform', `translate(${punto.x.toFixed(1)} ${punto.y.toFixed(1)})`);
    contador.mostrar(movimientoDeTierra(h, s));
  }

  return {
    contador: contador.nodo,

    /** Nivela la plataforma a h. `inmediato` (al retomar el capítulo) salta la animación. */
    excavar(h, { inmediato = false, alTerminar }) {
      contador.nodo.hidden = false;
      grafica.capa.append(sprite);
      if (inmediato || prefiereMenosMovimiento()) {
        dibujar(h, PERFIL.b);
        alTerminar();
        return;
      }
      sonar(SONIDO.MEDIDA);
      const inicio = performance.now();
      const cuadro = (ahora) => {
        if (!grafica.nodo.isConnected) return; // el jugador salió: al volver, el nivel guardado se muestra terminado
        const avance = Math.min(1, (ahora - inicio) / DURACION_MS);
        dibujar(h, PERFIL.a + avance * (PERFIL.b - PERFIL.a));
        if (avance < 1) requestAnimationFrame(cuadro);
        else alTerminar();
      };
      requestAnimationFrame(cuadro);
    },
  };
}
