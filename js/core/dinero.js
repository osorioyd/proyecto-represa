// El dinero del juego va en millones de pesos con una décima ($0,1 M = $100.000): así se cobra, se guarda y se muestra.
// Con más decimales por debajo, las cifras de la pantalla no cuadrarían entre sí al sumar varios cobros.

export const enDecimas = (millones) => Math.round(millones * 10) / 10;
