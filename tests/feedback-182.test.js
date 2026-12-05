/* 灯台 1.8.2 贴吧反馈回归（红测先行）
   覆盖：
     ① 骑术学校/马匹的「外层纹样 + 内层颜色」两层图标必须整组进卡，
        不能把外层 icon-container 留在卡外或删掉；
     ② 衣柜附件图标（.spanIcon > .accIcon）必须与主图标同处一个定位格，
        不能留 0×0 绝对定位壳；
     ③ 关闭「正文选项卡片」或整层原生样式时，衣柜行按原始顺序还原，
        附件壳不能留在 .ml-ward-body 里错位；
     ④ 衣柜保温图标固定 1em，padding 1.3em，不得盖住数值。
   jsdom 无布局：这里只断言 DOM 与样式表文本，几何留给真机探针。 */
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
function shell(html) {
  return "<div id='story'><div id='passages'><div class='passage'>" + html + "</div></div></div>" +
    "<div id='overlayButtons'><button>OPTIONS</button></div>";
}

const HORSE =
  '<span class="icon-container icon infront"><span class="clothes-off-white">' +
  '<img class="icon infront" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt=""></span></span>' +
  '<span class="clothes-off-white"><img class="icon" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt=""></span>' +
  '<a class="link-internal macro-link" data-passage="Riding School">Riding school (0:01)</a><br>';

const WARDROBE =
  '<div class="wardrobeItem wardrobe-action no-numberify">' +
  '<img class="icon" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="">' +
  '<span class="spanIcon"><img class="accIcon" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt=""></span>' +
  '<a class="link-internal macro-link" data-passage="Wardrobe">Riding helmet</a>' +
  '<span class="black"> (black)</span>' +
  '| <span class="cold-resist-icon noDivider">3</span>' +
  "</div>";

test("① 两层马匹图标整组进卡，卡外不留 icon-container", async () => {
  const { w } = createEnv({ html: shell(HORSE), seed: { v: 1, lang: "zh", motion: false, optOptions: true } });
  await tick(w, 220);
  const doc = w.document;
  const passage = doc.querySelector("#passages .passage");
  const group = passage.querySelector(".ml-option-group");
  assert.ok(group, "带图标的选项必须成卡");
  assert.equal(group.querySelectorAll("img.icon").length, 2, "斑点层与马身层都要在卡内");
  assert.equal(group.querySelectorAll(".clothes-off-white").length, 2, "颜色壳不能丢");
  assert.equal(passage.querySelectorAll(".icon-container").length, 1);
  assert.ok(group.contains(passage.querySelector(".icon-container")), "icon-container 不能在卡外");
  assert.equal(passage.querySelectorAll(".icon-container:not(.ml-option-icon .icon-container)").length, 0);
});

test("① 关闭选项卡片后，两层图标按原顺序还原", async () => {
  const { w } = createEnv({ html: shell(HORSE), seed: { v: 1, lang: "zh", motion: false, optOptions: true } });
  await tick(w, 220);
  const doc = w.document;
  const passage = doc.querySelector("#passages .passage");
  settings(w, { optOptions: false });
  w.MapleLanternNative.apply();
  await tick(w, 220);

  const link = passage.querySelector("a.macro-link");
  const prev = [];
  let n = link.previousSibling;
  while (n) { if (n.nodeType === 1) { prev.unshift(n); } n = n.previousSibling; }
  assert.equal(prev.length, 2, "链接前必须还是两个图标层");
  assert.ok(prev[0].classList.contains("icon-container"), "第一层是斑点容器");
  assert.ok(prev[1].classList.contains("clothes-off-white"), "第二层是颜色壳");
  assert.equal(passage.querySelectorAll(".ml-option-group").length, 0);
});

test("② 衣柜附件图标与主图标同处 .ml-ward-icon", async () => {
  const { w } = createEnv({ html: shell(WARDROBE), seed: { v: 1, lang: "zh", motion: false } });
  await tick(w, 220);
  const doc = w.document;
  const row = doc.querySelector(".wardrobeItem");
  assert.equal(row.getAttribute("data-ml-ward-item"), "1", "衣物行必须标记成行卡");
  const cell = row.querySelector(":scope > .ml-ward-icon");
  assert.ok(cell, "必须生成图标格");
  assert.ok(cell.querySelector(":scope > img.icon"), "主图标在格内");
  assert.ok(cell.querySelector(":scope > .spanIcon > img.accIcon"), "附件壳在格内");
  const body = row.querySelector(":scope > .ml-ward-body");
  assert.ok(body, "正文仍在行卡里");
  assert.equal(body.querySelector(".spanIcon"), null, "附件壳不能留在正文流");
});

test("③ 关闭选项卡片：衣柜行按原顺序拆掉图标格与正文壳", async () => {
  const { w } = createEnv({ html: shell(WARDROBE), seed: { v: 1, lang: "zh", motion: false, optOptions: true } });
  await tick(w, 220);
  const doc = w.document;
  const row = doc.querySelector(".wardrobeItem");

  settings(w, { optOptions: false });
  w.MapleLanternNative.apply();
  await tick(w, 220);

  assert.equal(row.getAttribute("data-ml-ward-item"), null, "标记要清掉");
  assert.equal(row.querySelector(".ml-ward-icon"), null, "图标格要拆掉");
  assert.equal(row.querySelector(".ml-ward-body"), null, "正文壳要拆掉");
  const tags = [...row.children].map((c) => c.tagName + "." + (c.className || ""));
  assert.match(tags[0], /^IMG\.icon/, "主图标回到第一位");
  assert.match(tags[1], /^SPAN\.spanIcon/, "附件壳紧跟主图标");
  assert.match(tags[2], /^A\./, "链接回到第三位");
});

test("③ 关闭整层原生样式：衣柜行同样还原", async () => {
  const { w } = createEnv({ html: shell(WARDROBE), seed: { v: 1, lang: "zh", motion: false, native: true } });
  await tick(w, 220);
  const row = w.document.querySelector(".wardrobeItem");
  assert.ok(row.querySelector(".ml-ward-icon"), "开态先有图标格");

  settings(w, { native: false });
  w.MapleLanternNative.apply();
  await tick(w, 220);

  assert.equal(row.querySelector(".ml-ward-icon"), null);
  assert.equal(row.querySelector(".ml-ward-body"), null);
  assert.equal(row.getAttribute("data-ml-ward-item"), null);
});

test("④ 保温图标尺寸与内边距：图标不压数值", () => {
  assert.match(CSS, /\.cold-resist-icon\s*\{[^}]*padding-left:\s*1\.3em\s*!important/,
    "保温图标前的留白必须大于图标本身");
  assert.match(CSS, /\.cold-resist-icon\s*\{[^}]*background-size:\s*1em 1em\s*!important/,
    "图标按 1em 渲染，不能跟着行高放大");
  assert.match(CSS, /\.ml-ward-icon\s*\{[^}]*width:\s*30px\s*!important/, "衣柜图标格 30px");
  assert.match(CSS, /\.ml-option-icon > \.icon-container/, "选项卡内的叠层容器要有对应规则");
});
