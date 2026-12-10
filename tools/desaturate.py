#!/usr/bin/env python3
"""背景饱和度微调（1.9.11）：只改 RGB 饱和度，不动尺寸/画布/alpha。

用法：python3 tools/desaturate.py --factor 0.92 imagepack/img/decorations/ml/background1/*.png
纪律：逐张原地覆盖；alpha 通道逐像素保持不变；不缩放、不量化、不重采样。
"""
import argparse
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageEnhance


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--factor", type=float, required=True)
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("files", nargs="+")
    args = ap.parse_args()

    changed = 0
    for p in args.files:
        im = Image.open(p)
        if im.mode != "RGBA":
            im = im.convert("RGBA")
        rgb, alpha = im.convert("RGB"), im.getchannel("A")
        out = ImageEnhance.Color(rgb).enhance(args.factor).convert("RGBA")
        out.putalpha(alpha)
        diff = ImageChops.difference(out.getchannel("A"), alpha).getbbox()
        if diff is not None:
            print(f"FAIL alpha 被改动: {p}", file=sys.stderr)
            return 1
        if not args.dry_run:
            out.save(p, optimize=True)
        changed += 1
    print(f"{'DRY ' if args.dry_run else ''}done: {changed} 张 / factor={args.factor}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
