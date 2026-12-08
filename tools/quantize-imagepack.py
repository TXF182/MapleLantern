#!/usr/bin/env python3
"""图库背景调色板量化（256 色，RGBA 调色板，保留逐像素 alpha）。

只处理 background1：这组图当前 121 张全部是二值 alpha（全透明或全不透明），
P 模式调色板能逐像素保留 alpha，不会像前景那样出现软边光晕。
foreground1 有 90–256 级 alpha，默认不处理；需要压前景时另做 alpha 感知方案。

用法（工程根目录）：
  python tools/quantize-imagepack.py            # 只体检，不写文件
  python tools/quantize-imagepack.py --apply    # 先备份，再替换 background1

质量门槛（任一不过整批中止，不落盘）：
  - 输出仍为 512×256、P 模式、调色板 ≤256 色
  - alpha 逐像素完全一致
  - 不透明像素 RGB PSNR ≥ 30 dB
"""
import argparse
import datetime as dt
import io
import json
import math
import os
import shutil
import sys
import zipfile

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TARGET = os.path.join(ROOT, "imagepack", "img", "decorations", "ml", "background1")
REPORT = os.path.join(ROOT, "dist", "imagepack-quant.json")
BACKUP_DIR = os.path.join(ROOT, "dist", "_archive")
COLORS = 256
MIN_PSNR = 30.0
WIDTH, HEIGHT = 512, 256


def score(original, encoded):
    back = Image.open(io.BytesIO(encoded)).convert("RGBA")
    a = np.asarray(original, dtype=np.int16)
    b = np.asarray(back, dtype=np.int16)
    alpha_diff = np.abs(a[..., 3] - b[..., 3])
    mask = a[..., 3] > 0
    if mask.any():
        diff = (a[..., :3] - b[..., :3])[mask].astype(np.float64)
        mse = float((diff ** 2).mean())
        psnr = 99.0 if mse == 0 else 10 * math.log10(255 * 255 / mse)
        rgb_max = int(np.abs(diff).max())
    else:
        psnr, rgb_max = 99.0, 0
    return back, psnr, rgb_max, int(alpha_diff.max()), int((alpha_diff > 0).sum())


def encode(im):
    q = im.quantize(colors=COLORS, method=Image.Quantize.FASTOCTREE)
    buf = io.BytesIO()
    q.save(buf, "PNG", optimize=True)
    return q, buf.getvalue()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true", help="备份后替换原图")
    ap.add_argument("--dir", default=TARGET, help="待处理目录（默认 background1）")
    args = ap.parse_args()

    files = sorted(f for f in os.listdir(args.dir) if f.lower().endswith(".png"))
    if not files:
        sys.exit("没有找到 PNG：" + args.dir)

    rows, total_old, total_new = [], 0, 0
    staging = os.path.join(ROOT, "dist", "_quant_staging")
    shutil.rmtree(staging, ignore_errors=True)
    os.makedirs(staging, exist_ok=True)

    failures = []
    for name in files:
        path = os.path.join(args.dir, name)
        with Image.open(path) as raw:
            im = raw.convert("RGBA")
        if im.size != (WIDTH, HEIGHT):
            failures.append("%s 尺寸 %s != %dx%d" % (name, im.size, WIDTH, HEIGHT))
            continue
        q, encoded = encode(im)
        back, psnr, rgb_max, alpha_max, alpha_bad = score(im, encoded)
        if q.mode != "P" or len(q.getpalette() or []) // 3 > COLORS:
            failures.append("%s 输出不是 ≤256 色 P 模式" % name)
        if alpha_max != 0:
            failures.append("%s alpha 最大偏差 %d，背景必须逐像素透明一致" % (name, alpha_max))
        if psnr < MIN_PSNR:
            failures.append("%s PSNR %.2f < %.1f" % (name, psnr, MIN_PSNR))
        with open(os.path.join(staging, name), "wb") as fh:
            fh.write(encoded)
        old_size, new_size = os.path.getsize(path), len(encoded)
        total_old += old_size
        total_new += new_size
        rows.append({
            "file": name, "old": old_size, "new": new_size,
            "psnr": round(psnr, 2), "rgb_max": rgb_max,
            "alpha_max": alpha_max, "alpha_bad": alpha_bad,
        })

    if failures:
        print("FAILED（未写入任何文件）")
        for line in failures[:12]:
            print("  -", line)
        shutil.rmtree(staging, ignore_errors=True)
        sys.exit(1)

    rows.sort(key=lambda r: r["psnr"])
    print("文件 %d 张；%.2f MB -> %.2f MB（%.1f%%），PSNR min/median %.2f / %.2f dB" % (
        len(rows), total_old / 1048576, total_new / 1048576,
        100 * total_new / total_old,
        rows[0]["psnr"], rows[len(rows) // 2]["psnr"]))
    print("最差：", ", ".join("%s %.2f dB" % (r["file"], r["psnr"]) for r in rows[:3]))

    if not args.apply:
        print("体检模式，未替换。确认后加 --apply。")
        shutil.rmtree(staging, ignore_errors=True)
        return

    os.makedirs(BACKUP_DIR, exist_ok=True)
    stamp = dt.datetime.now().strftime("%Y%m%d-%H%M%S")
    backup = os.path.join(BACKUP_DIR, "background1-pre-quant-%s.zip" % stamp)
    with zipfile.ZipFile(backup, "w", zipfile.ZIP_DEFLATED) as zf:
        for name in files:
            zf.write(os.path.join(args.dir, name), name)
    print("备份：", os.path.relpath(backup, ROOT))

    for name in files:
        shutil.copyfile(os.path.join(staging, name), os.path.join(args.dir, name))
    shutil.rmtree(staging, ignore_errors=True)

    os.makedirs(os.path.dirname(REPORT), exist_ok=True)
    with open(REPORT, "w", encoding="utf-8") as fh:
        json.dump({
            "generated": dt.datetime.now().isoformat(timespec="seconds"),
            "dir": os.path.relpath(args.dir, ROOT),
            "colors": COLORS, "min_psnr": MIN_PSNR,
            "old_bytes": total_old, "new_bytes": total_new,
            "backup": os.path.relpath(backup, ROOT),
            "files": rows,
        }, fh, ensure_ascii=False, indent=1)
    print("已替换 %d 张；报告 %s" % (len(files), os.path.relpath(REPORT, ROOT)))


if __name__ == "__main__":
    main()
