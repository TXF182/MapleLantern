#!/usr/bin/env node
/* 灯台 MapleLantern — 主题 token 收敛门禁
 *
 * 目的：主题色必须走 CSS 变量；普通规则里写死的颜色是换肤漏点。
 * 合法色值两类（均不计入漏点）：
 *   ① 声明写成自定义属性（--*: …）——那就是 token 的值本身；
 *   ② 选择器带主题作用域标记（含 `[data-ml-theme="`）的规则——主题作用域内
 *      的色值属于该主题的定义/覆写，换肤切换时整体替换，不算漏点。
 * 其余普通规则里的硬编码色计入漏点；当前值锁成基线：只允许减少，不允许增加。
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
const FILES = ["style.css", "ui-kit.css", "effects.css", "custom.css", "deco.css", "ornaments.css", "maplelantern-native.css"];
const COLOR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/;
/* 主题作用域选择器标记：原生层主题块形如
   html[data-ml-native="on"][data-ml-theme="cyberpunk"] { … } */
const THEME_SCOPE = '[data-ml-theme="';

/* 规则级扫描：正则直接取最内层规则（规则体不含大括号），
   @media/@supports 的前导会自然被跳过，只拿到规则自己的选择器。 */
const RULE = /([^{}]+)\{([^{}]*)\}/g;

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

/* 逐条声明判定：写成自定义属性（--*: …）的是 token 值，合法；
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
    const selector = m[1];
    const scoped = selector.includes(THEME_SCOPE);
    const c = classify(m[2]);
    out.defs += c.defs;
    /* 主题作用域规则内的普通属性色值视为合法，不计漏点。 */
    if (scoped) { continue; }
    if (!c.plain) { continue; }
    out.plain += c.plain;
    const line = text.slice(0, m.index + m[1].length).split("\n").length;
    out.hits.push({
      file: name,
      line: line,
      n: c.plain,
      sel: selector.trim().replace(/\s+/g, " ").slice(0, 58),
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
