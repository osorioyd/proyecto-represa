# Proyecto Represa: Ingenieros del Río

Juego web de Cálculo Integral (ACA, CUN). Eres la ingeniera o el ingeniero jefe de una firma que diseña, construye y financia una mini hidroeléctrica para San Rafael del Río. Cada fase de la obra se resuelve con integrales, y la represa se levanta en 3D a medida que avanzas.

**Jugar:** <https://osorioyd.github.io/proyecto-represa/>

Funciona en el navegador, en computador o celular, sin instalar nada ni crear cuenta.

## Las fases

| Fase | Temas |
|---|---|
| 1. Topografía del terreno | Sumas de Riemann, notación sigma, antiderivadas y TFC |
| 2. Taller de herramientas | Sustitución, integración por partes, integrales trigonométricas, fracciones parciales |
| 3. Planos calibrados | Integral definida, teorema fundamental del cálculo, cambio de límites |
| 4. Embalse y cableado | Área entre curvas, longitud de arco |
| 5. Tanques y turbinas | Discos, arandelas, superficie de revolución |
| 6. Muro, compuertas y negocio | Fuerza hidrostática, trabajo, excedentes, valor presente |

## Reglas

| Elemento | Regla |
|---|---|
| Fondo | Empieza en $100 M. Si llega a $0, la alcaldía cancela el proyecto. |
| Respuesta incorrecta | −$3 M, con máximo 3 intentos. Los errores de escritura no se cobran. |
| Pista | −$1,5 M. |
| Reputación | +100 al acertar al primer intento y +50 con reintentos. Se multiplica ×1,5 desde 3 aciertos seguidos sin pista y ×2 desde 6. |
| Estrellas | 3 por fase: terminarla, tomar la decisión óptima y perder como máximo $8 M. |
| Imprevistos y encargos | Retos cortos y opcionales en el mapa. Solo dan bonos: fallar no cuesta nada. |
| Práctica | Una fase terminada se puede repetir sin afectar la partida. |
| Victoria | Completar las 6 fases con fondo mayor que cero. |

Varias personas pueden jugar en el mismo navegador, cada una con su partida. El progreso y el ranking de mejores obras se guardan solo en ese navegador.

## Desarrollo

Requiere Node.js 18 o superior. No hay dependencias que instalar ni paso de compilación.

```bash
npm start                # http://localhost:8080
npm test                 # reglas y cálculos
npm run test:navegador   # el juego en un celular simulado
```

Las pruebas de navegador necesitan Node.js 22 o superior y Chrome o Edge instalado.

El juego usa módulos de JavaScript, así que no abre con doble clic en `index.html`.

Para probar cualquier capítulo sin jugar los anteriores, en la consola del navegador (F12):

```js
localStorage.setItem('represa.dev.desbloquear', '1'); location.reload();   // activar
localStorage.removeItem('represa.dev.desbloquear'); location.reload();     // desactivar
```

Es temporal: hay que quitarlo (`CLAVE_DESBLOQUEO_DEV` en `js/core/progreso.js`) al terminar las pruebas.

### Estructura

```
index.html        Página y barra superior
css/estilos.css   Estilos (claro y oscuro)
js/main.js        Portada, mapa y carga de capítulos
js/core/          Reglas del juego y guardado, sin DOM
js/ui/            Interfaz: preguntas, gráficas, 3D (obra3d.js y escena3d/), barra superior, ranking
js/capitulos/     Un directorio por capítulo; el registro está en index.js
lib/              Librerías, con su versión y licencia
scripts/          Servidor local
tests/            Pruebas con node:test (en navegador/, las de celular)
```

Cada capítulo separa sus cálculos (`logica.js`, con pruebas) de sus pantallas (`capitulo.js` y un archivo por reto). El paso a paso de cada pregunta está en `procedimientos.js`.

Librerías, incluidas en `lib/`: KaTeX (fórmulas), math.js (expresiones) y Three.js (3D). De internet solo se piden las tipografías; sin ellas se usan las del equipo. Sin WebGL, el juego funciona igual, pero sin la vista 3D.

### Publicar

GitHub Pages publica la rama `main`: al fusionar un cambio, el sitio se actualiza en uno o dos minutos.
