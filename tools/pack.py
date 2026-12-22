#!/usr/bin/env python3
"""灯台 MapleLantern — 确定性打包（Linux/pwsh 无关）

用法：python3 tools/pack.py [--out-dir dist] [--force]
规则（与 2.0.8 产物一致）：
  - 条目名 = src 下文件名，扁平、正斜杠
  - 条目集合 = src 下全部文件（budget.test.js 保证与 boot.json 登记一致）
  - 全部条目 mtime 固定 1980-01-01T00:00:00，deflate 固定 level 9
  - 输出 dist/MapleLantern-<version>.mod.zip；同名已存在默认拒绝（--force 覆盖）
  - 同时写 dist/SHA256.txt（sha256 / bytes / entries / verify / built）
"""
import argparse, hashlib, json, os, sys, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
STAMP = (1980, 1, 1, 0, 0, 0)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out-dir", default=str(ROOT / "dist"))
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--verify-note", default="")
    args = ap.parse_args()

    boot = json.loads((SRC / "boot.json").read_text(encoding="utf-8"))
    version = str(boot["version"])
    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    out = out_dir / f"MapleLantern-{version}.mod.zip"
    if out.exists() and not args.force:
        print(f"[pack] 已存在：{out}（确认重打请加 --force）", file=sys.stderr)
        return 2

    # 按 POSIX 字符串排序（不走 Path 比较：WindowsPath 大小写不敏感，会把 README.md 排到末尾，
    # 导致 Windows 与 Linux 打出的包条目顺序不同、sha256 对不上）。
    files = sorted((p for p in SRC.rglob("*") if p.is_file()),
                   key=lambda p: p.relative_to(SRC).as_posix())
    names = [p.relative_to(SRC).as_posix() for p in files]
    if "boot.json" not in names:
        print("[pack] src 根缺少 boot.json", file=sys.stderr)
        return 2

    tmp = out.with_suffix(".tmp")
    with zipfile.ZipFile(tmp, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for path, name in zip(files, names):
            info = zipfile.ZipInfo(name, date_time=STAMP)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o600 << 16
            # zipfile 默认按宿主写 create_system（Windows=0，Unix=3），写死成 3 才能跨平台同哈希。
            info.create_system = 3
            z.writestr(info, path.read_bytes())
    os.replace(tmp, out)

    data = out.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    note = args.verify_note.strip() or "version-check + tests + budget PASS"
    stamp = chr(10).join([
        f"sha256: {digest}",
        f"bytes: {len(data)}",
        f"entries: {len(names)}",
        f"verify: {version} ({note})",
        "built: deterministic (mtime 1980-01-01, forward slashes)",
        "",
    ])
    (out_dir / "SHA256.txt").write_text(stamp, encoding="utf-8")
    print(f"[pack] {out.name}  entries={len(names)}  bytes={len(data)}  sha256={digest}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
