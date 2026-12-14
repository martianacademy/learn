"""Make the site's brand assets from the official Martian Academy logo (dev-only; needs Pillow + NumPy).

    python3 tools/brand/make_brand_assets.py <logo.png> [--transparent-out <file.png>]

The source logo is a white square with the round badge in the middle. This script
1. makes the white OUTSIDE the outer pink ring transparent (flood fill from the corners), and un-blends the
   anti-aliased ring edge from white ("colour to alpha") so there is no white halo on dark backgrounds.
   The white disc INSIDE the ring is part of the badge and is kept;
2. crops to the badge and writes assets/logo-512.png (Organization logo), assets/logo-64.png (header),
   assets/favicon-32.png, assets/favicon-96.png, assets/apple-touch-icon.png (180 px, white, like the original);
3. replaces the old mark in assets/og.png with the badge (the background under it is copied from the same row
   8 grid cells to the right, which is empty, so the 48 px grid stays intact). Safe to rerun.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / 'assets'


def transparent_badge(src: Image.Image) -> Image.Image:
    rgb = np.asarray(src.convert('RGB')).astype(np.float64)
    h, w, _ = rgb.shape
    near_white = (rgb.min(axis=2) >= 248).astype(np.uint8) * 255
    mask = Image.fromarray(near_white, 'L').copy()  # copy: an array-backed image ignores floodfill writes
    for xy in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        if mask.getpixel(xy) == 255:
            ImageDraw.floodfill(mask, xy, 128, thresh=0)
    outside = np.asarray(mask) == 128
    grown = np.asarray(Image.fromarray(outside.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5))) > 0
    band = grown & ~outside

    out_rgb = rgb.copy()
    alpha = np.full((h, w), 255.0)
    alpha[outside] = 0.0
    # colour to alpha against white on the edge band: p = a·f + (1 − a)·255
    p = rgb[band]
    a = ((255.0 - p) / 255.0).max(axis=1)
    safe = np.where(a > 1e-6, a, 1.0)[:, None]
    f = np.clip((p - (1.0 - a[:, None]) * 255.0) / safe, 0, 255)
    out_rgb[band] = f
    alpha[band] = a * 255.0
    rgba = np.dstack([out_rgb, alpha]).round().astype(np.uint8)
    img = Image.fromarray(rgba, 'RGBA')
    # crop to the badge, square, with a 2 % margin
    x0, y0, x1, y1 = img.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    side = max(x1 - x0, y1 - y0)
    pad = round(side * 0.02)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    half = side / 2 + pad
    box = (round(cx - half), round(cy - half), round(cx + half), round(cy + half))
    canvas = Image.new('RGBA', (box[2] - box[0], box[3] - box[1]), (0, 0, 0, 0))
    canvas.paste(img.crop(box), (0, 0))
    return canvas


def resized(img: Image.Image, size: int) -> Image.Image:
    # resize in premultiplied alpha so edges do not pick up the (invisible) colour of transparent pixels
    return img.convert('RGBa').resize((size, size), Image.LANCZOS).convert('RGBA')


def patch_og(badge: Image.Image) -> None:
    og = Image.open(ASSETS / 'og.png').convert('RGB')
    region = (70, 62, 146, 140)                       # old mark: x 84–134, y 77–126
    shift = 8 * 48                                    # same grid phase, empty area to the right
    clean = og.crop((region[0] + shift, region[1], region[2] + shift, region[3]))
    og.paste(clean, region[:2])
    size = 60
    b = resized(badge, size)
    cx, cy = 109, 101                                 # centre of the old mark
    og.paste(b, (cx - size // 2, cy - size // 2), b)
    og.save(ASSETS / 'og.png', optimize=True)


def main() -> None:
    args = sys.argv[1:]
    if not args:
        sys.exit(__doc__)
    src = Image.open(args[0])
    badge = transparent_badge(src)
    if '--transparent-out' in args:
        out = Path(args[args.index('--transparent-out') + 1])
        badge.save(out, optimize=True)
        print('wrote', out, badge.size)
    for name, size in [('logo-512.png', 512), ('logo-64.png', 64), ('favicon-32.png', 32), ('favicon-96.png', 96)]:
        resized(badge, size).save(ASSETS / name, optimize=True)
    touch = Image.new('RGBA', (180, 180), (255, 255, 255, 255))
    b = resized(badge, 168)
    touch.paste(b, (6, 6), b)
    touch.convert('RGB').save(ASSETS / 'apple-touch-icon.png', optimize=True)
    patch_og(badge)
    print('wrote assets: logo-512, logo-64, favicon-32, favicon-96, apple-touch-icon, og.png')


if __name__ == '__main__':
    main()
