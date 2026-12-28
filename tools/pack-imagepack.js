/* 灯台布景图库 — 确定性打包（与 pack-image.ps1 等价，无 pwsh 环境下用 node 复刻）
 * 用法：node tools/pack-imagepack.js [--source imagepack] [--suffix ""] [--label decor] [--force]
 * 产物：dist/MapleLantern-ImagePack-<version>.mod.zip + SHA256-<label>.txt
 * 确定性：mtime 1980-01-01、正斜杠、deflate 最优、条目按相对路径 ordinal 排序；回读校验条目集合。
 */
"use strict";
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const argv = process.argv.slice(2);
const opt = (k, d) => {
  const i = argv.indexOf("--" + k);
  return i >= 0 ? argv[i + 1] : d;
};
const force = argv.includes("--force");
const source = opt("source", "imagepack");
const suffix = opt("suffix", "");
const label = opt("label", "decor");

const src = path.isAbsolute(source) ? source : path.join(ROOT, source);
const dist = path.join(ROOT, "dist");
if (!fs.existsSync(src)) throw new Error("缺少 imagepack 目录: " + src);
fs.mkdirSync(dist, { recursive: true });

const boot = JSON.parse(fs.readFileSync(path.join(src, "boot.json"), "utf8"));
const version = String(boot.version);
const out = path.join(dist, `MapleLantern-ImagePack-${version}${suffix}.mod.zip`);
if (fs.existsSync(out) && !force) throw new Error(`同名产物已存在：${out}。确认重打请加 --force`);

/* 收集文件：按 boot.imgFileList + boot.json + additionFile 白名单（正斜杠相对路径），
   ordinal 排序；不递归整目录，_draft/ 草稿与根下散落文件一律不入包。 */
const imgList = boot.imgFileList || [];
const extra = ["boot.json"].concat(boot.additionFile || []).filter(Boolean);
const names = Array.from(new Set(imgList.concat(extra)));
for (const rel of names) {
  if (rel.startsWith("_draft/")) throw new Error("草稿目录不得入包: " + rel);
  if (!fs.existsSync(path.join(src, rel))) throw new Error("白名单条目缺失: " + rel);
}
names.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

/* 打包断言（与 pack-image.ps1 对齐） */
if (!names.includes("boot.json")) throw new Error("boot.json 必须位于 zip 根目录");
const bg = imgList.filter((r) => r.startsWith("img/decorations/ml/background1/"));
const fg = imgList.filter((r) => r.startsWith("img/decorations/ml/foreground1/"));
if (bg.length !== 121) throw new Error("背景图条目数 " + bg.length + " != 121");
if (fg.length !== 121) throw new Error("前景图条目数 " + fg.length + " != 121");
if (bg.length + fg.length !== imgList.length) throw new Error("imgFileList 含背景/前景之外的路径");
const bgN = bg.map((r) => path.basename(r, ".png"));
const fgN = fg.map((r) => path.basename(r, ".png"));
if (bgN.sort().join("|") !== fgN.sort().join("|")) throw new Error("背景/前景文件名未一一对应");
for (const rel of imgList) {
  if (!rel.startsWith("img/decorations/ml/background1/") && !rel.startsWith("img/decorations/ml/foreground1/")) {
    throw new Error("图库路径越界: " + rel);
  }
}
if (names.length !== imgList.length + extra.length) {
  throw new Error(`imagepack 条目数 ${names.length} != 图 ${imgList.length} + 附加 ${extra.length}`);
}

/* CRC32 */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const DOS_TIME = 0;
const DOS_DATE = ((1980 - 1980) << 9) | (1 << 5) | 1; // 1980-01-01
/* 与 tools/pack.py 口径对齐：external_attr = 0o600 << 16（rw-------），
   create_system = 3（Unix）写进「version made by」高字节，跨平台打出同权限位、同哈希。 */
const EXTERNAL_ATTR = 0o600 << 16;
const CREATE_SYSTEM = 3;

const locals = [];
const centrals = [];
let offset = 0;

for (const rel of names) {
  const data = fs.readFileSync(path.join(src, rel));
  const crc = crc32(data);
  const compressed = zlib.deflateRawSync(data, { level: 9 });
  const nameBuf = Buffer.from(rel, "utf8");

  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(0, 6);
  local.writeUInt16LE(8, 8); // deflate
  local.writeUInt16LE(DOS_TIME, 10);
  local.writeUInt16LE(DOS_DATE, 12);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(compressed.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(nameBuf.length, 26);
  local.writeUInt16LE(0, 28);

  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE((CREATE_SYSTEM << 8) | 20, 4); // version made by
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(0, 8);
  central.writeUInt16LE(8, 10);
  central.writeUInt16LE(DOS_TIME, 12);
  central.writeUInt16LE(DOS_DATE, 14);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(compressed.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(nameBuf.length, 28);
  central.writeUInt16LE(0, 30);
  central.writeUInt16LE(0, 32);
  central.writeUInt16LE(0, 34);
  central.writeUInt16LE(0, 36);
  central.writeUInt32LE(EXTERNAL_ATTR, 38);
  central.writeUInt32LE(offset, 42);

  locals.push(local, nameBuf, compressed);
  centrals.push(central, nameBuf);
  offset += local.length + nameBuf.length + compressed.length;
}

const centralStart = offset;
let centralSize = 0;
const centralBufs = [];
for (const c of centrals) { centralBufs.push(c); centralSize += c.length; }

const eocd = Buffer.alloc(22);
eocd.writeUInt32LE(0x06054b50, 0);
eocd.writeUInt16LE(0, 4);
eocd.writeUInt16LE(0, 6);
eocd.writeUInt16LE(names.length, 8);
eocd.writeUInt16LE(names.length, 10);
eocd.writeUInt32LE(centralSize, 12);
eocd.writeUInt32LE(centralStart, 16);
eocd.writeUInt16LE(0, 20);

const zip = Buffer.concat([...locals, ...centralBufs, eocd]);
fs.writeFileSync(out, zip);

/* 回读校验：纯 JS 解析中央目录（不依赖系统 unzip，Windows/Linux 通用） */
function readZipEntries(buf) {
  let i = buf.length - 22;
  while (i >= 0 && buf.readUInt32LE(i) !== 0x06054b50) i--;
  if (i < 0) throw new Error("回读失败：找不到 EOCD");
  const total = buf.readUInt16LE(i + 10);
  let p = buf.readUInt32LE(i + 16);
  const out = [];
  for (let n = 0; n < total; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("回读失败：中央目录损坏 @" + p);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    out.push(buf.toString("utf8", p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}
const listed = readZipEntries(zip);
if (!listed.includes("boot.json")) throw new Error("回读失败：根目录没有 boot.json");
if (listed.length !== names.length) throw new Error(`回读失败：条目数量 ${listed.length} != ${names.length}`);
const diff = listed.slice().sort().join("|") !== names.slice().sort().join("|");
if (diff) throw new Error("回读失败：条目集合与 imagepack 不一致");
for (const e of listed) {
  if (e.includes("\\")) throw new Error("回读失败：条目含反斜杠 " + e);
  if (e.includes("..")) throw new Error("回读失败：路径穿越 " + e);
}

const sha = crypto.createHash("sha256").update(zip).digest("hex");
const size = zip.length;
const lines = [
  `file: ${path.basename(out)}`,
  `sha256: ${sha}`,
  `bytes: ${size}`,
  `entries: ${listed.length}`,
  `images: ${imgList.length}`,
  `source: ${source}`,
  "built: deterministic (mtime 1980-01-01, forward slashes)",
];
fs.writeFileSync(path.join(dist, `SHA256-${label}.txt`), lines.join("\n") + "\n", { encoding: "utf8" });

console.log(`打包完成: ${out}`);
console.log(`SHA256: ${sha}`);
console.log(`条目: ${listed.length} / 图: ${imgList.length} / 体积: ${size} B`);
