# Prepara las texturas del juego (src/tex/*.jpg) a partir de fotos con licencia CC0. Solo hace falta para cambiarlas.
# Uso: python3 tools/texturas.py <paquete aframe-enviropacks/asset> <mapas .webp de fitout-assets> <harina de Poly Haven> <diseños .raw>
# Cada material son hasta dos imágenes:
#   k_c.jpg  color: cuánto se aparta cada punto del color medio, sqrt(valor/4)
#   k_n.jpg  arriba, relieve en rojo y verde y un tono en azul; debajo, a media altura, un dato más (desgaste, humedad, huecos)
import sys, os, numpy as np
from PIL import Image
A, F, H, R = sys.argv[1:5]; OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'tex')
S = 1024
def img(p, n=S, mode='RGB'):
    return np.asarray(Image.open(p).convert(mode).resize((n, n), Image.LANCZOS), np.float32) / 255
def raw(k, n=S):
    b = np.fromfile(f'{R}/{k}.raw', np.uint8); m = int((b.size / 4) ** .5); b = b.reshape(m, m, 4)[::-1]
    return np.stack([np.asarray(Image.fromarray(b[..., i]).resize((n, n), Image.LANCZOS), np.float32) / 255 for i in range(4)], -1)
def freq(n): f = np.fft.fftfreq(n) * 2 * np.pi; return np.meshgrid(f, f)
def blur(a, s): # difuminado que respeta la repetición
    x, y = freq(a.shape[0]); g = np.exp(-(x * x + y * y) * s * s / 2)
    return np.real(np.fft.ifft2(np.fft.fft2(a, axes=(0, 1)) * (g if a.ndim == 2 else g[..., None]), axes=(0, 1))).astype(np.float32)
def slopes(p, n=S): # pendientes hacia la derecha y hacia arriba, con el sentido del verde comprobado: un relieve de verdad no tiene remolinos
    a = img(p, n) * 2 - 1; z = np.maximum(a[..., 2], .25); s = np.stack([a[..., 0] / z, a[..., 1] / z], -1); s -= s.mean((0, 1))
    def curl(q): return np.abs(np.gradient(q[..., 0], axis=0) * -1 - np.gradient(q[..., 1], axis=1)).mean()
    t = s * [1, -1]; ok = curl(blur(s, 1.5)) <= curl(blur(t, 1.5)); print(os.path.basename(p), 'GL' if ok else 'DX', round(float(np.abs(s).mean()), 3)); return (s if ok else t).astype(np.float32)
def height(s): # altura a partir de las pendientes
    x, y = freq(s.shape[0]); u, v = np.fft.fft2(-s[..., 0]), np.fft.fft2(s[..., 1]); d = x * x + y * y; d[0, 0] = 1
    return norm(np.real(np.fft.ifft2((-1j * x * u - 1j * y * v) / d)))
def norm(a, k=2.6): a = (a - a.mean()) / (a.std() * k * 2) + .5; return np.clip(a, 0, 1).astype(np.float32)
def lum(a): return a @ np.array([.2126, .7152, .0722], np.float32)
def hp(a, s): return a - blur(a, s)
def ratio(p, flat=.75, n=S, wide=150): # color relativo, sin manchas grandes que delaten la repetición
    a = img(p, n) ** 2.2; a = a / a.mean((0, 1)); b = blur(a, wide); return a / np.maximum(b, .05) ** flat
def roll(a, dx, dy): return np.roll(np.roll(a, dx, 1), dy, 0)
def save_c(k, a, q=86): Image.fromarray((np.sqrt(np.clip(a, 0, 4) / 4) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{k}_c.jpg', quality=q, optimize=True, progressive=False)
def save_n(k, s, tone, extra, q=88):
    n = s.shape[0]; l = np.linalg.norm(s, axis=-1, keepdims=True); s = s / np.maximum(1, l * 1.04)
    top = np.stack([.5 + s[..., 0] * .5, .5 + s[..., 1] * .5, np.clip(tone, 0, 1)], -1); e = np.asarray(Image.fromarray((np.clip(extra, 0, 1) * 255).astype(np.uint8)).resize((n, n // 2), Image.BOX), np.float32) / 255
    o = np.concatenate([top, np.repeat(e[..., None], 3, -1)], 0); Image.fromarray((o * 255 + .5).astype(np.uint8)).save(f'{OUT}/{k}_n.jpg', quality=q, subsampling=0, optimize=True)

sc, r5, mo, ag = (f'{A}/{k}_2k_jpg/{k}' for k in ('sandstone_cracks', 'rock_05', 'mossy_rock', 'aerial_grass_rock'))
fl, fm = f'{H}/flour/2k/flour', f'{H}/macro_flour/2k/macro_flour'
grain = slopes(f'{fm}_nor_gl_2k.jpg'); powder = slopes(f'{fl}_nor_gl_2k.jpg')
# suelo: arenisca agrietada
s = slopes(f'{sc}_nor_2k.jpg'); sa = img(f'{sc}_AO_2k.jpg', mode='L'); save_n('sand', s * 1.15 + grain * .4, norm(hp(lum(ratio(f'{sc}_diff_2k.jpg', .6)), 200) * (sa / sa.mean()) ** 1.5, 2.4), height(s), 84)
# arena suelta: ondas de viento con grano
a, b = slopes(f'{A}/Snow003_2K-JPG/Snow003_2K_Normal.jpg'), slopes(f'{A}/Snow004_2K-JPG/Snow004_2K_Normal.jpg')
dh = norm(height(a) + (img(f'{A}/Snow003_2K-JPG/Snow003_2K_Displacement.jpg', mode='L') - .5) * .4)
save_n('dune', a * 1.3 + b * .5 + grain * .9 + powder * .3, norm(norm(hp(lum(img(f'{fm}_diff_2k.jpg')), 40), 3) * .4 + dh * .6, 2.4), dh, 82)
# roca: grietas de una, color y grano de la otra
s1, s2 = slopes(f'{mo}_nor_2k.jpg'), slopes(f'{r5}_nor_2k.jpg'); ao = img(f'{mo}_ao_2k.jpg', mode='L') * img(f'{r5}_ao_2k.jpg', mode='L'); hh = height(s1)
save_c('rock', ratio(f'{r5}_diff_2k.jpg', .6) * (.45 + .62 * (ao / ao.mean()) ** 1.6)[..., None]); save_n('rock', s1 * 1.1 + s2 * .75, hh, ao, 85)
# hierba
save_c('turf', ratio(f'{ag}_diff_2k.jpg', .55)); save_n('turf', slopes(f'{ag}_nor_2k.jpg') * 1.3, norm(lum(ratio(f'{ag}_diff_2k.jpg', .8)), 2.2), img(f'{ag}_ao_2k.jpg', mode='L'), 80)
# chapa: el diseño, con arañazos, chorretones y desconchones de fotos
des = lambda k, n=S: (lambda q: ((q[..., :2] - .5) * 2, q[..., 2], q[..., 3]))(raw(k, n))
scr = slopes(f'{A}/Metal035_2K-JPG/Metal035_2K_Normal.jpg'); scl = norm(hp(lum(img(f'{A}/Metal035_2K-JPG/Metal035_2K_Roughness.jpg')), 12), 4); br = norm(hp(lum(img(f'{A}/Metal009_2K-JPG/Metal009_2K_Roughness.jpg')), 60), 3)
gr = norm(hp(lum(img(f'{r5}_diff_2k.jpg')), 90), 2.2); gb = norm(blur(gr, 3) - blur(gr, 60), 2.2); pits = np.clip((gb - .62) * 4, 0, 1)
d, t, e = des('panel'); save_n('panel', d + scr * 1.6, t * (.9 + .2 * gr) * (1 - pits * .16) + (scl - .5) * .16, e * (.7 + .6 * gb) + pits * .12)
d, t, e = des('tile'); cf = [img(f'{F}/floor.concrete.{i}.webp') for i in range(3)]; cl = norm(hp(lum(cf[0]), 80), 2.2)
save_n('tile', d + scr * 1.4 + s2 * .1, t * (.72 + .56 * cl) + (scl - .5) * .14, e * .7 + (1 - cl) * .35)
d, t, e = des('hex'); save_n('hex', d + scr * .8, t * (.86 + .28 * br) + (scl - .5) * .1, e, 86)
wc = [img(f'{F}/wall.concrete.{i}.webp') for i in range(3)]; ws = slopes(f'{F}/wall.concrete.1.webp'); wl = norm(hp(lum(wc[0]), 200), 2)
d, t, e = des('concrete'); save_n('concrete', ws * 2.2 + s2 * .3 + d * .3 + grain * .3, wl * .75 + t * .25 - pits * .2, e * .5 + (1 - wl) * .5)
# tela de traje: lino con costuras
li = slopes(f'{F}/fabric.linen.1.webp', 512); lt = norm(hp(lum(img(f'{F}/fabric.linen.0.webp', 512)), 30), 3); d, t, e = des('cloth', 512); le = slopes(f'{F}/fabric.leather.1.webp', 512)
save_n('cloth', li * 3.2 + d * .5 + le * .4, t * .55 + lt * .45, e, 86)
d, t, e = des('ice', 512); b5, m5 = slopes(f'{A}/Snow004_2K-JPG/Snow004_2K_Normal.jpg', 512), slopes(f'{mo}_nor_2k.jpg', 512); save_n('ice', d * .7 + b5 * .8 + m5 * .5, t * .8 + height(m5) * .25, e, 86)
for k in ('water', 'puff'): d, t, e = des(k, 512); save_n(k, d, t, e, 84)
print(sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)) // 1024, 'KB'); [print(f, os.path.getsize(f'{OUT}/{f}') // 1024) for f in sorted(os.listdir(OUT))]
