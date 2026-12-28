# juego-offline-para-iphone

## Colonia Ares
Juego 3D de supervivencia en Marte para jugar sin conexión (PWA). `npm i && npm run build` genera `docs/` (la web para publicar) y `preview.html` (un solo archivo). Ninguno de los dos se guarda en el repositorio.

- `src/sim.js`: reglas del juego, sin gráficos. `src/data.js`: edificios, tecnologías, objetivos y equilibrio.
- `src/hero.js`: aventura en persona (movimiento, combate, mazmorras, mejoras). `src/story.js`: capítulos y diálogos. `src/terrain.js`: terreno y lugares.
- `src/materials.js`: texturas y materiales generados por código. `src/post.js`: resplandor, color y viñeta. `src/portraits.js` y `src/maps.js`: fotos de edificios, retratos y mapas.
- `src/advview.js`, `src/view.js` y `src/models.js`: mundo 3D (three.js). `src/main.js`: interfaz. `src/sw.js`: copia sin conexión.

## Publicación
Cada cambio en `main` se compila y se sube solo a la rama `gh-pages` (`.github/workflows/publicar.yml`). El juego se abre en https://dieguix10.github.io/juego-offline-para-iphone/
