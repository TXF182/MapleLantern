/* 灯台 1.8.1 贴吧反馈回归（红测先行）
   覆盖：
     ① 灯台面板遮罩压住原生 ✖ —— 点遮罩要连原生浮层一起收；
     ② 移动端页签条「Close」按钮纳入关闭兜底；
     ③ 存档列表 .green / .gold 语义色不能被灯台的淡色规则压死；
     ④ 关「正文选项卡片」后，collapseBreaks 删掉的分隔 <br> 必须原位插回。
   jsdom 无布局：这里只断言 DOM 与样式表文本，几何留给真机探针。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { createEnv } = require("./env.js");

const CSS = fs.readFileSync(path.join(__dirname, "..", "src", "maplelantern-native.css"), "utf8");
const RENDER = fs.readFileSync(path.join(__dirname, "..", "src", "render.js"), "utf8");

function tick(w, ms) {
  return new Promise((resolve) => w.setTimeout(resolve, ms || 60));
}

const ICON = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

/* 真实结构：正文 <br><br>，每个选项是 <img class="icon"><br><a class="macro-link">。 */
const OPTIONS = '<div class="passage-body">走廊尽头<br><br>' +
  [["Garden", "花园"], ["Hall", "大厅"], ["Street", "街道"]].map(function (it) {
    return '<img class="icon" src="' + ICON + '"><br>' +
      '<a class="link-internal macro-link" data-passage="' + it[0] + '">' + it[1] + " (0:01)</a>";
  }).join("") + "</div>";

function shell(passageHtml) {
  return "<div id='story'><div id='passages'><div class='passage'>" + passageHtml + "</div></div></div>" +
    "<div id='overlayButtons'><button>OPTIONS</button></div>";
}

function mountOverlay(w, tabsHtml) {
  const passage = w.document.querySelector("#passages .passage");
  const host = w.document.createElement("div");
  host.id = "customOverlayContainer";
  host.className = "customOverlayContainer";
  host.innerHTML =
    '<div id="customOverlay" class="customOverlay" data-overlay="options">' +
    '<div id="customOverlayTitle"><span>选项</span><div id="overlayTabs">' + tabsHtml + "</div></div>" +
    '<div id="customOverlayContent"><p>选项</p></div></div>';
  passage.appendChild(host);
  return host;
}

function settings(w, patch) {
  const next = Object.assign({ v: 1, lang: "zh", motion: false }, patch || {});
  w.localStorage.setItem("MapleLantern.settings.v1", JSON.stringify(next));
}

test("②-1 页签条 Close 按钮：原生 closeOverlay 缺失时兜底收掉浮层", async () => {
  const { w } = createEnv({ html: shell(OPTIONS), seed: { v: 1, lang: "zh", motion: false } });
  await tick(w, 120);
  mountOverlay(w, '<button class="tab-selected">OPTIONS</button><button>Close</button>');
  const overlay = w.document.getElementById("customOverlay");
  assert.equal(overlay.classList.contains("hidden"), false, "初始必须是打开态");

  const close = w.document.querySelector("#overlayTabs button:nth-child(2)");
  close.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
  await tick(w, 120);

  assert.equal(overlay.classList.contains("hidden"), true, "点页签条 Close 必须能退出浮层");
});

test("②-2 普通页签不能被当成关闭键", async () => {
  const { w } = createEnv({ html: shell(OPTIONS), seed: { v: 1, lang: "zh", motion: false } });
  await tick(w, 120);
  mountOverlay(w, '<button class="tab-selected">OPTIONS</button><button>Close</button>');
  const overlay = w.document.getElementById("customOverlay");

  const tab = w.document.querySelector("#overlayTabs button:nth-child(1)");
  tab.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
  await tick(w, 120);

  assert.equal(overlay.classList.contains("hidden"), false, "切页签不能顺带把浮层关掉");
});

test("① closeNativeOverlay：可见时收层，已收起时不做多余动作", async () => {
  const { w } = createEnv({ html: shell(OPTIONS), seed: { v: 1, lang: "zh", motion: false } });
  await tick(w, 120);
  mountOverlay(w, '<button class="tab-selected">OPTIONS</button>');
  assert.equal(typeof w.MapleLanternNative.closeNativeOverlay, "function", "必须暴露 closeNativeOverlay");

  assert.equal(w.MapleLanternNative.closeNativeOverlay(), true);
  assert.equal(w.document.getElementById("customOverlay").classList.contains("hidden"), true);
  assert.equal(w.MapleLanternNative.closeNativeOverlay(), false, "已经收起时返回 false");
});

test("① 面板遮罩点击要同时收原生浮层（render.js 接线）", () => {
  assert.match(RENDER, /closePanel\("scrim"\)[\s\S]{0,400}closeNativeOverlay/,
    "遮罩 pointerdown 必须调用 closeNativeOverlay");
});

test("④ 关掉「正文选项卡片」后，删掉的分隔 <br> 原位插回", async () => {
  const { w } = createEnv({ html: shell(OPTIONS), seed: { v: 1, lang: "zh", motion: false, optOptions: true } });
  await tick(w, 200);

  const doc = w.document;
  const passage = doc.querySelector("#passages .passage");
  /* 初始 5 根：正文空行 2 根里折 1 根，3 个选项各 1 根。挂载时已经 pack 过，
     不能从 DOM 反推，直接按夹具算。 */
  const before = 5;

  const groups = passage.querySelectorAll(".ml-option-group");
  assert.equal(groups.length, 3, "开着时必须打包成 3 张卡");
  assert.ok(passage.querySelectorAll("br").length < before, "开着时选项前的 <br> 应被折叠");

  settings(w, { optOptions: false });
  w.MapleLanternNative.apply();
  await tick(w, 250);

  assert.equal(passage.querySelectorAll(".ml-option-group").length, 0, "关掉后不能留下组");
  assert.equal(passage.querySelectorAll("br").length, before, "被折叠的 <br> 必须全部插回");

  const links = passage.querySelectorAll("a.macro-link");
  assert.equal(links.length, 3);
  for (const a of links) {
    let prev = a.previousSibling;
    while (prev && prev.nodeType === 3 && !(prev.nodeValue || "").trim()) { prev = prev.previousSibling; }
    assert.ok(prev && prev.nodeType === 1 && prev.tagName === "BR",
      "每个选项前必须重新有 <br>，否则会和上一段粘成一行");
  }
});

test("④ 重新打开后不会重复插回（记录已清空）", async () => {
  const { w } = createEnv({ html: shell(OPTIONS), seed: { v: 1, lang: "zh", motion: false, optOptions: true } });
  await tick(w, 200);
  const passage = w.document.querySelector("#passages .passage");
  const before = 5;

  settings(w, { optOptions: false });
  w.MapleLanternNative.apply();
  await tick(w, 200);
  assert.equal(passage.querySelectorAll("br").length, before);

  settings(w, { optOptions: true });
  w.MapleLanternNative.apply();
  await tick(w, 200);
  settings(w, { optOptions: false });
  w.MapleLanternNative.apply();
  await tick(w, 200);

  assert.equal(passage.querySelectorAll("br").length, before,
    "第二次关闭不能把同一批 <br> 插两遍，也不能少插");
});

test("③ 存档列表语义色：.datestamp.green / .gold 与 .saveName.gold 必须回归", () => {
  assert.match(CSS, /\.datestamp\.green\s*\{\s*color:\s*#38b20a;/, "暗色主题的绿色语义色");
  assert.match(CSS, /\.datestamp\.gold,[\s\S]*?\.saveName\.gold\s*\{\s*color:\s*gold;/, "金色语义色要同时覆盖时间戳与存档名");
  assert.match(CSS, /\[data-ml-theme="paper"\][^\{]*\.datestamp\.green\s*\{\s*color:\s*#2F6B45;/, "纸灯主题的绿色换算");
  assert.match(CSS, /\[data-ml-theme="grass"\][^\{]*\.datestamp\.green\s*\{\s*color:\s*#2F6B45;/, "草甸主题的绿色换算");
  assert.match(CSS, /\[data-ml-theme="paper"\][^\{]*\.saveName\.gold\s*\{\s*color:\s*#6F5210;/, "纸灯主题的金色换算");
});
