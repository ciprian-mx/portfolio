"""Turns a photo into a banknote-style line engraving: wavy lines that swell where the picture is dark.

    python tools/engrave.py

Writes transparent WebP masks (black ink on nothing), so the site can print them in any colour with
`mask-image`. Needs Pillow, NumPy and SciPy.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter

IMG = Path(__file__).resolve().parent.parent / "public" / "img"

# silhouettes traced by hand, in source-image pixels
CIPRIAN = [
    (172, 82), (162, 85), (152, 92), (143, 102), (136, 112), (132, 121), (133, 129), (137, 136), (140, 146), (142, 153),
    (146, 163), (150, 175), (156, 190), (163, 201), (166, 210), (164, 217), (150, 224), (130, 234), (111, 245), (105, 253),
    (104, 270), (106, 295), (109, 312), (114, 330), (115, 342), (111, 356), (108, 363), (104, 383), (100, 400), (349, 400),
    (347, 385), (344, 365), (341, 355), (336, 341), (331, 327), (330, 307), (329, 282), (324, 260), (316, 243), (307, 232),
    (290, 222), (270, 215), (250, 210), (235, 205), (227, 196), (222, 190), (220, 180), (221, 170), (225, 160), (226, 148),
    (224, 140), (220, 139), (221, 125), (220, 112), (215, 100), (207, 92), (197, 87), (185, 83),
]

def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def engrave(src, outline, box, size, out, pitch=7.2, gamma=1.0, even=0.55, fade=None, feather=1.2, foil=False, thin=0.1, thick=0.66, sharpen=0.0, ss=3):
    """box: crop in source px. size: output px. pitch: distance between engraved lines, in output px.
    even: how much to flatten uneven lighting. foil: light ink on a dark ground, so the lines swell in the highlights."""
    im = Image.open(IMG / src).convert("RGB")
    matte = Image.new("L", (im.width * 4, im.height * 4), 0)
    ImageDraw.Draw(matte).polygon([(x * 4, y * 4) for x, y in outline], fill=255)
    matte = matte.resize(im.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(feather))

    W, H = size[0] * ss, size[1] * ss
    grey = np.asarray(im.convert("L").crop(box).resize((W, H), Image.BICUBIC), float) / 255
    a = np.asarray(matte.crop(box).resize((W, H), Image.BICUBIC), float) / 255

    # even out the lighting, then pull the contrast up inside the silhouette
    s = W / 14
    mean = gaussian_filter(grey * a, s) / np.maximum(gaussian_filter(a, s), 0.02)
    g = grey - even * mean
    if sharpen:
        g += sharpen * (grey - gaussian_filter(grey, W / 90))
    inside = a > 0.6
    lo, hi = np.percentile(g[inside], [2, 98])
    g = np.clip((g - lo) / (hi - lo), 0, 1)
    dark = (g if foil else 1 - g) ** gamma

    y, x = np.mgrid[0:H, 0:W].astype(float)
    p = pitch * ss
    # the lines bend gently over the form, as an engraver would follow a cheek
    form = gaussian_filter(1 - g, W / 45)
    bend = np.sin(x / W * np.pi * 1.6 + 0.4) * p * 1.8 + form * p * 1.5

    def family(coord, density):
        dist = np.abs((coord / p) % 1 - 0.5) * p * 2  # 0 on the line, p between lines
        half = density * p
        return smoothstep(1.5, -1.5, dist - half)

    ink = family(y + bend, thin + (thick - thin) * dark)
    # cross-hatching only in the deepest tones
    diag = (x * 0.8 + y * 0.6) + bend * 0.6
    ink = np.maximum(ink, family(diag, np.clip((dark - 0.7) * 1.2, 0, 0.36)) * smoothstep(0.7, 0.82, dark))
    ink *= smoothstep(0.35, 0.7, a)
    if fade:
        ink *= smoothstep(fade[1] * H, fade[0] * H, y)

    alpha = Image.fromarray((np.clip(ink, 0, 1) * 255).astype("uint8")).resize(size, Image.LANCZOS)
    res = Image.new("RGBA", size, (0, 0, 0, 0))
    res.putalpha(alpha)
    res.save(IMG / out, "WEBP", quality=60, alpha_quality=72, method=6)
    print(out, size, f"{(IMG / out).stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    engrave("ciprian.webp", CIPRIAN, (106, 72, 312, 330), (520, 651), "ciprian-engraved.webp", pitch=5.0, gamma=1.05, even=0.35, sharpen=1.1, fade=(0.78, 1.0))
