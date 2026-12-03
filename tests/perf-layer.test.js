/* 灯台 MapleLantern — 渲染层性能约束
 *
 * 1) 侧栏光带：原 animation: mln-bar-drift 改的是 background-position，但基础块
 *    #ui-bar#ui-bar 的 background 简写带 !important，把 background-position 锁成
 *    0% 0%，动画从未生效（实测 4s 内计算值恒为 0% 0%）。1.7.8 已删除该声明。
 *    这里锁死两件事：声明不许回来；压制它的 background 简写不许被无意拆掉——
 *    一拆，旧动画立刻复活，变成每帧重绘整条全高侧栏。
 * 2) 环境层：面板打开时暂停全部常驻动画（桌面端约 13 层合成层），关闭后自动续跑。
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SRC = path.join(__dirname, "..", "src");
const strip = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "");
const NATIVE_CSS = strip(fs.readFileSync(path.join(SRC, "maplelantern-native.css"), "utf8"));
const EFFECTS_CSS = strip(fs.readFileSync(path.join(SRC, "effects.css"), "utf8"));

const THEMES = ["fog", "school", "paper"];

/* 取出所有规则，选择器按逗号拆开，便于按单个选择器精确匹配 */
function rules(css) {
  const out = [];
  const re = /([^{}]+)\{([^}]*)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const sels = m[1].trim().split(",")
      .map((s) => s.trim().replace(/\s+/g, " "))
      .filter(Boolean);
    const body = m[2].trim().replace(/\s+/g, " ");
    out.push({ sels, body, sel: sels.join(", ") });
  }
  return out;
}
const NATIVE_RULES = rules(NATIVE_CSS);
const EFFECTS_RULES = rules(EFFECTS_CSS);
const hasSel = (list, sel) => list.filter((r) => r.sels.includes(sel));
const hasSelLike = (list, fragment) => list.filter((r) => r.sels.some((s) => s.includes(fragment)));

const themeBar = (theme) => `html[data-ml-native="on"][data-ml-theme="${theme}"] #ui-bar#ui-bar`;

test("侧栏光带：三主题的 #ui-bar 不再挂任何动画声明", () => {
  for (const theme of THEMES) {
    const hit = hasSel(NATIVE_RULES, themeBar(theme));
    assert.ok(hit.length > 0, theme + " 缺 #ui-bar 主题规则");
    for (const r of hit) {
      assert.doesNotMatch(r.body, /animation\s*:/,
        theme + " 仍挂着动画；mln-bar-drift 已被 !important 压制，留着只会误导");
    }
  }
});

test("侧栏光带：视觉契约不变——ambient + texture 组合与 230% 尺寸必须保留", () => {
  for (const theme of THEMES) {
    const hit = hasSel(NATIVE_RULES, themeBar(theme));
    const body = hit.map((r) => r.body).join(" ");
    assert.match(body, /background-image:\s*var\(--mln-bar-ambient\),\s*var\(--mln-bar-texture\) !important/,
      theme + " 侧栏两层背景必须保留");
    assert.match(body, /background-size:\s*230% 100%,\s*230% 100%,\s*100% 100%,\s*100% 100%,\s*100% 100% !important/,
      theme + " 侧栏背景尺寸必须保持 230% 光带 + 100% 纹理");
  }
});

test("侧栏光带：压制旧动画的 background 简写必须留在基础块，拆掉会让死动画复活", () => {
  const hit = hasSelLike(NATIVE_RULES, "#ui-bar#ui-bar");
  assert.ok(hit.length > 0, "缺 #ui-bar#ui-bar 基础块");
  const body = hit.map((r) => r.body).join(" ");
  assert.match(body, /background:\s*var\(--mln-bg\) !important/,
    "background 简写（!important）被拆掉后，mln-bar-drift 会立刻生效并逐帧重绘侧栏");
});

test("侧栏光带：关键帧保留给工具类，但 #ui-bar 不得引用", () => {
  assert.match(EFFECTS_CSS, /@keyframes\s+mln-bar-drift\s*\{/, "ml-fx-drift 工具类仍需要这段关键帧");
  for (const theme of THEMES) {
    const hit = hasSel(NATIVE_RULES, themeBar(theme));
    for (const r of hit) {
      assert.doesNotMatch(r.body, /mln-bar-drift/, theme + " 的 #ui-bar 不得再引用漂移关键帧");
    }
  }
});

test("环境层：面板打开时暂停全部常驻动画，自身与后代伪元素都不能漏", () => {
  const hit = hasSelLike(EFFECTS_RULES, '#ml-root[data-open="1"] .ml-ambient');
  assert.ok(hit.length > 0, "effects.css 缺 [data-open=1] .ml-ambient 规则");
  assert.ok(hit.some((r) => /animation-play-state:\s*paused/.test(r.body)),
    "面板打开时必须 animation-play-state: paused，否则常驻动画继续跑");

  const sels = hit.flatMap((r) => r.sels);
  const need = [
    "#ml-root[data-open=\"1\"] .ml-ambient",
    "#ml-root[data-open=\"1\"] .ml-ambient::before",
    "#ml-root[data-open=\"1\"] .ml-ambient::after",
    "#ml-root[data-open=\"1\"] .ml-ambient *",
    "#ml-root[data-open=\"1\"] .ml-ambient *::before",
    "#ml-root[data-open=\"1\"] .ml-ambient *::after",
  ];
  for (const sel of need) {
    assert.ok(sels.includes(sel), "缺选择器 " + sel +
      "（.ml-ambient::before/::after 是主题光带层，通配 .ml-ambient * 覆盖不到它们）");
  }
});

test("环境层：暂停期间必须同时收回 will-change，否则合成层照样占着", () => {
  const hit = hasSelLike(EFFECTS_RULES, '#ml-root[data-open="1"] .ml-ambient');
  assert.ok(hit.some((r) => /will-change:\s*auto/.test(r.body)),
    "只停动画不收 will-change，浏览器会把合成层一直留着，等于白停");
});

test("环境层：暂停不得压制关闭态的恢复", () => {
  const hit = hasSelLike(EFFECTS_RULES, '#ml-root[data-open="1"] .ml-ambient');
  for (const r of hit) {
    assert.doesNotMatch(r.body, /animation:\s*none/,
      "暂停只能用 animation-play-state，不能 animation:none（关闭后无法恢复）");
  }
});
