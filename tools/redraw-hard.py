#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Hard-edge background pipeline: generated 10x art -> 216x194 crisp pixels.

The soft look came from LANCZOS downsampling: it averages a 4x (or 10x) block
into a new colour, so every edge gains a ring of in-between tones that the game
then blows up 3x on a phone.  Sampling with NEAREST at the exact integer ratio
keeps one source pixel per output pixel and therefore keeps hard colour blocks.

Output: 512x256 RGBA, two identical 256 frames, content at x=32..247 / y=0..193.
"""
from __future__ import annotations

import sys

import numpy as np
from PIL import Image

TARGET = (216, 194)
PASTE = (32, 0)
SAT = 1.04
CON = 1.03


def _tone(rgb: np.ndarray) -> np.ndarray:
    grey = rgb @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    out = grey[:, :, None] + (rgb - grey[:, :, None]) * SAT
    out = (out - 128.0) * CON + 128.0
    return np.clip(out, 0, 255).astype(np.uint8)


def build(gen_path: str) -> Image.Image:
    gen = Image.open(gen_path).convert("RGB")
    sample = gen.resize(TARGET, Image.NEAREST)
    rgb = _tone(np.array(sample).astype(np.float32))

    frame = np.zeros((256, 256, 4), dtype=np.uint8)
    frame[PASTE[1]:PASTE[1] + TARGET[1], PASTE[0]:PASTE[0] + TARGET[0], :3] = rgb
    frame[PASTE[1]:PASTE[1] + TARGET[1], PASTE[0]:PASTE[0] + TARGET[0], 3] = 255

    left = Image.fromarray(frame, "RGBA")
    sheet = Image.new("RGBA", (512, 256), (0, 0, 0, 0))
    sheet.paste(left, (0, 0))
    sheet.paste(left, (256, 0))
    return sheet


def main() -> int:
    if len(sys.argv) != 3:
        print("usage: redraw-hard.py <gen.png> <out.png>")
        return 2
    build(sys.argv[1]).save(sys.argv[2])
    print(f"ok {sys.argv[2]}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
