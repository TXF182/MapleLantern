#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Unit tests for validate_background.py (no external assets required)."""

from __future__ import annotations

import os
import tempfile
import unittest

import numpy as np
from PIL import Image

from validate_background import validate


def make_sheet(
    outside_px: bool = False,
    frame_diff: bool = False,
    soft_alpha: bool = False,
    white_matte: bool = False,
    many_colors: bool = False,
) -> Image.Image:
    a = np.zeros((256, 512, 4), dtype=np.uint8)
    for off in (0, 256):
        # Content rectangle: x=32..247, y=0..193.
        a[0:194, off + 32 : off + 248, :] = (120, 90, 60, 255)
        if many_colors:
            for i in range(min(194, 200)):
                a[i, off + 32 + i, :3] = (i * 3 % 256, i * 5 % 256, i * 7 % 256)
    if outside_px:
        a[200, 20, :] = (120, 90, 60, 255)          # reserved bottom zone
    if frame_diff:
        a[10, 256 + 10, :] = (255, 255, 255, 255)
    if soft_alpha:
        a[50, 100, :3] = (120, 90, 60)
        a[50, 100, 3] = 128
    if white_matte:
        a[10, 250] = (255, 255, 255, 0)            # transparent hole, white RGB
    return Image.fromarray(a, "RGBA")


class ValidateBackgroundTests(unittest.TestCase):
    def _write(self, im: Image.Image) -> str:
        fd, path = tempfile.mkstemp(suffix=".png", dir=tempfile.gettempdir())
        os.close(fd)
        im.save(path, "PNG")
        return path

    def test_valid_sheet_passes(self):
        path = self._write(make_sheet())
        try:
            r = validate(path)
            self.assertTrue(r.ok, r.errors)
            self.assertTrue(r.meta.get("frames_equal") if "frames_equal" in r.meta else True)
        finally:
            os.remove(path)

    def test_outside_content_rect_fails(self):
        path = self._write(make_sheet(outside_px=True))
        try:
            r = validate(path)
            self.assertFalse(r.ok)
            self.assertTrue(any("outside content rect" in e for e in r.errors))
        finally:
            os.remove(path)

    def test_frames_must_match(self):
        path = self._write(make_sheet(frame_diff=True))
        try:
            r = validate(path)
            self.assertFalse(r.ok)
            self.assertTrue(any("differ" in e for e in r.errors))
        finally:
            os.remove(path)

    def test_soft_alpha_fails(self):
        path = self._write(make_sheet(soft_alpha=True))
        try:
            r = validate(path)
            self.assertFalse(r.ok)
            self.assertTrue(any("soft alpha" in e for e in r.errors))
        finally:
            os.remove(path)

    def test_white_matte_fails(self):
        path = self._write(make_sheet(white_matte=True))
        try:
            r = validate(path)
            self.assertFalse(r.ok)
            self.assertTrue(any("white matte" in e for e in r.errors))
        finally:
            os.remove(path)

    def test_palette_soft_warns_then_strict_fails(self):
        path = self._write(make_sheet(many_colors=True))
        try:
            soft = validate(path, strict_palette=False)
            self.assertTrue(soft.ok, soft.errors)
            self.assertTrue(any("palette" in w for w in soft.warnings))
            strict = validate(path, strict_palette=True)
            self.assertFalse(strict.ok)
            self.assertTrue(any("palette" in e for e in strict.errors))
        finally:
            os.remove(path)

    def test_wrong_size_fails(self):
        im = Image.new("RGBA", (256, 128), (0, 0, 0, 0))
        path = self._write(im)
        try:
            r = validate(path)
            self.assertFalse(r.ok)
            self.assertTrue(any("size" in e for e in r.errors))
        finally:
            os.remove(path)


if __name__ == "__main__":
    unittest.main()
