/* 灯台 MapleLantern — 2.0.5 悬浮继续按钮尺寸回归 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { createEnv } = require("./env.js");
const C = require("../src/core.js");

const CSS = fs.readFileSync(path.join(__dirname, "..", "src", "maplelantern-native.css"), "utf8").replace(/\s+/g, " ");
const STYLE = fs.readFileSync(path.join(__dirname, "..", "src", "style.css"), "utf8").replace(/\s+/g, " ");

function tick(w, ms) { return new Promise((r) => w.setTimeout(r, ms || 30)); }

test("2.0.5 开关页：悬浮继续开关置顶，关闭时尺寸区收起，开启后宽高滑杆 100% 起只往上调", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false, optFloatNext: false } });
  await tick(w);
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="switches"]').click();

  const fields = w.document.querySelectorAll("#ml-panel .ml-field--opt");
  assert.equal(fields.length, 11);
  assert.equal(fields[0].getAttribute("data-opt-key"), "optFloatNext", "悬浮继续开关必须排在开关页最上面");

  const box = w.document.querySelector('[data-opt-key="optFloatNext"] [data-next-size="1"]');
  assert.ok(box, "悬浮开关下要有宽高设置区");
  assert.equal(box.hidden, true, "开关关闭时尺寸区应收起");
  const root = w.document.documentElement;
  assert.equal(root.style.getPropertyValue("--ml-next-w"), "1", "默认宽度比例 1（原尺寸）");
  assert.equal(root.style.getPropertyValue("--ml-next-h"), "1", "默认高度比例 1（原尺寸）");

  const sw = w.document.querySelector('[data-opt-key="optFloatNext"] .ml-switch');
  sw.click();
  await tick(w, 80);
  assert.equal(box.hidden, false, "打开开关后尺寸区要展开");
  assert.equal(sw.getAttribute("aria-checked"), "true");

  const ws = w.document.querySelector('.ml-slider[data-key="nextWidth"]');
  const hs = w.document.querySelector('.ml-slider[data-key="nextHeight"]');
  assert.ok(ws && hs, "宽度与高度滑杆都要出现");
  assert.equal(ws.getAttribute("aria-valuemin"), "100");
  assert.equal(ws.getAttribute("aria-valuemax"), "240");
  assert.equal(ws.getAttribute("aria-valuenow"), "100");
  assert.equal(hs.getAttribute("aria-valuemin"), "100");
  assert.equal(hs.getAttribute("aria-valuemax"), "200");
  assert.equal(hs.getAttribute("aria-valuenow"), "100");

  ws.dispatchEvent(new w.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  assert.equal(ws.getAttribute("aria-valuenow"), "105");
  assert.equal(root.style.getPropertyValue("--ml-next-w"), "1.05", "滑杆改动要即时更新根节点比例变量");
  assert.equal(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).nextWidth, 105);

  ws.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Home", bubbles: true }));
  assert.equal(ws.getAttribute("aria-valuenow"), "100", "最小只能回到原尺寸 100%");
  assert.equal(root.style.getPropertyValue("--ml-next-w"), "1");

  hs.dispatchEvent(new w.KeyboardEvent("keydown", { key: "End", bubbles: true }));
  assert.equal(hs.getAttribute("aria-valuenow"), "200");
  assert.equal(root.style.getPropertyValue("--ml-next-h"), "2");
  assert.equal(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).nextHeight, 200);

  sw.click();
  await tick(w, 40);
  assert.equal(box.hidden, true, "关闭开关后尺寸区重新收起");
  assert.equal(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).nextHeight, 200, "关闭不改掉已保存尺寸");
});

test("2.0.5 设置修复与 CSS 契约：宽高最小 100%，默认不再拉成 220px 长条", () => {
  const d = C.sanitizeSettings({});
  assert.equal(d.value.optFloatNext, true, "悬浮继续按钮默认开启");
  assert.equal(d.value.optQuickNext, true, "日常快速按钮默认开启");
  assert.equal(d.value.nextWidth, 100);
  assert.equal(d.value.nextHeight, 100);

  const low = C.sanitizeSettings({ nextWidth: 50, nextHeight: 999 });
  assert.equal(low.value.nextWidth, 100, "宽度低于原尺寸要夹回 100%");
  assert.equal(low.value.nextHeight, 200, "高度上限 200%");
  assert.equal(low.repaired, true);

  const snap = C.sanitizeSettings({ nextWidth: 133, nextHeight: 103 });
  assert.equal(snap.value.nextWidth, 135, "宽度 5% 步进");
  assert.equal(snap.value.nextHeight, 105, "高度 5% 步进");
  assert.equal(snap.repaired, true);

  const bad = C.sanitizeSettings({ nextWidth: "wide", nextHeight: null });
  assert.equal(bad.value.nextWidth, 100);
  assert.equal(bad.value.nextHeight, 100);
  assert.equal(bad.repaired, true);

  assert.match(CSS, /\[data-ml-next-float="1"\][^{]*\{[^}]*min-width: calc\(6\.5em \* var\(--ml-next-w, 1\)\) !important/);
  assert.match(CSS, /min-height: calc\(\(30px \+ 22px \* var\(--mlc-font-scale, 1\)\) \* var\(--ml-next-h, 1\)\) !important/);
  assert.doesNotMatch(CSS, /min-width: min\(220px, 62vw\)/, "默认悬浮按钮不能再被 220px 拉成长条");
  assert.match(STYLE, /\.ml-next-size\[hidden\] \{ display: none; \}/);
  assert.match(STYLE, /\.ml-next-size-row > \.ml-scale/);
});