#!/usr/bin/env python3
"""把重绘出的 216:194 构图收成图库帧：裁灰边、全彩缩放、贴 (32,0)、双帧 512x256。

用法：python3 tools/redraw-content.py <gen.png> <out.png> [sat] [con]
不量化、不做像素块，只做 LANCZOS 缩放与轻微色彩增强。
"""
import sys
import numpy as np
from PIL import Image, ImageEnhance

OUT_W, OUT_H = 216, 194
FRAME = 256
X0 = 32


def trim_grey(im):
    a = np.array(im.convert("RGB")).astype(int)
    h, w, _ = a.shape

    def flat(line, ref):
        d = np.abs(line - ref).max(axis=1)
        sat = line.max(axis=1) - line.min(axis=1)
        return ((d < 26) & (sat < 30)).mean() > 0.9

    top = a[0].mean(axis=0)
    y0 = 0
    while y0 < h - 1 and flat(a[y0], top):
        y0 += 1
    left_ref = a[:, 0].mean(axis=0)
    x0 = 0
    while x0 < w - 1 and flat(a[:, x0], left_ref):
        x0 += 1
    right_ref = a[:, -1].mean(axis=0)
    x1 = w
    while x1 > x0 + 1 and flat(a[:, x1 - 1], right_ref):
        x1 -= 1
    if y0 or x0 or x1 < w:
        im = im.crop((x0, y0, x1, h))
    return im


def fit_ratio(im, tr=OUT_W / OUT_H):
    w, h = im.size
    if w / h > tr:
        nw = int(h * tr)
        return im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    nh = int(w / tr)
    return im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))


def build(src, dst, sat=1.08, con=1.05):
    im = trim_grey(Image.open(src))
    im = fit_ratio(im).resize((OUT_W, OUT_H), Image.LANCZOS)
    im = ImageEnhance.Color(im).enhance(sat)
    im = ImageEnhance.Contrast(im).enhance(con)
    im = im.convert("RGBA")
    frame = Image.new("RGBA", (FRAME, FRAME), (0, 0, 0, 0))
    frame.paste(im, (X0, 0))
    sheet = Image.new("RGBA", (FRAME * 2, FRAME), (0, 0, 0, 0))
    sheet.paste(frame, (0, 0))
    sheet.paste(frame, (FRAME, 0))
    sheet.save(dst)


if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    sat = float(sys.argv[3]) if len(sys.argv) > 3 else 1.08
    con = float(sys.argv[4]) if len(sys.argv) > 4 else 1.05
    build(src, dst, sat, con)
    print("ok", dst)
