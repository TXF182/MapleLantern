#!/usr/bin/env node
/* 灯台 MapleLantern — 主题 token 收敛门禁
 *
 * 目的：主题色必须走 CSS 变量；普通规则里写死的颜色是换肤漏点。
 * 现状：主题定义块内写死颜色是合法的（那就是 token 的值本身），
 *       所以只统计「非主题定义块」里的硬编码色，并把当前值锁成基线：
 *       只允许减少，不允许增加。
 *
 * 用法：
 *   node tools/check-theme-tokens.js            # 报告 + 与基线比对
 *   node tools/check-theme-tokens.js --update   # 收敛后刷新基线
 *   node tools/check-theme-tokens.js --verbose  # 列出每一处（含行号）
 */
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const BASELINE = path.join(__dirname, "theme-token-baseline.json");
const FILES = ["style.css", "ui-kit.css", "effects.css", "custom.css", "deco.css", "ornaments.css"];
const COLOR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/;

/* 规则级扫描：正则直接取最内层规则（规则体不含大括号），
   @media/@supports 的前导会自然被跳过，只拿到规则自己的选择器。
   「主题定义块」= 块体声明了调色板 token（--ml-bg / --ml-panel-bg / --ml-tex-panel / --ml-accent），
   那里的颜色是 token 的值本身，合法不计。 */
const RULE = /([^{}]+)\{([^{}]*)\}/g;

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

/* 逐条声明判定：写成自定义属性（--ml-*: …）的是 token 值，合法；
   写在普通属性值里的才是换肤漏点。这比“看选择器是不是主题块”准：
   天气/环境光/UI 尺寸这些变量块也属于定义，不该算漏点。 */
function classify(body) {
  const out = { defs: 0, plain: 0, prop: "" };
  body.split(";").forEach((raw) => {
    const decl = raw.trim();
    if (!decl) { return; }
    const i = decl.indexOf(":");
    if (i < 0) { return; }
    const prop = decl.slice(0, i).trim();
    const val = decl.slice(i + 1);
    const n = (val.match(new RegExp(COLOR.source, "g")) || []).length;
    if (!n) { return; }
    if (prop.indexOf("--") === 0) { out.defs += n; }
    else { out.plain += n; if (!out.prop) { out.prop = prop; } }
  });
  return out;
}

function scan(name, css) {
  const text = stripComments(css);
  const out = { defs: 0, plain: 0, hits: [] };
  let m;
  RULE.lastIndex = 0;
  while ((m = RULE.exec(text)) !== null) {
    const c = classify(m[2]);
    out.defs += c.defs;
    if (!c.plain) { continue; }
    out.plain += c.plain;
    const line = text.slice(0, m.index + m[1].length).split("\n").length;
    out.hits.push({
      file: name,
      line: line,
      n: c.plain,
      sel: m[1].trim().replace(/\s+/g, " ").slice(0, 58),
      prop: c.prop
    });
  }
  return out;
}

const verbose = process.argv.includes("--verbose");
const update = process.argv.includes("--update");
const per = {};
let plain = 0;
let defs = 0;
const hits = [];
for (const f of FILES) {
  const p = path.join(ROOT, "src", f);
  if (!fs.existsSync(p)) { continue; }
  const r = scan(f, fs.readFileSync(p, "utf8"));
  per[f] = r.plain;
  plain += r.plain;
  defs += r.defs;
  hits.push.apply(hits, r.hits);
}

console.log("主题定义块内色值（合法 token 值）：" + defs);
console.log("普通规则内硬编码色（换肤漏点）：" + plain);
Object.keys(per).forEach((f) => { console.log("  " + f.padEnd(18) + per[f]); });
if (verbose) {
  hits.sort((a, b) => b.n - a.n).forEach((h) => {
    console.log("  " + (h.file + ":" + h.line).padEnd(24) + String(h.n).padStart(2) + "  " + h.prop + "  " + h.sel);
  });
}

let base = null;
try { base = JSON.parse(fs.readFileSync(BASELINE, "utf8")); } catch (e) { base = null; }

if (update) {
  fs.writeFileSync(BASELINE, JSON.stringify({ total: plain, perFile: per, updatedAt: new Date().toISOString().slice(0, 10) }, null, 2) + "\n");
  console.log("BASELINE UPDATED -> total " + plain);
  process.exit(0);
}
if (!base) {
  console.log("没有基线文件：先跑 --update 锁一次当前值");
  process.exit(0);
}
if (plain > base.total) {
  console.error("THEME TOKEN FAIL：普通规则硬编码色从 " + base.total + " 涨到 " + plain + "（换肤会漏），请改用 var(--ml-*)");
  process.exit(1);
}
console.log("THEME TOKEN PASS（基线 " + base.total + "，当前 " + plain + (plain < base.total ? "，已收敛 " + (base.total - plain) : "") + "）");
