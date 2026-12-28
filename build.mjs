// Genera docs/ (PWA para GitHub Pages) y preview.html (un único archivo). Uso: npm i && npm run build
import { build } from 'esbuild'; import { readFileSync as r, writeFileSync as w, mkdirSync, copyFileSync } from 'fs'; import { createHash } from 'crypto';
const js = (await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', write: false, target: 'safari15' })).outputFiles[0].text.replaceAll('</script', '<\\/script');
const face = (n, f, x) => `@font-face{font-family:"${n}";font-weight:${x};font-display:block;src:url(data:font/woff2;base64,${r(`node_modules/@fontsource/${f}/files/${f}-latin-${x}-normal.woff2`).toString('base64')})}`;
const font = face('Michroma', 'michroma', 400) + [400, 500, 600].map(x => face('Barlow', 'barlow', x)).join('') + [500, 600].map(x => face('Barlow Semi Condensed', 'barlow-semi-condensed', x)).join('');
const page = pwa => r('src/index.template.html', 'utf8').replace('<!--PWA-->', () => pwa).replace('/*CSS*/', () => font + r('src/style.css', 'utf8')).replace('/*JS*/', () => js);
w('preview.html', page('')); mkdirSync('docs', { recursive: true });
const html = page('<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png"><meta name="theme-color" content="#150b0d"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Colonia Ares">');
w('docs/index.html', html); w('docs/.nojekyll', ''); for (const s of [180, 192, 512]) copyFileSync(`src/icons/icon-${s}.png`, `docs/icon-${s}.png`);
w('docs/manifest.webmanifest', JSON.stringify({ name: 'Colonia Ares', short_name: 'Colonia Ares', lang: 'es', start_url: './', scope: './', display: 'standalone', background_color: '#150b0d', theme_color: '#150b0d', icons: [192, 512].map(s => ({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: 'any maskable' })) }));
w('docs/sw.js', r('src/sw.js', 'utf8').replace('VERSION', createHash('sha1').update(html).digest('hex').slice(0, 10)));
console.log('ok', Math.round(html.length / 1024) + ' KB');
