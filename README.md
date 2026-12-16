# Proyecto Represa: Ingenieros del Río

Juego web de Cálculo Integral (ACA, CUN). El jugador es la ingeniera o el ingeniero jefe de una firma que diseña, construye y financia una mini hidroeléctrica para San Rafael del Río. Cada fase de la obra se resuelve con integrales.

**Estado:** prototipo v0.1. El capítulo 1 es jugable; los capítulos 2 a 6 aparecen en el mapa como "En construcción".

## Cómo jugarlo

- **El profesor y los jugadores:** abren el enlace de GitHub Pages en cualquier navegador (computador o celular). No hay que instalar nada ni crear cuenta. El progreso se guarda en el navegador de cada jugador.
- **El equipo, en local:** el juego usa módulos de JavaScript, así que **no funciona con doble clic** sobre `index.html`. Hay que servirlo:
  - VS Code: extensión *Live Server* → clic derecho en `index.html` → *Open with Live Server*.
  - O en una terminal dentro de `juego/`: `python -m http.server 8080` y abrir <http://localhost:8080>.
- Las librerías (KaTeX, math.js y Three.js) y las fuentes se cargan desde CDN, así que se necesita internet.

## La obra en 3D

La mini hidroeléctrica se construye en 3D (Three.js, estilo low-poly) a medida que se completan las fases:

| Etapa | Fase | Qué aparece |
|---|---|---|
| 0 | — | Valle del río, bosque y pueblo |
| 1 | Topografía | Estacas, lindero del lote con franjas de Riemann y el dron |
| 2 | Taller | Campamento, contenedores, materiales y grúa torre |
| 3 | Planos | Cimientos del muro sobre el cauce |
| 4 | Embalse y cableado | Muro a media altura, embalse llenándose, torres y cable (catenaria) |
| 5 | Tanques y turbinas | Tanque de carga, tubería de presión y casa de máquinas |
| 6 | Muro y negocio | Muro completo con compuertas, vertedero, embalse lleno y el pueblo con luz al atardecer |

- **Portada:** la represa terminada de fondo, con la cámara girando despacio.
- **Mapa de la obra:** un visor girable con el avance real del jugador. Los botones "Fase N" y "Ver en 3D" muestran cómo se construye cada fase.
- **Final de cada capítulo:** las piezas nuevas emergen del terreno ("La obra avanza").

Las reglas de qué existe en cada etapa están en `js/core/obra.js` (probadas) y el dibujo en `js/ui/obra3d.js`. Si el navegador no tiene WebGL, el juego funciona igual y solo muestra un aviso en lugar del visor. Con la preferencia de movimiento reducido del sistema, la cámara no gira y las piezas aparecen sin animación.

## Pruebas

Requiere Node.js 18 o superior. No hay dependencias que instalar.

```bash
cd juego
npm test
```

Cubren las sumas de Riemann, la validación de respuestas (números, expresiones y antiderivadas), el fondo/reputación/guardado, las reglas de liquidación del capítulo 1 y las etapas de construcción de la obra en 3D.

## Estructura

```
juego/
├── index.html                  HUD (fondo y reputación) + contenedor del juego
├── css/estilos.css             Tema visual "plano de topografía" (claro y oscuro)
├── js/
│   ├── main.js                 Portada, mapa de la obra, carga de capítulos, fin de partida
│   ├── core/                   Lógica pura, sin DOM (probada con npm test)
│   │   ├── riemann.js          Δx, puntos de muestra, rectángulos, suma de Riemann
│   │   ├── respuestas.js       Validación de números, expresiones y antiderivadas
│   │   ├── estado.js           Fondo de contingencia, reputación, estrellas, guardado
│   │   └── obra.js             Qué piezas de la represa existen en cada etapa (0 a 6)
│   ├── ui/
│   │   ├── dom.js              el(), tex() con KaTeX, formato de dinero
│   │   ├── grafica.js          Gráfica SVG: curvas, regiones y rectángulos
│   │   ├── obra3d.js           Escena 3D de la represa (Three.js)
│   │   └── pregunta.js         Motor de preguntas: intentos, pistas, cobros y reputación
│   └── capitulos/
│       ├── index.js            Registro de los 6 capítulos
│       └── cap1-topografia/
│           ├── logica.js       Terreno, área exacta y reglas de liquidación
│           └── capitulo.js     Misiones 1-3 y la liquidación
└── tests/                      Pruebas con node:test
```

## Reglas de puntaje (para el documento)

| Elemento | Regla |
|---|---|
| Fondo de contingencia (vida) | Empieza en $100 M. Si llega a $0, la alcaldía cancela el proyecto (derrota). |
| Respuesta incorrecta | −$3 M (revisión técnica). Máximo 3 intentos; después se muestra la solución. |
| Pista | −$1,5 M. |
| Formato o sintaxis inválidos | No se cobran. |
| Reputación (puntaje) | +100 si aciertas al primer intento, +50 con reintentos, más los bonos de cada capítulo. |
| Estrellas por capítulo | 3★ con pérdidas ≤ $8 M, 2★ con ≤ $18 M, 1★ por encima. |
| Victoria | Completar las 6 fases con fondo > 0. El ranking se ordena por reputación. |

Las constantes están en `js/ui/pregunta.js` (costos de error y de pista) y en `js/core/estado.js` (fondo inicial y estrellas).

### Capítulo 1: Topografía del terreno (Tema 1)

1. **Vuelo de reconocimiento:** el jugador elige el método (izquierdo, derecho o punto medio) y el número de franjas `n`. Cada franja cuesta $0,4 M y cada hectárea de error cuesta $12 M al final. Esta es la decisión apoyada en matemáticas: el punto medio con n = 5 cuesta $3,3 M, mientras que el mejor caso con extremo derecho (n = 15) cuesta $12,1 M y con extremo izquierdo (n = 16) $12,7 M.
2. **El abogado del vecino:** Δx = 2/n, término f(xᵢ)Δx = 8i²/n³ y límite de la suma = 8/3 (el ejemplo del Tema 1).
3. **La escritura oficial:** antiderivada de f(x) = −x³/4 + x² + x + 1 (acepta cualquier forma equivalente, con o sin +C) y área exacta por TFC = 52/3 ≈ 17,333 ha.
4. **Liquidación:** compara lo declarado con el área exacta, cobra la diferencia y muestra cuál era la decisión óptima. Sirve como evidencia para el "Análisis de resultados".

## Cómo agregar un capítulo

1. Crea `js/capitulos/capN-nombre/` con:
   - `logica.js`: datos y cálculos puros (fáciles de probar en `tests/`).
   - `capitulo.js`: `export default { montar(contenedor, ctx) { … } }`.
2. En `js/capitulos/index.js`, agrega `cargar: () => import('./capN-nombre/capitulo.js')` al capítulo.
3. En `montar`, usa `crearPregunta(cfg, { ...ctx, capitulo: 'capN' }, alTerminar)` para cada pregunta. Al final llama a `ctx.estado.completarCapitulo('capN', { estrellas, perdidas, … })` y ofrece un botón que ejecute `ctx.alSalir()`.

4. En la liquidación, muestra la obra avanzando con un visor: `ctx.montarObra(nodo, { etapa: N - 1, modo: 'visor', acercar: true }).then((obra) => obra?.ponerEtapa(N, { animar: true }))`, y el texto de `ETAPAS[N]` de `js/core/obra.js` (ver el capítulo 1).

`ctx` trae `estado`, `math` (math.js), `compilar` (para `verificarEquivalencia` y `verificarAntiderivada`), `montarObra` y `alSalir`.

Tipos de pregunta:
- `numero`: `verificarNumero(valor, esperado)`, con 0,5 % de tolerancia y fracciones permitidas.
- `expresion`: `verificarEquivalencia(ctx.compilar, valor, referencia, puntos)` o `verificarAntiderivada(ctx.compilar, valor, f)`.
- `opcion`: `opciones: [{ texto: 'LaTeX', correcta: true }, …]`.

## Publicar en GitHub Pages

1. Crea un repositorio en GitHub y sube el **contenido** de la carpeta `juego/`.
2. *Settings → Pages → Build and deployment → Deploy from a branch → main / (root)*.
3. En uno o dos minutos queda en `https://<usuario>.github.io/<repositorio>/`. Ese es el enlace que va en los Anexos del documento.

## Reparto sugerido (4 integrantes)

| Integrante | Capítulos | Temas |
|---|---|---|
| A | 1 (hecho) y 2: Taller de herramientas | 1, 2, 3, 4 |
| B | 3: Planos calibrados | 5 |
| C | 4: Embalse y cableado, y 5: Tanques y turbinas | 6, 7 |
| D | 6: Muro, compuertas y negocio | 8 |

Todos participan en el documento APA y en el video (3 a 5 minutos, con la cámara encendida).
