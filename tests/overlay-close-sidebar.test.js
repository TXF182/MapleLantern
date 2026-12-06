/* 1.8.10 贴吧“调字体后属性界面关闭键失效”回归。
   已确认的一条可复现路径：弹层宿主仍在 passage，侧栏 z-index:30 整块压住
   fixed 弹层；点击坐标在可见的 Close / ✖ 上，事件 target 却是 #ui-bar，
   原生 onclick 与灯台的直接命中都收不到。jsdom 无布局，关闭键矩形用 mock
   提供，只验证“target 落在侧栏时按关闭键矩形兜底”和三条排除边界。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./env.js");

const ICON = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
const PASSAGE = '<div class="passage-body">走廊<br><br>' +
  '<img class="icon" src="' + ICON + '"><br>' +
  '<a class="link-internal macro-link" data-passage="Hall">大厅</a></div>';

function shell() {
  return "<div id='story'><div id='passages'><div class='passage'>" + PASSAGE + "</div></div></div>" +
    "<div id='ui-bar'><button id='ui-bar-btn'>OPTIONS</button></div>";
}

function mountOverlay(w, key) {
  const passage = w.document.querySelector("#passages .passage");
  const host = w.document.createElement("div");
  host.id = "customOverlayContainer";
  host.className = "customOverlayContainer";
  host.innerHTML =
    '<div id="customOverlay" class="customOverlay" data-overlay="' + (key || "options") + '">' +
    '<div id="customOverlayTitle"><div id="overlayTabs"><button class="tab-selected">OPTIONS</button></div>' +
    '<div class="customOverlayClose"></div></div>' +
    '<div id="customOverlayContent"><p>选项</p></div></div>';
  passage.appendChild(host);
  const close = host.querySelector(".customOverlayClose");
  close.getBoundingClientRect = function () {
    return { left: 20, top: 20, right: 64, bottom: 64, width: 44, height: 44 };
  };
  return host;
}

function clickBar(w, x, y) {
  const btn = w.document.getElementById("ui-bar-btn");
  btn.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true, clientX: x, clientY: y }));
}

function tick(w, ms) {
  return new Promise((resolve) => w.setTimeout(resolve, ms || 80));
}

test("侧栏压住 Close：点在关闭键矩形内时按矩形兜底收层", async () => {
  const { w } = createEnv({ html: shell(), seed: { v: 1, lang: "zh", motion: false } });
  await tick(w, 120);
  mountOverlay(w, "options");
  const overlay = w.document.getElementById("customOverlay");
  assert.equal(overlay.classList.contains("hidden"), false, "初始必须是打开态");

  clickBar(w, 42, 42);
  await tick(w, 160);
  assert.equal(overlay.classList.contains("hidden"), true, "目标落在侧栏但坐标命中 Close 时必须能退出");
});

test("侧栏其他位置不能被当成 Close", async () => {
  const { w } = createEnv({ html: shell(), seed: { v: 1, lang: "zh", motion: false } });
  await tick(w, 120);
  mountOverlay(w, "options");
  const overlay = w.document.getElementById("customOverlay");

  clickBar(w, 200, 300);
  await tick(w, 160);
  assert.equal(overlay.classList.contains("hidden"), false, "侧栏普通按钮必须保持原行为");
});

test("随身衣物页保留左侧图标：同样坐标不触发关闭兜底", async () => {
  const { w } = createEnv({ html: shell(), seed: { v: 1, lang: "zh", motion: false } });
  await tick(w, 120);
  mountOverlay(w, "carriedclothes");
  const overlay = w.document.getElementById("customOverlay");

  clickBar(w, 42, 42);
  await tick(w, 160);
  assert.equal(overlay.classList.contains("hidden"), false, "MEE 随身衣物页必须保留侧栏点击");
});
