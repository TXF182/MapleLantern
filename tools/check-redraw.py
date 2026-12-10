#!/usr/bin/env python3
"""重绘一致性闸门：把新帧与旧帧的可见区做结构比对，低分判不合格。

用法：python3 tools/check-redraw.py <old.png> <new.png> [threshold]
输出：corr=<0..1> luma=<差异> hue=<主色差>  VERDICT
仅比较 x=32..247 / y=0..191 可见区，避免透明边干扰。
"""
import sys
import numpy as np
from PIL import Image

X0, X1, Y0, Y1 = 32, 248, 0, 192


def vis(path):
    im = Image.open(path).convert("RGB").crop((X0, Y0, X1, Y1))
    return np.asarray(im).astype(np.float64)


def norm_corr(a, b):
    a = a - a.mean()
    b = b - b.mean()
    d = (np.sqrt((a * a).sum()) * np.sqrt((b * b).sum()))
    return float((a * b).sum() / d) if d else 0.0


def hue_sig(arr):
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    s = r + g + b + 1e-6
    return np.stack([r / s, g / s, b / s], -1).reshape(-1, 3).mean(axis=0)


def main():
    old, new = vis(sys.argv[1]), vis(sys.argv[2])
    thr = float(sys.argv[3]) if len(sys.argv) > 3 else 0.15
    corr = norm_corr(old.mean(axis=2), new.mean(axis=2))
    luma = abs(float(old.mean()) - float(new.mean())) / 255
    hue = float(np.abs(hue_sig(old) - hue_sig(new)).sum())
    ok = corr >= thr and hue < 0.13 and luma < 0.12
    print(f"corr={corr:.3f} luma={luma:.3f} hue={hue:.3f} {'PASS' if ok else 'FAIL'}")


if __name__ == "__main__":
    main()
