"""Comprueba el contraste WCAG 2.x de las parejas de color de design/tokens.json.

Uso: python design/tools/check_contrast.py
Sale con código 1 si alguna pareja no alcanza su mínimo.
"""
import json
import pathlib
import sys

TOKENS = pathlib.Path(__file__).resolve().parent.parent / "tokens.json"
SURFACES = ["bg", "surface", "surfaceHigh"]


def luminance(hex_color):
    channels = [int(hex_color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    r, g, b = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(a, b):
    high, low = sorted((luminance(a), luminance(b)), reverse=True)
    return (high + 0.05) / (low + 0.05)


def main():
    tokens = json.loads(TOKENS.read_text(encoding="utf-8"))
    color, chart = tokens["color"], tokens["chart"]
    pairs = []
    # Texto normal: 4,5:1
    for fg in ["text", "textMuted", "accent", "danger", "warning", "success"]:
        pairs += [(fg, bg, color[fg], color[bg], 4.5) for bg in SURFACES]
    pairs.append(("onAccent", "accent", color["onAccent"], color["accent"], 4.5))
    pairs.append(("onDanger", "danger", color["onDanger"], color["danger"], 4.5))
    # Elementos gráficos y bordes de controles: 3:1
    pairs += [("borderStrong", bg, color["borderStrong"], color[bg], 3.0) for bg in ["bg", "surface"]]
    for name in ["primary", "secondary", "tertiary"]:
        pairs.append((f"chart.{name}", "surface", chart[name], color["surface"], 3.0))

    failed = 0
    for fg, bg, a, b, minimum in pairs:
        value = ratio(a, b)
        ok = value >= minimum
        failed += not ok
        print(f"{'OK  ' if ok else 'FALLA'} {value:5.2f}:1 (mín. {minimum}) {fg} sobre {bg}")
    print(f"{len(pairs)} parejas, {failed} fallan")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
