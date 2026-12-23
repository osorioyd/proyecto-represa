// Extras del mapa (fase 4): imprevistos contra el reloj y encargos del pueblo.
// Módulo puro (sin DOM), probado en tests/extras.test.js. Los extras solo dan bonos: fallar no cuesta nada.

export const RELOJ_IMPREVISTO = 90; // segundos
export const INTENTOS_EXTRA = 3;
const BONO_IMPREVISTO = Object.freeze({ fondo: 2, reputacion: 100 });
const BONO_ENCARGO = Object.freeze({ fondo: 1, reputacion: 80 });

/**
 * Cada extra se desbloquea al terminar el capítulo `tras`. `enunciado` mezcla texto y fórmulas ({ tex }); `integral`
 * ({ f, a, b }) es la integral cuyo valor es `esperado` (la usan las pruebas para comprobar la respuesta).
 */
export const IMPREVISTOS = Object.freeze([
  {
    id: 'imprevisto-1', tipo: 'imprevisto', tras: 'cap1', titulo: '¡Creciente del río!',
    enunciado: ['El agua sube a razón de ', { tex: 'v(t) = 2t' }, ' metros por hora. ¿Cuántos metros sube en las primeras 3 horas, ', { tex: '\\int_0^3 2t\\,dt' }, '?'],
    prefijo: 'h =', esperado: 9, integral: { f: (t) => 2 * t, a: 0, b: 3 },
    solucion: '\\int_0^3 2t\\,dt = \\left[t^2\\right]_0^3 = 9\\ \\text{m}',
  },
  {
    id: 'imprevisto-2', tipo: 'imprevisto', tras: 'cap2', titulo: '¡Tormenta en el taller!',
    enunciado: ['Se mojó la máquina de integrales y hay que recalibrarla a mano: ¿cuánto vale ', { tex: '\\int_0^1 2x\\,e^{x^2}\\,dx' }, '?'],
    prefijo: '\\int_0^1 2x\\,e^{x^2}dx =', esperado: Math.E - 1, integral: { f: (x) => 2 * x * Math.exp(x ** 2), a: 0, b: 1 },
    solucion: 'u = x^2:\\ \\int_0^1 e^{u}\\,du = e - 1 \\approx 1{,}718',
  },
  {
    id: 'imprevisto-3', tipo: 'imprevisto', tras: 'cap3', titulo: '¡Falla el limnímetro!',
    enunciado: ['La lectura acumulada es ', { tex: 'F(x) = \\int_0^x \\left(3t^2 + 1\\right)dt' }, '. ¿Cuánto marca el caudal en ', { tex: 'x = 2' }, ', es decir ', { tex: "F'(2)" }, '?'],
    prefijo: "F'(2) =", esperado: 13, integral: null,
    solucion: "\\text{TFC: } F'(x) = 3x^2 + 1,\\ F'(2) = 13",
  },
  {
    id: 'imprevisto-4', tipo: 'imprevisto', tras: 'cap4', titulo: '¡Derrumbe en la ladera!',
    enunciado: ['La tierra que cayó ocupa la región entre ', { tex: 'y = x' }, ' y ', { tex: 'y = x^2' }, ', de ', { tex: 'x = 0' }, ' a ', { tex: 'x = 1' }, '. ¿Cuántos m² hay que despejar?'],
    prefijo: 'A =', esperado: 1 / 6, integral: { f: (x) => x - x ** 2, a: 0, b: 1 },
    solucion: '\\int_0^1 \\left(x - x^2\\right)dx = \\tfrac12 - \\tfrac13 = \\tfrac16',
  },
  {
    id: 'imprevisto-5', tipo: 'imprevisto', tras: 'cap5', titulo: '¡Fuga en el tanque!',
    enunciado: ['El parche se fabrica girando ', { tex: 'y = x' }, ', con ', { tex: '0 \\le x \\le 3' }, ', alrededor del eje ', { tex: 'x' }, '. ¿Cuántos m³ de material lleva?'],
    prefijo: 'V =', esperado: 9 * Math.PI, integral: { f: (x) => Math.PI * x ** 2, a: 0, b: 3 },
    solucion: '\\pi\\int_0^3 x^2\\,dx = 9\\pi \\approx 28{,}27',
  },
]);

export const ENCARGOS = Object.freeze([
  {
    id: 'encargo-1', tipo: 'encargo', tras: 'cap1', quien: 'La profesora Marta', titulo: 'La huerta escolar',
    enunciado: ['«Vamos a cercar la huerta de la escuela: su borde es ', { tex: 'y = 4 - x^2' }, ' sobre el eje ', { tex: 'x' }, '. ¿Cuántos m² tiene?»'],
    prefijo: 'A =', esperado: 32 / 3, integral: { f: (x) => 4 - x ** 2, a: -2, b: 2 },
    solucion: '\\int_{-2}^{2} \\left(4 - x^2\\right)dx = \\tfrac{32}{3} \\approx 10{,}67',
  },
  {
    id: 'encargo-2', tipo: 'encargo', tras: 'cap2', quien: 'Don Ernesto, el panadero', titulo: 'El horno que se enfría',
    enunciado: ['«Mi horno se enfría a razón de ', { tex: '20e^{-t/2}' }, ' grados por hora. ¿Cuántos grados baja en las primeras 2 horas?»'],
    prefijo: '\\Delta T =', esperado: 40 * (1 - Math.exp(-1)), integral: { f: (t) => 20 * Math.exp(-t / 2), a: 0, b: 2 },
    solucion: '\\int_0^2 20e^{-t/2}\\,dt = 40\\left(1 - e^{-1}\\right) \\approx 25{,}28',
  },
  {
    id: 'encargo-3', tipo: 'encargo', tras: 'cap3', quien: 'El club de ciclismo', titulo: 'La ruta del domingo',
    enunciado: ['«Pedaleamos a ', { tex: 'v(t) = 6\\sqrt{t}' }, ' km/h. ¿Cuántos kilómetros recorremos entre ', { tex: 't = 0' }, ' y ', { tex: 't = 4' }, ' horas?»'],
    prefijo: 'd =', esperado: 32, integral: { f: (t) => 6 * Math.sqrt(t), a: 0, b: 4 },
    solucion: '\\int_0^4 6t^{1/2}\\,dt = \\left[4t^{3/2}\\right]_0^4 = 32\\ \\text{km}',
  },
  {
    id: 'encargo-4', tipo: 'encargo', tras: 'cap4', quien: 'La junta del parque', titulo: 'El jardín nuevo',
    enunciado: ['«El jardín va entre ', { tex: 'y = \\sqrt{x}' }, ' y ', { tex: 'y = \\tfrac{x}{2}' }, ', de ', { tex: 'x = 0' }, ' a ', { tex: 'x = 4' }, '. ¿Cuántos m² de pasto compramos?»'],
    prefijo: 'A =', esperado: 4 / 3, integral: { f: (x) => Math.sqrt(x) - x / 2, a: 0, b: 4 },
    solucion: '\\int_0^4 \\left(\\sqrt{x} - \\tfrac{x}{2}\\right)dx = \\tfrac{16}{3} - 4 = \\tfrac43',
  },
  {
    id: 'encargo-5', tipo: 'encargo', tras: 'cap5', quien: 'Doña Rosa, la heladera', titulo: 'El cono gigante',
    enunciado: ['«Para la feria quiero un cono que se forma al girar ', { tex: 'y = \\tfrac{x}{2}' }, ', con ', { tex: '0 \\le x \\le 6' }, ', alrededor del eje ', { tex: 'x' }, '. ¿Cuántos litros de helado le caben (en dm³)?»'],
    prefijo: 'V =', esperado: 18 * Math.PI, integral: { f: (x) => Math.PI * (x / 2) ** 2, a: 0, b: 6 },
    solucion: '\\pi\\int_0^6 \\tfrac{x^2}{4}\\,dx = 18\\pi \\approx 56{,}55',
  },
  {
    id: 'encargo-6', tipo: 'encargo', tras: 'cap6', quien: 'La cooperativa de café', titulo: 'El crédito de la cosecha',
    enunciado: ['«Nos ofrecen 5 millones al año durante 4 años. Con ', { tex: 'r = 0.05' }, ' continuo, ¿cuánto vale hoy, ', { tex: '\\int_0^4 5e^{-0.05t}\\,dt' }, '?»'],
    prefijo: 'VP =', esperado: 100 * (1 - Math.exp(-0.2)), integral: { f: (t) => 5 * Math.exp(-0.05 * t), a: 0, b: 4 },
    solucion: '\\int_0^4 5e^{-0.05t}\\,dt = 100\\left(1 - e^{-0.2}\\right) \\approx 18{,}13',
  },
]);

export const EXTRAS = Object.freeze([...IMPREVISTOS, ...ENCARGOS]);

export const bonoDe = (extra) => (extra.tipo === 'imprevisto' ? BONO_IMPREVISTO : BONO_ENCARGO);

/** Los extras cuyo capítulo ya se terminó (en el orden del catálogo: imprevistos y luego encargos). */
export const extrasDesbloqueados = (capitulos) => EXTRAS.filter((extra) => Boolean(capitulos?.[extra.tras]));

/** Segundos que le quedan al reloj de un imprevisto (los encargos no tienen reloj). `ahora` en milisegundos. */
export function segundosRestantes(extra, registro, ahora) {
  if (extra.tipo !== 'imprevisto') return Infinity;
  if (!Number.isFinite(registro?.inicio)) return RELOJ_IMPREVISTO;
  return Math.max(0, RELOJ_IMPREVISTO - (ahora - registro.inicio) / 1000);
}

/** 'nuevo', 'en-curso', 'ganado' o 'perdido' (sin intentos o, en un imprevisto, sin tiempo). */
export function estadoDeExtra(extra, registro, ahora) {
  if (!registro) return 'nuevo';
  if (registro.resultado) return registro.resultado;
  if (registro.intentos >= INTENTOS_EXTRA || segundosRestantes(extra, registro, ahora) <= 0) return 'perdido';
  return 'en-curso';
}
