/* 灯台 1.9.11 回归：弹层关闭链的两处缺口（红测先行）
   用户现象：原版作弊页关闭后，再开属性/社交，✕ 与「点背景」都关不掉。
   取证结论：
     ① 背景点击走的是原版最短路径 `#customOverlayContainer onclick="closeOverlay()"`，
        灯台兜底只认「关闭键矩形」，背景完全没人接 —— 原生一旦抛错就整层锁死；
     ② 原版 closeOverlay() 无防御，`T.buttons.reset()` 在 T 被换 passage 清掉后
        会抛 TypeError，且抛在 addClass("hidden") 之前，等于关闭整条链断在原地。
   本文件覆盖：
     A. 背景点击 + 原生抛错 → 必须由灯台收层；
     B. T.buttons 缺失时调用 closeOverlay 不得抛，且必须收起；
     C. 原生被替换成空函数（静默失败）→ 仍要收起；
     D. 原生正常关闭时不重复收层、不写硬隐藏标记；
     E. 异常关闭后重开，硬隐藏标记必须被清干净。
   jsdom 无布局：只断言 DOM 类名与属性，几何留给真机探针。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./env.js");

function tick(w, ms) {
  return new Promise((resolve) => w.setTimeout(resolve, ms || 80));
}

/* 复刻 0.5.13.8 原生 closeOverlay 的关键序列（只保留会抛的那一步 + 收层）：
   wikifier/updateOptions 与本缺陷无关，这里不引 jsdom 拿不到的依赖。 */
function installGameCloseOverlay(w) {
  w.closeOverlay = function () {
    w.T.buttons.reset();                 /* 原版无 ?. —— 这就是抛点 */
    const overlay = w.document.getElementById("customOverlay");
    const host = w.document.getElementById("customOverlayContainer");
    overlay.classList.add("hidden");
    host.classList.add("hidden");
    delete w.T.currentOverlay;
  };
}

function fakeTab() {
  return { activeTab: -1, tabs: null, reset: function () { this.activeTab = -1; this.tabs = null; } };
}

/* jsdom 默认没有游戏样式表，`.hidden` 不会变成 display:none，
   layerStillVisible() 就会把所有层都判成“还开着”。补一条与游戏同义的规则，
   让这里的断言对应真机行为。 */
function injectHiddenCss(w) {
  if (w.document.getElementById("mln-test-hidden-css")) { return; }
  const style = w.document.createElement("style");
  style.id = "mln-test-hidden-css";
  style.textContent = ".hidden{display:none !important;}";
  w.document.head.appendChild(style);
}

function openPanel(w, key) {
  injectHiddenCss(w);
  const container = w.document.getElementById("customOverlayContainer");
  const overlay = w.document.getElementById("customOverlay");
  overlay.setAttribute("data-overlay", key || "characteristics");
  container.classList.remove("hidden");
  overlay.classList.remove("hidden");
  /* 还原 0.5.13.8 真实契约（StoryCaption 模板）：
     容器 onclick=closeOverlay()，弹层自身 stopPropagation。 */
  container.setAttribute("onclick", "closeOverlay()");
  overlay.setAttribute("onclick", "event.stopPropagation()");
  const title = w.document.getElementById("customOverlayTitle");
  title.innerHTML = '<div id="overlayTabs"><div class="tab"><button>Characteristics</button></div></div>' +
    '<div class="customOverlayClose" onclick="closeOverlay()"></div>';
  w.T = w.T || {};
  w.T.buttons = fakeTab();              /* 换 passage 渲染时才建；这里代表“刚打开时还在” */
  installGameCloseOverlay(w);
  w.MapleLanternNative.refresh();
}

function backdropClick(w, x, y) {
  const host = w.document.getElementById("customOverlayContainer");
  const ev = new w.Event("click", { bubbles: true, cancelable: true });
  Object.defineProperty(ev, "clientX", { value: x == null ? 8 : x });
  Object.defineProperty(ev, "clientY", { value: y == null ? 8 : y });
  host.dispatchEvent(ev);
}

test("A 背景点击 + 原生 closeOverlay 抛错：灯台必须收起弹层", async () => {
  const { w } = createEnv();
  await tick(w);
  openPanel(w, "characteristics");
  await tick(w, 300);
  const overlay = w.document.getElementById("customOverlay");
  const container = w.document.getElementById("customOverlayContainer");
  w.closeOverlay = function () { throw new Error("T.buttons is undefined"); };

  backdropClick(w, 8, 8);
  await tick(w, 260);

  assert.ok(overlay.classList.contains("hidden"), "点背景后 overlay 必须收起");
  assert.ok(container.classList.contains("hidden"), "点背景后容器必须收起");
});

test("B T.buttons 缺失：包装后的 closeOverlay 不得抛，且必须收起", async () => {
  const { w } = createEnv();
  await tick(w);
  openPanel(w, "characteristics");
  await tick(w, 300);
  const overlay = w.document.getElementById("customOverlay");
  const container = w.document.getElementById("customOverlayContainer");

  delete w.T.buttons;                   /* 换 passage 后页签实例被清掉 */
  assert.doesNotThrow(() => w.closeOverlay(), "closeOverlay 不得把异常抛给调用方");
  assert.ok(overlay.classList.contains("hidden"), "closeOverlay 必须收起 overlay");
  assert.ok(container.classList.contains("hidden"), "closeOverlay 必须收起容器");
});

test("C 原生 closeOverlay 被替换成空函数：背景点击仍要收起", async () => {
  const { w } = createEnv();
  await tick(w);
  openPanel(w, "social");
  await tick(w, 300);
  const overlay = w.document.getElementById("customOverlay");
  w.closeOverlay = function () { /* 静默失败 */ };

  backdropClick(w, 12, 12);
  await tick(w, 260);

  assert.ok(overlay.classList.contains("hidden"), "原生静默失败时背景点击必须兜底收层");
});

test("D 原生正常关闭：不重复收层、不写硬隐藏标记", async () => {
  const { w } = createEnv();
  await tick(w);
  openPanel(w, "characteristics");
  await tick(w, 300);
  const overlay = w.document.getElementById("customOverlay");
  const container = w.document.getElementById("customOverlayContainer");

  backdropClick(w, 8, 8);
  await tick(w, 260);

  assert.ok(overlay.classList.contains("hidden"));
  assert.ok(container.classList.contains("hidden"));
  assert.notEqual(overlay.getAttribute("data-mln-hard-hidden"), "1",
    "原生已经收干净时不得再补硬隐藏，否则下次开层要靠 clearHardHidden 才恢复");
});

test("E 异常关闭后重开：硬隐藏标记必须清掉、弹层可见", async () => {
  const { w } = createEnv();
  await tick(w);
  openPanel(w, "characteristics");
  await tick(w, 300);
  const overlay = w.document.getElementById("customOverlay");
  const container = w.document.getElementById("customOverlayContainer");
  w.closeOverlay = function () { throw new Error("boom"); };

  backdropClick(w, 8, 8);
  await tick(w, 260);

  const reshow = w.document.getElementById("customOverlay");
  reshow.setAttribute("data-overlay", "social");
  container.classList.remove("hidden");
  reshow.classList.remove("hidden");
  w.MapleLanternNative.refresh();
  await tick(w, 260);
  assert.equal(reshow.getAttribute("data-mln-hard-hidden"), null,
    "重开时硬隐藏标记必须被清掉");
  assert.notEqual(w.getComputedStyle(reshow).display, "none",
    "重开后弹层必须是可见状态");
});

test("F 同 id 出现第二份弹层：原生只关第一份时灯台必须把可见的那份也收掉", async () => {
  const { w } = createEnv();
  await tick(w);
  openPanel(w, "characteristics");
  await tick(w, 300);
  const first = w.document.getElementById("customOverlay");
  const ghost = first.cloneNode(true);
  ghost.setAttribute("data-mln-ghost", "1");
  w.document.body.appendChild(ghost);           /* ModLoader / 重复 overlayReplace 的残留 */
  const container = w.document.getElementById("customOverlayContainer");

  /* 原生只认第一份：这正是「✕ 有反应、面板却还在、也不报错」的形态 */
  w.closeOverlay = function () {
    first.classList.add("hidden");
    container.classList.add("hidden");
  };

  const btn = ghost.querySelector(".customOverlayClose") || first.querySelector(".customOverlayClose");
  btn.dispatchEvent(new w.Event("click", { bubbles: true, cancelable: true }));
  await tick(w, 300);

  assert.ok(ghost.classList.contains("hidden"), "可见的第二份弹层必须被收起");
});

test("G 兜底关层后仍在 hidden 时刷新，也必须撤掉硬隐藏（否则重开是空白）", async () => {
  const { w } = createEnv();
  await tick(w);
  openPanel(w, "characteristics");
  await tick(w, 300);
  const overlay = w.document.getElementById("customOverlay");
  const container = w.document.getElementById("customOverlayContainer");
  w.closeOverlay = function () { throw new Error("boom"); };

  backdropClick(w, 8, 8);                 /* 兜底关层，写下硬隐藏 */
  await tick(w, 260);
  w.MapleLanternNative.refresh();          /* 页面在关着的时候又刷了一拍 */
  await tick(w, 260);

  /* 重开：只由游戏撤 .hidden，不再手动 refresh */
  overlay.setAttribute("data-overlay", "social");
  container.classList.remove("hidden");
  overlay.classList.remove("hidden");
  await tick(w, 80);

  assert.equal(overlay.getAttribute("data-mln-hard-hidden"), null,
    "关着时的刷新就该把硬隐藏撤掉");
  assert.notEqual(w.getComputedStyle(overlay).display, "none",
    "重开后弹层必须可见");
});
