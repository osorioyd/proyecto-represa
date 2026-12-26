// Capítulo 5 · Tanques y turbinas: paso a paso de cada pregunta, por id. Se muestra al cerrarla (ver ui/procedimiento.js).
// En `texto`, lo que va entre $…$ es LaTeX. Un paso no adelanta la respuesta de la pregunta siguiente.

export const PROCEDIMIENTOS = Object.freeze({
  'cap5-torno-cuenco': [
    { texto: 'El radio de la pieza en cada punto es la altura del perfil, $\\sqrt{x}$:', formula: '\\sqrt{0} = 0 \\quad \\sqrt{1} = 1 \\quad \\sqrt{2} \\approx 1{,}414 \\quad \\sqrt{3} \\approx 1{,}732 \\quad \\sqrt{4} = 2' },
    { texto: 'El torno avanza de 0,05 en 0,05, así que se redondea:', formula: '0;\\ 1;\\ 1{,}40;\\ 1{,}75;\\ 2' },
  ],
  'cap5-cuenco-volumen': [
    { texto: 'No hay hueco, así que cada rebanada es un disco de radio $R = \\sqrt{x}$ y área $\\pi R^2$:', formula: 'V = \\pi\\int_0^4 \\left(\\sqrt{x}\\right)^2 dx = \\pi\\int_0^4 x\\,dx' },
    { texto: 'Se integra y se evalúa:', formula: 'V = \\pi\\left[\\frac{x^2}{2}\\right]_0^4 = \\pi\\cdot\\frac{16}{2} = 8\\pi \\approx 25{,}13\\ \\text{m}^3' },
  ],
  'cap5-torno-tobera': [
    { texto: 'Entre 0 y 1, $x \\ge x^2$: el radio exterior es $R = x$ y el interior es $r = x^2$.' },
    { texto: 'Se evalúan en $x = 0{,}25$; $0{,}5$ y $0{,}75$:', formula: 'R:\\ 0{,}25;\\ 0{,}5;\\ 0{,}75 \\qquad r:\\ 0{,}0625;\\ 0{,}25;\\ 0{,}5625' },
    { texto: 'El interior se redondea a 0,05:', formula: 'r:\\ 0{,}05;\\ 0{,}25;\\ 0{,}55' },
  ],
  'cap5-tobera-volumen': [
    { texto: 'Cada rebanada es una arandela: el disco exterior menos el hueco.', formula: 'V = \\pi\\int_0^1 \\left(x^2 - (x^2)^2\\right)dx = \\pi\\int_0^1 \\left(x^2 - x^4\\right)dx' },
    { texto: 'Se integra y se evalúa:', formula: 'V = \\pi\\left[\\frac{x^3}{3} - \\frac{x^5}{5}\\right]_0^1 = \\pi\\left(\\frac{1}{3} - \\frac{1}{5}\\right) = \\frac{2\\pi}{15} \\approx 0{,}419\\ \\text{m}^3' },
    { texto: 'Primero se elevan los radios al cuadrado y después se restan: $R^2 - r^2$ no es lo mismo que $(R - r)^2$.' },
  ],
  'cap5-torno-valvula': [
    { texto: 'Se evalúa el semicírculo en cada punto del perfil:', formula: 'x = \\pm 0{,}5:\\ \\sqrt{1 - 0{,}25} \\approx 0{,}866 \\qquad x = 0:\\ \\sqrt{1} = 1' },
    { texto: 'Se redondea a 0,05:', formula: '0{,}85;\\ 1;\\ 0{,}85' },
  ],
  'cap5-valvula-superficie': [
    { texto: 'Se deriva con la regla de la cadena:', formula: "f'(x) = \\frac{-2x}{2\\sqrt{1-x^2}} = -\\frac{x}{\\sqrt{1-x^2}}" },
    { texto: 'Se suma 1 al cuadrado de la derivada y se saca la raíz:', formula: '\\sqrt{1 + \\frac{x^2}{1-x^2}} = \\sqrt{\\frac{1}{1-x^2}} = \\frac{1}{\\sqrt{1-x^2}}' },
    { texto: 'Al multiplicar por $f(x)$ las raíces se cancelan:', formula: 'S = 2\\pi\\int_{-1}^{1} \\sqrt{1-x^2}\\cdot\\frac{1}{\\sqrt{1-x^2}}\\,dx = 2\\pi\\int_{-1}^{1} dx = 4\\pi \\approx 12{,}57\\ \\text{m}^2' },
  ],
});
