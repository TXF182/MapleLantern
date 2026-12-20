#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Validate MapleLantern foreground assets.

Canonical pack asset: 512x256 RGBA, two 256x256 frames.
Content rectangle (same as background1): x=32..247, y=0..193; alpha must be 0
outside it. Per-frame character safe zone: x=86..237, full height, alpha must
be exactly 0. Foreground pixels may only live in the left main band
(x=32..85) or right side band (x=238..247), within y=0..193.

Frames are duplicate by default (host plays `idle`, which is 2 frames x 1000 ms).
Pass --animated-allow <basenames> to permit a two-frame micro difference for
listed files only: the character safe zone must stay identical between frames,
alpha must not change, and RGB deltas are capped (MAX_ANIM_DELTA).

Usage:
  python validate_foreground.py samples/*_sheet_512x256.png
  python validate_foreground.py --json samples/*_sheet_512x256.png
  python validate_foreground.py --animated-allow "hotel.png,bus_station.png" imagepack/img/decorations/ml/foreground1/*.png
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
from PIL import Image

FRAME_W = 256
FRAME_H = 256
CONTENT_X0 = 32
CONTENT_X1 = 248  # exclusive
CONTENT_Y0 = 0
CONTENT_Y1 = 194  # exclusive
SAFE_X0 = 86
SAFE_X1 = 238  # exclusive
MAX_OPAQUE_RATIO = 0.30
MAX_ANIM_DELTA = 24       # per-channel RGB delta cap for animated frames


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


def _check_frame(a: np.ndarray, offset: int, r: Result, label: str) -> None:
    frame_rgba = a[:, offset : offset + FRAME_W, :]
    frame_alpha = frame_rgba[:, :, 3]

    # Same content rectangle as background1: nothing may live in the transparent margin.
    outside_content = np.ones_like(frame_alpha, dtype=bool)
    outside_content[CONTENT_Y0:CONTENT_Y1, CONTENT_X0:CONTENT_X1] = False
    outside_px = outside_content & (frame_alpha > 0)
    if outside_px.any():
        r.fail(
            f"{label}: content rect x={CONTENT_X0}..{CONTENT_X1 - 1} y={CONTENT_Y0}..{CONTENT_Y1 - 1} "
            f"has {int(outside_px.sum())} non-transparent px outside"
        )

    safe = frame_alpha[:, SAFE_X0:SAFE_X1]
    if int(safe.max()) != 0:
        bad = int((safe > 0).sum())
        r.fail(f"{label}: character safe zone x={SAFE_X0}..{SAFE_X1 - 1} has {bad} non-transparent px (max alpha {int(safe.max())})")

    # RGB under alpha=0 must be zero, otherwise some engines can show a white matte.
    transparent = frame_alpha == 0
    if transparent.any() and np.any(frame_rgba[:, :, :3][transparent] != 0):
        r.fail(f"{label}: transparent px carry non-zero RGB (white matte risk)")

    opaque_ratio = float((frame_alpha == 255).sum()) / float(FRAME_W * FRAME_H)
    r.meta[f"{label}_opaque_ratio"] = round(opaque_ratio, 4)
    if opaque_ratio > MAX_OPAQUE_RATIO:
        r.fail(f"{label}: opaque ratio {opaque_ratio:.1%} > {MAX_OPAQUE_RATIO:.0%}")

    # Slot semantics inside the content rect: left main band 32..85, right narrow band 238..247.
    left = frame_alpha[CONTENT_Y0:CONTENT_Y1, CONTENT_X0:SAFE_X0]
    right = frame_alpha[CONTENT_Y0:CONTENT_Y1, SAFE_X1:CONTENT_X1]
    left_px = int((left == 255).sum())
    right_px = int((right == 255).sum())
    r.meta[f"{label}_left_ratio"] = round(float((left == 255).sum()) / float(FRAME_W * FRAME_H), 4)
    r.meta[f"{label}_right_ratio"] = round(float((right == 255).sum()) / float(FRAME_W * FRAME_H), 4)
    if left_px == 0:
        r.warn(f"{label}: left main band empty (most foregrounds anchor on the left)")


def _check_frame_diff(f0: np.ndarray, f1: np.ndarray, r: Result, allow_animated: bool) -> None:
    if np.array_equal(f0, f1):
        r.meta["frames_equal"] = True
        return
    r.meta["frames_equal"] = False
    if not allow_animated:
        r.fail("frame0 and frame1 differ; pass --animated-allow for an intended two-frame micro difference")
        return

    # 中央安全区两帧必须完全一致（不允许一帧遮人一帧不遮）。
    if not np.array_equal(f0[:, SAFE_X0:SAFE_X1, :], f1[:, SAFE_X0:SAFE_X1, :]):
        r.fail("animated frames differ inside character safe zone x=86..237")
        return

    # 差异只允许出现在左右装饰带。
    band = np.zeros((FRAME_H, FRAME_W), dtype=bool)
    band[:, :SAFE_X0] = True
    band[:, SAFE_X1:] = True
    diff = np.any(f0 != f1, axis=2) & band
    r.meta["diff_px"] = int(diff.sum())
    if not diff.any():
        r.fail("animated frames differ only outside the allowed bands")
        return

    # alpha 不许变化：不允许一帧有图一帧透明（会闪入闪出）。
    if np.any(f0[:, :, 3] != f1[:, :, 3]):
        r.fail("animated frames change alpha; only RGB micro variation is allowed")
        return

    delta = np.abs(f0[:, :, :3].astype(np.int16) - f1[:, :, :3].astype(np.int16))
    max_delta = int(delta.max())
    r.meta["diff_max_delta"] = max_delta
    if max_delta > MAX_ANIM_DELTA:
        r.fail(f"animated frame RGB delta {max_delta} > {MAX_ANIM_DELTA}")

    band_px = int(((f0[:, :, 3] > 0) & band).sum())
    r.meta["diff_ratio"] = round(float(diff.sum()) / float(max(1, band_px)), 4)
    r.meta["diff_band_px"] = band_px


def validate(path: str, allow_animated: bool = False) -> Result:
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
    if int(alpha.min()) != 0:
        r.fail("alpha minimum is not 0 (image may be fully opaque)")
    if int(alpha.max()) != 255:
        r.fail("alpha maximum is not 255 (no fully opaque pixels)")

    _check_frame(a, 0, r, "frame0")
    if im.size[0] == 512:
        _check_frame(a, 256, r, "frame1")
        _check_frame_diff(a[:, :256, :], a[:, 256:, :], r, allow_animated)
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
    parser = argparse.ArgumentParser(description="Validate MapleLantern foreground PNG assets")
    parser.add_argument("paths", nargs="+", help="PNG paths or glob patterns")
    parser.add_argument("--json", action="store_true", help="print machine-readable JSON")
    parser.add_argument("--animated-allow", default="",
                        help="comma-separated basenames allowed a two-frame micro difference (e.g. hotel.png)")
    args = parser.parse_args(argv)

    files = expand(args.paths)
    if not files:
        print("no input files", file=sys.stderr)
        return 2

    allow = {os.path.splitext(os.path.basename(x.strip()))[0]
             for x in args.animated_allow.split(",") if x.strip()}
    results = [validate(p, allow_animated=os.path.splitext(os.path.basename(p))[0] in allow)
               for p in files]
    if args.json:
        print(json.dumps([r.__dict__ for r in results], ensure_ascii=False, indent=2))
    else:
        for r in results:
            status = "PASS" if r.ok else "FAIL"
            print(f"[{status}] {os.path.basename(r.path)}")
            print(f"       size={r.meta.get('size')} mode={r.meta.get('mode')} "
                  f"alpha={r.meta.get('alpha_min')}..{r.meta.get('alpha_max')} "
                  f"opaque={r.meta.get('frame0_opaque_ratio')}")
            for w in r.warnings:
                print(f"       WARN {w}")
            for e in r.errors:
                print(f"       ERR  {e}")

    passed = sum(1 for r in results if r.ok)
    print(f"\nSUMMARY: {passed}/{len(results)} PASS")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    raise SystemExit(main())
