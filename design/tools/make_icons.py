"""Genera los iconos de la app a partir de la geometría de design/brand/mark.svg.

Uso: python design/tools/make_icons.py   (requiere Pillow)
"""
import pathlib

from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parents[2] / "mobile"
BG, ACCENT, DOT = "#0B0E13", "#C6F432", "#F2F5F8"
SS = 4  # sobremuestreo para suavizar bordes


def bezier(t):
    p = [(15, 51), (15, 28), (28, 15), (51, 15)]
    u = 1 - t
    w = (u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3)
    return tuple(sum(w[i] * p[i][k] for i in range(4)) for k in (0, 1))


def draw(size, scale=1.0, background=BG, rounded=False, accent=ACCENT, dot=DOT):
    big = size * SS
    image = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    pen = ImageDraw.Draw(image)
    if background:
        pen.rounded_rectangle([0, 0, big - 1, big - 1], radius=big * 14 / 64 if rounded else 0, fill=background)
    unit = big / 64 * scale
    shift = big * (1 - scale) / 2

    def circle(x, y, r, color):
        cx, cy = x * unit + shift, y * unit + shift
        pen.ellipse([cx - r * unit, cy - r * unit, cx + r * unit, cy + r * unit], fill=color)

    # Un trazo grueso con extremos redondos: círculos muy juntos a lo largo de la curva.
    for i in range(801):
        circle(*bezier(i / 800), 5, accent)
    circle(36, 36, 6, dot)
    return image.resize((size, size), Image.LANCZOS)


def save(image, path):
    target = ROOT / path
    target.parent.mkdir(parents=True, exist_ok=True)
    image.save(target)
    print(path, image.size)


save(draw(1024).convert("RGB"), "assets/icon.png")
save(draw(1024, scale=0.7, background=None), "assets/android-icon-foreground.png")
save(Image.new("RGB", (1024, 1024), BG), "assets/android-icon-background.png")
save(draw(1024, scale=0.7, background=None, accent="#FFFFFF", dot="#FFFFFF"), "assets/android-icon-monochrome.png")
save(draw(1024, background=None), "assets/splash-icon.png")
save(draw(48, rounded=True), "assets/favicon.png")
save(draw(192, rounded=True), "public/icons/icon-192.png")
save(draw(512, rounded=True), "public/icons/icon-512.png")
save(draw(512, scale=0.75).convert("RGB"), "public/icons/maskable-512.png")
save(draw(180).convert("RGB"), "public/icons/apple-touch-icon.png")
