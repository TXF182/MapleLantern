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

function openSystem(w) {
  w.MapleLantern.open();
  const tab = w.document.querySelector('.ml-tab[data-tab="system"]');
  assert.ok(tab, "缺系统页签");
  tab.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
}

function hostStatus(w) {
  const rows = w.document.querySelectorAll(".ml-dl-row");
  for (const r of rows) {
    const dt = r.querySelector("dt");
    const dd = r.querySelector("dd");
    if (dt && dt.textContent === "主 UI") { return dd ? dd.textContent : null; }
  }
  return null;
}

test("混装识别：合法宿主 UI 被识别为已连接", () => {
  const { w } = createEnv({ host: true });
  openSystem(w);
  assert.match(hostStatus(w), /已连接 v1/, "apiVersion 1 + getCapabilities 必须识别为宿主");
});

test("混装回退：apiVersion 非 1 时回退独立外观", () => {
  const { w } = createEnv();
  w.DoLGameUI = { ui: { apiVersion: 2, getCapabilities: () => ({}), getTheme: () => null } };
  openSystem(w);
  assert.equal(hostStatus(w), "独立外观", "apiVersion 失配必须回退，不挂到残缺宿主");
});

test("混装回退：getCapabilities 非函数时回退独立外观", () => {
  const { w } = createEnv();
  w.DoLGameUI = { ui: { apiVersion: 1, getCapabilities: "not-a-function", getTheme: () => null } };
  openSystem(w);
  assert.equal(hostStatus(w), "独立外观", "能力接口失配必须回退");
});

test("混装回退：装饰探针必须是函数，伪造字符串不算已安装", () => {
  const { w } = createEnv();
  w.decoZ = "not-a-function";
  openSystem(w);
  const bridge = w.document.querySelector('[data-ml-bridge="decorations"]');
  assert.equal(bridge, null, "字符串型装饰全局不应被识别为装饰模组");
});
