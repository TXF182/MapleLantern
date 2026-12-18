/* 1.8.10 回归：普通 OPTIONS 的 9 个页签不能被当成 CE 扩展页签。
   1.8.8 的 hasExtendedCheatTabs() 用 tabCount > 5 兜底，普通 OPTIONS 本身
   就有 9 个页签，结果每个普通浮层都被判成 CE：宿主被退回 passage，手机
   左侧 Close 落进侧栏层叠上下文，点上去只触发侧栏。这里直接断言宿主归属：
   普通浮层必须抬到 body；真正的 CE 六页签仍要留在 passage 让位。
   jsdom 无布局，几何仍交给真机探针。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./env.js");

function tick(w, ms) {
  return new Promise((resolve) => w.setTimeout(resolve, ms || 60));
}

function shell() {
  return "<div id='story'><div id='passages'><div class='passage'>走廊尽头</div></div></div>" +
    "<div id='customOverlayContainer' class='customOverlayContainer hidden'>" +
    "<div id='customOverlay' class='customOverlay hidden' data-overlay='options'>" +
    "<div id='customOverlayTitle'>Options</div><div id='customOverlayContent'><p>选项</p></div>" +
    "</div></div>" +
    "<div id='overlayButtons'><button>OPTIONS</button></div>";
}

function mountOverlay(w, labels) {
  const passage = w.document.querySelector("#passages .passage");
  const host = w.document.getElementById("customOverlayContainer");
  const overlay = w.document.getElementById("customOverlay");
  const title = w.document.getElementById("customOverlayTitle");
  passage.appendChild(host);
  host.classList.remove("hidden");
  overlay.classList.remove("hidden");
  overlay.setAttribute("data-overlay", "options");
  title.innerHTML = "<span>选项</span><div id='overlayTabs'>" +
    labels.map((label) => "<button>" + label + "</button>").join("") + "</div>";
  return host;
}

const NORMAL_TABS = ["属性", "社交", "特质", "日志", "统计", "成就", "选项", "存档", "重新开始"];

test("普通 OPTIONS 九页签：宿主必须抬到 body，不能被判成 CE", async () => {
  const { w } = createEnv({ html: shell(), seed: { v: 1, lang: "zh", motion: false } });
  await tick(w, 150);
  const host = mountOverlay(w, NORMAL_TABS.concat(["关闭"]));
  w.MapleLanternNative.apply();
  await tick(w, 200);

  assert.equal(host.parentElement, w.document.body, "普通 OPTIONS 浮层宿主必须在 body");
});

test("真 CE 六页签：含 CE 节点时仍要留在 passage 给 CE 让位", async () => {
  const { w } = createEnv({ html: shell(), seed: { v: 1, lang: "zh", motion: false } });
  await tick(w, 150);
  const host = mountOverlay(w, ["属性", "社交", "特质", "日志", "统计", "模组作弊"]);
  /* 光有第六个「模组作弊」页签不能当 CE（MapleBirch/Fertility 也会往原版页签条追加）；
     真正的 CE 面板必须带 CE 自己的节点。 */
  w.document.getElementById("customOverlayContent").insertAdjacentHTML("beforeend",
    "<div id='cheat_extended_options'></div>");
  await tick(w, 500);

  assert.notEqual(host.parentElement, w.document.body, "CE 浮层宿主不能抬到 body");
});
