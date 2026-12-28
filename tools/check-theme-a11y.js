#!/usr/bin/env node
/* 灯台 MapleLantern — APCA 辅助诊断（WCAG 3 草案，提示性，不替代 WCAG 2.x 门禁）
 *
 * 口径来源：APCA-W3 0.0.98G（GitHub W3C/APCA · apca-w3 参考实现）
 *   - sRGB → 相对亮度 Y；
 *   - 软夹（soft clamp）：Y < 0.022 时 Y = Y*0.7259 + 0.005766；
 *   - 极性指数：深字浅底 0.56 / 0.57，浅字深底 0.65 / 0.62；
 *   - Lc = |差值| * 1.14 * 100。
 *
 * 阈值（ADOBE / APCA 公开指南口径，仅作提示）：
 *   - 正文 text  Lc ≥ 75；
 *   - 次要 muted Lc ≥ 60；
 *   - 辅助 faint Lc ≥ 45；
 *   - 非文本 accent（焦点环/图标/状态点）Lc ≥ 45。
 * 本工具只输出诊断表，不阻断 WCAG 4.5:1 / 3:1 门禁。
 *
 * 用法：
 *   node tools/check-theme-a11y.js            # 提示模式，exit 0
 *   node tools/check-theme-a11y.js --check  # 极端值才非零退出：muted<60 或 faint<40
 *   node tools/check-theme-a11y.js --json    # 机器可读输出
 */
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
let core;
try {
  core = require(path.join(ROOT, "src", "core.js"));
} catch (e) {
  console.error("无法加载 src/core.js：" + e.message);
  process.exit(2);
}

/* ---------- 颜色与 APCA ---------- */

function hexToRgb(hex) {
  const h = String(hex).replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16)
  ];
}

function relY(rgb) {
  const lin = (c) => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
}

/* 0.0.98G 软夹：Y < 0.022 时线性抬到 BlkClmp 线（0.7259 + 0.005766）。 */
function softClamp(Y) {
  return Y < 0.022 ? Y * 0.7259 + 0.005766 : Y;
}

/* APCA-W3 0.0.98G：返回 Lc 绝对值（Boost 1.14 × 100）。 */
function apcaLc(textHex, bgHex) {
  const yt = relY(hexToRgb(textHex));
  const yb = relY(hexToRgb(bgHex));
  const Yt = softClamp(yt);
  const Yb = softClamp(yb);
  let pT, pB;
  if (yt > yb) { /* 浅字 / 深底：极性指数 0.56 / 0.57 */ pT = 0.56; pB = 0.57; }
  else { /* 深字 / 浅底：极性指数 0.65 / 0.62 */ pT = 0.65; pB = 0.62; }
  return Math.abs((Math.pow(Yb, pB) - Math.pow(Yt, pT)) * 1.14 * 100);
}

/* WCAG 2.x 对比度（仅作并列参照，门禁仍以它为准）。 */
function wcagRatio(a, b) {
  const lum = (rgb) => {
    const lin = (c) => {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
  };
  const L1 = lum(hexToRgb(a)), L2 = lum(hexToRgb(b));
  const hi = Math.max(L1, L2), lo = Math.min(L1, L2);
  return (hi + 0.05) / (lo + 0.05);
}

/* ---------- 取数 ---------- */

const THRESH = { text: 75, muted: 60, faint: 45, accent: 45 };
const ROLES = ["text", "muted", "faint", "accent"];
const SURFS = ["bg", "bgSoft", "bgRaise"];

const rows = [];
for (const meta of core.THEME_META) {
  const pal = core.PALETTES[meta.palette];
  if (!pal) { continue; }
  const entry = { id: meta.id, palette: meta.palette, light: null, surfaces: {} };
  /* 明暗判据：bg 相对亮度 > 0.40 视为浅色主题（paper/grass）。 */
  entry.light = relY(hexToRgb(pal.bg)) > 0.40;
  for (const s of SURFS) {
    entry.surfaces[s] = {};
    for (const role of ROLES) {
      const hex = pal[role];
      entry.surfaces[s][role] = {
        lc: apcaLc(hex, pal[s]),
        wcag: wcagRatio(hex, pal[s])
      };
    }
  }
  rows.push(entry);
}

/* ---------- 输出 ---------- */

const isJson = process.argv.includes("--json");
const checkMode = process.argv.includes("--check");

if (isJson) {
  console.log(JSON.stringify({ thresh: THRESH, rows }, null, 2));
} else {
  console.log("APCA Lc 辅助诊断（0.0.98G；提示性，不替代 WCAG 4.5:1 / 3:1 门禁）");
  console.log("阈值：text≥" + THRESH.text + " muted≥" + THRESH.muted +
    " faint≥" + THRESH.faint + " accent≥" + THRESH.accent);
  for (const r of rows) {
    console.log("\n● " + r.id + "（" + r.palette + (r.light ? "，浅底" : "，深底") + "）");
    for (const s of SURFS) {
      const cells = ROLES.map((role) => {
        const v = r.surfaces[s][role];
        const mark = v.lc < THRESH[role] ? "!" : " ";
        return role + " " + mark + v.lc.toFixed(0).padStart(3) +
          "（WCAG " + v.wcag.toFixed(2) + "）";
      });
      console.log("  " + s.padEnd(7) + "  " + cells.join("  "));
    }
  }
}

/* --check：只对极端值非零（muted<60 或 faint<40），避免把提示性诊断变成门禁。 */
let fail = 0;
if (checkMode) {
  const problems = [];
  for (const r of rows) {
    for (const s of SURFS) {
      for (const role of ["muted", "faint"]) {
        const v = r.surfaces[s][role];
        const floor = role === "muted" ? 60 : 40;
        if (v.lc < floor) {
          problems.push(r.id + " / " + s + " / " + role + " Lc=" + v.lc.toFixed(0) + " < " + floor);
        }
      }
    }
  }
  if (problems.length) {
    fail = 1;
    console.error("\nAPCA --check 极端值：");
    problems.forEach((p) => console.error("  " + p));
  }
}

process.exit(fail);
