/* 1.9.0 弹层退出回归（红测先行）（红测先行）
   真机现象：先开「模组作弊」再点侧栏属性/社交，浮层退不出去；只有在开关里
   关掉「原生弹层/属性卡」才能退出。已用 Chromium + 真实 game.css 复现两条
   机械原因，这里分别钉死：
     ① 关闭键被别的层截走时，落点命中关闭键矩形也要能收层（不再只认 #ui-bar）；
     ② data-mln-ce 残留会让 :not([data-mln-ce="1"]) 整批外壳/关闭键规则失效，
        ✕ 塌成 0 高 —— 每次 apply 必须按真实内容清掉残留标记；
     ③ 关掉「原生弹层/属性卡」只撤换皮，宿主留在 body（2.0.2 及以前退回
        passage 会被层叠上下文压到侧栏之下，卡片开着时侧栏点不动，2026-12-19 改回）；
     ④ 侧栏开合箭头不再由本包换皮，交还原版几何。
   jsdom 无布局：几何用 mock 矩形，只断言 DOM 状态与样式表文本。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { createEnv } = require("./env.js");

const CSS = fs.readFileSync(path.join(__dirname, "..", "src", "maplelantern-native.css"), "utf8");

function tick(w, ms) {
  return new Promise((resolve) => w.setTimeout(resolve, ms || 80));
}

function settings(w, patch) {
  const next = Object.assign({ v: 1, lang: "zh", motion: false }, patch || {});
  w.localStorage.setItem("MapleLantern.settings.v1", JSON.stringify(next));
}

const SHELL = "<div id='ui-bar'><div id='overlayButtons'><button id='ui-bar-btn'>OPTIONS</button></div></div>" +
  "<div id='story'><div id='passages'><div class='passage'>走廊" +
  "<a class='link-internal macro-link' data-passage='Hall'>大厅</a></div></div></div>";

const CHAR_CONTENT = "<div class='characteristic-box-list'><div class='characteristic-box'>" +
  "<div class='characteristic-top-line'><div class='characteristic-title'>纯洁</div>" +
  "<div class='characteristic-level'><big>100%</big></div></div>" +
  "<div class='meter'><div style='width:100%'></div></div></div></div>";

function mountOverlay(w, opts) {
  opts = opts || {};
  const passage = w.document.querySelector("#passages .passage");
  const host = w.document.createElement("div");
  host.id = "customOverlayContainer";
  host.className = "customOverlayContainer";
  host.innerHTML =
    '<div id="customOverlay" class="customOverlay" data-overlay="' + (opts.key || "characteristics") + '">' +
    '<div id="customOverlayTitle"><div id="overlayTabs"><button class="tab-selected">属性</button>' +
    '<button>Close</button></div><div class="customOverlayClose"></div></div>' +
    '<div id="customOverlayContent">' + (opts.content || CHAR_CONTENT) + "</div></div>";
  if (opts.ce !== false) { /* 默认不写 CE 标记 */ }
  if (opts.ce) { host.firstChild.setAttribute("data-mln-ce", "1"); }
  passage.appendChild(host);
  const close = host.querySelector(".customOverlayClose");
  close.getBoundingClientRect = function () {
    return { left: 300, top: 60, right: 344, bottom: 104, width: 44, height: 44 };
  };
  return host;
}

/* ① 关闭键被整层遮罩/面板截走：target 不在弹层里，但落点就在 ✕ 上 */
test("① 落点在 ✕ 矩形内、target 在弹层外时，点击仍能收层", async () => {
  const { w } = createEnv({ html: SHELL, seed: { v: 1, lang: "zh", motion: false } });
  await tick(w, 120);
  const host = mountOverlay(w);
  const overlay = w.document.getElementById("customOverlay");

  const mask = w.document.createElement("div");
  mask.id = "ml-test-mask";
  w.document.body.appendChild(mask);
  mask.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true, clientX: 322, clientY: 82 }));
  await tick(w, 200);
  assert.equal(overlay.classList.contains("hidden"), true, "落点在关闭键矩形内必须能退出");
  assert.equal(host.classList.contains("hidden"), true, "宿主层同样要收掉");
});

test("①-b 落点不在关闭键上时，遮罩点击不误关", async () => {
  const { w } = createEnv({ html: SHELL, seed: { v: 1, lang: "zh", motion: false } });
  await tick(w, 120);
  mountOverlay(w);
  const overlay = w.document.getElementById("customOverlay");
  const mask = w.document.createElement("div");
  w.document.body.appendChild(mask);

  mask.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true, clientX: 40, clientY: 400 }));
  await tick(w, 200);
  assert.equal(overlay.classList.contains("hidden"), false, "普通位置的点击必须原样放过");
});

/* ② CE 标记残留：内容已经不是 CE 面板，属性必须被清掉 */
test("② 非 CE 内容上残留的 data-mln-ce 会被清掉，关闭键规则重新生效", async () => {
  const { w } = createEnv({ html: SHELL, seed: { v: 1, lang: "zh", motion: false } });
  await tick(w, 120);
  const host = mountOverlay(w, { ce: true });
  const overlay = w.document.getElementById("customOverlay");
  assert.equal(overlay.getAttribute("data-mln-ce"), "1", "前置：标记确实残留");

  w.document.getElementById("ui-bar-btn").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await tick(w, 300);
  assert.equal(overlay.getAttribute("data-mln-ce"), null, "残留标记必须清掉");
  assert.equal(host.getAttribute("data-mln-ce-host"), null, "宿主抬层标记一并清掉");
});

/* ③ 关闭「原生弹层/属性卡」后，宿主仍留在 body（只撤换皮，不撤宿主位置） */
test("③ 关掉原生弹层只撤换皮，容器仍留在 body", async () => {
  const { w } = createEnv({ html: SHELL, seed: { v: 1, lang: "zh", motion: false, optOverlay: true } });
  await tick(w, 120);
  const passage = w.document.querySelector("#passages .passage");
  const host = mountOverlay(w);
  w.MapleLanternNative.apply();
  await tick(w, 160);
  assert.equal(host.parentElement, w.document.body, "前置：开启时宿主已被抬起");

  settings(w, { optOverlay: false });
  w.document.getElementById("ui-bar-btn").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await tick(w, 320);
  assert.equal(w.document.documentElement.getAttribute("data-ml-opt-overlay"), null, "前置：换皮开关已撤");
  assert.equal(host.parentElement, w.document.body, "关闭美化只撤换皮，宿主不能退回 passage");
  assert.equal(passage.contains(host), false);
});

/* ④ 样式契约：箭头交还原版；关闭键规则要带 CE 残留兜底 */
test("④ 样式表：不再换皮 #ui-bar-toggle，关闭键规则含 CE 残留兜底", () => {
  assert.equal(/#ui-bar-toggle\s*[,{]/.test(CSS), false, "侧栏开合箭头不得再由本包改尺寸/位置");
  assert.ok(/\.customOverlayClose[\s\S]{0,400}#customOverlay\[data-mln-ce="1"\]:not\(\[data-mln-ce-content="1"\]\)/.test(CSS) ||
    /:not\(\[data-mln-ce-content="1"\]\)[\s\S]{0,200}\.customOverlayClose/.test(CSS),
    "关闭键规则必须有「标记残留但内容不是 CE」的兜底选择器");
  assert.equal(/:has\(#cheat_extended_options/.test(CSS), false, "不得用后代 :has 扫 CE 节点");
});
