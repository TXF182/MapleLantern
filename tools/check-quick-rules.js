/* 用 ModI18N 的 i18n.json 核对日常快速按钮默认关键词是否命中汉化版游戏选项。
 * 用法：node tools/check-quick-rules.js /path/to/i18n.json
 * 只读取 TypeBInputStoryScript 的 <<link>> / <<linkreplace>> / <<button>> 标签，
 * 不依赖游戏运行态；任一默认关键词 0 命中时退出码 1。 */
"use strict";
const fs = require("fs");
const C = require("../src/core.js");

const file = process.argv[2] || process.env.ML_I18N;
if (!file) {
  console.error("用法: node tools/check-quick-rules.js <i18n.json>");
  process.exit(2);
}
const data = JSON.parse(fs.readFileSync(file, "utf8"));
const rows = (((data || {}).typeB || {}).TypeBInputStoryScript) || [];
const linkRe = /<<(?:link|linkreplace|button)\b([\s\S]*?)>>/g;
const labelRe = /\[\[(.*?)(?:\|.*?)?\]\]/;
const quoteRe = /["“]([^"”]{1,80})["”]/;
const counts = new Map();

for (const item of rows) {
  const text = item && typeof item.t === "string" ? item.t : "";
  let m;
  linkRe.lastIndex = 0;
  while ((m = linkRe.exec(text))) {
    const mm = labelRe.exec(m[1]) || quoteRe.exec(m[1]);
    if (!mm) { continue; }
    const label = mm[1].replace(/<<[\s\S]*?>>|<[^>]+>/g, "").replace(/\\n/g, " ").trim();
    if (!label || label.length > 80) { continue; }
    counts.set(label, (counts.get(label) || 0) + 1);
  }
}

let missing = 0;
console.log(`检查 ${C.QUICK_NEXT_RULES.length} 个默认关键词（${rows.length} 条汉化脚本，${counts.size} 个不同选项标签）`);
for (const kw of C.QUICK_NEXT_RULES) {
  const hits = [...counts.entries()].filter(([label]) => label.includes(kw)).sort((a, b) => b[1] - a[1]);
  const total = hits.reduce((sum, [, n]) => sum + n, 0);
  if (!total) { missing++; }
  const top = hits.slice(0, 3).map(([label, n]) => `${label}×${n}`).join(" / ") || "（无）";
  console.log(`${total ? "PASS" : "FAIL"}  ${kw.padEnd(6, "　")} 标签 ${String(hits.length).padStart(4)}  链接 ${String(total).padStart(6)}  例: ${top}`);
}
process.exit(missing ? 1 : 0);