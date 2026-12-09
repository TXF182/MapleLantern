#!/usr/bin/env python3
"""restyle-imagepack.py 的回归测试（pytest）。

覆盖：画布/双帧/二值 alpha/内容矩形/透明像素清零/色板上限/确定性，
以及前景安全区与 alpha 保真、满幅背景取中心、gate 能抓违规。
"""
import importlib.util
import os

import numpy as np
import pytest
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPEC = importlib.util.spec_from_file_location(
    "restyle", os.path.join(ROOT, "tools", "restyle-imagepack.py"))
restyle = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(restyle)


def _bg_sample(seed=0):
    rs = np.random.RandomState(seed)
    a = np.zeros((256, 256, 4), dtype=np.uint8)
    a[:, :, :3] = rs.randint(40, 220, (256, 256, 3), dtype=np.uint8)
    # 渐变，保证有结构而不是纯噪点
    grad = np.linspace(0, 60, 216, dtype=np.uint8)[None, :, None]
    a[0:194, 32:248, :3] = np.clip(a[0:194, 32:248, :3].astype(int) + grad, 0, 255)
    a[0:194, 32:248, 3] = 255
    a[120:150, 100:130, 3] = 0          # 一个透明洞
    return Image.fromarray(a)


def _fg_sample():
    a = np.zeros((256, 256, 4), dtype=np.uint8)
    a[:, 32:86, :3] = (180, 90, 60)
    a[:, 32:86, 3] = 255
    a[:, 238:248, :3] = (60, 90, 180)
    a[:, 238:248, 3] = 200
    return Image.fromarray(a)


def test_background_canvas_contract():
    out, _ = restyle.restyle_background(_bg_sample())
    a = np.asarray(out)
    assert out.size == (512, 256)
    assert np.array_equal(a[:, :256], a[:, 256:]), "两帧必须一致"
    assert set(np.unique(a[:, :, 3])) <= {0, 255}, "背景 alpha 必须二值"
    outside = np.ones((256, 256), bool)
    outside[0:194, 32:248] = False
    assert not (a[:, :256, 3][outside] > 0).any(), "内容矩形外必须透明"


def test_background_transparent_rgb_zero():
    out, _ = restyle.restyle_background(_bg_sample())
    a = np.asarray(out)[:, :256]
    assert (a[a[:, :, 3] == 0] == 0).all()


def test_background_palette_capped():
    out, _ = restyle.restyle_background(_bg_sample())
    a = np.asarray(out)[:, :256]
    opaque = a[:, :, 3] == 255
    n = np.unique(a[:, :, :3][opaque], axis=0).shape[0]
    assert n <= restyle.BG_COLORS


def test_background_alpha_mask_preserved():
    src = _bg_sample()
    out, _ = restyle.restyle_background(src)
    src_mask = np.asarray(src)[:, :, 3] > 0
    out_mask = np.asarray(out)[:, :256, 3] > 0
    assert np.array_equal(src_mask, out_mask), "不应改变轮廓"


def test_background_full_bleed_takes_center():
    a = np.zeros((256, 256, 4), np.uint8)
    a[:, :, :3] = 128
    a[:, :, 3] = 255
    out, _ = restyle.restyle_background(Image.fromarray(a))
    o = np.asarray(out)[:, :256, 3]
    assert o[0:194, 32:248].min() == 255
    assert o[194:, :].max() == 0


def test_foreground_keeps_alpha_and_safe_zone():
    src = _fg_sample()
    out, _ = restyle.restyle_foreground(src)
    a = np.asarray(out)
    assert out.size == (512, 256)
    assert np.array_equal(a[:, :256], a[:, 256:])
    assert np.array_equal(a[:, :256, 3], np.asarray(src)[:, :, 3]), "前景 alpha 必须逐像素保留"
    assert a[:, 86:238, 3].max() == 0, "角色安全区必须全透明"


def test_foreground_transparent_rgb_zero():
    out, _ = restyle.restyle_foreground(_fg_sample())
    a = np.asarray(out)[:, :256]
    assert (a[a[:, :, 3] == 0] == 0).all()


def test_grade_keeps_mean_luminance():
    src = _bg_sample()
    out, _ = restyle.restyle_background(src)
    lum0 = np.asarray(src.convert("RGB"), np.float32).mean()
    lum1 = np.asarray(out.crop((32, 0, 248, 194)).convert("RGB"), np.float32).mean()
    assert abs(lum0 - lum1) / max(lum0, 1) < 0.05


def test_deterministic():
    src = _bg_sample()
    b1 = np.asarray(restyle.restyle_background(src)[0])
    b2 = np.asarray(restyle.restyle_background(src)[0])
    assert np.array_equal(b1, b2)


def test_gate_catches_bad_pixel():
    good, _ = restyle.restyle_background(_bg_sample())
    assert restyle.gate_background(good) == []
    bad = good.copy()
    arr = np.asarray(bad).copy()
    arr[250, 10, 3] = 255       # 内容矩形外（y>193）涂一像素
    assert restyle.gate_background(Image.fromarray(arr))


def test_gate_catches_soft_alpha():
    good, _ = restyle.restyle_background(_bg_sample())
    arr = np.asarray(good).copy()
    arr[10, 40, 3] = 128
    assert restyle.gate_background(Image.fromarray(arr))
