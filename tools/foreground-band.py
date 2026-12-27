#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把生成的前景装饰素材合成到左右装饰带，产出图库帧规格的前景 PNG。

槽位（与 validate_foreground.py 一致）：
  - 画布 512×256，两帧各 256×256，静态双帧逐像素一致；
  - 内容矩形 x=32..247, y=0..193；矩形外与底部人物区 alpha=0；
  - 中央人物安全区 x=86..237 必须全透明；
  - 左带 x=32..85，右带 x=238..247；素材只允许落在这两条带内。

输入：一张前景装饰素材（透明底更佳；不透明时按给定侧别贴入对应带）。
用法：
  python3 tools/foreground-band.py <src.png> <out.png> --side left
  python3 tools/foreground-band.py <src_left.png> <src_right.png> <out.png>
"""
from __future__ import annotations

import argparse
import sys

import numpy as np
from PIL import Image

FRAME = 256
OUT_W, OUT_H = 512, 256
CONTENT_X0, CONTENT_X1 = 32, 248
SAFE_X0, SAFE_X1 = 86, 238
CONTENT_Y1 = 194
LEFT_X0, LEFT_X1 = CONTENT_X0, SAFE_X0      # 32..85  (宽 54)
RIGHT_X0, RIGHT_X1 = SAFE_X1, CONTENT_X1     # 238..247 (宽 10)
BAND_H = CONTENT_Y1


def fit_band(prop: Image.Image, band_x: int, band_w: int) -> Image.Image:
    """把素材等比收进指定装饰带，底部对齐；不超带、不拉伸。"""
    arr = np.array(prop.convert("RGBA")).copy()
    # 清掉残留低 alpha 雾点/噪点，避免 bbox 被撑宽后把竖构件压扁成小块。
    arr[:, :, 3][arr[:, :, 3] < 24] = 0
    alpha = arr[:, :, 3]
    ys, xs = np.where(alpha > 8)
    if len(xs) == 0:
        return Image.new("RGBA", (FRAME, FRAME), (0, 0, 0, 0))
    x0, x1, y0, y1 = int(xs.min()), int(xs.max()) + 1, int(ys.min()), int(ys.max()) + 1
    prop = prop.crop((x0, y0, x1, y1))
    scale = min(band_w / prop.width, BAND_H / prop.height, 1.0)
    w = max(1, int(round(prop.width * scale)))
    h = max(1, int(round(prop.height * scale)))
    prop = prop.resize((w, h), Image.LANCZOS)
    out = Image.new("RGBA", (FRAME, FRAME), (0, 0, 0, 0))
    out.alpha_composite(prop, (band_x, BAND_H - h))
    return out


def build(left_src: str | None, right_src: str | None, dst: str) -> None:
    frame = Image.new("RGBA", (FRAME, FRAME), (0, 0, 0, 0))
    if left_src:
        frame.alpha_composite(fit_band(Image.open(left_src), LEFT_X0, LEFT_X1 - LEFT_X0))
    if right_src:
        frame.alpha_composite(fit_band(Image.open(right_src), RIGHT_X0, RIGHT_X1 - RIGHT_X0))

    arr = np.array(frame)
    # 中央安全区与内容矩形外清零
    arr[:, SAFE_X0:SAFE_X1, 3] = 0
    arr[:, :CONTENT_X0, 3] = 0
    arr[:, CONTENT_X1:, 3] = 0
    arr[CONTENT_Y1:, :, 3] = 0
    # 透明像素 RGB 清零，防白边
    arr[:, :, :3][arr[:, :, 3] == 0] = 0

    sheet = Image.new("RGBA", (OUT_W, OUT_H), (0, 0, 0, 0))
    sheet.paste(Image.fromarray(arr, "RGBA"), (0, 0))
    sheet.paste(Image.fromarray(arr, "RGBA"), (FRAME, 0))
    sheet.save(dst)
    print("ok", dst)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("left")
    ap.add_argument("right_or_out")
    ap.add_argument("out", nargs="?")
    ap.add_argument("--side", choices=["left", "right"], default="left")
    a = ap.parse_args()
    if a.out:
        build(a.left, a.right_or_out, a.out)
    else:
        if a.side == "left":
            build(a.left, None, a.right_or_out)
        else:
            build(None, a.left, a.right_or_out)


if __name__ == "__main__":
    main()
