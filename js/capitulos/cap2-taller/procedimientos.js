// Capítulo 2 · Taller de herramientas: paso a paso de cada pregunta, por id. Se muestra al cerrarla (ver ui/procedimiento.js).
// En `texto`, lo que va entre $…$ es LaTeX. Un paso no adelanta la respuesta de la pregunta siguiente.

export const PROCEDIMIENTOS = Object.freeze({
  'cap2-maquina-rio': [
    { texto: 'Se busca una parte cuya derivada esté multiplicando: la derivada de $t^2+1$ es $2t$, y arriba hay un $t$.', formula: 'u = t^2 + 1 \\qquad du = 2t\\,dt \\qquad 30t\\,dt = 15\\,du' },
    { texto: 'Se cambian los límites: $t = 0$ da $u = 1$, y $t = 3$ da $u = 10$.', formula: 'V_A = 15\\int_1^{10}\\frac{du}{u}' },
    { texto: 'La integral que queda es un logaritmo:', formula: 'V_A = 15\\,\\Big[\\ln u\\Big]_1^{10} = 15\\ln 10 \\approx 34{,}539\\ \\text{m}^3' },
  ],
  'cap2-maquina-andes': [
    { texto: 'La derivada de $t^2+16$ es $2t$, y hay un $t$ afuera de la raíz:', formula: 'u = t^2 + 16 \\qquad du = 2t\\,dt \\qquad t\\,dt = \\frac{du}{2}' },
    { texto: 'Se cambian los límites: $t = 0$ da $u = 16$, y $t = 3$ da $u = 25$.', formula: 'V_B = \\frac{1}{2}\\int_{16}^{25} u^{1/2}\\,du' },
  ],
  'cap2-vol-andes': [
    { texto: 'Se integra la potencia:', formula: '\\frac{1}{2}\\int_{16}^{25} u^{1/2}\\,du = \\frac{1}{2}\\cdot\\frac{2}{3}\\Big[u^{3/2}\\Big]_{16}^{25} = \\frac{1}{3}\\Big[u^{3/2}\\Big]_{16}^{25}' },
    { texto: 'Se evalúa sacando primero la raíz:', formula: '25^{3/2} = 5^3 = 125 \\qquad 16^{3/2} = 4^3 = 64' },
    { texto: 'Se restan:', formula: 'V_B = \\frac{125 - 64}{3} = \\frac{61}{3} \\approx 20{,}333\\ \\text{m}^3' },
  ],
  'cap2-maquina-partes': [
    { texto: 'Es un producto de una algebraica y una exponencial. Por ILATE, la algebraica es $u$ y el resto es $dv$:', formula: 'u = x \\Rightarrow du = dx \\qquad dv = e^{2x}\\,dx \\Rightarrow v = \\frac{e^{2x}}{2}' },
    { texto: 'Se aplica la fórmula $\\int u\\,dv = uv - \\int v\\,du$:', formula: '\\int x\\,e^{2x}\\,dx = \\frac{x}{2}\\,e^{2x} - \\frac{1}{2}\\int e^{2x}\\,dx' },
    { texto: 'La integral que queda es inmediata:', formula: '\\int x\\,e^{2x}\\,dx = \\frac{x}{2}\\,e^{2x} - \\frac{1}{4}\\,e^{2x} + C' },
  ],
  'cap2-maquina-ciclica': [
    { texto: 'Primera pasada, con $u = \\sin x$ y $dv = e^{-x}dx$ (así $v = -e^{-x}$):', formula: 'I = -e^{-x}\\sin x + \\int e^{-x}\\cos x\\,dx' },
    { texto: 'Segunda pasada, con el mismo tipo de $u$: $u = \\cos x$ y $dv = e^{-x}dx$.', formula: '\\int e^{-x}\\cos x\\,dx = -e^{-x}\\cos x - \\int e^{-x}\\sin x\\,dx' },
    { texto: 'La última integral es $I$ otra vez:', formula: 'I = -e^{-x}\\sin x - e^{-x}\\cos x - I' },
    { texto: 'Con $u = e^{-x}$ las dos veces se llega a la misma igualdad. Si cambias de tipo en la segunda pasada, deshaces la primera y queda $I = I$.' },
  ],
  'cap2-ciclica': [
    { texto: 'La igualdad que dejó la máquina es una ecuación con incógnita $I$:', formula: 'I = -e^{-x}\\sin x - e^{-x}\\cos x - I' },
    { texto: 'Se suma $I$ a los dos lados:', formula: '2I = -e^{-x}\\sin x - e^{-x}\\cos x = -e^{-x}(\\sin x + \\cos x)' },
    { texto: 'Se divide entre 2 y se agrega la constante:', formula: 'I = -\\frac{e^{-x}}{2}\\,(\\sin x + \\cos x) + C' },
  ],
  'cap2-maquina-potencias': [
    { texto: 'La potencia impar es la del seno: se guarda un $\\sin x$ para $du$ y el resto se reescribe con $\\sin^2 x + \\cos^2 x = 1$.', formula: '\\sin^3 x = \\sin^2 x\\,\\sin x = (1 - \\cos^2 x)\\,\\sin x' },
    { texto: 'Se sustituye $u = \\cos x$, con $du = -\\sin x\\,dx$:', formula: '\\int (1 - \\cos^2 x)\\cos^2 x\\,\\sin x\\,dx = -\\int (1 - u^2)\\,u^2\\,du' },
    { texto: 'Se integra y se vuelve a $x$:', formula: '-\\frac{u^3}{3} + \\frac{u^5}{5} + C = -\\frac{\\cos^3 x}{3} + \\frac{\\cos^5 x}{5} + C' },
  ],
  'cap2-maquina-compuerta': [
    { texto: 'La raíz tiene la forma $\\sqrt{a^2 - x^2}$ con $a = 3$, así que el cambio es:', formula: 'x = 3\\sin\\theta \\qquad dx = 3\\cos\\theta\\,d\\theta' },
    { texto: 'Con $1 - \\sin^2\\theta = \\cos^2\\theta$ la raíz desaparece:', formula: '\\sqrt{9 - 9\\sin^2\\theta} = 3\\cos\\theta' },
    { texto: 'Se cambian los límites: $x = 0$ da $\\theta = 0$, y $x = 3$ da $\\theta = \\frac{\\pi}{2}$.', formula: 'A = \\int_0^{\\pi/2} (3\\cos\\theta)(3\\cos\\theta)\\,d\\theta = 9\\int_0^{\\pi/2}\\cos^2\\theta\\,d\\theta' },
  ],
  'cap2-cuarto': [
    { texto: 'Se baja la potencia con la identidad del ángulo doble:', formula: '\\cos^2\\theta = \\frac{1 + \\cos 2\\theta}{2}' },
    { texto: 'Se integra:', formula: 'A = \\frac{9}{2}\\left[\\theta + \\frac{\\sin 2\\theta}{2}\\right]_0^{\\pi/2}' },
    { texto: 'Se evalúa, con $\\sin\\pi = 0$ y $\\sin 0 = 0$:', formula: 'A = \\frac{9}{2}\\cdot\\frac{\\pi}{2} = \\frac{9\\pi}{4} \\approx 7{,}069\\ \\text{dm}^2' },
    { texto: 'Se comprueba con geometría: un círculo de radio 3 tiene área $9\\pi$, y esta es la cuarta parte.' },
  ],
  'cap2-maquina-fracciones': [
    { texto: 'Se separa en una fracción por cada factor y se quitan los denominadores:', formula: '\\frac{5x+7}{(x+1)(x+2)} = \\frac{A}{x+1} + \\frac{B}{x+2} \\;\\Rightarrow\\; 5x + 7 = A(x+2) + B(x+1)' },
    { texto: 'Con $x = -1$ desaparece $B$:', formula: '5(-1) + 7 = A(1) \\;\\Rightarrow\\; A = 2' },
    { texto: 'Con $x = -2$ desaparece $A$:', formula: '5(-2) + 7 = B(-1) \\;\\Rightarrow\\; B = 3' },
  ],
  'cap2-fp-int': [
    { texto: 'Cada fracción se integra por separado y los coeficientes salen de la integral:', formula: '2\\int\\frac{dx}{x+1} + 3\\int\\frac{dx}{x+2}' },
    { texto: 'Las dos son logaritmos:', formula: '2\\ln|x+1| + 3\\ln|x+2| + C' },
    { texto: 'Se comprueba derivando: al sumar las fracciones, el numerador vuelve a ser $5x + 7$.', formula: '2(x+2) + 3(x+1) = 5x + 7' },
  ],
});
