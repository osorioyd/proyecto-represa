// Capítulo 6 · Muro, compuertas y negocio: paso a paso de cada pregunta, por id. Se muestra al cerrarla (ver ui/procedimiento.js).
// En `texto`, lo que va entre $…$ es LaTeX. Un paso no adelanta la respuesta de la pregunta siguiente.

export const PROCEDIMIENTOS = Object.freeze({
  'cap6-viga': [
    { texto: 'La presión crece con la profundidad, así que la fuerza hasta una profundidad $d$ es:', formula: 'F(d) = \\int_0^d 49\\,000\\,y\\,dy = 49\\,000\\cdot\\frac{d^2}{2}' },
    { texto: 'Debe ser la mitad de la fuerza hasta 3 m. El factor 49 000 se cancela:', formula: '\\frac{d^2}{2} = \\frac{1}{2}\\cdot\\frac{3^2}{2} \\;\\Rightarrow\\; d^2 = 4{,}5' },
    { texto: 'Se saca la raíz:', formula: 'd = \\sqrt{4{,}5} = \\frac{3}{\\sqrt{2}} \\approx 2{,}12\\ \\text{m}' },
  ],
  'cap6-compuerta-fuerza': [
    { texto: 'Se corta la compuerta en franjas horizontales. La fuerza en cada una es presión por área:', formula: 'dF = (1000)(9{,}8)\\,y\\cdot 5\\,dy = 49\\,000\\,y\\,dy' },
    { texto: 'Se suman todas, desde la superficie hasta 3 m:', formula: 'F = 49\\,000\\left[\\frac{y^2}{2}\\right]_0^3 = 49\\,000\\cdot\\frac{9}{2} = 220\\,500\\ \\text{N}' },
  ],
  'cap6-resorte': [
    { texto: 'La ley de Hooke da la constante del resorte:', formula: 'k = \\frac{4000}{0{,}2} = 20\\,000\\ \\text{N/m}' },
    { texto: 'El trabajo es la integral de la fuerza desde 0,2 m, donde ya está comprimido:', formula: '\\int_{0{,}2}^{x} 20\\,000\\,s\\,ds = 10\\,000\\left(x^2 - 0{,}04\\right)' },
    { texto: 'Se iguala a 500 J y se despeja:', formula: 'x^2 - 0{,}04 = 0{,}05 \\;\\Rightarrow\\; x^2 = 0{,}09 \\;\\Rightarrow\\; x = 0{,}3\\ \\text{m}' },
  ],
  'cap6-resorte-trabajo': [
    { texto: 'Se integra la fuerza entre 0,2 y 0,4 m:', formula: 'W = \\int_{0{,}2}^{0{,}4} 20\\,000\\,x\\,dx = \\Big[10\\,000\\,x^2\\Big]_{0{,}2}^{0{,}4}' },
    { texto: 'Se evalúa. El límite inferior es 0,2 y no 0, porque el resorte ya estaba comprimido:', formula: 'W = 10\\,000\\,(0{,}16) - 10\\,000\\,(0{,}04) = 1600 - 400 = 1200\\ \\text{J}' },
  ],
  'cap6-tarifa': [
    { texto: 'En la tarifa justa, lo que se pide es lo que se ofrece:', formula: '50 - 0{,}05q^2 = 14 + 0{,}04q^2' },
    { texto: 'Se despeja la cantidad:', formula: '36 = 0{,}09q^2 \\;\\Rightarrow\\; q^2 = 400 \\;\\Rightarrow\\; q = 20' },
    { texto: 'La tarifa es el precio en ese punto:', formula: 'P = D(20) = 50 - 0{,}05\\,(400) = 30' },
  ],
  'cap6-mercado-consumidor': [
    { texto: 'El ahorro es el área entre la demanda y la tarifa:', formula: 'EC = \\int_0^{20}\\left(50 - 0{,}05q^2 - 30\\right)dq = \\int_0^{20}\\left(20 - 0{,}05q^2\\right)dq' },
    { texto: 'Se integra y se evalúa:', formula: 'EC = \\left[20q - \\frac{0{,}05\\,q^3}{3}\\right]_0^{20} = 400 - \\frac{400}{3} = \\frac{800}{3} \\approx 266{,}67' },
  ],
  'cap6-vp-creciente': [
    { texto: 'Se separa la integral en dos:', formula: 'VP = 4\\int_0^{10} e^{-0{,}1t}\\,dt + 1{,}2\\int_0^{10} t\\,e^{-0{,}1t}\\,dt' },
    { texto: 'La primera es inmediata:', formula: '\\int_0^{10} e^{-0{,}1t}\\,dt = \\Big[-10\\,e^{-0{,}1t}\\Big]_0^{10} = 10\\left(1 - e^{-1}\\right)' },
    { texto: 'La segunda va por partes, con $u = t$ y $v = -10e^{-0{,}1t}$:', formula: '\\int_0^{10} t\\,e^{-0{,}1t}\\,dt = -100e^{-1} + 100\\left(1 - e^{-1}\\right) = 100 - 200e^{-1}' },
    { texto: 'Se juntan las dos partes:', formula: 'VP = 40\\left(1 - e^{-1}\\right) + 1{,}2\\left(100 - 200e^{-1}\\right) = 160 - 280e^{-1} \\approx 56{,}99' },
  ],
});
