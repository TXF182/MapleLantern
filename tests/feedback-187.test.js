/* 灯台 1.8.14：模组作弊（CheatExtended）面板接主题
   口径：只覆盖背景与按钮；关闭键与关闭流程原样保留；不加覆盖层。
   这里用静态契约把这三条钉住，避免后续调样式时又把 ✕ 或几何卷进来。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const CSS = fs.readFileSync(path.join(__dirname, "..", "src", "maplelantern-native.css"), "utf8");

const MARK = "模组作弊（CheatExtended）面板：主题只接";
const start = CSS.indexOf(MARK);
const section = start >= 0 ? CSS.slice(CSS.lastIndexOf("/*", start)) : "";
const blocks = [];
if (section) {
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(section))) {
    blocks.push({ selector: m[1].replace(/\s+/g, " ").trim(), body: m[2] });
  }
}

test("CE 主题段存在，且每条规则都同时认「作弊面板 + CE」两个标记", () => {
  assert.ok(start >= 0, "缺少 CE 面板主题段");
  assert.ok(blocks.length >= 6, "CE 主题段规则过少：" + blocks.length);
  for (const b of blocks) {
    assert.ok(b.selector.includes('[data-mln-cheat="1"]'), "规则未认作弊面板：" + b.selector);
    assert.ok(b.selector.includes('[data-mln-ce="1"]'), "规则未认 CE 标记：" + b.selector);
  }
});

test("CE 主题只写底色 / 字色 / 描边，不碰几何与层叠", () => {
  assert.ok(blocks.length >= 6, "缺少 CE 主题段");
  const allowed = new Set(["background", "background-color", "color", "border-color"]);
  for (const b of blocks) {
    const decls = b.body.split(";").map((d) => d.trim()).filter(Boolean);
    assert.ok(decls.length > 0, "空规则块：" + b.selector);
    for (const d of decls) {
      const prop = d.split(":")[0].trim().toLowerCase();
      assert.ok(allowed.has(prop), `CE 主题不得写 ${prop}（${b.selector}）`);
      assert.match(d, /!important$/, "主题声明需要 !important 才能盖住 CE 自带样式：" + d);
    }
  }
  assert.equal(/::(before|after)/.test(section), false, "CE 主题不得加伪元素覆盖层");
  assert.equal(section.includes("customOverlayContainer"), false,
    "不得给全屏宿主上底色，否则会盖住面板与正文");
});

test("CE 主题不选关闭键：原生与 CE 自带的 ✕ 都排除在外", () => {
  assert.ok(blocks.length >= 6, "缺少 CE 主题段");
  const stripped = section
    .replace(/:not\(\.CE-close-btn\)/g, "")
    .replace(/:not\(\.customOverlayClose\)/g, "");
  assert.equal(stripped.includes(".CE-close-btn"), false, "CE 关闭键被主题规则选中");
  assert.equal(stripped.includes(".customOverlayClose"), false, "原生关闭键被主题规则选中");
});

test("CE 主题只用灯台主题变量，不写死颜色", () => {
  for (const token of ["--mln-bg", "--mln-surface)", "--mln-surface-2", "--mln-surface-3", "--mln-text", "--mln-border-strong", "--mln-accent"]) {
    assert.ok(section.includes("var(" + token) || section.includes("var(" + token.replace(")", "") + ")"),
      "CE 主题缺少主题变量：" + token);
  }
  assert.equal(/#[0-9a-f]{3,8}\b/i.test(section.replace(/\/\*[\s\S]*?\*\//g, "")), false,
    "CE 主题段不得写死颜色值");
});

test("CE 主题的底色与字色在每个主题下都过 4.5:1", () => {
  const lum = (hex) => {
    const m = String(hex).trim().match(/^#([0-9a-f]{6})$/i);
    if (!m) { return null; }
    const n = parseInt(m[1], 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const ratio = (a, b) => {
    const la = lum(a), lb = lum(b);
    if (la == null || lb == null) { return null; }
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  };
  const read = (body, key) => {
    const m = body.match(new RegExp("--" + key + ":\\s*([^;]+);"));
    return m ? m[1].trim() : null;
  };
  const themes = [];
  const root = CSS.match(/html\[data-ml-native="on"\] \{([\s\S]*?)\n\}/);
  if (root) { themes.push(["root", root[1]]); }
  for (const m of CSS.matchAll(/html\[data-ml-native="on"\]\[data-ml-theme="([^"]+)"\] \{([\s\S]*?)\n\}/g)) {
    themes.push([m[1], m[2]]);
  }
  assert.ok(themes.length >= 7, "主题块解析过少：" + themes.length);
  for (const [name, body] of themes) {
    const text = read(body, "mln-text");
    for (const key of ["mln-surface", "mln-surface-2"]) {
      const bg = read(body, key);
      const r = ratio(text, bg);
      assert.ok(r != null && r >= 4.5, `${name} 的 ${key} 与正文只有 ${r && r.toFixed(2)}:1`);
    }
    const accent = ratio(read(body, "mln-accent"), read(body, "mln-surface-3"));
    assert.ok(accent != null && accent >= 4.5, `${name} 的强调色在按钮悬停底上只有 ${accent && accent.toFixed(2)}:1`);
  }
});
