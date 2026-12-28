/* 灯台 MapleLantern — 2.1.3 审查落修回归：core.js / render.js（条目 A–O + 本轮词典）
 * 方法：纯逻辑走 core 导出函数直断言；渲染层能走 jsdom 行为的走行为，
 * 生命周期句柄/观察器这类 jsdom 拿不到监听表的，补源码静态断言。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const C = require("../src/core.js");
const { createEnv } = require("./env.js");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const RENDER = fs.readFileSync(path.join(__dirname, "..", "src", "render.js"), "utf8");

/* ---------- A: sanitizeSettings 缺键 / null 必须落默认值 ---------- */
test("A: themeMode / solid 缺键与 null 回落默认值，非法值修复", () => {
  const empty = C.sanitizeSettings({}).value;
  assert.equal(empty.themeMode, C.DEFAULTS.themeMode);
  assert.equal(empty.solid, C.DEFAULTS.solid);
  const nil = C.sanitizeSettings(null).value;
  assert.equal(nil.themeMode, "fixed");
  assert.equal(nil.solid, false);
  const ok = C.sanitizeSettings({ themeMode: "phase", solid: true });
  assert.equal(ok.value.themeMode, "phase");
  assert.equal(ok.value.solid, true);
  const bad = C.sanitizeSettings({ themeMode: "weird", solid: "yes" });
  assert.equal(bad.value.themeMode, "fixed");
  assert.equal(bad.value.solid, false);
  assert.equal(bad.repaired, true);
});

/* ---------- H: 正文自定义色接受 3 位 hex，非法仍拒收 ---------- */
test("H: normalizeHex 支持 3 位缩写，与 cssColorToHex 同口径", () => {
  assert.equal(C.normalizeHex("#abc"), "#aabbcc");
  assert.equal(C.normalizeHex("#AbC"), "#aabbcc");
  assert.equal(C.normalizeHex("#ab"), null);
  assert.equal(C.normalizeHex("#abc12"), null);
  assert.equal(C.normalizeHex("zzzzzz"), null);
  const s = C.sanitizeSettings({ textColor: "#236" });
  assert.equal(s.value.textColor, "#223366");
});

/* ---------- N: penetrate 零消费，解析字段已删 ---------- */
test("N: readThirdParty 不再输出未上屏的 penetrate 字段", () => {
  const tp = C.readThirdParty({
    Dynamicest: { Settings: { DynamicestFlash: true, DynamicestDisplayPenetrate: true } }
  });
  assert.ok(tp.dynamicest);
  assert.equal("penetrate" in tp.dynamicest, false);
});

/* ---------- O: State.passage 为 Passage 对象时取 .name ---------- */
test("O: passage 对象取 .name，裸字符串与 null 行为不变", () => {
  assert.equal(C.readModel({ passage: { name: "Hallway" } }).scene, "Hallway");
  assert.equal(C.readModel({ passage: "Corridor" }).scene, "Corridor");
  assert.equal(C.readModel({ passage: null }).scene, null);
  assert.equal(C.readModel({ passage: { other: 1 } }).scene, null);
});

/* ---------- 词典：本轮新增键 zh/en 对称、非空 ---------- */
const NEW_KEYS = [
  "compat.host.action", "compat.ce.action", "compat.mee.action", "compat.basicneeds.action",
  "compat.smartphone.action", "compat.modloaderNeo.action",
  "assets.err.no-file", "assets.err.no-idb", "assets.err.idb-blocked", "assets.err.not-image",
  "assets.err.too-large", "assets.err.canvas-unavailable", "assets.err.decode-failed", "assets.err.encode-failed",
  "toast.settingsReset"
];

test("词典: 新增 15 键 zh / en 齐全且非空", () => {
  for (const k of NEW_KEYS) {
    assert.ok(String(C.STRINGS.zh[k]).trim().length > 0, "zh 缺 " + k);
    assert.ok(String(C.STRINGS.en[k]).trim().length > 0, "en 缺 " + k);
  }
  const zh = Object.keys(C.STRINGS.zh).sort();
  const en = Object.keys(C.STRINGS.en).sort();
  assert.deepEqual(zh, en, "zh/en 键集合必须对称");
});

/* ---------- K: 英文服饰名提示与实际行为一致 ---------- */
test("K: 英文 worn.note 不再声称优先汉化包名", () => {
  assert.doesNotMatch(C.STRINGS.en["worn.note"], /Chinese pack when available/i);
});

/* ---------- B/C/D/J: 生命周期句柄与观察器成对清理（静态断言） ---------- */
test("B/C/D/J: destroy 清理第三方跳转定时器、长任务观察器、面板 body 滚动监听与挂载句柄", () => {
  assert.match(RENDER, /state\.thirdPartyTimer/);
  assert.match(RENDER, /clearTimeout\(state\.thirdPartyTimer\)/);
  assert.match(RENDER, /state\.longTaskObserver/);
  assert.match(RENDER, /state\.longTaskObserver\.disconnect\(\)/);
  assert.match(RENDER, /panelBody\.removeEventListener\("scroll", markPanelScrolling\)/);
  assert.match(RENDER, /if \(state\.disposed\) \{ return; \}\n\s*if \(state\.mounted\)/);
  assert.match(RENDER, /removeEventListener\("DOMContentLoaded", mount\)/);
});

/* ---------- E: renderActive 复用已构建模型 ---------- */
test("E: renderActive 接受可选 model，applyPassage 把已构建模型传下去", () => {
  assert.match(RENDER, /function renderActive\(animate, model\)/);
  assert.match(RENDER, /renderActive\(false, model\)/);
});

/* ---------- F: 趋势历史落盘带脏检查 ---------- */
test("F: saveInsights 序列化不变则跳过写盘（静态断言）", () => {
  assert.match(RENDER, /insightsSaved/);
});

/* ---------- G: 导入文本 / 本地历史 256KB 上限 ---------- */
test("G: 体积上限常量与超限回执（静态断言）", () => {
  assert.match(RENDER, /IMPORT_MAX_CHARS/);
  assert.match(RENDER, /reason: "size"/);
});

/* ---------- 行为：超大配置文本被拒，不进 JSON 解析 ---------- */
test("G: _importConfigText 超限返回 size 失败回执", () => {
  const { w } = createEnv();
  const huge = "x".repeat(256 * 1024 + 1);
  const res = w.MapleLantern._importConfigText(huge);
  assert.equal(res.ok, false);
  assert.equal(res.reason, "size");
});

/* ---------- 行为：超大本地历史按损坏处理，不抛 ---------- */
test("G: 超大 insights 历史读取后降级为空，打开面板不抛", () => {
  const { w } = createEnv();
  w.localStorage.setItem("MapleLantern.insights.v1", "x".repeat(256 * 1024 + 1));
  assert.doesNotThrow(() => w.MapleLantern._reloadInsights());
  w.MapleLantern.open();
  assert.ok(w.document.querySelector("#ml-pane"));
  w.close();
});

/* ---------- 行为：同页数值未变不重复写趋势 localStorage ---------- */
test("F: 连续两次 passageend 数值不变，脏检查跳过第二次写盘", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  if (w.MapleLanternDecoPanel) { w.MapleLanternDecoPanel.destroy(); }
  w.localStorage.removeItem("MapleLantern.insights.v1");
  w.MapleLantern._reloadInsights();
  /* jsdom Storage 实例方法不可覆盖，整包替换 localStorage 来计数写次数。 */
  const real = w.localStorage;
  let writes = 0;
  Object.defineProperty(w, "localStorage", {
    configurable: true,
    value: {
      getItem: (k) => real.getItem(k),
      removeItem: (k) => real.removeItem(k),
      setItem: (k, v) => { writes++; real.setItem(k, v); }
    }
  });
  w.SugarCube.State.passage = "Passage One";
  w.Time.hour = 9;
  w.Time.minute = 5;
  w.document.dispatchEvent(new w.Event("passageend"));
  await sleep(60);
  const afterFirst = writes;
  assert.ok(afterFirst >= 1, "首次采样应落盘一次");
  w.document.dispatchEvent(new w.Event("passageend"));
  await sleep(60);
  assert.equal(writes, afterFirst, "内容未变不得重复写 localStorage");
  w.close();
});

/* ---------- 行为：destroy 幂等，状态置 disposed ---------- */
test("destroy: 根节点移除、disposed 置位、二次销毁不抛", () => {
  const { w } = createEnv();
  w.MapleLantern.destroy();
  assert.equal(w.document.getElementById("ml-root"), null);
  assert.equal(w.MapleLantern._state().disposed, true);
  assert.doesNotThrow(() => w.MapleLantern.destroy());
});
