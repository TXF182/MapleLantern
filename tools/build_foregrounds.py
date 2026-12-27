#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""按 fg-map.json 把母版装饰落到各前景键，沿用现有前景的左右带布局。

读取旧前景判定左/右带是否有像素，有则挂对应母版（左右同类），产出 draft 前景。
"""
from __future__ import annotations

import json
import os
import sys
import importlib.util

import numpy as np
from PIL import Image

_spec = importlib.util.spec_from_file_location(
    "foreground_band", os.path.join(os.path.dirname(__file__), "foreground-band.py")
)
fb = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(fb)

MAP = json.load(open(os.path.join(os.path.dirname(__file__), "fg-map.json")))
MASTERS = os.path.join(os.path.dirname(__file__), "..", "imagepack", "_draft", "fg-masters")
OLD = os.path.join(os.path.dirname(__file__), "..", "imagepack", "img", "decorations", "ml", "foreground1")
OUT = os.path.join(os.path.dirname(__file__), "..", "imagepack", "_draft", "foreground1")

LEFT_X0, LEFT_X1 = 32, 86
RIGHT_X0, RIGHT_X1 = 238, 248
Y0, Y1 = 0, 194


def sides_of(key: str) -> tuple[bool, bool]:
    im = Image.open(os.path.join(OLD, f"{key}.png")).convert("RGBA")
    a = np.array(im)[:, :, 3]
    left = bool((a[Y0:Y1, LEFT_X0:LEFT_X1] == 255).any())
    right = bool((a[Y0:Y1, RIGHT_X0:RIGHT_X1] == 255).any())
    return left, right


def main() -> None:
    reverse = {k: cat for cat, keys in MAP.items() for k in keys}
    os.makedirs(OUT, exist_ok=True)
    missing = []
    for f in sorted(os.listdir(OLD)):
        key = f[:-4]
        cat = reverse.get(key)
        if not cat:
            missing.append(key)
            continue
        master = os.path.join(MASTERS, f"{cat}.png")
        has_l, has_r = sides_of(key)
        if cat == "none":
            left = right = None
        else:
            left = master if has_l else None
            right = master if has_r else None
        fb.build(left, right, os.path.join(OUT, f"{key}.png"))
    if missing:
        print("未映射:", missing)
        sys.exit(1)
    print("built", len(reverse), "foregrounds")


if __name__ == "__main__":
    main()
