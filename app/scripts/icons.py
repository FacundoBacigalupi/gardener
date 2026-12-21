"""Dibuja el icono de la app (necesita Pillow).

Uso: python scripts/icons.py assets
"""
import sys
from PIL import Image, ImageDraw

assets = sys.argv[1]
N = 4096  # se dibuja grande y se reduce para suavizar bordes

TOP, BOTTOM = (76, 175, 110), (27, 94, 59)


def background():
    g = Image.new('RGB', (1, N))
    for y in range(N):
        t = y / (N - 1)
        g.putpixel((0, y), tuple(round(a + (b - a) * t) for a, b in zip(TOP, BOTTOM)))
    return g.resize((N, N)).convert('RGBA')


def bezier(p0, p1, p2, p3, n=80):
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        yield tuple(u**3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t**3 * d for a, b, c, d in zip(p0, p1, p2, p3))


def leaf(d, base, tip, width, fill, vein):
    (bx, by), (tx, ty) = base, tip
    dx, dy = tx - bx, ty - by
    length = (dx * dx + dy * dy) ** 0.5
    nx, ny = -dy / length * width, dx / length * width

    def at(t, s):
        return (bx + dx * t + nx * s, by + dy * t + ny * s)

    d.polygon(list(bezier(base, at(0.2, 1), at(0.7, 0.85), tip)) + list(bezier(tip, at(0.7, -0.85), at(0.2, -1), base)), fill=fill)
    d.line([at(0.04, 0), at(0.8, 0)], fill=vein, width=round(N * 0.009))


def plant(leaf_light, leaf_dark, stem, pot, rim, vein):
    """Maceta con tres hojas, en un lienzo transparente; cabe en la zona segura del icono adaptativo."""
    im = Image.new('RGBA', (N, N), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    s = lambda x, y: (x * N / 1024, y * N / 1024)
    d.line([s(512, 640), s(512, 420)], fill=stem, width=round(N * 0.024))
    leaf(d, s(512, 470), s(512, 215), N * 0.075, leaf_light, vein)
    leaf(d, s(508, 580), s(292, 392), N * 0.072, leaf_dark, vein)
    leaf(d, s(516, 540), s(736, 350), N * 0.072, leaf_dark, vein)
    d.rounded_rectangle([*s(352, 615), *s(672, 677)], radius=N * 0.016, fill=rim)
    d.polygon([s(374, 690), s(650, 690), s(614, 805), s(410, 805)], fill=pot)
    d.ellipse([*s(410, 781), *s(614, 815)], fill=pot)
    return im


color = plant((214, 245, 160, 255), (168, 224, 110, 255), (214, 245, 160, 255), (224, 122, 82, 255), (242, 148, 106, 255), (76, 150, 80, 255))
clear = (0, 0, 0, 0)
white = (255, 255, 255, 255)
mono = plant(white, white, white, white, white, clear)


def save(img, name, size):
    img.resize((size, size), Image.LANCZOS).save(f'{assets}/{name}')


def zoom(img, factor):
    big = img.resize((round(N * factor),) * 2, Image.LANCZOS)
    off = (big.width - N) // 2
    return big.crop((off, off, off + N, off + N))


icon = background()
icon.alpha_composite(zoom(color, 1.3))
save(icon.convert('RGB'), 'icon.png', 1024)
save(icon, 'favicon.png', 48)
save(background().convert('RGB'), 'android-icon-background.png', 1024)
save(color, 'android-icon-foreground.png', 1024)
save(mono, 'android-icon-monochrome.png', 1024)
save(zoom(color, 1.3), 'splash-icon.png', 1024)
