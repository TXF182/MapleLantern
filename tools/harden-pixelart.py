#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Harden soft-pixel art so it stays crisp when the game upscales it.

The pack art is full colour, so every edge still carries antialiased
intermediate colours and every surface still carries a photographic ramp.  The
game draws the scene at native size with `image-rendering: pixelated`, i.e. a
3x nearest-neighbour blow-up on a DPR-3 phone, which turns those intermediate
colours into visible mush.

This pass keeps the palette wide (6 bit per channel, no palette reduction, no
dithering) but removes the in-between pixels:

  1. 3x3 median  -> kills single-pixel AA noise, keeps 1px outlines;
  2. unsharp mask -> restores edge contrast lost to the median;
  3. 6-bit posterise -> snaps each channel to 64 levels, so adjacent pixels
     either match or differ by a visible step instead of a 1/255 ramp.

Alpha is never touched: silhouettes, the character safe zone and the double
frame layout stay byte-identical.
"""
from __future__ import annotations

import sys

import numpy as np
from PIL import Image, ImageFilter

LEVELS = 64
UNSHARP_RADIUS = 1.2
UNSHARP_PERCENT = 140


def harden(frame: Image.Image) -> Image.Image:
    rgba = frame.convert("RGBA")
    alpha = np.array(rgba)[:, :, 3]

    rgb = rgba.convert("RGB").filter(ImageFilter.MedianFilter(3))
    rgb = rgb.filter(ImageFilter.UnsharpMask(radius=UNSHARP_RADIUS, percent=UNSHARP_PERCENT, threshold=2))

    arr = np.array(rgb).astype(np.float32)
    step = 256.0 / LEVELS
    arr = np.clip(np.round(arr / step) * step, 0, 255).astype(np.uint8)

    out = np.dstack([arr, alpha])
    out[alpha == 0] = 0
    return Image.fromarray(out, "RGBA")


def harden_sheet(img: Image.Image) -> Image.Image:
    src = img.convert("RGBA")
    out = Image.new("RGBA", src.size, (0, 0, 0, 0))
    for offset in range(0, src.width, 256):
        out.paste(harden(src.crop((offset, 0, offset + 256, src.height))), (offset, 0))
    return out


def main() -> int:
    if len(sys.argv) != 3:
        print("usage: harden-pixelart.py <in.png> <out.png>")
        return 2
    harden_sheet(Image.open(sys.argv[1])).save(sys.argv[2])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
