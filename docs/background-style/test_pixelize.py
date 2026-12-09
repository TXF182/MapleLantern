#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Unit tests for tools/pixelize-backgrounds.py (no external assets required)."""

from __future__ import annotations

import importlib.util
import os
import unittest

import numpy as np
from PIL import Image

TOOL = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(
    os.path.abspath(__file__)))), "tools", "pixelize-backgrounds.py")


def load_pixelize():
    spec = importlib.util.spec_from_file_location("pixelize_backgrounds", TOOL)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


P = load_pixelize()


def make_inset() -> Image.Image:
    a = np.zeros((256, 256, 4), dtype=np.uint8)
    yy, xx = np.mgrid[0:194, 0:216]
    a[0:194, 32:248, 0] = (xx * 255 // 216).astype(np.uint8)
    a[0:194, 32:248, 1] = (yy * 255 // 194).astype(np.uint8)
    a[0:194, 32:248, 2] = 120
    a[0:194, 32:248, 3] = 255
    return Image.fromarray(a, "RGBA")


def make_full_bleed() -> Image.Image:
    a = np.zeros((256, 256, 4), dtype=np.uint8)
    yy, xx = np.mgrid[0:256, 0:256]
    a[..., 0] = (xx * 255 // 256).astype(np.uint8)
    a[..., 1] = (yy * 255 // 256).astype(np.uint8)
    a[..., 2] = 90
    a[..., 3] = 255
    return Image.fromarray(a, "RGBA")


class PixelizeTests(unittest.TestCase):
    def _run(self, f0: Image.Image):
        out = P.pixelize(f0, P.DEFAULT_RES, P.DEFAULT_COLORS)
        errs = P.gate(out)
        return out, errs

    def test_inset_passes_gate(self):
        out, errs = self._run(make_inset())
        self.assertEqual(errs, [])
        self.assertEqual(out.size, (512, 256))
        a = np.asarray(out)
        self.assertTrue(np.array_equal(a[:, :256, :], a[:, 256:, :]))
        self.assertTrue(np.all((a[:, :, 3] == 0) | (a[:, :, 3] == 255)))

    def test_full_bleed_passes_gate(self):
        out, errs = self._run(make_full_bleed())
        self.assertEqual(errs, [])

    def test_transparent_rgb_zero(self):
        out, _ = self._run(make_inset())
        a = np.asarray(out)
        transparent = a[..., 3] == 0
        self.assertTrue(np.all(a[..., :3][transparent] == 0))

    def test_palette_within_budget(self):
        out, _ = self._run(make_inset())
        a = np.asarray(out)[:, :256]
        opaque = a[..., 3] == 255
        colors = int(np.unique(a[..., :3][opaque], axis=0).shape[0])
        self.assertLessEqual(colors, P.DEFAULT_COLORS)


if __name__ == "__main__":
    unittest.main()
