/* 灯台 MapleLantern — 实底模式（solid）：一键不透明、去纹理、去模糊 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./env.js");

test("默认关闭：不打扰既有玻璃滑杆", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh" } });
  const root = w.document.querySelector("#ml-root");
  assert.equal(root.getAttribute("data-solid"), "0");
  assert.equal(w.document.documentElement.getAttribute("data-ml-solid"), "0");
});

test("打开实底：alpha 拉满、模糊归零、根属性双写", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", glass: 60, solid: true } });
  const root = w.document.querySelector("#ml-root");
  assert.equal(root.getAttribute("data-solid"), "1");
  assert.equal(w.document.documentElement.getAttribute("data-ml-solid"), "1");
  assert.equal(root.style.getPropertyValue("--ml-surface-alpha"), "1.000", "实底时底色必须不透明");
  assert.equal(root.style.getPropertyValue("--ml-blur"), "0px", "实底时不再模糊");
  assert.equal(root.getAttribute("data-glass"), "0", "data-glass=0 让 @supports 段关掉 backdrop-filter");
});

test("实底压过玻璃滑杆：100% 通透也能一键变实底", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", glass: 100 } });
  const root = w.document.querySelector("#ml-root");
  const before = root.style.getPropertyValue("--ml-surface-alpha");
  assert.ok(parseFloat(before) < 1, "100% 通透时底色本应半透明，实测 " + before);
  w.MapleLantern.updateSetting("solid", true);
  assert.equal(root.style.getPropertyValue("--ml-surface-alpha"), "1.000");
  assert.equal(root.getAttribute("data-solid"), "1");
});

test("关回去：玻璃滑杆的取值立刻恢复", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", glass: 0, solid: true } });
  const root = w.document.querySelector("#ml-root");
  w.MapleLantern.updateSetting("solid", false);
  assert.equal(root.getAttribute("data-solid"), "0");
  assert.equal(w.document.documentElement.getAttribute("data-ml-solid"), "0");
  const alpha = parseFloat(root.style.getPropertyValue("--ml-surface-alpha"));
  assert.ok(alpha <= 1 && alpha >= .72, "关掉后应回到滑杆算出的合法区间，实测 " + alpha);
});

test("设置页有开关，开关页项数不被动到", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  const sw = w.document.querySelector('#ml-panel .ml-switch[aria-label="实底模式"]');
  assert.ok(sw, "设置页应有“实底模式”开关");
  sw.click();
  assert.equal(w.document.querySelector("#ml-root").getAttribute("data-solid"), "1", "点一下就该开");
  assert.equal(sw.getAttribute("aria-checked"), "true");
  w.document.querySelector('[data-tab="switches"]').click();
  assert.equal(w.document.querySelectorAll("#ml-panel .ml-field--opt").length, 11, "开关页仍是 11 项");
});

test("CSS 契约：实底规则带 html 前缀，压得住 CE 背景段的变量", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const css = fs.readFileSync(path.join(__dirname, "..", "src", "style.css"), "utf8");
  assert.match(css, /html\[data-ml-solid="1"\] #ml-root \{/, "缺实底变量覆盖块");
  assert.match(css, /--ml-tex-panel: none;/, "实底必须去纹理");
  assert.match(css, /--ml-sheen-alpha: 0;/, "实底必须去凝光");
});
