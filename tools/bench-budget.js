/* 灯台 MapleLantern — 启动负载预算门禁（gzip，字节）
 *
 * 为什么按 boot.json 统计：玩家真正下载/解析的是 scriptFileList + styleFileList，
 * 仓库里未被 boot 引用的文件不计入。数字取 gzip -9，与浏览器传输口径接近。
 *
 * 用法：
 *   node tools/bench-budget.js          # 只看表
 *   node tools/bench-budget.js --check  # 超预算即非零退出（CI / 发布前）
 *
 * 预算来源：2.1.0 实测值 + 约 8% 余量。只允许涨在明处——要抬预算，
 * 必须在本文件写清抬的理由，而不是把数字悄悄改大。
 */
"use strict";
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src");

const BUDGET = {
  total: 322000,      // 2.1.0 实测 299,412
  js: 217000,         // 实测 200,753
  css: 107000,        // 实测 98,659
  file: 74000         // 单文件上限，实测最大 maplelantern-native.js 67,157
};

function gz(file) {
  return zlib.gzipSync(fs.readFileSync(path.join(SRC, file)), { level: 9 }).length;
}

function main() {
  const boot = JSON.parse(fs.readFileSync(path.join(SRC, "boot.json"), "utf8"));
  /* scriptFileList_inject_early 先于 SugarCube 注入，同样计入启动负载 */
  const js = (boot.scriptFileList || []).concat(boot.scriptFileList_inject_early || [])
    .map((f) => ({ file: f, size: gz(f) }));
  const css = (boot.styleFileList || []).map((f) => ({ file: f, size: gz(f) }));
  const sum = (list) => list.reduce((n, x) => n + x.size, 0);
  const total = sum(js) + sum(css);

  const rows = js.concat(css).sort((a, b) => b.size - a.size);
  const fmt = (n) => String(n).padStart(7);
  for (const row of rows) {
    const over = row.size > BUDGET.file;
    const left = BUDGET.file - row.size;
    console.log((over ? "OVER" : "ok  ").padEnd(5) + fmt(row.size) + " / " + fmt(BUDGET.file) +
      " 余 " + String(left).padStart(7) + "  " + row.file);
  }
  console.log("-".repeat(64));
  const jsSum = sum(js), cssSum = sum(css);
  console.log("js  " + fmt(jsSum) + " / " + fmt(BUDGET.js) + " 余 " + String(BUDGET.js - jsSum).padStart(7));
  console.log("css " + fmt(cssSum) + " / " + fmt(BUDGET.css) + " 余 " + String(BUDGET.css - cssSum).padStart(7));
  console.log("all " + fmt(total) + " / " + fmt(BUDGET.total) + " 余 " + String(BUDGET.total - total).padStart(7));

  const over = [];
  if (sum(js) > BUDGET.js) { over.push("js 总量超预算"); }
  if (sum(css) > BUDGET.css) { over.push("css 总量超预算"); }
  if (total > BUDGET.total) { over.push("启动负载总量超预算"); }
  for (const row of rows) {
    if (row.size > BUDGET.file) { over.push(row.file + " 单文件超预算"); }
  }
  if (!over.length) {
    console.log("BUDGET PASS " + total + " B");
    return 0;
  }
  over.forEach((m) => console.log("BUDGET FAIL " + m));
  return 1;
}

const code = main();
if (process.argv.includes("--check") && code !== 0) { process.exit(code); }
