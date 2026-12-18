// Registro de capítulos. Para activar uno nuevo: crea su carpeta con capitulo.js
// (export default { montar(contenedor, ctx) }) y agrega `cargar` aquí.

export const CAPITULOS = [
  {
    id: 'cap1',
    numero: 1,
    titulo: 'Topografía del terreno',
    fase: 'Comprar el lote de la represa',
    temas: ['Sumas de Riemann', 'Notación sigma', 'Antiderivadas y TFC'],
    cargar: () => import('./cap1-topografia/capitulo.js'),
  },
  {
    id: 'cap2',
    numero: 2,
    titulo: 'Taller de herramientas',
    fase: 'Preparar los cálculos de la obra',
    temas: ['Sustitución', 'Integración por partes', 'Integrales trigonométricas', 'Fracciones parciales'],
    cargar: () => import('./cap2-taller/capitulo.js'),
  },
  {
    id: 'cap3',
    numero: 3,
    titulo: 'Planos calibrados',
    fase: 'Calibrar los instrumentos',
    temas: ['Integral definida', 'Teorema fundamental del cálculo', 'Cambio de límites'],
    cargar: () => import('./cap3-planos/capitulo.js'),
  },
  {
    id: 'cap4',
    numero: 4,
    titulo: 'Embalse y cableado',
    fase: 'Diseñar el embalse y la línea eléctrica',
    temas: ['Área entre curvas', 'Longitud de arco'],
    cargar: () => import('./cap4-embalse/capitulo.js'),
  },
  {
    id: 'cap5',
    numero: 5,
    titulo: 'Tanques y turbinas',
    fase: 'Fabricar tanques y carcasas',
    temas: ['Método de discos', 'Método de arandelas', 'Superficie de revolución'],
    cargar: () => import('./cap5-tanques/capitulo.js'),
  },
  {
    id: 'cap6',
    numero: 6,
    titulo: 'Muro, compuertas y negocio',
    fase: 'Construir, financiar e inaugurar',
    temas: ['Fuerza hidrostática', 'Trabajo', 'Excedentes del consumidor y del productor', 'Valor presente'],
    cargar: () => import('./cap6-negocio/capitulo.js'),
  },
];
