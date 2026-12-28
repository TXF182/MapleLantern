/* 灯台 MapleLantern — 2.1.3 审查条目修复回归（review 批次）
 * 覆盖：P2-1 排除名单往返 / P2-2 预设 Z 序与路径清洗 / P3-1 死字段 / P3-3 水合失败清理 /
 * P3-4 落库后 setLocalImage 拒绝清理 / P3-5 设置读取缓存 / P3-6 外部检测缓存 /
 * P3-7 目录查表 / P3-8 死 CSS / P3-9 降级兜底 / P3-10 深拷贝回退 / P3-11 滑杆节流 /
 * P3-12 本地图缩略图 onerror / P2-3 失败缓存 / P2-4 recent hidden 覆盖。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const D = require("../src/deco-core.js");

const SRC = path.join(__dirname, "..", "src");
const coreSrc = fs.readFileSync(path.join(SRC, "deco-core.js"), "utf8");
const panelSrc = fs.readFileSync(path.join(SRC, "deco-panel.js"), "utf8");
const cssSrc = fs.readFileSync(path.join(SRC, "deco.css"), "utf8");

function vars(extra) {
  return Object.assign({ location: "town", decoImageZ: {}, decoPresets: {} }, extra || {});
}

/* ---------------- P2-1：排除名单导出/导入往返 ---------------- */

test("P2-1 排除名单 decoAutoBgExcluded 参与导出/导入，旧档 bgOff 别名迁入", () => {
  const v = vars({ decoAutoBgExcluded: ["home", "not-a-place"] });
  const dump = D.exportDeco(v);
  assert.deepEqual(Array.from(dump.auto.bgExcluded), ["home"], "导出必须带运行时排除名单");
  assert.equal(dump.auto.fgList, undefined, "遗留 fgList 键不再落新档");
  assert.equal(dump.auto.bgOff, undefined, "遗留 bgOff 键不再落新档");
  assert.equal(dump.auto.fgOff, undefined, "遗留 fgOff 键不再落新档");

  const fresh = vars();
  const res = D.importDeco(fresh, dump);
  assert.equal(res.ok, true);
  assert.deepEqual(Array.from(fresh.decoAutoBgExcluded), ["home"], "导入还原排除名单，不回流被移除地点");

  /* 旧存档只有别名 bgOff/fgOff：合并迁入 excluded，不丢排除项。 */
  const legacy = { maplelanternDeco: 1, auto: { bgOff: ["town"], fgOff: ["home"] } };
  const old = vars();
  assert.equal(D.importDeco(old, legacy).ok, true);
  assert.deepEqual(Array.from(old.decoAutoBgExcluded).sort(), ["home", "town"], "旧档 bgOff/fgOff 作为别名合并迁入");
});

/* ---------------- P2-2：预设存盘/套用清洗 Z 序与图片路径 ---------------- */

test("P2-2 预设存盘：非数值/越界 Z 夹紧，非法路径片段丢弃", () => {
  const v = vars({
    decoImageZ: { deco_bg1: "not-a-number", deco_fg1: 999 },
    decoImagePath: { background1: "../evil.png", foreground1: "ok.png" }
  });
  const slot = D.savePreset(v, 1, "脏预设");
  const preset = v.decoPresets[slot];
  assert.equal(preset.decoImageZ.deco_bg1, 0, "非数值 Z 落 0");
  assert.equal(preset.decoImageZ.deco_fg1, 50, "越界 Z 上界夹紧 50");
  assert.equal(preset.decoImagePath.background1, undefined, "含 .. 的路径丢弃");
  assert.equal(preset.decoImagePath.foreground1, "ok.png");
});

test("P2-2 预设套用：脏 Z/脏路径经 sanitize 后再写入 vars", () => {
  const v = vars({
    decoImageZ: { deco_bg1: -999 },
    decoImagePath: { background1: "../evil.png" }
  });
  const slot = D.savePreset(v, 1, "脏预设");
  const fresh = vars();
  fresh.decoPresets = v.decoPresets;
  assert.equal(D.applyPreset(fresh, slot), true);
  assert.equal(fresh.decoImageZ.deco_bg1, -50, "下界夹紧 -50");
  assert.equal(fresh.decoImagePath.background1, undefined, "脏路径不进入实时变量");
});

/* ---------------- P3-6：外部模组检测会话内缓存 + 强制刷新入口 ---------------- */

test("P3-6 detectExternal：同会话复用缓存，invalidateExternalCache 后强制重检", () => {
  const previousMu = globalThis.modUtils;
  const previousDoc = globalThis.document;
  let calls = 0;
  const renderer = {
    CanvasModels: { main: { width: 256, height: 256, frames: 2, layers: {} } },
    CanvasModelCaches: { main: { slot: { layers: {}, layerList: [] } } },
    RenderingPipeline: [],
    createCanvas() { return { canvas: {} }; }
  };
  try {
    globalThis.document = undefined;
    /* 一次检测遍历 4 类来源（IndexDB/Local/SideLoad/ModLoader），计数按 API 调用次数核对。 */
    var types = ["IndexDB", "Local", "SideLoad", "ModLoader"];
    globalThis.modUtils = { getAllModInfoByFromType: () => { calls++; return []; } };
    D.invalidateExternalCache();
    D.registerLayers(renderer);
    D.registerLayers(renderer);
    assert.equal(calls, types.length, "第二次注册命中缓存，不重复遍历 modUtils 清单");
    D.invalidateExternalCache();
    D.registerLayers(renderer);
    assert.equal(calls, types.length * 2, "强制失效入口清空缓存后重检一次");
  } finally {
    globalThis.modUtils = previousMu;
    globalThis.document = previousDoc;
  }
});

/* ---------------- P3-10：cloneObject 失败回退为白名单深拷贝 ---------------- */

test("P3-10 cloneObject：JSON 失败回退走 deepCloneSafe，不再 Object.assign 浅拷贝", () => {
  assert.match(coreSrc, /function deepCloneSafe\(/);
  assert.doesNotMatch(coreSrc, /Object\.assign\(\{\}, value\)/, "回退不得再共享一层引用");
});

/* ---------------- P3-1：面板死字段摘除（静态核对） ---------------- */

test("P3-1 panel：packCount/packTotal/state.timer 已无声明与读写", () => {
  assert.doesNotMatch(panelSrc, /packCount/);
  assert.doesNotMatch(panelSrc, /packTotal/);
  assert.doesNotMatch(panelSrc, /state\.timer\b/);
});

/* ---------------- P3-3：本地图水合失败清理内存图与 IDB ---------------- */

test("P3-3 水合失败：清 localUrls、删标记、drop IDB；destroy 复位 localHydrated", () => {
  const hydrateCatch = panelSrc.slice(panelSrc.indexOf("function hydrateLocalLayers()"));
  assert.match(hydrateCatch, /D\.clearLocalImage\(layer\.id\)/, "失败分支清内存 localUrls");
  assert.match(hydrateCatch, /assets\.drop\(localKey\(layer\)\)/, "失败分支 drop IDB 记录");
  assert.match(panelSrc, /state\.localHydrated = false/, "destroy 复位水合标记，重挂可再试");
});

/* ---------------- P3-4：落库后 setLocalImage 被拒清理脏 blob ---------------- */

test("P3-4 importLayer：setLocalImage 拒绝时 drop 已落库 blob", () => {
  const importBlock = panelSrc.slice(panelSrc.indexOf("function importLayer("));
  assert.match(importBlock, /if \(!D\.setLocalImage\(layer\.id, res\.dataUrl\)\) \{\s*assets\.drop\(localKey\(layer\)\)/,
    "setLocalImage 拒绝必须回滚 IDB 记录");
});

/* ---------------- P3-5：设置读取模块级缓存 ---------------- */

test("P3-5 lang()：设置解析结果模块级缓存，重挂时失效", () => {
  assert.match(panelSrc, /var langCache = null/);
  assert.match(panelSrc, /function renderPage\(pane\) \{\s*if \(!pane\) return;\s*langCache = null/);
});

/* ---------------- P3-7：目录查表哈希化 ---------------- */

test("P3-7 catalogHas：目录建模块级哈希表，不再线性扫描", () => {
  assert.match(panelSrc, /var catalogIndex = null/);
  assert.match(panelSrc, /catalogIndex\[D\.normalizeName\(list\[i\]\)\] = true/);
});

/* ---------------- P3-11：滑杆 input 合并重绘 ---------------- */

test("P3-11 滑杆：input 只排程重绘，change 刷最终帧；无 rAF 环境同步回落", () => {
  assert.match(panelSrc, /function scheduleRefresh\(\)/);
  assert.match(panelSrc, /function flushPendingRefresh\(\)/);
  assert.match(panelSrc, /range\.addEventListener\("change", flushPendingRefresh\)/);
  assert.match(panelSrc, /alpha\.addEventListener\("change", flushPendingRefresh\)/);
  assert.match(panelSrc, /function scheduleRefresh\(\) \{\s*if \(state\.sliderRefresh\) return;/, "连续 tick 合并到同一帧");
});

/* ---------------- P3-12：本地图缩略图挂 onerror 失败态 ---------------- */

test("P3-12 本地图卡片：损坏 dataUrl 走 onerror 落 missing 态", () => {
  const localBlock = panelSrc.slice(panelSrc.indexOf("var localUrl ="));
  assert.match(localBlock, /img\.onerror = function \(\) \{ img\.style\.visibility = "hidden";\s*setThumbState\(img, "missing"/);
});

/* ---------------- P2-3：图库失败/空结果缓存 missing 标记 ---------------- */

test("P2-3 resolveImage：失败与空结果落 missing 标记，重试入口清整张缓存", () => {
  assert.match(panelSrc, /var IMG_MISSING = "__ml-deco-missing__"/);
  const resolveBlock = panelSrc.slice(panelSrc.indexOf("function resolveImage("));
  const missings = resolveBlock.match(/IMG_MISSING/g) || [];
  assert.ok(missings.length >= 3, "空结果与异常分支都写入 missing 标记");
  assert.match(panelSrc, /state\.imageCache = \{\}/, "retryPack 重试清空缓存（含 missing 标记）");
});

/* ---------------- P2-4：recent 行 hidden 压过 flex ---------------- */

test("P2-4 .ml-deco-recent[hidden] 必须补 display:none 覆盖", () => {
  assert.match(cssSrc, /#ml-root \.ml-deco-recent\[hidden\] \{\s*display:\s*none;\s*\}/);
});

/* ---------------- P3-8：死 CSS 删除 ---------------- */

test("P3-8 死样式：hero-img / preset-row 规则已移除", () => {
  assert.doesNotMatch(cssSrc, /ml-deco-hero-img/);
  assert.doesNotMatch(cssSrc, /ml-deco-preset-row/);
});

/* ---------------- P3-9：color-mix 兜底与 pixelated 前缀 ---------------- */

test("P3-9 color-mix 前有 token 基色兜底；pixelated 带 -webkit- 前缀", () => {
  const externalBox = cssSrc.slice(cssSrc.indexOf(".ml-deco-external {"));
  assert.match(externalBox, /background: var\(--ml-bg-soft\);\s*\n\s*background: color-mix\(/,
    "先写 token 基色行再叠 color-mix，旧 WebView 退回基色");
  const prefixes = cssSrc.match(/-webkit-optimize-contrast/g) || [];
  assert.ok(prefixes.length >= 2, "两张缩略图规则都补前缀");
});
