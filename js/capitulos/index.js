// Registro de capítulos. Para activar uno nuevo: crea su carpeta con capitulo.js
// (export default { montar(contenedor, ctx) }) y agrega `cargar` aquí.

export const CAPITULOS = [
  {
    id: 'cap1',
    numero: 1,
    titulo: 'Topografía del terreno',
    fase: 'Comprar el lote de la represa',
    temas: ['Tema 1: Sumas de Riemann', 'Notación sigma', 'Antiderivadas y TFC'],
    cargar: () => import('./cap1-topografia/capitulo.js'),
  },
  {
    id: 'cap2',
    numero: 2,
    titulo: 'Taller de herramientas',
    fase: 'Preparar los cálculos de la obra',
    temas: ['Temas 2–4: Sustitución, por partes, trigonométricas, fracciones parciales'],
  },
  {
    id: 'cap3',
    numero: 3,
    titulo: 'Planos calibrados',
    fase: 'Calibrar los instrumentos',
    temas: ['Tema 5: Integral definida y cambio de límites'],
  },
  {
    id: 'cap4',
    numero: 4,
    titulo: 'Embalse y cableado',
    fase: 'Diseñar el embalse y la línea eléctrica',
    temas: ['Tema 6: Área entre curvas y longitud de arco'],
  },
  {
    id: 'cap5',
    numero: 5,
    titulo: 'Tanques y turbinas',
    fase: 'Fabricar tanques y carcasas',
    temas: ['Tema 7: Discos, arandelas y superficie de revolución'],
  },
  {
    id: 'cap6',
    numero: 6,
    titulo: 'Muro, compuertas y negocio',
    fase: 'Construir, financiar e inaugurar',
    temas: ['Tema 8: Fuerza hidrostática, trabajo, excedentes y valor presente'],
  },
];
