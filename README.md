# juego-offline-para-iphone

## Colonia Ares
Juego 3D de supervivencia en Marte para jugar sin conexión (PWA). `npm i && npm run build` genera `docs/` (la web para publicar) y `preview.html` (un solo archivo). Ninguno de los dos se guarda en el repositorio.

- `src/sim.js`: reglas del juego, sin gráficos. `src/data.js`: edificios, tecnologías, objetivos y equilibrio.
- `src/hero.js`: aventura en persona (movimiento, combate, mazmorras, mejoras). `src/terrain.js`: terreno y lugares.
- `src/pals.js`: Nadia, Bruno e Irina a pie contigo (siguen, luchan, usan su habilidad, caen y se levantan). `src/guardian.js`: el guardián de El Faro y sus tres fases.
- `src/story.js`: actos y capítulos del modo Historia, y paso de las partidas antiguas a los nuevos. `src/script.js`: el guion (conversaciones, charlas, grabaciones, radio y epílogo). `src/talk.js`: cómo se cuenta en pantalla y el Diario. `src/storyview.js`: escenas de cine, cámara de las conversaciones, personajes y objetos de cada lugar.
- `src/tex/`: texturas (`*_n.jpg` relieve, tono y altura; `*_c.jpg` color) y retratos (`r_*.webp`). `src/bake.js` las carga y las pasa a la tarjeta gráfica. `src/materials.js`: materiales que las usan. `src/post.js`: resplandor, sombras de contacto, rayos de sol, desenfoque, bruma y color.
- `src/fxview.js`: humo, fuego, explosiones, polvo y rayos. `src/rock.js`: rocas y cristales. `src/scatter.js`: piedras y hierba alrededor de la cámara. `src/flora.js`: árboles y plantas. Los niveles de calidad están en `LEVELS`, en `src/view.js`.
- `src/maps.js`: mapas.
- `tools/`: lo que se usa solo al cambiar el aspecto. `retratos.mjs` hace los retratos y el icono; `texturas.py` y `disenos.js` hacen las texturas.
- `src/style.css`: la interfaz. Tinta casi negra, blanco frío y un color plano por sección (`--s`), sin tarjetas de cristal ni esquinas redondas.
- `src/rift.js`: la Grieta (plantas, poderes, fusiones, jefes, caminos, reto del día y arsenal). `src/riftview.js`: sus máquinas y efectos. `src/riftui.js`: sus pantallas y el progreso que se conserva entre descensos (`ares.grieta`).
- `src/terra.js`: Marte verde, lo que se juega después del final (cuatro barras, capítulos, lluvia y árboles). `src/greenview.js`: lagos, plantas, lluvia y pájaros. Las cuencas de los lagos están en `src/terrain.js`.
- `src/asks.js`: encargos de los supervivientes. Los niveles de los edificios están en `src/sim.js` (`mul`, `improve`).
- `src/saves.js`: tres ranuras, código para copiar una partida y revisión de partidas dañadas. `src/awards.js`: logros. `src/music.js`: música que se compone sola.
- `src/advview.js`, `src/view.js` y `src/models.js`: mundo 3D (three.js). `src/main.js`: interfaz. `src/sw.js`: copia sin conexión.

## Texturas de terceros
Las fotos de roca, arenisca, hormigón, hierba, hielo, tela y chapa son de [Poly Haven](https://polyhaven.com) y [ambientCG](https://ambientcg.com), con licencia CC0 (dominio público). Las letras son Sofia Sans, con licencia SIL Open Font.

## Pruebas
- `npm test`: un caso por cada fallo corregido, la historia (`test/historia.test.js`, `test/equipo.test.js`), la Grieta (`test/grieta.test.js`, `test/caminos.test.js`), Marte verde (`test/verde.test.js`; con `VERDE=1` mide cuánto se tarda) y partidas al azar (`AZAR=60` las alarga a 60 segundos por modo).
- `npm run build && npm run test:web`: abre el juego en Chrome con pantalla de iPhone, también sin conexión. `CHROME=/ruta` elige otro navegador, y `node test/navegador.mjs base`, `graficos`, `grieta` o `verde` lanza solo una parte.
- `node test/jugador.js dura 10`: un jugador automático completa la historia, para medir la dificultad.
- `node test/aventura.js normal 5`: otro juega a pie el principio y los cinco lugares, con sus retos y conversaciones.
- `node test/descenso.js 30 pistol .5 normal`: otro baja por la Grieta durante 30 segundos y dice hasta qué planta llega.

## Publicación
Cada cambio en `main` se prueba, se compila y se sube solo a la rama `gh-pages` (`.github/workflows/publicar.yml`). El juego se abre en https://dieguix10.github.io/juego-offline-para-iphone/
