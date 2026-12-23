# Proyecto Represa: Ingenieros del Río

Juego web de Cálculo Integral (ACA, CUN). El jugador es la ingeniera o el ingeniero jefe de una firma que diseña, construye y financia una mini hidroeléctrica para San Rafael del Río. Cada fase de la obra se resuelve con integrales.

**Estado:** versión 1.8.0. Los seis capítulos son jugables, con sistema de recompensas (Fase 1 del plan para volver el juego más interactivo), el capítulo 1 convertido en retos interactivos (Fase 2), el capítulo 2 convertido en la máquina de integrales (Fase 3, primera iteración), el capítulo 3 con la excavadora, la compuerta y los engranajes de límites (Fase 3, segunda iteración), el capítulo 4 con el nivel del agua, la cinta métrica y el cable que se tiende arrastrando su flecha (Fase 3, tercera iteración), el capítulo 5 en el torno (Fase 3, cuarta iteración), el capítulo 6 con la compuerta, el resorte, la tarifa y la máquina del tiempo (Fase 3, quinta y última iteración) y los extras opcionales del mapa: imprevistos, encargos del pueblo y ranking local (Fase 4).

### Sistema de recompensas

| Recompensa | Cómo funciona |
|---|---|
| **Racha** | Cada acierto al primer intento y sin pista suma 1; un error o una pista la reinician. Desde 3 seguidos la reputación de cada acierto se multiplica ×1,5 y desde 6, ×2. Es de cada capítulo y se ve en el HUD |
| **Objetivos (estrellas)** | Cada fase tiene 3 objetivos visibles desde el inicio: terminar la fase, tomar la decisión óptima y perder como máximo $8 M. Cada objetivo cumplido es una estrella |
| **Rango** | Sale de la reputación total: Practicante, Auxiliar de obra (1.000), Residente de obra (3.000), Ingeniero(a) de obra (5.500) y Director(a) de obra (8.500) |
| **Insignias** | 12 logros en la sección "Tu carrera" del mapa. Se conservan al reiniciar la partida |
| **Sonido y celebraciones** | Sonidos sintetizados con Web Audio (sin archivos), con interruptor en el HUD; confeti al cumplir los 3 objetivos, al subir de rango y al ganar insignias |
| **Certificado** | Al inaugurar la represa se descarga un PNG "Ingeniero(a) del Río" con el nombre, rango, estrellas, reputación e insignias |

Las reglas están en `js/core/recompensas.js` (módulo puro y probado); la interfaz, en `js/ui/carrera.js`, `js/ui/racha.js`, `js/ui/sonido.js`, `js/ui/celebracion.js` y `js/ui/certificado.js`. Cada capítulo se desbloquea al terminar el anterior.

### Extras del mapa (Fase 4)

Son opcionales y viven en el mapa de la obra, en la partida real (no en el modo práctica ni dentro de los capítulos). Solo dan bonos: fallar no cuesta nada.

| Extra | Cómo funciona |
|---|---|
| **Imprevistos** | 5, uno al terminar cada fase de la 1 a la 5 («¡Creciente del río!», «¡Tormenta en el taller!»…). Un cálculo rápido con reloj de 1:30 y 3 intentos. El reloj arranca al atenderlo y sigue corriendo aunque se salga del mapa o se recargue la página. Si se acierta a tiempo: +$2 M y +100 de reputación |
| **Encargos del pueblo** | 6, uno al terminar cada fase, pedidos por un vecino (la profesora Marta, don Ernesto el panadero…). Sin reloj y con 3 intentos. Si se acierta: +$1 M y +80 de reputación |
| **Ranking local** | «Mejores obras en este navegador»: las 10 partidas que inauguraron la represa con más reputación (a igual reputación, más fondo), con nombre, fondo, estrellas y fecha. Es común a todos los jugadores del navegador. No hay servidor: los datos no salen del navegador. Se conserva al reiniciar la partida y al borrar un jugador; la fila de la partida actual se actualiza con los bonos y con el nombre del certificado |

Cada extra se juega una sola vez. Las respuestas aceptan números, fracciones y expresiones (`9*pi`, `e-1`), con la misma vista previa «Así lo leo» de los capítulos; un número mal escrito no gasta intentos. Un bono ganado con una fase a medias no cambia el balance ni las estrellas de esa fase. Las reglas están en `js/core/extras.js` y `js/core/ranking.js`; la interfaz, en `js/ui/extras.js` (tablero del pueblo) y `js/ui/ranking.js`.

### Jugadores del navegador (Fase 4)

Varias personas pueden jugar en el mismo navegador, cada una con su propia partida, insignias, racha y nombre de certificado; el ranking es común. La portada muestra «Jugando como …» y el botón «Cambiar de jugador», que abre «¿Quién juega?»:

- La lista de jugadores con su avance (fases y reputación), con «Jugar» y «Borrar» (pide confirmación; la fila del jugador en el ranking se conserva).
- «Nuevo jugador»: pide el nombre (obligatorio, máximo 40 caracteres, sin repetir el de otro jugador de este navegador) y empieza su partida.

En un navegador sin jugadores, «Empezar la obra» pide el nombre antes de jugar. Cambiar de jugador no recarga la página. La primera vez que se abre esta versión, la partida guardada por una versión anterior pasa a ser el primer jugador, sin mover sus datos. En `localStorage`: `represa.jugadores` (quiénes hay y quién juega), `represa.v1` y `represa.v1.<id>` (la partida de cada jugador) y `represa.ranking` (las mejores obras). Las reglas están en `js/core/jugadores.js` y la interfaz en `js/ui/jugadores.js`.

## Cómo jugarlo

- **El profesor y los jugadores:** abren el enlace de GitHub Pages en cualquier navegador (computador o celular). No hay que instalar nada ni crear cuenta. El progreso se guarda en el navegador de cada jugador, pregunta por pregunta: si sale al mapa o recarga a mitad de un capítulo, lo retoma donde quedó, sin volver a cobrar ni a sumar lo ya resuelto (`capituloEnCurso` en `js/core/estado.js`).
- **El equipo, en local:** el juego usa módulos de JavaScript, así que **no funciona con doble clic** sobre `index.html`. Hay que servirlo:
  - Recomendado: en una terminal dentro de `juego/`, `npm start` y abrir <http://localhost:8080> (otro puerto: `PORT=3000 npm start`). Usa `scripts/servidor.mjs`, que no deja que el navegador guarde copias viejas de los archivos, así cada recarga trae el código recién editado.
  - VS Code: extensión *Live Server* → clic derecho en `index.html` → *Open with Live Server*.
  - Evita `python -m http.server`: el navegador guarda copias de los módulos y, después de editar, puede mezclar archivos viejos con nuevos (error del tipo *"does not provide an export named …"*). Si te pasa, recarga con **Ctrl + Shift + R**.
- Las librerías (KaTeX, math.js y Three.js) y las fuentes se cargan desde CDN, así que se necesita internet.
- **Modo claro u oscuro:** el botón de sol/luna del HUD lo cambia y el juego lo recuerda. Si el jugador nunca lo ha tocado, se usa el modo del sistema operativo.

### Desbloquear todos los capítulos (solo para el equipo de desarrollo)

Un capítulo se juega solo si el anterior está terminado (aparece con candado). Para probar sin jugar todo desde el principio, en la consola del navegador (F12 → *Console*):

```js
localStorage.setItem('represa.dev.desbloquear', '1'); location.reload();   // activar
localStorage.removeItem('represa.dev.desbloquear'); location.reload();     // desactivar
```

El mapa muestra un aviso amarillo mientras esté activo. No hay botón en el juego a propósito: es **temporal** y se debe borrar (`CLAVE_DESBLOQUEO_DEV` en `js/core/progreso.js`) cuando el juego esté terminado.

## La obra en 3D

La mini hidroeléctrica se construye en 3D (Three.js, estilo low-poly) a medida que se completan las fases:

| Etapa | Fase | Qué aparece |
|---|---|---|
| 0 | - | Valle del río, bosque y pueblo |
| 1 | Topografía | Estacas, lindero del lote con franjas de Riemann y el dron |
| 2 | Taller | Materiales, grúa torre, contenedores y taller |
| 3 | Planos | Excavadora (se retira al empezar la fase 4), estación topográfica y limnímetro, armadura de acero y losa de cimentación |
| 4 | Embalse y cableado | El muro empieza a subir, embalse llenándose, canal de conducción, torres y cable (catenaria) |
| 5 | Tanques y turbinas | Tanque de carga, tubería de presión y casa de máquinas |
| 6 | Muro y negocio | Compuertas, vertedero, subestación y el pueblo con luz al atardecer; el campamento se desmonta y el canal lleva agua |

- **Portada:** la represa terminada de fondo, con la cámara girando despacio.
- **Mapa de la obra:** un visor girable con el avance real del jugador. Los botones "Fase N" y "Ver en 3D" muestran cómo se construye cada fase.
- **Obra en vivo (dentro de cada capítulo):** un panel con el visor 3D y la lista de misiones. **Cada misión resuelta hace emerger una parte de la fase** (por ejemplo, en el capítulo 2: materiales → grúa → contenedores → taller), sube el porcentaje de la obra y muestra un aviso. En el computador el panel queda fijo a la derecha; en el celular es una barra compacta con el botón "Ver obra 3D".

Las reglas de qué existe en cada etapa y en cada misión (`estadoObra(etapa, fraccion)`) están en `js/core/obra.js` (probadas) y el dibujo en `js/ui/obra3d.js`. Si el navegador no tiene WebGL, el juego funciona igual y solo muestra un aviso en lugar del visor. Con la preferencia de movimiento reducido del sistema, la cámara no gira y las piezas aparecen sin animación.

## Pruebas

Requiere Node.js 18 o superior. No hay dependencias que instalar.

```bash
cd juego
npm test
```

Cubren las sumas de Riemann, la validación de respuestas (números, expresiones constantes y antiderivadas), el fondo/reputación/guardado, la lógica de cada capítulo, las recompensas, los extras del mapa (respuestas, reloj, bonos y ranking), el desbloqueo de capítulos y la construcción de la obra por etapa y por misión.

## Estructura

```
juego/
├── index.html                  HUD (fondo, reputación y botón de tema) + contenedor del juego
├── css/estilos.css             Tema visual "río y curvas de nivel" (claro y oscuro) y animaciones
├── js/
│   ├── main.js                 Portada, mapa de la obra, carga de capítulos, fin de partida
│   ├── core/                   Lógica pura, sin DOM (probada con npm test)
│   │   ├── riemann.js          Δx, puntos de muestra, rectángulos, suma de Riemann
│   │   ├── respuestas.js       Validación de números, expresiones y antiderivadas
│   │   ├── rejilla.js          Valores de paso en paso (controles deslizantes y arrastres)
│   │   ├── estado.js           Partida de cada jugador: fondo, reputación, progreso, extras, perfil (insignias y nombre) y guardado
│   │   ├── jugadores.js        Jugadores del navegador: quiénes hay, quién juega, crear, elegir y borrar
│   │   ├── ranking.js          Ranking común de las mejores obras del navegador
│   │   ├── recompensas.js      Racha, objetivos (estrellas), rangos e insignias
│   │   ├── extras.js           Imprevistos y encargos del mapa (enunciados, reloj y bonos)
│   │   ├── progreso.js         Qué capítulos se pueden jugar (candados y bandera de desarrollo)
│   │   └── obra.js             Qué piezas de la represa existen en cada etapa y misión
│   ├── ui/
│   │   ├── dom.js              el(), tex() con KaTeX, formato de dinero
│   │   ├── grafica.js          Gráfica SVG: curvas, regiones y rectángulos
│   │   ├── arrastre.js         Piezas comunes de los retos sobre una gráfica (arrastre, bandeja, sacudida)
│   │   ├── hud.js              HUD con cifras flotantes de gastos, bonos y reputación
│   │   ├── tema.js             Modo claro / oscuro (elección guardada o la del sistema)
│   │   ├── panelObra.js        Panel "Obra en vivo": visor 3D, misiones y porcentaje
│   │   ├── aviso.js            Avisos flotantes al completar misiones
│   │   ├── iconos.js           Íconos SVG (candado, chulo, herramienta, medalla, reloj, casa)
│   │   ├── extras.js           Tablero del pueblo: tarjetas de imprevistos (con reloj) y encargos
│   │   ├── ranking.js          Sección «Mejores obras en este navegador» del mapa
│   │   ├── jugadores.js        Portada: selector «¿Quién juega?» (lista, nuevo jugador, borrar)
│   │   ├── vistaPrevia.js      Vista previa «Así lo leo» de lo que se escribe (preguntas y extras)
│   │   ├── mision.js           Piezas comunes: encabezados, reglas, estrellas, preguntas encadenadas, sello de fase
│   │   ├── obra3d.js           Escena 3D de la represa (Three.js)
│   │   └── pregunta.js         Motor de preguntas: intentos, pistas, cobros y reputación
│   └── capitulos/
│       ├── index.js            Registro de los 6 capítulos
│       ├── cap1-topografia/
│       │   ├── logica.js       Terreno, área exacta, liquidación, fichas de la sumatoria y cartas
│       │   ├── vuelo.js        Reto de la misión 1: pilotear el dron (Riemann a mano)
│       │   ├── retos.js        Retos de las misiones 2 y 3: fichas de la sumatoria y cartas
│       │   └── capitulo.js     Misiones 1-3 y la liquidación
│       ├── cap2-taller/
│       │   ├── logica.js       Plantas de concreto, contrato, integrales y máquinas de integrales
│       │   ├── maquina.js      Reto de la máquina de integrales (tablero, banda y bandeja de salida)
│       │   └── capitulo.js     Misiones 1-4, la decisión del contrato y la interventoría
│       ├── cap3-planos/
│       │   ├── logica.js       Perfil del lecho, balance de tierra, compuerta, engranajes y la máquina del anclaje
│       │   ├── excavadora.js   La excavadora que nivela la plataforma y su contador de balance
│       │   ├── compuerta.js    Reto de la compuerta: programar el cierre para llenar el tanque de prueba
│       │   ├── engranajes.js   Reto de los engranajes de límites (arrastre, toque, botones y teclado)
│       │   └── capitulo.js     Misiones 1-4, la decisión del nivel y la interventoría
│       ├── cap4-embalse/
│       │   ├── logica.js       Áreas entre curvas, niveles del agua, cinta métrica, cable colgante y el pedido
│       │   ├── nivel.js        Reto de arrastrar el nivel del agua (vaso del embalse y canal)
│       │   ├── cinta.js        Reto de la cinta métrica: poner puntos sobre el camino
│       │   ├── tendido.js      Reto de tender el cable arrastrando su flecha
│       │   └── capitulo.js     Misiones 1-4, la decisión del cable y la interventoría
│       ├── cap5-tanques/
│       │   ├── logica.js       Discos, arandelas, superficie; piezas del torno y el tanque libre (volumen y lámina)
│       │   ├── torno.js        El torno: editor del perfil con puntos de control y reto de fabricar una pieza
│       │   ├── torno3d.js      Vista 3D del torno (Three.js): la pieza como una pila de discos o arandelas
│       │   ├── tanque.js       Decisión: el tanque hidroneumático diseñado libre en el torno
│       │   └── capitulo.js     Misiones 1-3, la decisión del tanque y la interventoría
│       └── cap6-negocio/
│           ├── logica.js       Fuerza hidrostática, viga, resorte, mercado con tarifa, valor presente y pagos
│           ├── compuerta.js    Reto: subir el agua (flechas de presión) y poner la viga de refuerzo
│           ├── resorte.js      Reto: comprimir el resorte arrastrando; una barra acumula el trabajo
│           ├── tarifa.js       Reto: el deslizador de la tarifa, con las caras del alcalde y la empresa
│           ├── tiempo.js       La máquina del tiempo: traer los pagos de cada oferta al presente
│           └── capitulo.js     Misiones 1-4, la decisión de la venta, la interventoría y el balance final
├── scripts/servidor.mjs        Servidor local sin caché para desarrollo (npm start)
└── tests/                      Pruebas con node:test
```

## Reglas de puntaje (para el documento)

| Elemento | Regla |
|---|---|
| Fondo de contingencia (vida) | Empieza en $100 M. Si llega a $0, la alcaldía cancela el proyecto (derrota). |
| Respuesta incorrecta | −$3 M (revisión técnica). Máximo 3 intentos; después se muestra la solución. |
| Pista | −$1,5 M. |
| Formato o sintaxis inválidos | No se cobran. |
| Reputación (puntaje) | +100 si aciertas al primer intento, +50 con reintentos, más los bonos de cada capítulo. La racha multiplica los aciertos limpios: ×1,5 desde 3 seguidos y ×2 desde 6. |
| Estrellas por capítulo | Una por objetivo cumplido: terminar la fase, tomar la decisión óptima y perder como máximo $8 M. |
| Victoria | Completar las 6 fases con fondo > 0. La partida entra al ranking local, que se ordena por reputación y luego por fondo. |
| Imprevistos y encargos (opcionales) | Imprevisto acertado a tiempo: +$2 M y +100 de reputación. Encargo acertado: +$1 M y +80. Fallar (3 intentos, o el reloj de 1:30 en los imprevistos) no cuesta nada. |
| Practicar | Una fase terminada se puede volver a jugar como práctica: no cobra del fondo, no suma reputación ni cambia las estrellas (la obra ya está hecha). |

Las constantes están en `js/ui/pregunta.js` (costos de error y de pista), `js/core/estado.js` (fondo inicial), `js/core/recompensas.js` (racha, objetivos, rangos e insignias) y `js/core/extras.js` (reloj, intentos y bonos de los extras, tamaño del ranking).

### Capítulo 1: Topografía del terreno (Tema 1)

El capítulo 1 se juega con las manos: cada misión es un reto interactivo y cierra con una sola respuesta escrita ("firma del ingeniero").

1. **Vuelo de reconocimiento (pilotear el dron):** el jugador elige cuántas pasadas hace el dron (`n` franjas) y toca dentro de cada franja el punto donde mide la altura; el dron vuela hasta ahí y aparece el rectángulo. La suma de Riemann se construye a mano, franja por franja (también hay botones para medir todo en el extremo izquierdo, derecho o el punto medio). Cada franja cuesta $0,4 M y cada hectárea de error $12 M. La decisión apoyada en matemáticas: el punto medio con n = 5 cuesta $3,3 M, mientras que el mejor extremo derecho (n = 15) cuesta $12,1 M y el mejor izquierdo (n = 16) $12,6 M. Firma: Δx = 4/n.
2. **El abogado del vecino (armar la sumatoria con fichas):** el abogado presentó R₄ = 3,75 ha para y = x² en [0, 2]. El jugador arma Σ con fichas (desde, hasta, término) y ve en vivo el valor y los rectángulos hasta descubrir que usó extremos derechos: Σ de i = 1 a n de 8i²/n³. Firma: el límite de la suma, 8/3 (el ejemplo del Tema 1).
3. **La escritura oficial (emparejar cartas):** cada término de f(x) = −x³/4 + x² + x + 1 se empareja con su antiderivada entre cartas con distractores; F(x) se arma en vivo. Firma: el área exacta por TFC, F(4) − F(0) = 52/3 ≈ 17,333 ha.
4. **Liquidación:** compara lo declarado con el área exacta, cobra la diferencia y muestra cuál era la decisión óptima. Sirve como evidencia para el "Análisis de resultados".

### Capítulo 2: Taller de herramientas (Temas 2, 3 y 4)

Cada integral pasa por la **máquina de integrales**: el jugador elige la herramienta en el tablero (sustitución, por partes, trigonométrica o fracciones parciales) y señala con el mouse, el dedo o el teclado la parte clave de la integral (u, dv, el cambio de variable, el factor que tapa). Si acierta, la integral se simplifica en la bandeja de salida; si no, la máquina se atasca y cobra la revisión técnica: con una herramienta equivocada explica por qué no encaja, y con una parte o carta equivocada muestra la integral complicada que produce. Cada misión cierra con una sola respuesta escrita ("firma del ingeniero").

1. **El concreto del campamento (sustitución):** dos plantas entregan concreto con caudales distintos durante un turno de 3 h. En la máquina, El Río (u = t² + 1) da 15 ln 10 ≈ 34,539 m³ y Los Andes (u = t² + 16, o también u = √(t² + 16)) queda lista para la firma: V_B = 61/3 ≈ 20,333 m³. Luego el jugador **decide qué planta contratar** para 100 m³. Esta es la decisión apoyada en matemáticas: Los Andes es más barata por turno ($5,5 M frente a $8,0 M), pero El Río sale más barata por metro cúbico ($0,232 M frente a $0,270 M). Escoger Los Andes cuesta $3,9 M de sobrecosto; escoger El Río da +150 de reputación.
2. **La grúa torre (por partes):** ∫x·e^(2x) dx con u = x (ILATE) y la integral cíclica ∫e^(−x)·sen x dx en dos pasadas con el mismo tipo de u, hasta que la integral original vuelve a aparecer. Firma: despejar I = −e^(−x)(sen x + cos x)/2.
3. **Vibradora y compuerta (trigonométricas):** ∫sen³x·cos²x dx con u = cos x y la carta x = 3 sen θ para ∫₀³ √(9 − x²) dx. Firma: el área del cuarto de círculo, 9π/4.
4. **La dosis de aditivo (fracciones parciales):** método de cubrimiento: al tapar cada factor del denominador aparece su coeficiente (A = 2, B = 3). Firma: 2 ln|x + 1| + 3 ln|x + 2|.
5. **Interventoría:** cobra el sobrecosto del contrato, compara las plantas por metro cúbico y sella la fase completada (el campamento ya quedó construido en el panel de obra en vivo).

### Capítulo 3: Planos calibrados (Tema 5)

El capítulo 3 se juega con herramientas de obra: la excavadora, la compuerta del tanque de prueba y los **engranajes de límites**. Cada límite de una integral es un par de engranajes: el fijo lleva el límite original y el del jugador, la variable nueva. Se gira arrastrando, con un toque, con los botones ◀ ▶ o, desde el teclado, con Tab hasta un botón y las flechas (o Enter) hasta el valor que encaja, y la integral se rearma en vivo con los límites elegidos. Un engranaje sin girar (en «?») es un aviso que no se cobra; un valor que no encaja cobra la revisión técnica, y ese engranaje rechina con la explicación de cómo se calcula el límite, sin darlo. Cuando todos encajan, giran juntos y la bandeja muestra la integral nueva. Cada misión cierra con una sola respuesta escrita ("firma del ingeniero").

1. **Nivel de la fundación (integral definida y TFC):** el perfil del lecho es p(x) = 1 + x/2 + (x³ − 9x² + 18x)/8 en [0, 6] m. Firma: el área con el TFC, 15 m². Luego el jugador **decide a qué altura deja la plataforma** con el deslizador: lo que se corta sirve para rellenar y cada m² sin compensar cuesta $1,6 M de acarreo. Al confirmar, la **excavadora** recorre el lecho y deja la plataforma a esa altura; el contador lleva lo cortado, lo rellenado y el balance ∫₀ˢ (p − h) dx hasta donde va la máquina. El contador solo corre después de fijar el nivel, así que la decisión sigue necesitando la integral. Esta es la decisión apoyada en matemáticas: ∫₀⁶ (p(x) − h) dx = 0, es decir 15 − 6h = 0 → h = 2,5 m (+150 de reputación; la excavadora mueve 1,28 m² y el balance termina en 0). Con h = 3 m faltan 3 m² de tierra y se pierden $4,8 M.
2. **Calibración del limnímetro (cambio de límites y TFC):** V(t) = ∫₀ᵗ 6s·e^(−s²) ds. Primero, engranajes con u = s²: s = 0 → u = 0 y s = t → u = t², y la bandeja da V(t) = 3(1 − e^(−t²)). Después, **la compuerta**: el limnímetro aún no está calibrado y la única referencia es el reloj. El jugador programa la hora de cierre T (de 0,05 a 3 h, de 0,05 en 0,05) para que el tanque de prueba reciba 2,684 mil m³. Al comprobar, la compuerta se abre, el caudalímetro marca V′(t), el área bajo esa curva crece a la par con el agua del tanque y a la hora T la compuerta se cierra. Solo T = 1,5 h sirve: 3(1 − e^(−9/4)) ≈ 2,684. Firma: V′(t) = 6t·e^(−t²) (TFC, primera parte).
3. **Los pernos de anclaje (por partes con límites):** ∫₁^e x·ln x dx pasa por la máquina del taller del capítulo 2 (por partes con u = ln x), que deja los límites en blanco. Los engranajes enseñan que en por partes no hay variable nueva: los límites siguen siendo 1 y e (la trampa es tratar u = ln x como una sustitución y poner 0 y 1). Firma: e²/2 − (e² − 1)/4 = (e² + 1)/4 ≈ 2,097.
4. **El drenaje de la cimentación (fracciones parciales y síntesis):** ∫₂³ dx/(x² − 1) se separa en ½∫ dw/w − ½∫ dz/z, con w = x − 1 (de 1 a 2) y z = x + 1 (de 3 a 4): cuatro engranajes, y la bandeja da ½ ln(3/2) ≈ 0,2027. Luego ∫₁⁴ e^(√x) dx con u = √x (de 1 a 2) queda ∫₁² 2u·eᵘ du. Firma: por partes, 2e² ≈ 14,778.
5. **Interventoría:** cobra el acarreo del nivel elegido, muestra el corte y el relleno sobre el perfil y explica el nivel de equilibrio.

Son los ejemplos de las diapositivas del Tema 5, adaptados a la obra.

### Capítulo 4: Embalse y cableado (Tema 6)

El capítulo 4 se juega arrastrando sobre las gráficas: el agua del embalse y del canal se sube o se baja, el camino se mide con una cinta de puntos y el cable se tiende arrastrando su flecha. Cada reto también se maneja con su control deslizante (y el teclado). Lo que se deja sin mover es un aviso que no se cobra; un intento errado cobra la revisión técnica, y cuando el reto queda resuelto aparece la bandeja con la integral planteada. Cada misión cierra con una sola respuesta escrita ("firma del ingeniero").

1. **El vaso del embalse (área entre una curva y una recta):** el fondo del valle es p(x) = x²/4 y las primeras casas del pueblo están en la ladera derecha, desde x = 6. El jugador arrastra el nivel del agua (de 0,25 en 0,25 m): el agua llena la región entre el nivel y el fondo, sus orillas x = ±2√h marcan los límites, la integral A(h) se rearma en vivo y una barra muestra cómo crece la reserva. Si el agua pasa la primera casa, el pueblo se inunda a la vista. Se califica el nivel más alto sin inundar: h = p(6) = 9 m. Firma: la sección, ∫₋₆⁶ (9 − x²/4) dx = 72 m².
2. **El canal de conducción (área entre dos curvas):** el revestimiento queda entre i(x) = x²/4 y e(x) = 5x²/16 − 1. El mismo reto del nivel: llenar el canal hasta el borde sin que el agua se salga del revestimiento, que termina donde se cruzan las caras (x = ±4), así que h = 4 m. Firma: el concreto, ∫₋₄⁴ (i − e) dx = ∫₋₄⁴ (1 − x²/16) dx = 16/3 m².
3. **El camino de las torres (longitud de arco como límite de poligonales):** f(x) = (2/3)x^(3/2) en [0, 3] (cientos de metros). **La cinta métrica:** el jugador toca el perfil para poner o quitar puntos (de 0,05 en 0,05, hasta 8; también con un campo para escribir x, que acepta coma o punto y redondea a la rejilla). La cinta se tiende en tramos rectos y su largo se ve en vivo. Cada entrega cobra el tiempo de cuadrilla: $0,2 M por punto. La interventoría acepta la medida si queda a menos del 0,5 % del largo real: con un punto nunca alcanza (lo mejor es 0,54 %) y con dos bien repartidos sí (en x = 1 y 2, 0,42 %). Al aceptarla se revela la integral exacta como límite de las poligonales. Firma: L = 14/3, con tolerancia estricta (1e-4) para que la medida de la cinta no pase como valor exacto.
4. **El cable entre torres (cable colgante):** f(x) = 10(e^(x/20) + e^(−x/20)) en [−20, 20]. **Tender el cable:** el jugador arrastra el centro del cable hacia abajo (de 0,1 en 0,1 m) y el cable toma la forma colgante con esa flecha. Se califica la flecha de f: f(20) − f(0) = 10(e + 1/e) − 20 ≈ 10,86 m (sirven 10,8 y 10,9). Firma: un vano, 20(e − 1/e) ≈ 47,008 m (el truco: 1 + f′² = ¼(e^(x/20) + e^(−x/20))²).
5. **Decisión apoyada en matemáticas:** ¿cuántos metros enteros de cable se piden para los 3 vanos? Se necesitan 60(e − 1/e) ≈ 141,02 m, así que lo óptimo son **142 m** (+150 de reputación). Si falta cable hay un pedido urgente de $3 M más $0,5 M por metro faltante (pedir los 120 m de la distancia entre torres cuesta $13,5 M); si sobra, cada metro de más cuesta $0,2 M.
6. **Interventoría:** liquida el pedido, muestra el tiempo de cuadrilla de la cinta, compara el cable con la distancia en línea recta y sella la fase completada.

Las diapositivas del Tema 6 presentan las tres herramientas (área bajo la curva, área entre curvas y longitud de arco, con el ejemplo del cable suspendido); los ejercicios se diseñaron para la historia de la represa.

### Capítulo 5: Tanques y turbinas (Tema 7)

El capítulo 5 se juega en **el torno**: cada pieza se fabrica dibujando su perfil con puntos de control. Los puntos se arrastran en vertical (arriba o en el reflejo de abajo) o se eligen con ◀ ▶ y se ajustan con ▲ ▼ (también con las flechas del teclado). La pieza se ve en el corte y, en 3D (Three.js, cargado aparte), como una pila de discos o arandelas que se rearma en vivo; si el 3D no está disponible, el editor sigue funcionando. Un perfil sin tocar es un aviso que no se cobra; un punto que no sigue la fórmula cobra la revisión técnica y se marca en rojo. Cuando la pieza queda bien, la bandeja muestra su integral planteada. Cada misión cierra con una sola respuesta escrita ("firma del ingeniero").

1. **El tanque de carga (método de discos):** fabricar el cuenco con y = √x en x = 0, 1, 2, 3, 4 (los radios van de 0,05 en 0,05: 0; 1; 1,40; 1,75; 2). Firma: V = π∫₀⁴ (√x)² dx = 8π m³.
2. **La tobera de la tubería (método de arandelas):** dos perfiles, el radio exterior y = x y el interior (el hueco) y = x², en x = 0; 0,25; 0,5; 0,75; 1 (exterior 0,25; 0,5; 0,75 e interior 0,05; 0,25; 0,55). En 3D la pieza se arma con arandelas. Firma: V = π∫₀¹ (x² − x⁴) dx = 2π/15 m³ (no (x − x²)²).
3. **La válvula esférica (superficie de revolución):** el semicírculo y = √(1 − x²) en x = −1 a 1 (0,85; 1; 0,85). Firma: con y′ = −x/√(1 − x²) las raíces se cancelan y S = 4π m².
4. **Decisión apoyada en matemáticas, en el torno libre:** el tanque hidroneumático debe guardar 36π m³. El jugador parte del cilindro compacto (radio 3 m, largo 4 m: 42π m² de lámina) y cambia el largo (de 2 a 12 m) y los 9 puntos del perfil (de 0,1 en 0,1 m); el volumen y la lámina se ven en vivo. Solo se puede fabricar si el volumen queda a ±2 % de 36π. La lámina se compara llevando el diseño a 36π m³ exactos (la lámina crece con V^(2/3)), para que el ±2 % no favorezca a un tanque más chico; por la desigualdad isoperimétrica, ninguno queda por debajo de la esfera. Jugando se descubre que la forma redonda gasta menos lámina: si esa lámina queda a menos del 3 % de la de la esfera (36π m²), es la **decisión óptima** (+150 de reputación, sin costo); si no, cada m² por encima de 36π cuesta $0,2 M (el cilindro de partida, $3,8 M). En la rejilla, un perfil casi esférico de largo 7 m gasta 36,3π m² (36,7π llevado a 36π m³); los cilindros quedan 14 % o más por encima.
5. **Interventoría:** compara la lámina de tu diseño con la esfera y los dos cilindros de referencia, liquida el exceso y sella la fase completada.

Son los tres ejemplos resueltos de las diapositivas del Tema 7, adaptados a la obra.

### Capítulo 6: Muro, compuertas y negocio (Tema 8)

El capítulo 6 se juega arrastrando sobre las gráficas: el agua contra la compuerta, el resorte del vertedero, la tarifa del pueblo y los pagos de cada oferta en la máquina del tiempo. Cada reto también tiene su control deslizante (y el teclado). Lo que se deja sin mover es un aviso que no se cobra; un intento errado cobra la revisión técnica y el mensaje explica qué pasó; cuando el reto queda resuelto aparece la bandeja con la integral planteada. Cada misión cierra con una sola respuesta escrita ("firma del ingeniero").

1. **Las compuertas (fuerza hidrostática):** compuerta de 5 m × 3 m vista de lado. El jugador sube el agua (de 0,25 en 0,25 m) y aparecen flechas de presión que crecen con la profundidad; luego pone la viga de refuerzo (de 0,05 en 0,05 m) para que las dos partes de la compuerta reciban la misma fuerza: 49000∫₀ᵈ y dy = 49000∫ᵈ³ y dy → d = 3/√2 ≈ 2,12 m (sirven 2,10 y 2,15). Comprobar antes de que el agua llegue al borde es un aviso gratis; una viga errada dice cómo se reparte la fuerza (con la viga en la mitad, la parte de abajo carga el 75 %). Firma: F = ∫₀³ (1000)(9,8)·y·5 dy = 220 500 N.
2. **La compuerta del vertedero (trabajo, ley de Hooke):** k = 20 000 N/m. El jugador comprime el resorte arrastrando sobre F(x) = 20000x (de 0,01 en 0,01 m, desde 0,2 m); el área bajo F se sombrea y una barra acumula el trabajo, sin cifras (cada cuadro de la gráfica vale 100 J). Una creciente pequeña trae 500 J: 10000(x² − 0,04) = 500 → x = 0,3 m. Firma: el trabajo de 0,2 a 0,4 m, ∫ 20000x dx = 1200 J.
3. **La tarifa del pueblo (excedentes):** D(q) = 50 − 0,05q² y S(q) = 14 + 0,04q². Con el deslizador de la tarifa (de 15 a 49, de 0,5 en 0,5) se vende lo menor entre lo que pide el pueblo y lo que ofrece la central; las áreas EC y EP cambian en vivo, una zona gris muestra lo que se pierde para todos y el alcalde y la empresa reaccionan con su cara. La tarifa justa es el equilibrio: D = S en Q₀ = 20, P₀ = 30 (cerca de ahí la ganancia total casi no cambia, así que hay que calcularlo). Firma: EC = 800/3 (la central gana EP = 640/3).
4. **El valor de la energía (valor presente, r = 10 %, 10 años):** firma del contrato creciente 4 + 1,2t: VP = 160 − 280e⁻¹ ≈ 56,99 (por partes), con tolerancia estricta para que la aproximación de la máquina del tiempo (57,03) no pase.
5. **Decisión apoyada en matemáticas, con la máquina del tiempo:** a quién venderle la energía. En la máquina, cada oferta tiene sus pagos anuales sobre una línea de tiempo; al arrastrar uno hacia «Hoy» se encoge por e^(−0,1t) y se suma a lo que la oferta vale hoy (también con «Traer el siguiente» y «Traer todos»). Así se ve que los dos contratos suman 100 M pero no valen lo mismo hoy. Las ofertas: pago único de $60 M, **contrato fijo (VP 63,21, óptimo, +150 de reputación)** y contrato creciente (VP 56,99). Se pierde la diferencia de valor presente frente a la mejor.
6. **Interventoría e inauguración:** liquida la venta, completa la obra al 100 % (el campamento se desmonta, el canal lleva agua y el pueblo se ilumina) y muestra el balance de toda la obra: fondo final, reputación total y estrellas.

Son los ejemplos resueltos de las diapositivas del Tema 8, adaptados a la obra. En el de excedentes se ajustó la oferta para que el equilibrio sea exacto (la diapositiva redondea Q₀ ≈ 16,3).

## Cómo agregar un capítulo

1. Crea `js/capitulos/capN-nombre/` con:
   - `logica.js`: datos y cálculos puros (fáciles de probar en `tests/`).
   - `capitulo.js`: `export default { misiones: ['Título misión 1', …], montar(contenedor, ctx) { … } }`. La lista `misiones` arma el panel de obra en vivo.
2. En `js/capitulos/index.js`, agrega `cargar: () => import('./capN-nombre/capitulo.js')` al capítulo.
3. En `montar`, usa `encadenarPreguntas(cola, [cfg1, cfg2, …], { ...ctx, capitulo: 'capN' }, alResponder, alFinal)` de `js/ui/mision.js` para mostrar las preguntas de una misión una tras otra (o `crearPregunta` para una sola). Un reto interactivo es una pregunta con `tipo: 'reto'`: su `montar(zona, { alEditar })` devuelve un widget `{ valor, mostrar, bloquear?, alCalificar? }` y su `verificar(valor)` puede responder `noCobrar` con un `mensaje`; la pregunta se encarga de intentos, cobros, pistas, racha, guardado y restauración (ver `js/capitulos/cap1-topografia/retos.js`). Para que el jugador señale partes de una fórmula, márcalas con `\htmlData{pieza=id}{…}` (en una cadena JS, con doble barra) y dibújala con `tex(codigo, { piezas: true })` (KaTeX solo confía en `\htmlData` con esa opción); `js/capitulos/cap2-taller/maquina.js` es el ejemplo. Para retos que se arrastran sobre una gráfica, `grafica.xDeEvento` y `grafica.yDeEvento` dan el punto bajo el puntero, y `js/ui/arrastre.js` trae el arrastre con el puntero y la bandeja del reto resuelto (`js/core/rejilla.js` ajusta los valores a su paso). Al final llama a `cerrarFase(estado, 'capN', { fondoAlInicio, repAlInicio, aciertos, preguntas, decisionOptima })` de `js/ui/mision.js` (calcula las estrellas por objetivos, guarda el resumen y lo celebra) y ofrece un botón que ejecute `ctx.alSalir()`.
4. Cuando termine cada misión, llama a `ctx.completarMision(indice)` (0 para la primera): el panel construye la parte de la obra que le toca y avisa al jugador. Si la fase debe mostrar más piezas, agrégalas en `PIEZAS` de `js/core/obra.js` (en el orden en que aparecen) y dibújalas en `js/ui/obra3d.js`.
5. En el cierre, usa `faseCompletada(N)`, `estrellasNodo(estrellas, { animar: true })` y `objetivosNodo(cumplidos)`. `encabezadoMision` y `reglasGenerales` también están en `js/ui/mision.js` (ver el capítulo 2).

`ctx` trae `estado`, `math` (math.js), `compilar` (para `verificarEquivalencia` y `verificarAntiderivada`), `montarObra`, `completarMision` y `alSalir`.

Tipos de pregunta:
- `numero`: `verificarNumero(valor, esperado)`, con 0,5 % de tolerancia y fracciones permitidas, o `verificarValor(ctx.compilar, valor, esperado)`, que además acepta expresiones como `15*ln(10)` o `9*pi/4`.
- `expresion`: `verificarEquivalencia(ctx.compilar, valor, referencia, puntos)` o `verificarAntiderivada(ctx.compilar, valor, f)`.
- `opcion`: `opciones: [{ texto: 'LaTeX', correcta: true }, …]`.

## Publicar en GitHub Pages

1. Crea un repositorio en GitHub y sube el **contenido** de la carpeta `juego/`.
2. *Settings → Pages → Build and deployment → Deploy from a branch → main / (root)*.
3. En uno o dos minutos queda en `https://<usuario>.github.io/<repositorio>/`. Ese es el enlace que va en los Anexos del documento.

## Roles del equipo (4 integrantes)

| Rol | Integrantes | Responsabilidad |
|---|---|---|
| Desarrollo | 2 | Todo el juego: capítulos, 3D, pruebas y publicación en GitHub Pages |
| QA y documento | 2 | Probar cada capítulo con la guía de respuestas (`RESPUESTAS_QA.txt`, fuera del repositorio) y redactar el documento en normas APA 7 |

Todos participan en el video (3 a 5 minutos, con la cámara encendida).
