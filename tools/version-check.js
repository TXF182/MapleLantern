/* 灯台 MapleLantern — 版本源与文档自动校验
 * 用法：node tools/version-check.js
 * 退出码 0 = 六源一致；1 = 有漂移，逐条打印文件与期望值。
 */
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const boot = JSON.parse(read("src/boot.json"));
const v = String(boot.version);
const errors = [];

function expect(name, ok, detail) {
  if (!ok) errors.push(name + ": " + detail);
}

function matchVersion(file, re) {
  const m = read(file).match(re);
  return m ? m[1] : null;
}

expect("src/core.js", matchVersion("src/core.js", /var VERSION = "([^"]+)"/) === v, "VERSION 必须=" + v);
expect("src/dossier-core.js", matchVersion("src/dossier-core.js", /var VERSION = "([^"]+)"/) === v, "VERSION 必须=" + v);
expect("src/deco-core.js", matchVersion("src/deco-core.js", /var VERSION = "([^"]+)"/) === v, "VERSION 必须=" + v);

/* 图库包独立版本：未改图库时保持当前版本，不随本体升版。
   依赖下限写「图库真正需要的最低本体版本」，不能拿图库自己的版本去要求本体——
   图库 1.9.11 只需要带 pixelated 补丁的 1.9.10，硬写成 >=1.9.11 会让只装了
   1.9.10 本体的玩家装不上图库。因此这里校验：下限必须 <= 本体版本。 */
const pack = JSON.parse(read("imagepack/boot.json"));
const packVersion = String(pack.version);
expect("imagepack/boot.json", /^\d+\.\d+\.\d+$/.test(packVersion), "version 必须是 x.y.z，实际=" + packVersion);
const dep = (pack.dependenceInfo || []).find((d) => d.modName === "MapleLantern");
const depMin = dep && /^>=(\d+\.\d+\.\d+)$/.exec(dep.version);
const cmpNum = (a, b) => {
  const x = a.split(".").map(Number), y = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
};
expect("imagepack/boot.json", !!depMin, "MapleLantern 依赖必须写成 >=x.y.z");
expect("imagepack/boot.json", depMin && cmpNum(depMin[1], v) <= 0, "MapleLantern 依赖下限 " + (depMin && depMin[1]) + " 不能高于本体版本 " + v);
expect("imagepack/README.md", read("imagepack/README.md").includes("MapleLantern-ImagePack " + packVersion), "标题必须含 MapleLantern-ImagePack " + packVersion);

expect("README.md", read("README.md").includes("当前版本：**" + v + "**"), "当前版本必须=" + v);
expect("src/README.md", read("src/README.md").includes("MapleLantern " + v), "标题必须含 MapleLantern " + v);
expect("docs/FUNCTION-MATRIX.md", new RegExp("版本 \\*\\*" + v.replace(/\./g, "\\.") + "\\*\\*").test(read("docs/FUNCTION-MATRIX.md")), "顶部版本必须=" + v);
expect("docs/KNOWLEDGE-GRAPH.md", new RegExp("版本 \\*\\*" + v.replace(/\./g, "\\.") + "\\*\\*").test(read("docs/KNOWLEDGE-GRAPH.md")), "顶部版本必须=" + v);
expect("docs/UPSTREAM-MATRIX.md", read("docs/UPSTREAM-MATRIX.md").includes("MapleLantern " + v), "标题必须含 MapleLantern " + v);

if (errors.length) {
  console.error("VERSION CHECK FAIL");
  errors.forEach((e) => console.error("  - " + e));
  process.exit(1);
}
console.log("VERSION CHECK PASS " + v + " (六源 + 图库依赖 + 文档)");
