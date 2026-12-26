// Capítulo 3 · Planos calibrados: paso a paso de cada pregunta, por id. Se muestra al cerrarla (ver ui/procedimiento.js).
// En `texto`, lo que va entre $…$ es LaTeX. Un paso no adelanta la respuesta de la pregunta siguiente.

export const PROCEDIMIENTOS = Object.freeze({
  'cap3-area': [
    { texto: 'Se juntan los términos con $x$, porque $\\frac{x}{2} + \\frac{18x}{8} = \\frac{11x}{4}$:', formula: 'p(x) = 1 + \\frac{11x}{4} - \\frac{9x^2}{8} + \\frac{x^3}{8}' },
    { texto: 'Se integra término a término:', formula: 'P(x) = x + \\frac{11x^2}{8} - \\frac{3x^3}{8} + \\frac{x^4}{32}' },
    { texto: 'Se evalúa entre 0 y 6:', formula: 'P(6) - P(0) = 6 + 49{,}5 - 81 + 40{,}5 - 0 = 15\\ \\text{m}^2' },
  ],
  'cap3-engranajes-v': [
    { texto: 'Se sustituye $u = s^2$:', formula: 'du = 2s\\,ds \\qquad 6s\\,ds = 3\\,du' },
    { texto: 'Los límites se transforman con la misma fórmula, $u = s^2$:', formula: 's = 0 \\Rightarrow u = 0^2 = 0 \\qquad s = t \\Rightarrow u = t^2' },
    { texto: 'La integral queda con la variable y los límites nuevos:', formula: 'V(t) = 3\\int_0^{t^2} e^{-u}\\,du' },
  ],
  'cap3-compuerta': [
    { texto: 'Se resuelve la integral que dejaron los engranajes:', formula: 'V(t) = 3\\Big[-e^{-u}\\Big]_0^{t^2} = 3\\left(1 - e^{-t^2}\\right)' },
    { texto: 'Se iguala al volumen que debe recibir el tanque y se despeja la exponencial:', formula: '3\\left(1 - e^{-T^2}\\right) = 2{,}684 \\;\\Rightarrow\\; e^{-T^2} = 1 - \\frac{2{,}684}{3} \\approx 0{,}1053' },
    { texto: 'Se aplica logaritmo natural a los dos lados:', formula: 'T^2 = -\\ln(0{,}1053) \\approx 2{,}25 \\;\\Rightarrow\\; T = 1{,}5\\ \\text{h}' },
  ],
  'cap3-tfc': [
    { texto: "El caudal es la rapidez con que crece el volumen, es decir, su derivada $V'(t)$." },
    { texto: 'Por la primera parte del Teorema Fundamental del Cálculo, la derivada deshace la integral:', formula: '\\frac{d}{dt}\\int_0^t g(s)\\,ds = g(t)' },
    { texto: 'Basta reemplazar $s$ por $t$ en la función de adentro:', formula: "V'(t) = 6t\\,e^{-t^2}" },
  ],
  'cap3-maquina-anclaje': [
    { texto: 'En ILATE, la logarítmica va antes que la algebraica:', formula: 'u = \\ln x \\Rightarrow du = \\frac{dx}{x} \\qquad dv = x\\,dx \\Rightarrow v = \\frac{x^2}{2}' },
    { texto: 'Se aplica la fórmula. La $x$ de $\\frac{1}{x}$ se simplifica con $x^2$:', formula: '\\int x\\ln x\\,dx = \\frac{x^2}{2}\\ln x - \\int \\frac{x^2}{2}\\cdot\\frac{1}{x}\\,dx = \\frac{x^2}{2}\\ln x - \\int \\frac{x}{2}\\,dx' },
  ],
  'cap3-engranajes-partes': [
    { texto: 'En por partes no hay variable nueva: todo sigue en $x$, así que los límites no cambian.' },
    { texto: 'Los mismos límites, 1 y $e$, van en el término $uv$ y en la integral que queda:', formula: '\\int_1^e x\\ln x\\,dx = \\left[\\frac{x^2}{2}\\ln x\\right]_1^e - \\int_1^e \\frac{x}{2}\\,dx' },
  ],
  'cap3-anclaje': [
    { texto: 'Se evalúa el primer término, con $\\ln e = 1$ y $\\ln 1 = 0$:', formula: '\\left[\\frac{x^2}{2}\\ln x\\right]_1^e = \\frac{e^2}{2}' },
    { texto: 'Se evalúa la integral que queda:', formula: '\\int_1^e \\frac{x}{2}\\,dx = \\left[\\frac{x^2}{4}\\right]_1^e = \\frac{e^2 - 1}{4}' },
    { texto: 'Se restan con denominador común:', formula: '\\frac{2e^2 - (e^2 - 1)}{4} = \\frac{e^2 + 1}{4} \\approx 2{,}097' },
  ],
  'cap3-engranajes-drenaje': [
    { texto: 'Se factoriza el denominador y se separa en fracciones parciales:', formula: '\\frac{1}{x^2-1} = \\frac{1}{(x-1)(x+1)} = \\frac{1/2}{x-1} - \\frac{1/2}{x+1}' },
    { texto: 'Cada integral lleva su propia variable, $w = x - 1$ y $z = x + 1$, con sus propios límites:', formula: 'x = 2 \\Rightarrow w = 1,\\ z = 3 \\qquad x = 3 \\Rightarrow w = 2,\\ z = 4' },
    { texto: 'Se integra y se juntan los logaritmos:', formula: '\\frac{1}{2}\\Big[\\ln w\\Big]_1^2 - \\frac{1}{2}\\Big[\\ln z\\Big]_3^4 = \\frac{1}{2}\\ln\\frac{3}{2} \\approx 0{,}203' },
  ],
  'cap3-engranajes-sintesis': [
    { texto: 'Se sustituye $u = \\sqrt{x}$, que es lo mismo que $x = u^2$:', formula: 'dx = 2u\\,du' },
    { texto: 'Se transforman los límites:', formula: 'x = 1 \\Rightarrow u = \\sqrt{1} = 1 \\qquad x = 4 \\Rightarrow u = \\sqrt{4} = 2' },
    { texto: 'La integral queda como un producto:', formula: '\\int_1^4 e^{\\sqrt{x}}\\,dx = \\int_1^2 2u\\,e^u\\,du' },
  ],
  'cap3-sintesis': [
    { texto: 'Se integra por partes, con $2u$ para derivar y $e^u$ para integrar:', formula: '\\int_1^2 2u\\,e^u\\,du = \\Big[2u\\,e^u\\Big]_1^2 - \\int_1^2 2e^u\\,du' },
    { texto: 'Se evalúa cada parte:', formula: '\\Big[2u\\,e^u\\Big]_1^2 = 4e^2 - 2e \\qquad \\int_1^2 2e^u\\,du = 2e^2 - 2e' },
    { texto: 'Se restan y los términos con $e$ se cancelan:', formula: '(4e^2 - 2e) - (2e^2 - 2e) = 2e^2 \\approx 14{,}778' },
  ],
});
