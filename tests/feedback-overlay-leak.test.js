/* 2026-12-19 贴吧反馈回归：换页后 body 上累积 #customOverlayContainer 空壳
   native on 下 liftOverlay 把 #customOverlayContainer 从 .passage 抬到 body；
   SugarCube 每换一页 PassageFooter 又在新 passage 里生成一份新的，旧壳没人清：
   实测 0.5.14.4 连翻 4 页 body 上有 5 份同 id 容器，getElementById 永远拿到
   排在最前面的旧壳，点属性/社交亮的是最初那份。
   这里钉死两条：
     ① 每次 apply 后文档里只能有一份宿主，且是当前 passage 新建的那份；
     ② 旧宿主随 passage 换代脱离文档后，CE 让位路径不能把容器搬进死树。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./env.js");

function tick(w, ms) {
  return new Promise((resolve) => w.setTimeout(resolve, ms || 120));
}

function passageHtml(tag) {
  return "<div class='passage'>第 " + tag + " 页正文" +
    "<div id='customOverlayContainer' class='customOverlayContainer hidden'>" +
    "<div id='customOverlay' class='customOverlay hidden' data-overlay='characteristics'>" +
    "<div id='customOverlayTitle'>属性</div>" +
    "<div id='customOverlayContent'><p>内容 " + tag + "</p></div></div></div></div>";
}

function shell() {
  return "<div id='ui-bar'></div><div id='story'><div id='passages'>" + passageHtml(1) + "</div></div>" +
    "<div id='overlayButtons'><button>OPTIONS</button></div>";
}

/* 模拟 SugarCube 换页：整段 #passages 换成新 passage（含一份新的宿主容器）。 */
function nextPassage(w, tag) {
  w.document.getElementById("passages").innerHTML = passageHtml(tag);
}

test("换页后文档里只保留一份 #customOverlayContainer，旧壳被清掉", async () => {
  const { w } = createEnv({ html: shell(), seed: { v: 1, lang: "zh", motion: false, optOverlay: true } });
  await tick(w, 220);
  const doc = w.document;
  const first = doc.getElementById("customOverlayContainer");
  assert.equal(first.parentElement, doc.body, "前置：首屏宿主已抬到 body");

  nextPassage(w, 2);
  w.MapleLanternNative.apply();
  await tick(w, 160);

  const all = doc.querySelectorAll("#customOverlayContainer");
  assert.equal(all.length, 1, "换页后文档里只能有一份宿主，不能留下旧壳");
  const live = doc.getElementById("customOverlayContainer");
  assert.notEqual(live, first, "留下的必须是当前 passage 新建的那份");
  assert.equal(live.querySelector("#customOverlayContent p").textContent, "内容 2");
  assert.equal(live.parentElement, doc.body, "新宿主同样被抬到 body");

  nextPassage(w, 3);
  w.MapleLanternNative.apply();
  await tick(w, 160);
  nextPassage(w, 4);
  w.MapleLanternNative.apply();
  await tick(w, 160);
  assert.equal(doc.querySelectorAll("#customOverlayContainer").length, 1, "连翻多页仍只留一份");
  assert.equal(doc.querySelector("#customOverlayContent p").textContent, "内容 4",
    "getElementById 必须命中当前页的宿主，不是首屏那份旧壳");
});

test("旧宿主随 passage 换代脱离文档后，CE 让位不能把容器搬进死树", async () => {
  const { w } = createEnv({ html: shell(), seed: { v: 1, lang: "zh", motion: false, optOverlay: true } });
  await tick(w, 220);
  const doc = w.document;
  const host = doc.getElementById("customOverlayContainer");
  assert.equal(host.parentElement, doc.body, "前置：首屏宿主在 body");

  /* 换一页不带宿主容器的正文：overlayHome 指向的旧 .passage 已脱离文档 */
  doc.getElementById("passages").innerHTML = "<div class='passage'>无宿主页</div>";
  await tick(w, 160);

  /* 在旧宿主里开 CE 面板 → 走 restoreOverlay 让位路径 */
  const overlay = doc.getElementById("customOverlay");
  overlay.setAttribute("data-mln-ce", "1");
  overlay.innerHTML = '<div id="customOverlayContent"><div id="cheat_extended_options"></div></div>';
  overlay.classList.remove("hidden");
  host.classList.remove("hidden");
  w.MapleLanternNative.apply();
  await tick(w, 160);

  assert.equal(host.isConnected, true, "旧 home 脱链时不能把宿主搬进死树");
  assert.equal(host.parentElement, doc.body, "没有可用 home 时宿主留在 body");
});