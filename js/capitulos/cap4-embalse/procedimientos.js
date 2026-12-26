// Capítulo 4 · Embalse y cableado: paso a paso de cada pregunta, por id. Se muestra al cerrarla (ver ui/procedimiento.js).
// En `texto`, lo que va entre $…$ es LaTeX. Un paso no adelanta la respuesta de la pregunta siguiente.

export const PROCEDIMIENTOS = Object.freeze({
  'cap4-nivel-vaso': [
    { texto: 'El agua llega hasta donde el fondo alcanza su nivel. La primera casa está en $x = 6$, así que el nivel máximo es la altura del fondo ahí:', formula: 'h = p(6) = \\frac{6^2}{4} = 9\\ \\text{m}' },
    { texto: 'Por simetría, el agua también llega a $x = -6$.' },
  ],
  'cap4-vaso-area': [
    { texto: 'Área entre curvas: arriba está el agua, $y = 9$, y abajo el fondo del valle.', formula: 'A = \\int_{-6}^{6}\\left(9 - \\frac{x^2}{4}\\right)dx = \\left[9x - \\frac{x^3}{12}\\right]_{-6}^{6}' },
    { texto: 'Se evalúa en cada orilla:', formula: 'x = 6:\\ 54 - 18 = 36 \\qquad x = -6:\\ -54 + 18 = -36' },
    { texto: 'Se restan:', formula: 'A = 36 - (-36) = 72\\ \\text{m}^2' },
  ],
  'cap4-nivel-canal': [
    { texto: 'Las dos caras se encuentran donde tienen la misma altura:', formula: '\\frac{x^2}{4} = \\frac{5x^2}{16} - 1' },
    { texto: 'Se pasa todo a dieciseisavos y se despeja:', formula: '1 = \\frac{5x^2}{16} - \\frac{4x^2}{16} = \\frac{x^2}{16} \\;\\Rightarrow\\; x^2 = 16 \\;\\Rightarrow\\; x = \\pm 4' },
    { texto: 'La altura del agua en ese punto es:', formula: 'h = i(4) = \\frac{16}{4} = 4\\ \\text{m}' },
  ],
  'cap4-canal-area': [
    { texto: 'En $x = 0$ se ve cuál cara va arriba: $i(0) = 0$ y $e(0) = -1$. Arriba está la interior.', formula: 'i(x) - e(x) = \\frac{x^2}{4} - \\frac{5x^2}{16} + 1 = 1 - \\frac{x^2}{16}' },
    { texto: 'Se integra entre los cruces, $x = \\pm 4$:', formula: 'A = \\int_{-4}^{4}\\left(1 - \\frac{x^2}{16}\\right)dx = \\left[x - \\frac{x^3}{48}\\right]_{-4}^{4}' },
    { texto: 'Se evalúa:', formula: 'A = \\frac{8}{3} - \\left(-\\frac{8}{3}\\right) = \\frac{16}{3} \\approx 5{,}333\\ \\text{m}^2' },
  ],
  'cap4-cinta': [
    { texto: 'Cada tramo de cinta es la hipotenusa de un triángulo con catetos $\\Delta x$ y $\\Delta y$:', formula: '\\sqrt{(\\Delta x)^2 + (\\Delta y)^2}' },
    { texto: 'Por ejemplo, con puntos en $x = 1$ y $x = 2$ hay tres tramos:', formula: '\\sqrt{1^2 + 0{,}667^2} + \\sqrt{1^2 + 1{,}219^2} + \\sqrt{1^2 + 1{,}579^2} \\approx 4{,}647' },
    { texto: 'Con tramos cada vez más cortos, la suma se vuelve la integral de longitud de arco:', formula: "L = \\int_a^b \\sqrt{1 + [f'(x)]^2}\\,dx" },
  ],
  'cap4-camino-longitud': [
    { texto: 'Se deriva y se eleva al cuadrado:', formula: "f'(x) = \\frac{2}{3}\\cdot\\frac{3}{2}\\,x^{1/2} = \\sqrt{x} \\;\\Rightarrow\\; 1 + [f'(x)]^2 = 1 + x" },
    { texto: 'Se sustituye $u = 1 + x$, con límites de 1 a 4:', formula: 'L = \\int_0^3 \\sqrt{1 + x}\\,dx = \\int_1^4 u^{1/2}\\,du' },
    { texto: 'Se integra y se evalúa:', formula: 'L = \\left[\\frac{2}{3}u^{3/2}\\right]_1^4 = \\frac{2}{3}\\,(8 - 1) = \\frac{14}{3} \\approx 4{,}667' },
  ],
  'cap4-tendido': [
    { texto: 'La flecha es la altura del cable en la torre menos su altura en el centro del vano.', formula: 'f(20) = 10\\left(e + e^{-1}\\right) \\approx 30{,}86 \\qquad f(0) = 10\\,(1 + 1) = 20' },
    { texto: 'Se restan:', formula: 'f(20) - f(0) \\approx 30{,}86 - 20 = 10{,}86\\ \\text{m}' },
  ],
  'cap4-cable-vano': [
    { texto: 'Se deriva. El $\\frac{1}{20}$ que sale de cada exponente se simplifica con el 10:', formula: "f'(x) = \\frac{1}{2}\\left(e^{x/20} - e^{-x/20}\\right)" },
    { texto: 'Al sumar 1 al cuadrado de la derivada queda un cuadrado perfecto:', formula: '1 + \\frac{1}{4}\\left(e^{x/10} - 2 + e^{-x/10}\\right) = \\frac{1}{4}\\left(e^{x/20} + e^{-x/20}\\right)^2' },
    { texto: 'La raíz desaparece y la integral es inmediata:', formula: 'L = \\int_{-20}^{20} \\frac{1}{2}\\left(e^{x/20} + e^{-x/20}\\right)dx = \\Big[10\\left(e^{x/20} - e^{-x/20}\\right)\\Big]_{-20}^{20}' },
    { texto: 'Se evalúa:', formula: 'L = 20\\left(e - \\frac{1}{e}\\right) \\approx 47{,}008\\ \\text{m}' },
  ],
});
