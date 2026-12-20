/* 灯台 MapleLantern — 2.0.6 日常关键词与开关页编辑回归
   覆盖：
     ① 默认关键词全部换成汉化版游戏实有选项，旧英文默认自动迁移；
     ② 手机端软键盘引起 window.resize 时，正在编辑的关键词 textarea 不被重建、不丢焦点。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./env.js");

const C = require("../src/core.js");

function tick(w, ms) { return new Promise((r) => w.setTimeout(r, ms || 30)); }

const LEGACY_RULES = [
  "离开", "继续", "返回", "出去", "大厅", "拒绝", "关上衣柜", "专注课程", "去上", "加入",
  "Leave", "Continue", "Back", "Return", "Exit", "Hall"
];
const RULES_ZH = [
  "离开", "继续", "返回", "出去", "大厅", "拒绝", "关上衣柜", "专注课程", "去上", "加入"
];

test("日常关键词：默认全为汉化版游戏实有选项，旧默认自动迁移且不覆盖自定义", () => {
  assert.deepEqual(C.QUICK_NEXT_RULES, RULES_ZH);
  assert.equal(C.QUICK_NEXT_RULES.some((k) => /[A-Za-z]/.test(k)), false, "中文默认词表不再混入英文占位");
  const migrated = C.sanitizeSettings({ quickNextRules: LEGACY_RULES });
  assert.equal(migrated.repaired, true);
  assert.deepEqual(migrated.value.quickNextRules, RULES_ZH, "未改过的旧默认词表应自动迁移");
  const custom = C.sanitizeSettings({ quickNextRules: ["返回", "离开", "Leave"] });
  assert.equal(custom.repaired, false);
  assert.deepEqual(custom.value.quickNextRules, ["返回", "离开", "Leave"], "用户自定义词表保持原样");
});

test("开关页：软键盘引发 resize 时不重建设置页，textarea 保持焦点与未提交内容", async () => {
  const { w } = createEnv({
    seed: { v: 1, lang: "zh", motion: false, optFloatNext: true, optQuickNext: true },
    width: 390,
    height: 844
  });
  await tick(w, 80);
  w.MapleLantern.open();
  const doc = w.document;
  doc.querySelector('[data-tab="switches"]').click();
  const panel = doc.getElementById("ml-panel");
  const ta = doc.querySelector('textarea[data-quick-text="rules"]');
  assert.ok(ta, "开关页应有日常关键词 textarea");
  ta.focus();
  assert.equal(doc.activeElement, ta);
  ta.value = "离开\n返回\n自定义";

  /* 软键盘弹出在 Android WebView 上是 window.resize：等待 onResize 的 150ms 防抖。 */
  w.dispatchEvent(new w.Event("resize"));
  await tick(w, 260);

  assert.equal(panel.getAttribute("data-open"), "1", "面板不能被键盘 resize 关掉");
  assert.equal(ta.isConnected, true, "textarea 不能被 resize 重渲染替换");
  assert.equal(doc.activeElement, ta, "输入框必须保持焦点，键盘才不会被系统收起");
  assert.equal(ta.value, "离开\n返回\n自定义", "未触发的编辑内容不能丢");
  const taAgain = doc.querySelector('textarea[data-quick-text="rules"]');
  assert.equal(taAgain, ta, "仍是同一个 DOM 节点");
});

test("旧默认迁移：挂载后写回新词表，下次启动不再重复修复提示", async () => {
  const first = createEnv({ seed: { v: 1, lang: "zh", motion: false, quickNextRules: LEGACY_RULES } });
  await tick(first.w, 120);
  const saved = JSON.parse(first.w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.deepEqual(saved.quickNextRules, RULES_ZH, "迁移后的默认词表应写回 localStorage");
  const second = createEnv({ seed: saved });
  await tick(second.w, 120);
  assert.equal(second.w.document.querySelector(".ml-toast").hidden, true, "再次启动不应重复弹修复提示");
});