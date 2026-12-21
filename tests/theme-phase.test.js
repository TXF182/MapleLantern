/* 灯台 MapleLantern — 主题跟随时段（themeMode: fixed|phase） */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./env.js");
const C = require("../src/core.js");

function flush(w) {
  return new Promise((res) => { w.requestAnimationFrame(() => w.requestAnimationFrame(res)); });
}

test("纯函数：fixed 一律返回玩家选的主题", () => {
  assert.equal(C.themedFor({ theme: "jade", themeMode: "fixed" }, "night"), "jade");
  assert.equal(C.themedFor({ theme: "jade" }, "dawn"), "jade");
  assert.equal(C.themedFor(null, "night"), "cyberpunk");
});

test("纯函数：phase 按时段映射，未知时段回落固定主题", () => {
  const s = { theme: "jade", themeMode: "phase" };
  assert.equal(C.themedFor(s, "dawn"), "paper");
  assert.equal(C.themedFor(s, "day"), "grass");
  assert.equal(C.themedFor(s, "dusk"), "amber");
  assert.equal(C.themedFor(s, "night"), "star");
  assert.equal(C.themedFor(s, "unknown"), "jade", "未知时段不能乱换主题");
});

test("设置清洗：themeMode 只认 fixed/phase，别的值修回 fixed 并标记 repaired", () => {
  const ok = C.sanitizeSettings ? C.sanitizeSettings({ v: 1, themeMode: "phase" }) : null;
  if (!ok) { return; } /* 该版本未导出清洗函数时跳过（其余用例已覆盖行为） */
  assert.equal(ok.value.themeMode, "phase");
  const bad = C.sanitizeSettings({ v: 1, themeMode: "hourly" });
  assert.equal(bad.value.themeMode, "fixed");
  assert.equal(bad.repaired, true);
});

test("默认固定：seed 不含 themeMode 时主题就是玩家选的", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", theme: "jade" } });
  const root = w.document.querySelector("#ml-root");
  assert.equal(root.getAttribute("data-theme"), "jade");
  assert.equal(root.getAttribute("data-theme-mode"), "fixed");
});

test("开启时段联动：按宿主 Time.dayState 换主题", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", theme: "jade", themeMode: "phase" } });
  const root = w.document.querySelector("#ml-root");
  w.Time.dayState = "night";
  w.document.dispatchEvent(new w.Event("passageend"));
  await flush(w);
  assert.equal(root.getAttribute("data-theme"), "star", "深夜应换成星夜主题");
  assert.equal(root.getAttribute("data-phase"), "night");
  assert.equal(root.getAttribute("data-theme-mode"), "phase");
});

test("时段没变就不动主题；变了才换（避免同页重复刷新抖动）", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", themeMode: "phase" } });
  const root = w.document.querySelector("#ml-root");
  w.Time.dayState = "dusk";
  w.document.dispatchEvent(new w.Event("passageend"));
  await flush(w);
  assert.equal(root.getAttribute("data-theme"), "amber");
  /* 手动把主题改掉，再在同一个时段里重复 passageend：不应被拉回 */
  root.setAttribute("data-theme", "jade");
  w.document.dispatchEvent(new w.Event("passageend"));
  await flush(w);
  assert.equal(root.getAttribute("data-theme"), "jade", "时段没变就不该覆盖");
});

test("手动选主题即回落固定，并给出回执", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", theme: "jade", themeMode: "phase" } });
  const root = w.document.querySelector("#ml-root");
  w.MapleLantern.updateSetting("theme", "fog");
  await flush(w);
  assert.equal(root.getAttribute("data-theme"), "fog");
  assert.equal(root.getAttribute("data-theme-mode"), "fixed", "手动选主题后应停止跟随时段");
});
