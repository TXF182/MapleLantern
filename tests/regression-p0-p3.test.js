/* 灯台 1.8.4 审查回归：P0–P3
   覆盖：
     P0  关闭「原生弹层/属性卡」只撤换皮，宿主留在 body（2026-12-19 修正：
         1.9.0 起退回 passage 会被 .passage 的 z-index:1 层叠上下文压到侧栏
         z-index:30 之下，卡片开着时侧栏看得见却点不动）；只有真实 CE 面板
         才留在 passage，由让位标记关掉侧栏指针事件；
     P1b 关闭整层原生样式、销毁实例时，折叠掉的分隔 <br> 必须还原；
     P2  独立装饰图标与选项之间的 <br> 是硬边界，不能被 underlayIcons 吞进选项卡；
     P3  只有 afterEl 的段末 <br> 记录不能在 refresh 时被过滤掉。
   jsdom 无布局：P0 的真实层叠由 .ml-verify 的 Edge 探针验收。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./env.js");

function tick(w, ms) {
  return new Promise((resolve) => w.setTimeout(resolve, ms || 120));
}

function settings(w, patch) {
  const next = Object.assign({ v: 1, lang: "zh", motion: false }, patch || {});
  w.localStorage.setItem("MapleLantern.settings.v1", JSON.stringify(next));
}

const ICON = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

/* P0：初始把原生弹层宿主放在 passage 内，模拟 DoL 的默认 DOM。 */
function overlayShell() {
  return "<div id='ui-bar'></div><div id='story'><div id='passages'><div class='passage'>走廊尽头" +
    "<div id='customOverlayContainer' class='customOverlayContainer hidden'>" +
    "<div id='customOverlay' class='customOverlay hidden' data-overlay='saves'>" +
    "<div id='customOverlayTitle'>Saves</div>" +
    "<div id='customOverlayContent'><p>存档</p></div></div></div>" +
    "</div></div></div><div id='overlayButtons'><button>OPTIONS</button></div>";
}

/* P1b：真实结构 5 根 <br>，正文空行 2 根里折 1 根，3 个选项各 1 根。 */
const OPTIONS = '<div class="passage-body">走廊尽头<br><br>' +
  [["Garden", "花园"], ["Hall", "大厅"], ["Street", "街道"]].map(function (it) {
    return '<img class="icon" src="' + ICON + '"><br>' +
      '<a class="link-internal macro-link" data-passage="' + it[0] + '">' + it[1] + " (0:01)</a>";
  }).join("") + "</div>";

function shell(html) {
  return "<div id='story'><div id='passages'><div class='passage'>" + html + "</div></div></div>" +
    "<div id='overlayButtons'><button>OPTIONS</button></div>";
}

test("P0 关闭原生弹层美化后，宿主仍留在 body，不再被 passage 层叠上下文压到侧栏之下", async () => {
  const { w } = createEnv({
    html: overlayShell(),
    seed: { v: 1, lang: "zh", motion: false, optOverlay: true }
  });
  await tick(w, 220);
  const doc = w.document;
  const host = doc.getElementById("customOverlayContainer");
  const passage = doc.querySelector("#passages .passage");

  assert.equal(host.parentElement, doc.body, "开启时必须把宿主抬到 body");

  settings(w, { optOverlay: false });
  w.MapleLanternNative.apply();
  await tick(w, 160);

  assert.equal(doc.documentElement.getAttribute("data-ml-opt-overlay"), null,
    "前置：属性卡美化开关已撤掉根属性");
  assert.equal(host.parentElement, doc.body, "关闭美化只撤换皮，宿主必须留在 body");
  assert.equal(passage.contains(host), false);
  /* 宿主在 body 就不会被 passage 的层叠上下文压住，侧栏不该再被让位。
     2026-12-19 反馈：退回 passage 后卡片开着时侧栏看得见却点不动。 */
  host.classList.remove("hidden");
  doc.getElementById("customOverlay").classList.remove("hidden");
  w.MapleLanternNative.apply();
  await tick(w, 160);
  assert.equal(doc.documentElement.getAttribute("data-ml-overlay-covered"), null,
    "宿主在 body 时不得再关侧栏指针事件");
});

test("P0 关闭 CE 后残留的 hidden 节点不能把普通弹层拦在 passage，也不该再挂让位标记", async () => {
  const html = overlayShell().replace(
    "<div id='customOverlayContent'><p>存档</p></div>",
    "<div id='customOverlayContent'><p>存档</p><div id='cheat_extended_options' class='hidden'></div></div>"
  );
  const { w } = createEnv({
    html,
    seed: { v: 1, lang: "zh", motion: false, optOverlay: false }
  });
  await tick(w, 240);
  const doc = w.document;
  const host = doc.getElementById("customOverlayContainer");

  assert.equal(host.parentElement, doc.body,
    "hidden 的 CE 残留不是当前面板，宿主仍应抬到 body，不能被误判成 CE 拦下");
  host.classList.remove("hidden");
  doc.getElementById("customOverlay").classList.remove("hidden");
  w.MapleLanternNative.apply();
  await tick(w, 160);
  assert.equal(doc.documentElement.getAttribute("data-ml-overlay-covered"), null,
    "宿主在 body 时无需关侧栏指针事件");
});

test("P0 真实 CE 节点仍不搬宿主，并给侧栏让位标记", async () => {
  const html = overlayShell().replace(
    "<div id='customOverlayContent'><p>存档</p></div>",
    "<div id='customOverlayContent'><p>存档</p><div id='cheat_extended_options'></div></div>"
  );
  const { w } = createEnv({
    html,
    seed: { v: 1, lang: "zh", motion: false, optOverlay: true }
  });
  await tick(w, 240);
  const doc = w.document;
  const host = doc.getElementById("customOverlayContainer");
  const overlay = doc.getElementById("customOverlay");
  const passage = doc.querySelector("#passages .passage");

  assert.equal(host.parentElement, passage, "真实 CE 依赖原 #passages 子树，不能搬到 body");
  overlay.classList.remove("hidden");
  w.MapleLanternNative.apply();
  await tick(w, 160);
  assert.equal(doc.documentElement.getAttribute("data-ml-overlay-covered"), "1",
    "宿主仍在 passage 且弹层可见时，侧栏必须停止截获关闭键的点击");
});

test("P1b 关闭整层原生样式后，折叠的分隔 <br> 必须全部还原", async () => {
  const { w } = createEnv({
    html: shell(OPTIONS),
    seed: { v: 1, lang: "zh", motion: false, native: true, optOptions: true }
  });
  await tick(w, 220);
  const passage = w.document.querySelector("#passages .passage");
  const before = 5;

  assert.equal(passage.querySelectorAll(".ml-option-group").length, 3);
  assert.ok(passage.querySelectorAll("br").length < before, "开态应折叠部分分隔行");

  settings(w, { native: false });
  w.MapleLanternNative.apply();
  await tick(w, 220);

  assert.equal(passage.querySelectorAll(".ml-option-group").length, 0);
  assert.equal(passage.querySelectorAll("br").length, before,
    "清空整层标记前必须先 restoreBreaks，否则选项会重新粘成一段");
});

test("P1b destroy() 同样要还原折叠的分隔 <br>", async () => {
  const { w } = createEnv({
    html: shell(OPTIONS),
    seed: { v: 1, lang: "zh", motion: false, native: true, optOptions: true }
  });
  await tick(w, 220);
  const passage = w.document.querySelector("#passages .passage");
  const before = 5;

  assert.equal(passage.querySelectorAll(".ml-option-group").length, 3);
  w.MapleLanternNative.destroy();
  await tick(w, 80);

  assert.equal(passage.querySelectorAll(".ml-option-group").length, 0);
  assert.equal(passage.querySelectorAll("br").length, before,
    "销毁路径不能比关开关少还原分隔行");
});

test("P2 独立装饰图标与选项之间的 <br> 必须阻断 underlayIcons 回溯", async () => {
  const html =
    '<span class="icon-container" id="decor"><img class="icon" src="' + ICON + '" alt=""></span>' +
    "<br><br>" +
    '<img class="icon" src="' + ICON + '" alt=""><br>' +
    '<a class="link-internal macro-link" data-passage="Garden">花园</a>';
  const { w } = createEnv({
    html: shell(html),
    seed: { v: 1, lang: "zh", motion: false, optOptions: true }
  });
  await tick(w, 240);

  const doc = w.document;
  const passage = doc.querySelector("#passages .passage");
  const group = passage.querySelector(".ml-option-group");
  const decor = doc.getElementById("decor");

  assert.ok(group, "选项仍应正常成卡");
  assert.ok(decor, "独立装饰图标不能被删除");
  assert.equal(group.contains(decor), false,
    "跨过 <br> 的独立图标不属于该选项，不能搬进选项卡");
  assert.equal(group.querySelectorAll("img.icon").length, 1,
    "选项卡只应包含自己的那一张图标");
});

test("P3 只有 afterEl 的段末 <br> 记录必须跨 refresh 存活并还原", async () => {
  const html = '走廊尽头<br><img class="icon" src="' + ICON + '" alt=""><br>' +
    '<a class="link-internal macro-link" data-passage="Garden">花园</a>';
  const { w } = createEnv({
    html: shell(html),
    seed: { v: 1, lang: "zh", motion: false, native: true, optOptions: true }
  });
  await tick(w, 240);
  const passage = w.document.querySelector("#passages .passage");
  const before = 3;

  assert.equal(passage.querySelectorAll(".ml-option-group").length, 1);

  /* 先在组尾追加一根空行，让 tidyGroupGaps 走 afterEl 分支记录；
     随后 refresh 会触发 markPassages 的断链过滤。 */
  const tail = w.document.createElement("br");
  passage.appendChild(tail);
  await tick(w, 180);
  assert.equal(passage.querySelectorAll("br").length, 0,
    "组尾空行应先被 tidyGroupGaps 收掉");
  assert.ok(w.MapleLanternNative.stats().brRecorded >= 3,
    "组尾空行必须留下 afterEl 记录");

  w.MapleLanternNative.refresh();
  await tick(w, 180);

  settings(w, { optOptions: false });
  w.MapleLanternNative.apply();
  await tick(w, 220);

  assert.equal(passage.querySelectorAll(".ml-option-group").length, 0);
  assert.equal(passage.querySelectorAll("br").length, before,
    "refresh 不能把 anchor 为空的 afterEl 记录过滤掉，否则段末空行永远回不来");
});
