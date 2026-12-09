#!/usr/bin/env python3
"""统一 background1 的像素风语言：把写实/插画场景压成 2D 软像素块面。

路线说明（已在样板上验证）：当前文生模型无法直出像素风，故对写实图做
程序化像素化——裁出内容区 -> 最近邻缩到小分辨率形成大像素 -> 限色板
Floyd-Steinberg 抖动 -> 最近邻放大回内容矩形 -> 贴回 512x256 双帧。

画布口径（与 docs/background-style/validate_background.py 一致）：
  - 512x256 RGBA，两帧逐像素一致；二值 alpha（0/255）
  - 内容矩形 x=32..247, y=0..193（216x194）；矩形外 alpha=0、RGB=0
  - 满幅图（alpha 全 255）取中心 216x194；留边图直接取内容矩形

用法（工程根目录）：
  python tools/pixelize-backgrounds.py                 # 体检，不落盘
  python tools/pixelize-backgrounds.py --only list.txt  # 只处理名单
  python tools/pixelize-backgrounds.py --apply         # 备份后写回 background1

名单文件：每行一个 stem（不带 .png），# 开头为注释。

质量门槛（任一不过整批中止，不落盘）：
  - 输出 512x256 RGBA、二值 alpha、内容矩形外无像素、两帧一致
  - 不透明像素色板 <= COLORS（默认 32）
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
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TARGET = os.path.join(ROOT, "imagepack", "img", "decorations", "ml", "background1")
REPORT = os.path.join(ROOT, "dist", "imagepack-pixelize.json")
BACKUP_DIR = os.path.join(ROOT, "dist", "_archive")

FRAME_W, FRAME_H = 256, 256
CONTENT_X0, CONTENT_X1 = 32, 248
CONTENT_Y0, CONTENT_Y1 = 0, 194
CONTENT_W = CONTENT_X1 - CONTENT_X0   # 216
CONTENT_H = CONTENT_Y1 - CONTENT_Y0   # 194

# 样板对比：128x115/32 粗颗粒复古像素、与软像素分裂；192x172/48 有二次缩放
# 压缩感；216x194 为内容矩形原生分辨率（不二次缩放）、64 色渐变顺，清晰度与
# 软像素画风的平衡点。80 色偏写实、滑出像素风，弃用。
DEFAULT_RES = (216, 194)
DEFAULT_COLORS = 64


def load_only(path):
    names = []
    with open(path, encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if line and not line.startswith("#"):
                names.append(line)
    return names


def pixelize(f0: Image.Image, res, colors) -> Image.Image:
    """把单张 256x256 左帧压成规范内容矩形像素帧，返回 256x256 RGBA。"""
    arr = np.asarray(f0)
    full_bleed = bool((arr[:, :, 3] == 255).all())

    if full_bleed:
        # 满幅：取中心 216x194，避免把四周空白/边墙塞进内容区。
        cx = (FRAME_W - CONTENT_W) // 2
        cy = (FRAME_H - CONTENT_H) // 2
        crop = f0.crop((cx, cy, cx + CONTENT_W, cy + CONTENT_H))
    else:
        crop = f0.crop((CONTENT_X0, CONTENT_Y0, CONTENT_X1, CONTENT_Y1))

    crop_rgb = crop.convert("RGB")
    small = crop_rgb.resize(res, Image.NEAREST)
    q = small.quantize(colors=colors, method=Image.Quantize.FASTOCTREE,
                        dither=Image.Dither.FLOYDSTEINBERG)
    big = q.resize((CONTENT_W, CONTENT_H), Image.NEAREST).convert("RGBA")

    # 二值 alpha：沿用裁剪区原始 alpha 的阈值，透明处 RGB 清零。
    ca = np.asarray(crop)[:, :, 3]
    big_arr = np.asarray(big).copy()
    big_arr[:, :, 3] = np.where(ca > 0, 255, 0).astype(np.uint8)
    big_arr[big_arr[:, :, 3] == 0] = 0

    frame = Image.new("RGBA", (FRAME_W, FRAME_H), (0, 0, 0, 0))
    frame.paste(Image.fromarray(big_arr), (CONTENT_X0, CONTENT_Y0))

    sheet = Image.new("RGBA", (FRAME_W * 2, FRAME_H), (0, 0, 0, 0))
    sheet.paste(frame, (0, 0))
    sheet.paste(frame, (FRAME_W, 0))
    return sheet


def gate(im: Image.Image) -> list:
    """跑背景规范硬性门禁，返回错误列表（空=通过）。"""
    errs = []
    if im.size != (512, 256):
        errs.append(f"size {im.size} != (512, 256)")
        return errs
    a = np.asarray(im)
    alpha = a[:, :, 3]
    if np.any((alpha != 0) & (alpha != 255)):
        errs.append("soft alpha present")
    outside = np.zeros((FRAME_H, FRAME_W), dtype=bool)
    outside[CONTENT_Y0:CONTENT_Y1, :CONTENT_X0] = True
    outside[CONTENT_Y0:CONTENT_Y1, CONTENT_X1:FRAME_W] = True
    outside[CONTENT_Y1:, :] = True
    if (alpha[:, :FRAME_W][outside] > 0).any():
        errs.append("px outside content rect (frame0)")
    if not np.array_equal(a[:, :FRAME_W, :], a[:, FRAME_W:, :]):
        errs.append("frames differ")
    opaque = alpha[:, :FRAME_W] == 255
    colors = int(np.unique(a[:, :FRAME_W, :3][opaque], axis=0).shape[0]) if opaque.any() else 0
    if colors > DEFAULT_COLORS:
        errs.append(f"palette {colors} > {DEFAULT_COLORS}")
    return errs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true", help="备份后替换原图")
    ap.add_argument("--src-dir", default=TARGET, help="输入目录（默认 background1；重制时可指向备份源图）")
    ap.add_argument("--only", help="名单文件（每行一个 stem）")
    ap.add_argument("--colors", type=int, default=DEFAULT_COLORS)
    ap.add_argument("--res", default="%dx%d" % DEFAULT_RES,
                    help="像素化小分辨率，如 128x115")
    args = ap.parse_args()

    res = tuple(int(x) for x in args.res.lower().split("x"))
    if len(res) != 2:
        sys.exit("--res 需为 WxH")

    if args.only:
        stems = set(load_only(args.only))
        files = [s + ".png" for s in sorted(stems)]
    else:
        files = sorted(f for f in os.listdir(TARGET) if f.lower().endswith(".png"))

    rows, failures, total_old, total_new = [], [], 0, 0
    staging = os.path.join(ROOT, "dist", "_pixelize_staging")
    shutil.rmtree(staging, ignore_errors=True)
    os.makedirs(staging, exist_ok=True)

    for name in files:
        path = os.path.join(args.src_dir, name)
        if not os.path.exists(path):
            failures.append(f"{name}: 不存在")
            continue
        with Image.open(path) as raw:
            f0 = raw.convert("RGBA").crop((0, 0, FRAME_W, FRAME_H))
        out = pixelize(f0, res, args.colors)
        errs = gate(out)
        if errs:
            failures.append(f"{name}: " + "; ".join(errs))
            continue
        old_size = os.path.getsize(path)
        buf = io.BytesIO()
        out.save(buf, "PNG", optimize=True)
        encoded = buf.getvalue()
        new_size = len(encoded)
        total_old += old_size
        total_new += new_size
        a = np.asarray(out)[:, :FRAME_W]
        opaque = a[:, :, 3] == 255
        colors = int(np.unique(a[:, :, :3][opaque], axis=0).shape[0]) if opaque.any() else 0
        rows.append({"file": name, "old": old_size, "new": new_size,
                     "colors": colors})
        with open(os.path.join(staging, name), "wb") as fh:
            fh.write(encoded)

    if failures:
        print("FAILED（未写入任何文件）")
        for line in failures[:15]:
            print("  -", line)
        shutil.rmtree(staging, ignore_errors=True)
        sys.exit(1)

    print("文件 %d 张；%.2f MB -> %.2f MB（%.1f%%），色板 %d 色" % (
        len(rows), total_old / 1048576, total_new / 1048576,
        100 * total_new / total_old, args.colors))

    if not args.apply:
        print("体检模式，未替换。样板确认后加 --apply。")
        shutil.rmtree(staging, ignore_errors=True)
        return

    os.makedirs(BACKUP_DIR, exist_ok=True)
    stamp = dt.datetime.now().strftime("%Y%m%d-%H%M%S")
    backup = os.path.join(BACKUP_DIR, "background1-pre-pixel-%s.zip" % stamp)
    with zipfile.ZipFile(backup, "w", zipfile.ZIP_DEFLATED) as zf:
        for name in files:
            zf.write(os.path.join(TARGET, name), name)
    print("备份：", os.path.relpath(backup, ROOT))

    for name in files:
        shutil.copyfile(os.path.join(staging, name), os.path.join(TARGET, name))
    shutil.rmtree(staging, ignore_errors=True)

    os.makedirs(os.path.dirname(REPORT), exist_ok=True)
    with open(REPORT, "w", encoding="utf-8") as fh:
        json.dump({
            "generated": dt.datetime.now().isoformat(timespec="seconds"),
            "res": list(res), "colors": args.colors,
            "old_bytes": total_old, "new_bytes": total_new,
            "backup": os.path.relpath(backup, ROOT),
            "files": rows,
        }, fh, ensure_ascii=False, indent=1)
    print("已替换 %d 张；报告 %s" % (len(rows), os.path.relpath(REPORT, ROOT)))


if __name__ == "__main__":
    main()
