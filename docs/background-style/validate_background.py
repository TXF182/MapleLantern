#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Validate MapleLantern background scene assets.

Canonical pack asset: 512x256 RGBA, two 256x256 frames. Backgrounds are static
by default: frame0 and frame1 must match pixel-for-pixel (the host plays the
`idle` 2-frame animation; mismatched frames would flicker).

Per-frame content rectangle (the visible scene area; the bottom 62px stays
transparent as the character zone, matching the 216x192 native #img area):
  - x = 32 .. 247, y = 0 .. 193
  - outside this rectangle alpha must be 0; transparent pixels must carry
    zero RGB to avoid a white matte in some engines.

Pixel-style gates (soft by default, upgraded to failures with --strict-palette):
  - unique RGB colors among opaque pixels <= MAX_COLORS (keeps the scene in a
    2D pixel/soft-pixel palette instead of a photographic gradient ramp);
  - central character band x=86..237 keeps low contrast / edge density so the
    character silhouette stays readable.

Usage:
  python validate_background.py samples/*.png
  python validate_background.py --json imagepack/img/decorations/ml/background1/*.png
  python validate_background.py --strict-palette imagepack/.../background1/*.png
"""

from __future__ import annotations

import argparse
import glob
import json
import os
import sys
from dataclasses import dataclass, field
from typing import Iterable, List

import numpy as np
from PIL import Image, ImageFilter, ImageStat

FRAME_W = 256
FRAME_H = 256

# Per-frame content rectangle (exclusive right/bottom).
CONTENT_X0 = 32
CONTENT_X1 = 248
CONTENT_Y0 = 0
CONTENT_Y1 = 194

# Character band inside the content area: keep detail/contrast low here.
SAFE_X0 = 86
SAFE_X1 = 238

# Pixel-style palette budget; photographic ramps run into the tens of thousands.
MAX_COLORS = 64
# Central band soft thresholds (warnings only, so day/night scenes are not
# rejected outright).
MIN_CENTER_LUM = 18
MAX_CENTER_LUM = 185
MAX_CENTER_EDGE = 80.0


@dataclass
class Result:
    path: str
    ok: bool = True
    errors: List[str] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)
    meta: dict = field(default_factory=dict)

    def fail(self, msg: str) -> None:
        self.ok = False
        self.errors.append(msg)

    def warn(self, msg: str) -> None:
        self.warnings.append(msg)


def _luma(arr: np.ndarray) -> np.ndarray:
    rgb = arr[:, :, :3].astype(np.float32)
    return 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]


def _check_frame(a: np.ndarray, offset: int, r: Result, label: str) -> None:
    frame = a[:, offset : offset + FRAME_W, :]
    fa = frame[:, :, 3]
    opaque = fa == 255

    # 两种合法口径：留边 framed（内容矩形）与满幅 full（整帧不透明）。
    # 满幅是 1.7.0 起的 23 张历史满幅场景；游戏 #img 视口 216x192 自己裁边。 
    full_bleed = bool((fa == 255).all())
    r.meta[f"{label}_layout"] = "full" if full_bleed else "framed"
    if not full_bleed:
        outside = np.zeros((FRAME_H, FRAME_W), dtype=bool)
        outside[CONTENT_Y0:CONTENT_Y1, :CONTENT_X0] = True
        outside[CONTENT_Y0:CONTENT_Y1, CONTENT_X1:FRAME_W] = True
        outside[CONTENT_Y1:, :] = True
        if (fa[outside] > 0).any():
            bad = int((fa[outside] > 0).sum())
            r.fail(f"{label}: {bad} px outside content rect "
                   f"x={CONTENT_X0}..{CONTENT_X1 - 1}, y={CONTENT_Y0}..{CONTENT_Y1 - 1}")

    # Palette budget.
    rgb = frame[:, :, :3][opaque]
    colors = int(np.unique(rgb, axis=0).shape[0]) if rgb.size else 0
    r.meta[f"{label}_colors"] = colors
    r.meta[f"{label}_opaque_ratio"] = round(float(opaque.mean()), 4)

    # Central character band contrast / complexity.
    luma = _luma(frame)
    center = luma[CONTENT_Y0:CONTENT_Y1, SAFE_X0:SAFE_X1]
    lum = float(center.mean())
    edge = Image.fromarray(center.astype(np.uint8), "L").filter(ImageFilter.FIND_EDGES)
    edge_mean = float(ImageStat.Stat(edge).mean[0])
    r.meta[f"{label}_center_lum"] = round(lum, 1)
    r.meta[f"{label}_center_edge"] = round(edge_mean, 1)
    if lum < MIN_CENTER_LUM:
        r.warn(f"{label}: center band very dark (luma {lum:.1f}); character/text may vanish")
    if lum > MAX_CENTER_LUM:
        r.warn(f"{label}: center band very bright (luma {lum:.1f}); light character/text may wash out")
    if edge_mean > MAX_CENTER_EDGE:
        r.warn(f"{label}: center band busy (edge {edge_mean:.1f}); may clutter the character silhouette")


def validate(path: str, strict_palette: bool = False) -> Result:
    r = Result(path=path)
    try:
        with Image.open(path) as src:
            im = src.convert("RGBA")
            size = im.size
            mode = src.mode
    except Exception as exc:  # noqa: BLE001
        r.fail(f"cannot open image: {exc}")
        return r

    r.meta["size"] = list(size)
    r.meta["mode"] = mode
    if mode != "RGBA":
        r.fail(f"mode is {mode}, expected RGBA")
    if size not in ((512, 256), (256, 256)):
        r.fail(f"size is {size}, expected (512, 256) sheet or (256, 256) frame")
        return r
    if size == (256, 256):
        r.warnings.append("single 256x256 frame: preview only, not a pack-ready 2-frame sheet")

    a = np.array(im)
    alpha = a[:, :, 3]
    r.meta["alpha_min"] = int(alpha.min())
    r.meta["alpha_max"] = int(alpha.max())
    # 满幅口径整帧不透明，允许没有 alpha=0 的像素；留边口径必须有透明区。
    if int(alpha.min()) != 0 and not bool((alpha == 255).all()):
        r.fail("alpha minimum is not 0 (image may be fully opaque)")
    if int(alpha.max()) != 255:
        r.fail("alpha maximum is not 255 (no fully opaque pixels)")

    # Binary alpha: backgrounds do not carry soft haze.
    if np.any((alpha != 0) & (alpha != 255)):
        soft = int(((alpha != 0) & (alpha != 255)).sum())
        r.fail(f"{soft} px have soft alpha (background must be binary 0/255)")

    transparent = alpha == 0
    if transparent.any() and np.any(a[:, :, :3][transparent] != 0):
        r.fail("transparent px carry non-zero RGB (white matte risk)")

    _check_frame(a, 0, r, "frame0")
    if im.size[0] == 512:
        _check_frame(a, 256, r, "frame1")
        r.meta["frames_equal"] = bool(np.array_equal(a[:, :256, :], a[:, 256:, :]))
        if not r.meta["frames_equal"]:
            r.fail("frame0 and frame1 differ; backgrounds must be static two-frame duplicates")
    else:
        r.meta["frames_equal"] = None

    # Palette gate is soft by default.
    colors = r.meta.get("frame0_colors", 0)
    if colors > MAX_COLORS:
        msg = f"palette {colors} > {MAX_COLORS} unique colors (photoreal ramp?)"
        if strict_palette:
            r.fail(msg)
        else:
            r.warn(msg)

    return r


def expand(paths: Iterable[str]) -> List[str]:
    out: List[str] = []
    for p in paths:
        if any(ch in p for ch in "*?["):
            out.extend(sorted(glob.glob(p)))
        else:
            out.append(p)
    return out


def main(argv: List[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Validate MapleLantern background PNG assets")
    parser.add_argument("paths", nargs="+", help="PNG paths or glob patterns")
    parser.add_argument("--json", action="store_true", help="print machine-readable JSON")
    parser.add_argument("--strict-palette", action="store_true",
                        help="fail when palette exceeds MAX_COLORS")
    args = parser.parse_args(argv)

    files = expand(args.paths)
    if not files:
        print("no input files", file=sys.stderr)
        return 2

    results = [validate(p, strict_palette=args.strict_palette) for p in files]
    passed = sum(1 for r in results if r.ok)
    if args.json:
        print(json.dumps(
            {"summary": f"{passed}/{len(results)} PASS", "passed": passed, "total": len(results),
             "results": [r.__dict__ for r in results]},
            ensure_ascii=False, indent=2))
    else:
        for r in results:
            status = "PASS" if r.ok else "FAIL"
            print(f"[{status}] {os.path.basename(r.path)}")
            print(f"       size={r.meta.get('size')} mode={r.meta.get('mode')} "
                  f"alpha={r.meta.get('alpha_min')}..{r.meta.get('alpha_max')} "
                  f"colors={r.meta.get('frame0_colors')} "
                  f"lum={r.meta.get('frame0_center_lum')} edge={r.meta.get('frame0_center_edge')}")
            for w in r.warnings:
                print(f"       WARN {w}")
            for e in r.errors:
                print(f"       ERR  {e}")
        print(f"\nSUMMARY: {passed}/{len(results)} PASS")

    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    raise SystemExit(main())
