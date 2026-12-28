#!/usr/bin/env node
/* ============================================================================
 * 灯台 MapleLantern — CSS 未引用 class 静态扫描（P2，只报警不 FAIL）
 *
 * 口径（可复查）：
 *   1. 提取 src/*.css 选择器里灯台前缀 class（ml-/is-/bn-/dol-/fa-）；
 *   2. 收集 src/*.js 三引号字符串字面量里的 class token；
 *   3. 动态拼接豁免：JS 中出现 "<前缀>" + 形式的前缀整族豁免
 *      （如 "ml-stat" + (tone ? " is-" + tone : "")）；
 *   4. 基线白名单 tools/css-class-baseline.json：已甄别为宿主覆写 /
 *      装饰层 / 主题层的 class 列入 listed，不再重复报警；
 *   5. 未匹配项默认仅输出 WARN，退出码恒为 0，不阻塞门禁；
 *      带 --check 时存在未匹配 class 即非零退出（CI/门禁调用）。
 *
 * 说明：本工具不做"死规则自动删除"——宿主原生 class、data- 属性选择器、
 * 伪元素层在静态扫描里都可能误报；清单只作为人工复核入口。
 * ========================================================================== */
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src");
const BASELINE = path.join(__dirname, "css-class-baseline.json");

const OURS = /^(ml-|is-|bn-|dol-|fa-)/;

function readSrc(f) { return fs.readFileSync(path.join(SRC, f), "utf8"); }

function main() {
  const cssFiles = fs.readdirSync(SRC).filter((f) => /\.css$/.test(f));
  const jsFiles = fs.readdirSync(SRC).filter((f) => /\.js$/.test(f));

  const cssClasses = new Map();
  for (const f of cssFiles) {
    const t = readSrc(f);
    const re = /\.([a-zA-Z_-][a-zA-Z0-9_-]*)/g;
    let m;
    while ((m = re.exec(t))) {
      const c = m[1];
      if (OURS.test(c)) {
        if (!cssClasses.has(c)) cssClasses.set(c, []);
        cssClasses.get(c).push(f);
      }
    }
  }

  let jsText = "";
  for (const f of jsFiles) { jsText += readSrc(f) + "\n"; }

  const jsTok = new Set();
  const strRe = /["'`]([^"'`]{1,60})["'`]/g;
  let m;
  while ((m = strRe.exec(jsText))) {
    for (const tok of m[1].split(/[^a-zA-Z0-9_-]/)) { if (tok) jsTok.add(tok); }
  }

  /* 识别 "ml-" / "is-" 等前缀与变量拼接的动态族（允许状态类前导空格） */
  const dynPrefix = new Set();
  const concatRe = /["']\s*((ml-|is-|bn-|dol-|fa-)[a-z-]*)["']\s*\+/g;
  while ((m = concatRe.exec(jsText))) { dynPrefix.add(m[2]); }

  let listed = [];
  if (fs.existsSync(BASELINE)) {
    const base = JSON.parse(fs.readFileSync(BASELINE, "utf8"));
    listed = base.whitelist || [];
  }
  const listedSet = new Set(listed);

  const unused = [];
  for (const c of cssClasses.keys()) {
    if (jsTok.has(c)) continue;
    if ([...dynPrefix].some((p) => c.startsWith(p))) continue;
    if (listedSet.has(c)) continue;
    unused.push(c);
  }
  unused.sort();

  console.log("CSS class scan: " + cssClasses.size + " ours, " +
    jsTok.size + " js tokens, unused " + unused.length);
  if (unused.length) {
    console.log("WARN unused (manual review only): " + unused.join(", "));
  }

  /* 默认只报警不 FAIL（退出码 0）；--check 模式下有未匹配 class 非零退出。
     --json 输出机器可读清单供复核。 */
  if (process.argv.includes("--json")) {
    console.log(JSON.stringify({ total: cssClasses.size, unused }, null, 2));
  }
  if (process.argv.includes("--check") && unused.length) {
    process.exit(1);
  }
  process.exit(0);
}

main();
