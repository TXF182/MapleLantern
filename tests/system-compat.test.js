/* 灯台 MapleLantern — 系统页兼容诊断渲染回归 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./env.js");

test("系统页：兼容诊断结构可渲染，不把文案字符串塞进 appendChild", () => {
  const { w } = createEnv();
  w.MapleLantern.open();
  const tab = w.document.querySelector('.ml-tab[data-tab="system"]');
  assert.ok(tab, "缺系统页签");
  tab.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  const box = w.document.querySelector('[data-ml-compat="1"]');
  assert.ok(box, "系统页应渲染第三方兼容区");
  assert.ok(box.querySelector(".ml-compat-title"), "兼容区标题必须是 DOM 节点");
});
