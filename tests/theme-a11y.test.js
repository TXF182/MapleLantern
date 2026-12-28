/* 主题可访问性专项：控件对比度、焦点环、forced-colors、prefers-contrast、
   color-scheme、::selection、APCA 诊断工具。纯 Node 离线断言，不依赖浏览器。 */
"use strict";
const assert = require("node:assert/strict");
const { describe, test } = require("node:test");
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, "src", f), "utf8");
const style = read("style.css");
const native = read("maplelantern-native.css");
const core = require(path.join(ROOT, "src", "core.js"));

/* ---------- 颜色工具 ---------- */

function hexRgb(h) {
  h = String(h).replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function lin(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function lum(rgb) { return 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]); }
function ratio(a, b) {
  const L1 = lum(a), L2 = lum(b);
  const hi = Math.max(L1, L2), lo = Math.min(L1, L2);
  return (hi + 0.05) / (lo + 0.05);
}
function composite(fg, alpha, bg) {
  return fg.map((v, i) => Math.round(alpha * v + (1 - alpha) * bg[i]));
}
function parseColor(token) {
  token = token.trim();
  let m = token.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+))?\s*\)/);
  if (m) return { rgb: [+m[1], +m[2], +m[3]], a: m[4] === undefined ? 1 : +m[4] };
  m = token.match(/rgba?\(\s*(\d+)\s+(\d+)\s+(\d+)\s*\/\s*([\d.]+)%?\s*\)/);
  if (m) return { rgb: [+m[1], +m[2], +m[3]], a: +m[4] / (token.includes("/ ") && token.includes("%") ? 100 : 1) };
  m = token.match(/#([0-9a-fA-F]{6})/);
  if (m) return { rgb: hexRgb(m[1]), a: 1 };
  return null;
}

/* ---------- 规则解析 ---------- */

function blocks(src) {
  const s = src.replace(/\/\*[\s\S]*?\*\//g, "");
  const out = []; const stack = []; let buf = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "{") {
      const pre = buf.trim(); buf = "";
      if (pre.startsWith("@")) stack.push({ k: "at", pre });
      else stack.push({ k: "r", pre, body: "" });
      continue;
    }
    if (ch === "}") { const t = stack.pop(); if (t && t.k === "r") out.push(t); buf = ""; continue; }
    if (stack.length && stack[stack.length - 1].k === "r") stack[stack.length - 1].body += ch;
    else buf += ch;
  }
  return out;
}
function decl(body, name) {
  const m = body.match(new RegExp(name + "\\s*:\\s*([^;]+);"));
  return m ? m[1].trim() : null;
}

/* 主题块：根块（amber）+ 各 data-theme 块（纯复合选择器，不含后代组合符）。 */
const themeBlocks = blocks(style).filter((r) =>
  /^#ml-root(\[data-theme="[^"]+"])?(,#ml-root\[data-theme="[^"]+"])*$/.test(r.pre.replace(/\s+/g, ""))
);
const themeBySelector = {};
for (const b of themeBlocks) {
  for (const m of b.pre.matchAll(/data-theme="([^"]+)"/g)) {
    const key = m[1];
    if (key === "amber" && themeBySelector.amber) continue;
    themeBySelector[key] = b;
  }
  if (!b.pre.includes("data-theme")) themeBySelector.amber = b;
}

const SURF = [["--ml-bg", "bg"], ["--ml-bg-soft", "bgSoft"], ["--ml-bg-raise", "bgRaise"]];

describe("P1-2 交互控件边框 --ml-line-ctl ≥3:1（WCAG 1.4.11）", () => {
  const expected = ["amber", "cyberpunk", "jade", "grass", "star", "fog", "school", "paper"];
  for (const id of expected) {
    test(`${id}：line-ctl 对三层表面 ≥3:1`, () => {
      const b = themeBySelector[id];
      assert.ok(b, `缺少主题块 ${id}`);
      const ctl = parseColor(decl(b.body, "--ml-line-ctl"));
      assert.ok(ctl, `${id} 未定义 --ml-line-ctl`);
      for (const [prop, surf] of SURF) {
        const bg = parseColor(decl(b.body, prop));
        assert.ok(bg, `${id} 缺少 ${prop}`);
        const c = composite(ctl.rgb, ctl.a, bg.rgb);
        const r = ratio(c, bg.rgb);
        assert.ok(r >= 3.0, `${id} / ${surf} 对比 ${r.toFixed(2)} < 3.0`);
      }
    });
  }

  test("交互控件规则消费 --ml-line-ctl（按钮/开关/色点/可点卡片）", () => {
    const controls = [
      "#ml-root .ml-btn",
      "#ml-root .ml-switch::before",
      "#ml-root .ml-color-dot::before"
    ];
    for (const sel of controls) {
      const b = blocks(style).find((r) => r.pre === sel);
      assert.ok(b, `缺少规则 ${sel}`);
      assert.ok(b.body.includes("--ml-line-ctl"), `${sel} 未使用 --ml-line-ctl`);
    }
    const hover = blocks(style).find((r) => r.pre.includes(".ml-stat:hover") && r.pre.includes(".ml-slot:hover"));
    assert.ok(hover, "缺少可点卡片 hover 规则");
    assert.ok(hover.body.includes("--ml-line-ctl"), "可点卡片 hover 未使用 --ml-line-ctl");
  });
});

describe("P2-2 焦点环对比度：accent 对三层表面 ≥3:1", () => {
  for (const meta of core.THEME_META) {
    const pal = core.PALETTES[meta.palette];
    test(`${meta.id}：accent ≥3:1`, () => {
      for (const s of ["bg", "bgSoft", "bgRaise"]) {
        const r = ratio(hexRgb(pal.accent), hexRgb(pal[s]));
        assert.ok(r >= 3.0, `${meta.id} / ${s} accent 对比 ${r.toFixed(2)} < 3.0`);
      }
    });
  }
  test("全局 :focus-visible 轮廓使用 --ml-accent", () => {
    const b = blocks(style).find((r) => r.pre === "#ml-root :focus-visible");
    assert.ok(b, "缺少 #ml-root :focus-visible 规则");
    assert.ok(/outline:\s*2px solid var\(--ml-accent\)/.test(b.body), "焦点环未使用 --ml-accent");
  });
  test("accent 变量在面板层与原生层均有定义", () => {
    assert.ok(style.includes("--ml-accent:"), "缺少 --ml-accent 定义");
    assert.ok(native.includes("--mln-accent:"), "缺少 --mln-accent 定义");
  });
});

describe("P1-1 forced-colors 适配", () => {
  const fc = style.match(/@media\s*\(forced-colors:\s*active\)\s*\{[\s\S]*\}/);
  test("存在 forced-colors 媒体块", () => assert.ok(fc, "缺少 @media (forced-colors: active)"));
  if (fc) {
    test("使用系统色关键字", () => {
      ["Canvas", "CanvasText", "ButtonFace", "ButtonText", "ButtonBorder", "Highlight", "HighlightText"]
        .forEach((k) => assert.ok(fc[0].includes(k), `缺少系统色 ${k}`));
    });
    test("覆盖关键控件选择器", () => {
      [".ml-panel", ".ml-sheet", ".ml-btn", ".ml-chip", ".ml-switch", ".ml-color-dot"]
        .forEach((s) => assert.ok(fc[0].includes(s), `缺少控件 ${s}`));
    });
  test("未做全局 forced-color-adjust: none", () => {
    const noComments = style.replace(/\/\*[\s\S]*?\*\//g, "");
    assert.ok(!/forced-color-adjust\s*:\s*none/.test(noComments), "出现全局 forced-color-adjust: none");
  });
  test("原生层补最小 forced-colors 块（系统色，去阴影/模糊）", () => {
    const nfc = native.match(/@media\s*\(forced-colors:\s*active\)\s*\{[\s\S]*\}/);
    assert.ok(nfc, "缺少原生层 forced-colors 媒体块");
    ["ButtonFace", "ButtonText", "ButtonBorder"].forEach((k) =>
      assert.ok(nfc[0].includes(k), `原生块缺少系统色 ${k}`));
  });
  }
});

describe("P1-3 prefers-contrast: more 并入 high 路径（仅作用 auto）", () => {
  const m = style.match(/@media\s*\(prefers-contrast:\s*more\)\s*\{[\s\S]*?\n\}/);
  test("存在 prefers-contrast: more 媒体块", () => assert.ok(m));
  if (m) {
    test("仅作用于 data-contrast=\"auto\"", () => {
      assert.ok(m[0].includes('[data-contrast="auto"]'), "未限定 auto");
      assert.ok(!/data-contrast="high"/.test(m[0]), "误作用于 high");
    });
    test("覆盖 high 路径的关键变量", () => {
      ["--ml-line", "--ml-line-strong", "--ml-muted", "--ml-faint"].forEach((v) =>
        assert.ok(m[0].includes(v), `缺少 ${v}`));
    });
  }
});

describe("P2-1 color-scheme 声明与明暗一致", () => {
  test("根块（amber）声明 dark", () => {
    const root = themeBySelector.amber;
    assert.ok(root && /color-scheme:\s*dark/.test(root.body), "根块缺少 color-scheme: dark");
  });
  const light = ["paper", "grass"];
  for (const id of ["amber", "cyberpunk", "jade", "grass", "star", "fog", "school", "paper"]) {
    test(`${id} color-scheme 与底色亮度一致`, () => {
      const b = themeBySelector[id];
      assert.ok(b, `缺少 ${id} 块`);
      const scheme = /color-scheme:\s*(light|dark)/.exec(b.body);
      assert.ok(scheme, `${id} 缺少 color-scheme`);
      const bg = parseColor(decl(b.body, "--ml-bg"));
      const isLight = lum(bg.rgb) > 0.40;
      assert.equal(scheme[1], isLight ? "light" : "dark", `${id} 明暗判定不一致`);
      if (light.includes(id)) assert.equal(scheme[1], "light");
    });
  }
});

describe("P2-4 主题感知 ::selection", () => {
  test("灯台根内 selection 用 accent + accent-ink", () => {
    const b = blocks(style).find((r) => /#ml-root\s*::?selection/.test(r.pre));
    assert.ok(b, "缺少 #ml-root ::selection");
    assert.ok(b.body.includes("var(--ml-accent)"), "selection 背景未用 accent");
    assert.ok(b.body.includes("var(--ml-accent-ink)"), "selection 文字未用 accent-ink");
  });
  test("原生正文 selection 走原生 accent 并带面板层兜底", () => {
    assert.ok(/html\[data-ml-native="on"\]\s*#passages\s*::?selection/.test(style), "缺少原生 passages selection");
    assert.ok(style.includes("var(--mln-accent,"), "原生 selection 缺少 --mln-accent 兜底链");
  });
});

describe("P2-3 APCA 诊断工具", () => {
  test("工具离线可运行，输出覆盖全部 9 个主题", () => {
    const out = execFileSync("node", [path.join(ROOT, "tools", "check-theme-a11y.js")], { encoding: "utf8" });
    for (const meta of core.THEME_META) {
      assert.ok(out.includes(meta.id), `输出缺少主题 ${meta.id}`);
    }
  });
  test("--check 退出码为提示性（极端值才非零），默认退出 0", () => {
    execFileSync("node", [path.join(ROOT, "tools", "check-theme-a11y.js")], { encoding: "utf8" });
  });
});
