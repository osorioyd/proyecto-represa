// Gráfica SVG reutilizable: curva, rectángulos de Riemann y regiones sombreadas.
// Sin dependencias; los colores salen de las variables CSS del tema.

const NS = 'http://www.w3.org/2000/svg';

/** Crea un elemento SVG con sus atributos (también lo usan los componentes que dibujan sobre la gráfica). */
export function svg(etiqueta, atributos = {}) {
  const nodo = document.createElementNS(NS, etiqueta);
  for (const [k, v] of Object.entries(atributos)) nodo.setAttribute(k, String(v));
  return nodo;
}

/**
 * @param {object} cfg
 * @param {number[]} cfg.dominio  [xmin, xmax]
 * @param {number[]} cfg.rango    [ymin, ymax]
 * @param {string}  [cfg.etiquetaX] [cfg.etiquetaY]
 * @param {string}  [cfg.descripcion] texto para lectores de pantalla
 */
/** Valores múltiplos de `paso` dentro de [desde, hasta], para la cuadrícula y las marcas de los ejes. */
function marcas(desde, hasta, paso) {
  const lista = [];
  for (let k = Math.ceil(desde / paso); k * paso <= hasta; k += 1) lista.push(k * paso || 0); // sin «-0» en el eje
  return lista;
}

export function crearGrafica({ dominio, rango, etiquetaX = 'x', etiquetaY = 'y', descripcion = 'Gráfica', pasoX = 1, pasoY = 1 }) {
  const ancho = 640;
  const alto = 400;
  const m = { izq: 48, der: 20, arr: 18, aba: 42 };
  const [x0, x1] = dominio;
  const [y0, y1] = rango;
  const sx = (x) => m.izq + ((x - x0) / (x1 - x0)) * (ancho - m.izq - m.der);
  const sy = (y) => alto - m.aba - ((y - y0) / (y1 - y0)) * (alto - m.arr - m.aba);

  const raiz = svg('svg', { viewBox: `0 0 ${ancho} ${alto}`, class: 'grafica', role: 'img', 'aria-label': descripcion });
  const capaFondo = svg('g', { class: 'g-fondo' });
  const capaRegiones = svg('g', { class: 'g-regiones' });
  const capaCurvas = svg('g', { class: 'g-curvas' });
  const capaLibre = svg('g', { class: 'g-libre' });
  raiz.append(capaFondo, capaRegiones, capaCurvas, capaLibre);

  // Cuadrícula y ejes con marcas cada `pasoX` y `pasoY` (enteras por defecto).
  for (const x of marcas(x0, x1, pasoX)) {
    capaFondo.append(svg('line', { x1: sx(x), x2: sx(x), y1: sy(y0), y2: sy(y1), class: 'g-reja' }));
    const t = svg('text', { x: sx(x), y: alto - m.aba + 18, class: 'g-marca', 'text-anchor': 'middle' });
    t.textContent = x.toLocaleString('es-CO');
    capaFondo.append(t);
  }
  for (const y of marcas(y0, y1, pasoY)) {
    capaFondo.append(svg('line', { x1: sx(x0), x2: sx(x1), y1: sy(y), y2: sy(y), class: 'g-reja' }));
    const t = svg('text', { x: m.izq - 8, y: sy(y) + 4, class: 'g-marca', 'text-anchor': 'end' });
    t.textContent = y.toLocaleString('es-CO');
    capaFondo.append(t);
  }
  capaFondo.append(
    svg('line', { x1: sx(x0), x2: sx(x1), y1: sy(0), y2: sy(0), class: 'g-eje' }),
    svg('line', { x1: sx(Math.max(0, x0)), x2: sx(Math.max(0, x0)), y1: sy(y0), y2: sy(y1), class: 'g-eje' }),
  );
  const ex = svg('text', { x: ancho - m.der, y: alto - 6, class: 'g-etiqueta', 'text-anchor': 'end' });
  ex.textContent = etiquetaX;
  const ey = svg('text', { x: 6, y: m.arr - 4, class: 'g-etiqueta' });
  ey.textContent = etiquetaY;
  capaFondo.append(ex, ey);

  /** Punto del puntero en coordenadas del SVG (las del viewBox). */
  const aLocal = (evento) => {
    const punto = raiz.createSVGPoint();
    punto.x = evento.clientX;
    punto.y = evento.clientY;
    return punto.matrixTransform(raiz.getScreenCTM().inverse());
  };

  return {
    nodo: raiz,

    /** Capa encima de todo, para elementos interactivos (franjas, marcadores, el dron). */
    capa: capaLibre,

    /** Coordenadas dentro del SVG del punto (x, y) de la gráfica. */
    aSvg: (x, y) => ({ x: sx(x), y: sy(y) }),

    /** Valor de x de la gráfica bajo el puntero (clic o toque), sin importar el tamaño en pantalla. */
    xDeEvento(evento) {
      return x0 + ((aLocal(evento).x - m.izq) / (ancho - m.izq - m.der)) * (x1 - x0);
    },

    /** Valor de y de la gráfica bajo el puntero (para arrastrar niveles), sin importar el tamaño en pantalla. */
    yDeEvento(evento) {
      return y0 + ((alto - m.aba - aLocal(evento).y) / (alto - m.arr - m.aba)) * (y1 - y0);
    },

    /** Dibuja una curva y = f(x). Devuelve el trazo, para poder quitarlo o reemplazarlo. */
    curva(f, { clase = 'g-curva', pasos = 200, desde = x0, hasta = x1 } = {}) {
      let d = '';
      for (let k = 0; k <= pasos; k += 1) {
        const x = desde + ((hasta - desde) * k) / pasos;
        d += `${k === 0 ? 'M' : 'L'}${sx(x).toFixed(2)},${sy(f(x)).toFixed(2)}`;
      }
      const trazo = svg('path', { d, class: clase, fill: 'none' });
      capaCurvas.append(trazo);
      return trazo;
    },

    /** Región entre f y g (g = 0 por defecto) en [desde, hasta]. Devuelve el trazo. */
    region(f, { g = () => 0, desde = x0, hasta = x1, clase = 'g-region', pasos = 120 } = {}) {
      let d = '';
      for (let k = 0; k <= pasos; k += 1) {
        const x = desde + ((hasta - desde) * k) / pasos;
        d += `${k === 0 ? 'M' : 'L'}${sx(x).toFixed(2)},${sy(f(x)).toFixed(2)}`;
      }
      for (let k = pasos; k >= 0; k -= 1) {
        const x = desde + ((hasta - desde) * k) / pasos;
        d += `L${sx(x).toFixed(2)},${sy(g(x)).toFixed(2)}`;
      }
      const trazo = svg('path', { d: `${d}Z`, class: clase });
      capaRegiones.append(trazo);
      return trazo;
    },

    /** Reemplaza los rectángulos de Riemann ({x0, x1, xm, altura}). */
    rectangulos(lista, { clase = 'g-rect' } = {}) {
      capaRegiones.replaceChildren();
      for (const r of lista) {
        const arriba = Math.max(r.altura, 0);
        const abajo = Math.min(r.altura, 0);
        capaRegiones.append(
          svg('rect', {
            x: sx(r.x0),
            y: sy(arriba),
            width: Math.max(0.5, sx(r.x1) - sx(r.x0)),
            height: Math.max(0, sy(abajo) - sy(arriba)),
            class: clase,
          }),
        );
        if (lista.length <= 24) {
          capaRegiones.append(svg('circle', { cx: sx(r.xm), cy: sy(r.altura), r: 3.2, class: 'g-muestra' }));
        }
      }
    },

    limpiarRegiones() {
      capaRegiones.replaceChildren();
    },
  };
}
