/* 灯台 MapleLantern — 主题矩阵：元数据、色板、CSS 落点、DOM 卡片由同一份 THEME_META 驱动 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const C = require("../src/core.js");
const { createEnv } = require("./env.js");

const SRC = path.join(__dirname, "..", "src");
const strip = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "");
const CSS = strip(fs.readFileSync(path.join(SRC, "style.css"), "utf8"));
const NATIVE_CSS = strip(fs.readFileSync(path.join(SRC, "maplelantern-native.css"), "utf8"));
const ORNAMENTS_CSS = strip(fs.readFileSync(path.join(SRC, "ornaments.css"), "utf8"));

test("主题元数据：id 唯一、顺序稳定、THEMES 由同一份数据生成", () => {
  assert.ok(Array.isArray(C.THEME_META) && C.THEME_META.length > 0, "缺 THEME_META");
  const ids = C.THEME_META.map((m) => m.id);
  assert.deepEqual(new Set(ids).size, ids.length, "主题 id 不得重复");
  assert.deepEqual(C.THEMES, ids, "THEMES 必须与 THEME_META 同序");
  assert.ok(ids.includes(C.DEFAULTS.theme), "默认主题必须存在");
  for (const meta of C.THEME_META) {
    assert.equal(C.themeMeta(meta.id), meta, meta.id + " 反查失败");
  }
  assert.equal(C.themeMeta("not-a-theme"), null, "未知主题必须返回 null，不能静默回落到某套主题");
});

test("主题文案：每套主题的 labelKey / descKey 在 zh/en 都存在且非空", () => {
  for (const meta of C.THEME_META) {
    assert.ok(meta.labelKey, meta.id + " 缺 labelKey");
    assert.ok(meta.descKey, meta.id + " 缺 descKey");
    for (const lang of ["zh", "en"]) {
      for (const key of [meta.labelKey, meta.descKey]) {
        const value = C.strings(lang)[key];
        assert.equal(typeof value, "string", meta.id + " 缺 " + lang + " 文案: " + key);
        assert.ok(value.trim().length > 0, meta.id + " 的 " + lang + " 文案为空: " + key);
      }
    }
  }
  assert.equal(C.strings("zh")["theme.auto"], "跟随游戏");
  assert.equal(C.strings("en")["theme.auto"], "Follow Game");
});

function colorDistance(a, b) {
  const toLab = (hex) => {
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    let x = (rgb[0] * 0.4124 + rgb[1] * 0.3576 + rgb[2] * 0.1805) / 0.95047;
    let y = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
    let z = (rgb[0] * 0.0193 + rgb[1] * 0.1192 + rgb[2] * 0.9505) / 1.08883;
    const q = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    x = q(x); y = q(y); z = q(z);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  };
  const la = toLab(a), lb = toLab(b);
  return Math.hypot(la[0] - lb[0], la[1] - lb[1], la[2] - lb[2]);
}

test("主题色板：每套元数据都指向存在的 palette，三层表面上全部文字/语义色过 4.5:1", () => {
  for (const meta of C.THEME_META) {
    const palette = C.PALETTES[meta.palette];
    assert.ok(palette, meta.id + " 指向不存在的 palette: " + meta.palette);
    assert.deepEqual(C.paletteFor(meta.id), palette, meta.id + " 取色板不一致");
    for (const surface of ["bg", "bgSoft", "bgRaise"]) {
      for (const key of ["text", "muted", "faint", "accent", "jade", "rose", "danger"]) {
        const ratio = C.contrast(palette[key], palette[surface]);
        assert.ok(ratio !== null && ratio >= 4.5, meta.id + " " + key + " on " + surface + " 对比度不足: " + ratio);
      }
    }
    const inkRatio = C.contrast(palette.accentInk, palette.accent);
    assert.ok(inkRatio !== null && inkRatio >= 4.5, meta.id + " accentInk 对比度不足: " + inkRatio);
  }
});

test("主题区分度：语义色两两可分，雾港/旧校舍不再与琥珀撞色", () => {
  for (const name of ["cyberpunk", "amber", "jade", "star", "fog", "school", "paper", "grass"]) {
    const p = C.paletteFor(name);
    for (const [a, b] of [["accent", "jade"], ["accent", "rose"], ["accent", "danger"], ["jade", "rose"], ["jade", "danger"], ["rose", "danger"]]) {
      const d = colorDistance(p[a], p[b]);
      assert.ok(d >= 18, name + " " + a + "/" + b + " 色差仅 " + d.toFixed(1));
    }
  }
  const amber = C.paletteFor("amber"), fog = C.paletteFor("fog"), school = C.paletteFor("school");
  assert.ok(colorDistance(amber.accent, fog.accent) >= 40, "雾港强调色必须与琥珀拉开");
  assert.ok(colorDistance(fog.accent, C.paletteFor("jade").accent) >= 25, "雾港强调色必须与翡翠拉开");
  assert.ok(colorDistance(amber.accent, school.accent) >= 20, "旧校舍强调色必须与琥珀拉开");
  const avg = (a, b) => ["bg", "bgSoft", "bgRaise", "text", "muted", "faint", "accent", "jade", "rose", "danger"]
    .reduce((sum, key) => sum + colorDistance(a[key], b[key]), 0) / 10;
  assert.ok(avg(school, amber) >= 12, "旧校舍整套色板必须与琥珀拉开");
});

test("主题落值一致：style.css 主题块与原生块的颜色值同步且原生四层表面过 AA", () => {
  const cssTokens = (block, prefix) => {
    const out = {};
    for (const key of ["bg", "bg-soft", "bg-raise", "text", "muted", "faint", "accent", "accent-ink", "jade", "rose", "danger"]) {
      const m = block.match(new RegExp("--" + prefix + "-" + key + ":\\s*(#[0-9A-Fa-f]{6})"));
      if (m) { out[key] = m[1].toUpperCase(); }
    }
    return out;
  };
  const rootCss = cssTokens(CSS.match(/#ml-root\s*\{([^}]*)\}/)[1], "ml");
  for (const [theme, blockText] of [["amber", rootCss], ...["jade", "star", "fog", "school", "paper", "grass"].map((id) => [id, cssTokens(CSS.match(new RegExp('#ml-root\\[data-theme="' + id + '"\\][^{]*\\{([^}]*)\\}'))[1], "ml")])]) {
    const p = C.paletteFor(theme);
    const pairs = [["bg", "bg"], ["bgSoft", "bg-soft"], ["bgRaise", "bg-raise"], ["text", "text"], ["muted", "muted"], ["faint", "faint"], ["accent", "accent"], ["accentInk", "accent-ink"], ["jade", "jade"], ["rose", "rose"], ["danger", "danger"]];
    for (const [pk, ck] of pairs) {
      assert.equal(blockText[ck], p[pk].toUpperCase(), theme + " style.css --ml-" + ck + " 与 PALETTES." + pk + " 不同步");
    }
  }
  const nativeBlocks = { amber: NATIVE_CSS.match(/html\[data-ml-native="on"\]\s*\{([\s\S]*?)\n\}/)[1] };
  for (const id of ["cyberpunk", "jade", "grass", "star", "fog", "school", "paper"]) {
    nativeBlocks[id] = NATIVE_CSS.match(new RegExp('html\\[data-ml-native="on"\\]\\[data-ml-theme="' + id + '"\\]\\s*\\{([\\s\\S]*?)\\n\\}'))[1];
  }
  for (const [id, block] of Object.entries(nativeBlocks)) {
    const val = (key) => {
      const m = block.match(new RegExp("--mln-" + key + ":\\s*(#[0-9A-Fa-f]{6})"));
      assert.ok(m, id + " 原生块缺 --mln-" + key);
      return m[1];
    };
    const surfaces = ["bg", "surface", "surface-2", "surface-3"].map(val);
    for (const key of ["text", "muted", "faint", "accent", "jade", "rose", "danger"]) {
      const color = val(key);
      for (const surface of surfaces) {
        const ratio = C.contrast(color, surface);
        assert.ok(ratio >= 4.5, id + " 原生 --mln-" + key + " 在 " + surface + " 上对比度不足: " + ratio.toFixed(2));
      }
    }
  }
});

test("主题 CSS 落点：预览场景必须存在；面板块 / 原生块 / 边饰按元数据判定", () => {
  for (const meta of C.THEME_META) {
    assert.match(CSS, new RegExp('data-theme-preview="' + meta.preview + '"'),
      meta.id + " 缺预览场景");
    if (meta.panelBlock) {
      assert.match(CSS, new RegExp('#ml-root\\[data-theme="' + meta.id + '"\\]'),
        meta.id + " 缺面板主题块");
    }
    const nativeTheme = meta.nativeTheme === "self" ? meta.id : meta.nativeTheme;
    if (nativeTheme === "root") {
      assert.match(NATIVE_CSS, /html\[data-ml-native="on"\]\s*\{/,
        meta.id + " 应使用原生根变量，但根块缺失");
    } else {
      assert.match(NATIVE_CSS, new RegExp('data-ml-theme="' + nativeTheme + '"'),
        meta.id + " 缺原生主题块: " + nativeTheme);
    }
    if (meta.ornament) {
      assert.match(ORNAMENTS_CSS, new RegExp('data-ml-theme="' + meta.id + '"'),
        meta.id + " 缺主题边饰");
    } else {
      assert.doesNotMatch(ORNAMENTS_CSS, new RegExp('data-ml-theme="' + meta.id + '"'),
        meta.id + " 不应有边饰块");
    }
  }
});

test("主题 DOM 矩阵：设置页卡片数量、id、标签、选中态都由 THEME_META 对齐", () => {
  const { w } = createEnv();
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  const tiles = Array.from(w.document.querySelectorAll(".ml-theme-tile"));
  assert.equal(tiles.length, C.THEME_META.length, "主题卡数量必须等于 THEME_META");
  for (const meta of C.THEME_META) {
    const tile = tiles.find((node) => node.getAttribute("data-theme-preview") === meta.preview);
    assert.ok(tile, meta.id + " 缺预览卡");
    const label = tile.querySelector(".ml-theme-name");
    assert.ok(label && label.textContent.trim().length > 0, meta.id + " 缺可见主题名");
    assert.ok(tile.querySelector(".ml-theme-scene"), meta.id + " 缺场景层");
  }
  assert.equal(tiles.filter((tile) => tile.getAttribute("aria-checked") === "true").length, 1,
    "必须有且只有一个选中主题");
});

test("主题视觉基线：9 主题 × 2 页共 18 张 WebP、清单哈希与指标齐全", () => {
  const dir = path.join(__dirname, "visual-baseline", "theme-matrix");
  const manifestPath = path.join(dir, "manifest.json");
  assert.ok(fs.existsSync(manifestPath), "缺主题视觉基线 manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  assert.equal(manifest.viewport.width, 390);
  assert.equal(manifest.viewport.height, 844);
  assert.deepEqual(manifest.themes, C.THEMES, "视觉基线主题顺序必须与 THEME_META 一致");
  assert.equal(manifest.images.length, C.THEMES.length * 2, "每套主题应有设置页与此刻页两张基线");
  for (const theme of manifest.themes) {
    const m = manifest.metrics && manifest.metrics[theme];
    assert.ok(m, theme + " 缺几何指标");
    assert.equal(m.theme, theme);
    assert.equal(m.viewportW, 390);
    assert.equal(m.pageScrollW, 390, theme + " 基线不应存在页面横向溢出");
    assert.ok(m.panelW > 0, theme + " 面板宽度无效");
  }
  for (const img of manifest.images) {
    const file = path.join(dir, img.file);
    assert.ok(fs.existsSync(file), "缺基线图：" + img.file);
    assert.equal(crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 16), img.hash,
      img.file + " 哈希与 manifest 不符");
    assert.ok(fs.statSync(file).size > 2000, img.file + " 基线图过小");
  }
  assert.match(fs.readFileSync(path.join(__dirname, "..", "tools", "theme-matrix.js"), "utf8"), /pixelmatch/,
    "视觉基线工具必须使用像素对比，不靠肉眼");
});
