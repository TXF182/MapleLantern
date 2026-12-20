#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Pull a foreground prop that sits outside the content rectangle back into it.

Legacy left-band foregrounds may carry artwork at x=0..31 or y=194..255, i.e.
outside the 216x194 content rectangle the game actually shows (x=32..247,
y=0..193).  The prop is cropped to its alpha bbox, scaled uniformly to fit the
left band (x=32..85, height 194) and re-anchored to the bottom of the band.
Nothing is stretched non-uniformly and the silhouette itself is preserved.
"""
from __future__ import annotations

import sys

import numpy as np
from PIL import Image

BAND_W = 54      # x = 32..85
BAND_X = 32
BAND_H = 194


def fit(src: Image.Image) -> Image.Image:
    sheet = src.convert("RGBA")
    frame = np.array(sheet.crop((0, 0, 256, 256)))
    alpha = frame[:, :, 3]
    ys, xs = np.where(alpha > 8)
    if len(xs) == 0:
        return sheet

    x0, x1, y0, y1 = int(xs.min()), int(xs.max()) + 1, int(ys.min()), int(ys.max()) + 1
    prop = sheet.crop((x0, y0, x1, y1))

    scale = min(BAND_W / prop.width, BAND_H / prop.height, 1.0)
    w = max(1, int(round(prop.width * scale)))
    h = max(1, int(round(prop.height * scale)))
    prop = prop.resize((w, h), Image.LANCZOS)

    out = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
    out.alpha_composite(prop, (BAND_X, BAND_H - h))

    arr = np.array(out)
    arr[:, :, 3][arr[:, :, 3] < 8] = 0
    arr[:, :, :3][arr[:, :, 3] == 0] = 0
    arr[:, :, 3][:, 86:] = 0
    arr[:, :, 3][194:, :] = 0
    arr[:, :, :3][arr[:, :, 3] == 0] = 0

    left = Image.fromarray(arr, "RGBA")
    sheet_out = Image.new("RGBA", (512, 256), (0, 0, 0, 0))
    sheet_out.paste(left, (0, 0))
    sheet_out.paste(left, (256, 0))
    return sheet_out


def main() -> int:
    if len(sys.argv) != 3:
        print("usage: fit-foreground.py <in.png> <out.png>")
        return 2
    fit(Image.open(sys.argv[1])).save(sys.argv[2])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
