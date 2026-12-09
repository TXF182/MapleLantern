#!/usr/bin/env python3
"""图片清晰度 / 像素感重制：统一 background1 与 foreground1 的像素网格与色彩。

设计口径（2026-12-10，样板见 dist/restyle-preview.png）：
  - 像素网格：内容宽度的 2/3。背景内容 216 宽 -> 144x129；前景帧 256 宽 -> 170x129。
    比原生 216 粗一档，块面明确；再粗一档（108/128）会吃掉室内细节，弃用。
  - 颜色：56 色，中位切分、**关闭抖动**。原管线 64 色 Floyd–Steinberg 会在
    平涂区撒噪点，正是"发灰、糊"的一半来源。
  - 调色：自适应而非固定倍率。目标饱和度 0.42（背景）/0.40（前景），
    目标对比 std 0.19/0.18，倍率夹在 [1, 1.7]/[1, 1.22]，
    避免把本来就鲜艳的图推到溢出，也避免把夜景提亮。
  - 锐度：在 2/3 小图上做 UnsharpMask(radius=1.0)，量化前锐化，边缘才不糊。
  - Alpha：背景二值 alpha 原样保留；前景原 alpha 逐像素保留（软边留给合成），
    只重写 RGB。透明像素 RGB 一律清零（防白边）。

画布口径与 docs/background-style、docs/foreground-style 的校验脚本一致：
  512x256 RGBA，左右两帧逐像素一致；背景内容矩形 x=32..247 / y=0..193，
  矩形外 alpha=0；前景角色安全区 x=86..237 alpha 必须为 0，不透明占比 <=30%。

用法（工程根目录）：
  python tools/restyle-imagepack.py                  # 体检，不落盘
  python tools/restyle-imagepack.py --apply          # 备份后写回两个目录
  python tools/restyle-imagepack.py --kind background --only list.txt --apply
"""
import argparse
import datetime as dt
import io
import json
import os
import shutil
import sys
import zipfile

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BG_DIR = os.path.join(ROOT, "imagepack", "img", "decorations", "ml", "background1")
FG_DIR = os.path.join(ROOT, "imagepack", "img", "decorations", "ml", "foreground1")
REPORT = os.path.join(ROOT, "dist", "imagepack-restyle.json")
BACKUP_DIR = os.path.join(ROOT, "dist", "_archive")

FRAME = 256
BG_CONTENT = (32, 0, 248, 194)          # x0,y0,x1,y1
BG_CW, BG_CH = BG_CONTENT[2] - BG_CONTENT[0], BG_CONTENT[3] - BG_CONTENT[1]
FG_SAFE = (86, 238)                     # 角色安全区（左闭右开）
FG_MAX_OPAQUE = 0.30

# 网格与调色档位（按内容宽度 2/3 折算）
BG_RES = (144, 129)
FG_RES = (170, 129)
BG_COLORS = FG_COLORS = 56
BG_SAT, BG_CONTRAST, BG_USM = 0.42, 0.19, 120
FG_SAT, FG_CONTRAST, FG_USM = 0.40, 0.18, 110


def _resize_rgba(im: Image.Image, res) -> Image.Image:
    """预乘 alpha 后 BOX 缩放，回来再去预乘，避免边缘发黑。"""
    a = np.asarray(im, dtype=np.float32) / 255.0
    alpha = a[..., 3:4]
    pm = a[..., :3] * alpha
    pm_s = np.asarray(
        Image.fromarray((pm * 255).astype(np.uint8)).resize(res, Image.BOX),
        dtype=np.float32) / 255.0
    al_s = np.asarray(
        Image.fromarray((alpha[..., 0] * 255).astype(np.uint8)).resize(res, Image.BOX),
        dtype=np.float32) / 255.0
    rgb = np.clip(pm_s / np.maximum(al_s[..., None], 1e-3), 0, 1)
    return Image.fromarray((rgb * 255).astype(np.uint8)), al_s


def _grade(rgb: Image.Image, sat_target: float, con_target: float, usm: int):
    arr = np.asarray(rgb, dtype=np.float32) / 255.0
    mx, mn = arr.max(2), arr.min(2)
    sat = float(np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0).mean())
    sat_f = float(np.clip(sat_target / max(sat, 1e-3), 1.0, 1.7))
    out = ImageEnhance.Color(rgb).enhance(sat_f)

    std = float((np.asarray(out, dtype=np.float32) / 255.0).std())
    con_f = float(np.clip(con_target / max(std, 1e-3), 1.0, 1.22))
    mean0 = float((np.asarray(out, dtype=np.float32) / 255.0).mean())
    out = ImageEnhance.Contrast(out).enhance(con_f)
    # 对比会把 0.5 以上的亮部继续推亮（白墙/雪景会发飘），按原均值回拉一次。
    mean1 = float((np.asarray(out, dtype=np.float32) / 255.0).mean())
    if mean0 > 0.01 and mean1 > 0.01:
        gain = float(np.clip(mean0 / mean1, 0.90, 1.10))
        out = Image.fromarray(np.clip(np.asarray(out, dtype=np.float32) * gain, 0, 255).astype(np.uint8))
    if usm:
        out = out.filter(ImageFilter.UnsharpMask(radius=1.0, percent=usm, threshold=2))
    return out, sat, sat_f, std, con_f


def _quantize(small: Image.Image, res, colors: int) -> Image.Image:
    q = small.quantize(colors=colors, method=Image.Quantize.MEDIANCUT,
                       dither=Image.Dither.NONE)
    return q.convert("RGB")


def _stats(im: Image.Image):
    a = np.asarray(im, dtype=np.float32) / 255.0
    mask = a[..., 3] > 0
    if not mask.any():
        return {"sat": 0.0, "lum": 0.0, "std": 0.0, "edge": 0.0, "colors": 0}
    rgb = a[..., :3][mask]
    mx, mn = rgb.max(1), rgb.min(1)
    sat = float(np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0).mean())
    g = np.asarray(im.convert("L"), dtype=np.float32)
    gx = np.abs(np.diff(g, axis=1)).mean()
    gy = np.abs(np.diff(g, axis=0)).mean()
    colors = int(np.unique((rgb * 255).astype(np.uint8), axis=0).shape[0])
    return {"sat": round(sat, 3), "lum": round(float(rgb.mean()), 3),
            "std": round(float(rgb.std()), 3), "edge": round(float((gx + gy) / 2 / 255), 4),
            "colors": colors}


def restyle_background(im: Image.Image, res=BG_RES, colors=BG_COLORS):
    """单帧 256x256 -> 512x256 双帧背景。"""
    a = np.asarray(im.convert("RGBA"))
    full_bleed = bool((a[:, :, 3] == 255).all())
    if full_bleed:
        cx = (FRAME - BG_CW) // 2
        cy = (FRAME - BG_CH) // 2
        crop = im.crop((cx, cy, cx + BG_CW, cy + BG_CH))
    else:
        crop = im.crop(BG_CONTENT)
    crop = crop.convert("RGBA")

    small_rgb, _ = _resize_rgba(crop, res)
    graded, sat0, sat_f, std0, con_f = _grade(small_rgb, BG_SAT, BG_CONTRAST, BG_USM)
    big = _quantize(graded, res, colors).resize((BG_CW, BG_CH), Image.NEAREST)

    src_alpha = np.asarray(crop)[:, :, 3]
    arr = np.dstack([np.asarray(big), np.where(src_alpha > 0, 255, 0).astype(np.uint8)])
    arr[arr[:, :, 3] == 0] = 0

    frame = Image.new("RGBA", (FRAME, FRAME), (0, 0, 0, 0))
    frame.paste(Image.fromarray(arr), (BG_CONTENT[0], BG_CONTENT[1]))
    sheet = Image.new("RGBA", (FRAME * 2, FRAME), (0, 0, 0, 0))
    sheet.paste(frame, (0, 0))
    sheet.paste(frame, (FRAME, 0))
    meta = {"sat0": round(sat0, 3), "sat_f": round(sat_f, 2),
            "std0": round(std0, 3), "con_f": round(con_f, 2)}
    return sheet, meta


def restyle_foreground(im: Image.Image, res=FG_RES, colors=FG_COLORS):
    """单帧 256x256 -> 512x256 双帧前景；alpha 原样保留。"""
    frame = im.convert("RGBA").crop((0, 0, FRAME, FRAME))
    small_rgb, _ = _resize_rgba(frame, res)
    graded, sat0, sat_f, std0, con_f = _grade(small_rgb, FG_SAT, FG_CONTRAST, FG_USM)
    big = _quantize(graded, res, colors).resize((FRAME, FRAME), Image.NEAREST)

    src_alpha = np.asarray(frame)[:, :, 3]
    arr = np.dstack([np.asarray(big), src_alpha])
    arr[arr[:, :, 3] == 0] = 0

    sheet = Image.new("RGBA", (FRAME * 2, FRAME), (0, 0, 0, 0))
    sheet.paste(Image.fromarray(arr), (0, 0))
    sheet.paste(Image.fromarray(arr), (FRAME, 0))
    meta = {"sat0": round(sat0, 3), "sat_f": round(sat_f, 2),
            "std0": round(std0, 3), "con_f": round(con_f, 2)}
    return sheet, meta


def gate_background(im: Image.Image, colors=BG_COLORS):
    errs = []
    if im.size != (512, 256):
        return ["size %s != (512, 256)" % (im.size,)]
    a = np.asarray(im)
    alpha = a[:, :, 3]
    if np.any((alpha != 0) & (alpha != 255)):
        errs.append("soft alpha present")
    outside = np.ones((FRAME, FRAME), dtype=bool)
    outside[BG_CONTENT[1]:BG_CONTENT[3], BG_CONTENT[0]:BG_CONTENT[2]] = False
    if (alpha[:, :FRAME][outside] > 0).any():
        errs.append("px outside content rect")
    if not np.array_equal(a[:, :FRAME, :], a[:, FRAME:, :]):
        errs.append("frames differ")
    opaque = alpha[:, :FRAME] == 255
    n = int(np.unique(a[:, :FRAME, :3][opaque], axis=0).shape[0]) if opaque.any() else 0
    if n > colors:
        errs.append("palette %d > %d" % (n, colors))
    if opaque.any() and np.any(a[:, :FRAME, :3][alpha[:, :FRAME] == 0] != 0):
        errs.append("transparent px carry RGB")
    return errs


def gate_foreground(im: Image.Image, colors=FG_COLORS):
    errs = []
    if im.size != (512, 256):
        return ["size %s != (512, 256)" % (im.size,)]
    a = np.asarray(im)
    if not np.array_equal(a[:, :FRAME, :], a[:, FRAME:, :]):
        errs.append("frames differ")
    for off, label in ((0, "L"), (FRAME, "R")):
        alpha = a[:, off:off + FRAME, 3]
        if alpha[:, FG_SAFE[0]:FG_SAFE[1]].max() != 0:
            errs.append("%s: safe zone not empty" % label)
        if (alpha == 0).any() and np.any(a[:, off:off + FRAME, :3][alpha == 0] != 0):
            errs.append("%s: transparent px carry RGB" % label)
        ratio = float((alpha == 255).sum()) / float(FRAME * FRAME)
        if ratio > FG_MAX_OPAQUE:
            errs.append("%s: opaque %.2f > %.2f" % (label, ratio, FG_MAX_OPAQUE))
        opaque = alpha == 255
        n = int(np.unique(a[:, off:off + FRAME, :3][opaque], axis=0).shape[0]) if opaque.any() else 0
        if n > colors:
            errs.append("%s: palette %d > %d" % (label, n, colors))
    return errs


def _names(kind_dir, only):
    if only:
        with open(only, encoding="utf-8") as fh:
            stems = {ln.strip() for ln in fh if ln.strip() and not ln.strip().startswith("#")}
        return [s + ".png" for s in sorted(stems)]
    return sorted(f for f in os.listdir(kind_dir) if f.lower().endswith(".png"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--kind", choices=["background", "foreground", "both"], default="both")
    ap.add_argument("--only", help="名单文件，每行一个 stem")
    args = ap.parse_args()

    plan = []
    if args.kind in ("background", "both"):
        plan.append(("background", BG_DIR, restyle_background, gate_background))
    if args.kind in ("foreground", "both"):
        plan.append(("foreground", FG_DIR, restyle_foreground, gate_foreground))

    staging = os.path.join(ROOT, "dist", "_restyle_staging")
    shutil.rmtree(staging, ignore_errors=True)
    os.makedirs(staging, exist_ok=True)

    report = {"generated": dt.datetime.now().isoformat(timespec="seconds"),
              "bg_res": list(BG_RES), "fg_res": list(FG_RES),
              "colors": BG_COLORS, "kinds": {}}
    failures = []
    for kind, src, fn, gate in plan:
        rows, before, after = [], 0, 0
        for name in _names(src, args.only):
            path = os.path.join(src, name)
            with Image.open(path) as raw:
                im = raw.convert("RGBA").crop((0, 0, FRAME, FRAME))
            old = _stats(im)
            out, meta = fn(im)
            errs = gate(out)
            if errs:
                failures.append("%s/%s: %s" % (kind, name, "; ".join(errs)))
                continue
            new = _stats(out.crop((0, 0, FRAME, FRAME)))
            buf = io.BytesIO()
            out.save(buf, "PNG", optimize=True)
            data = buf.getvalue()
            before += os.path.getsize(path)
            after += len(data)
            row = {"file": name, "old_bytes": os.path.getsize(path), "new_bytes": len(data),
                   "old": old, "new": new}
            row.update(meta)
            rows.append(row)
            out_dir = os.path.join(staging, kind)
            os.makedirs(out_dir, exist_ok=True)
            with open(os.path.join(out_dir, name), "wb") as fh:
                fh.write(data)
        report["kinds"][kind] = {"count": len(rows), "old_bytes": before,
                                 "new_bytes": after, "files": rows}

    if failures:
        print("FAILED（未写入任何文件）")
        for line in failures[:15]:
            print("  -", line)
        shutil.rmtree(staging, ignore_errors=True)
        sys.exit(1)

    for kind, src, _, _ in plan:
        d = report["kinds"][kind]
        sat0 = np.mean([r["old"]["sat"] for r in d["files"]])
        sat1 = np.mean([r["new"]["sat"] for r in d["files"]])
        edge0 = np.mean([r["old"]["edge"] for r in d["files"]])
        edge1 = np.mean([r["new"]["edge"] for r in d["files"]])
        d["avg_sat"] = [round(float(sat0), 3), round(float(sat1), 3)]
        d["avg_edge"] = [round(float(edge0), 4), round(float(edge1), 4)]
        print("%-10s %3d 张  饱和 %.3f -> %.3f  |  边缘密度 %.4f -> %.4f  |  %.2f MB -> %.2f MB"
              % (kind, d["count"], sat0, sat1, edge0, edge1,
                 d["old_bytes"] / 1048576, d["new_bytes"] / 1048576))

    if not args.apply:
        print("体检模式，未替换。加 --apply 落盘。")
        shutil.rmtree(staging, ignore_errors=True)
        return

    os.makedirs(BACKUP_DIR, exist_ok=True)
    stamp = dt.datetime.now().strftime("%Y%m%d-%H%M%S")
    for kind, src, _, _ in plan:
        names = [r["file"] for r in report["kinds"][kind]["files"]]
        backup = os.path.join(BACKUP_DIR, "%s-pre-restyle-%s.zip" % (kind, stamp))
        with zipfile.ZipFile(backup, "w", zipfile.ZIP_DEFLATED) as zf:
            for n in names:
                zf.write(os.path.join(src, n), n)
        report["kinds"][kind]["backup"] = os.path.relpath(backup, ROOT)
        for n in names:
            shutil.copyfile(os.path.join(staging, kind, n), os.path.join(src, n))
        print("已替换 %s %d 张；备份 %s" % (kind, len(names), os.path.relpath(backup, ROOT)))
    shutil.rmtree(staging, ignore_errors=True)

    os.makedirs(os.path.dirname(REPORT), exist_ok=True)
    with open(REPORT, "w", encoding="utf-8") as fh:
        json.dump(report, fh, ensure_ascii=False, indent=1)
    print("报告", os.path.relpath(REPORT, ROOT))


if __name__ == "__main__":
    main()
