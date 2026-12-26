// Capítulo 1 · Topografía del terreno: paso a paso de cada pregunta, por id. Se muestra al cerrarla (ver ui/procedimiento.js).
// En `texto`, lo que va entre $…$ es LaTeX. Un paso no adelanta la respuesta de la pregunta siguiente.

export const PROCEDIMIENTOS = Object.freeze({
  'cap1-sumatoria': [
    { texto: 'Con $n$ franjas en $[0, 2]$, el ancho y los extremos derechos son:', formula: '\\Delta x = \\frac{2}{n} \\qquad x_i = i\\,\\Delta x = \\frac{2i}{n}' },
    { texto: 'El área de cada rectángulo es altura por ancho:', formula: 'f(x_i)\\,\\Delta x = \\left(\\frac{2i}{n}\\right)^2\\cdot\\frac{2}{n} = \\frac{8i^2}{n^3}' },
    { texto: 'Se suma de $i = 1$ hasta $n$. Con $n = 4$ sale la cifra del abogado:', formula: 'R_4 = \\frac{8}{64}\\,(1 + 4 + 9 + 16) = 3{,}75' },
  ],
  'cap1-limite': [
    { texto: 'Se desarrolla el producto del numerador:', formula: 'n(n+1)(2n+1) = 2n^3 + 3n^2 + n' },
    { texto: 'Se divide cada término entre $n^3$:', formula: 'R_n = \\frac{8}{6}\\cdot\\frac{2n^3 + 3n^2 + n}{n^3} = \\frac{8}{6}\\left(2 + \\frac{3}{n} + \\frac{1}{n^2}\\right)' },
    { texto: 'Cuando $n$ crece, los términos con $n$ en el denominador desaparecen:', formula: '\\lim_{n\\to\\infty} R_n = \\frac{8}{6}\\cdot 2 = \\frac{8}{3}' },
  ],
  'cap1-cartas': [
    { texto: 'Regla de la potencia: el exponente sube uno y se divide entre el nuevo exponente.', formula: '\\int x^k\\,dx = \\frac{x^{k+1}}{k+1} + C' },
    { texto: 'Se aplica a cada término de $f(x)$:', formula: '-\\frac{x^3}{4} \\to -\\frac{x^4}{16} \\qquad x^2 \\to \\frac{x^3}{3} \\qquad x \\to \\frac{x^2}{2} \\qquad 1 \\to x' },
    { texto: 'Para revisar, deriva $F(x)$: debe volver a dar $f(x)$. Las cartas que sobran son derivadas o tienen mal el divisor.' },
  ],
  'cap1-area-exacta': [
    { texto: 'Se toma la antiderivada que armaste:', formula: 'F(x) = -\\frac{x^4}{16} + \\frac{x^3}{3} + \\frac{x^2}{2} + x' },
    { texto: 'Se evalúa en los extremos:', formula: 'F(4) = -\\frac{256}{16} + \\frac{64}{3} + \\frac{16}{2} + 4 = -4 + \\frac{64}{3} \\qquad F(0) = 0' },
    { texto: 'Se restan:', formula: 'A = F(4) - F(0) = \\frac{-12 + 64}{3} = \\frac{52}{3} \\approx 17{,}333\\ \\text{ha}' },
  ],
});

/** El ancho de las franjas depende de las pasadas que declaró el jugador. */
export const procedimientoDx = (n) => [
  { texto: 'El dron barre de $x = 0$ a $x = 4$ hectómetros. El intervalo mide:', formula: 'b - a = 4 - 0 = 4' },
  { texto: `Se reparte en partes iguales entre las $${n}$ franjas:`, formula: `\\Delta x = \\frac{b - a}{n} = \\frac{4}{${n}}` },
];
