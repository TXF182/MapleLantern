/* 灯台 1.8.3 衣柜反馈回归（红测先行）
   玩家反馈：
     ① 衣柜排序项（Order by / Inverse Order by）纵向一长串，希望两个一排；
     ② 每件服装显示框太大，点击范围与显示框不一致，希望恢复原版大小范围。
   取证结论：
     - #wardrobeList 里的 Wear / Discard / Repair / Separate 是动作 label，
       不是设置页的单选卡；旧逻辑把它们聚合到 #wardrobeList 并铺 grid，
       连带把排序项和衣物行全拉成整行。
     - 衣物行旧 CSS 是 display:flex + width:100% + 38px 图标 + 8/10px 内边距，
       宽屏原版是 47% 宽、2px 内边距、30px 图标、两件一排。
   本文件锁 DOM 与样式契约；真实几何由 .ml-verify 探针在 1280/393 双宽度验收。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { createEnv } = require("./env.js");

const CSS = fs.readFileSync(path.join(__dirname, "..", "src", "maplelantern-native.css"), "utf8");

function tick(w, ms) {
  return new Promise((resolve) => w.setTimeout(resolve, ms || 120));
}
function ruleBodies(sel) {
  const out = [];
  const escaped = sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp("(?:^|\\n)" + escaped + "\\s*(?:,[^{}]*)?\\{([^}]*)\\}", "g");
  let m;
  while ((m = re.exec(CSS))) { out.push(m[1]); }
  return out;
}
function shell(html) {
  return "<div id='story'><div id='passages'><div class='passage'>" + html + "</div></div></div>" +
    "<div id='overlayButtons'><button>OPTIONS</button></div>";
}
function sortAction(text, inverse) {
  return '<div class="wardrobe-action"><a onclick="wikifier(\'wardrobeListReorder\', V.lastWardrobeSlot, \'' +
    text.toLowerCase() + '\'' + (inverse ? ", true" : "") + ');">' + text + "</a></div> |";
}
const SORT =
  "Order by: " +
  sortAction("Name") + sortAction("Colour") + sortAction("Lewd") +
  sortAction("Integrity") + sortAction("Warmth") +
  "<br>Inverse Order by: " +
  sortAction("Name", true) + sortAction("Colour", true) + sortAction("Lewd", true) +
  sortAction("Integrity", true) + sortAction("Warmth", true) +
  "<br><br>";
const RADIO =
  '<label><input type="radio" name="wardrobe-action" checked>Wear</label>' +
  '<label><input type="radio" name="wardrobe-action">Discard</label>' +
  '<label><input type="radio" name="wardrobe-action">Repair</label>' +
  '<label><input type="radio" name="wardrobe-action">Separate Outfits</label>';
const ROW =
  '<div class="wardrobeItem wardrobe-action no-numberify">' +
  '<img class="icon" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="">' +
  '<span class="spanIcon"><img class="accIcon" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt=""></span>' +
  '<a class="link-internal macro-link" data-passage="Wardrobe">Riding helmet</a>' +
  '<span class="black"> (black)</span>' +
  '| <span class="cold-resist-icon noDivider">3</span>' +
  "</div>";
const LIST = '<div id="wardrobeList">' + RADIO + SORT + ROW + ROW + "</div>";

test("① 衣柜动作 label 不再按设置页单选卡处理，也不给 #wardrobeList 铺 grid", async () => {
  const { w } = createEnv({ html: shell(LIST), seed: { v: 1, lang: "zh", motion: false, optOptions: true } });
  await tick(w, 240);
  const doc = w.document;
  const list = doc.querySelector("#wardrobeList");
  assert.ok(list, "缺少衣柜列表");
  assert.equal(list.hasAttribute("data-ml-radio-grid"), false,
    "Wear/Discard 是动作按钮，不能把整个衣柜列表标成单选网格");
  assert.equal(list.querySelectorAll('[data-ml-radio-cell="1"]').length, 0,
    "动作 label 不应写 cell 标记");
  assert.equal(list.querySelector("label").hasAttribute("data-ml-radio-row"), false,
    "衣柜动作 label 不应套设置页 44px 单选卡");
});

test("② 排序项按连续段包成两个两列容器，每组五个", async () => {
  const { w } = createEnv({ html: shell(LIST), seed: { v: 1, lang: "zh", motion: false, optOptions: true } });
  await tick(w, 240);
  const doc = w.document;
  const list = doc.querySelector("#wardrobeList");
  const groups = [...list.querySelectorAll(".ml-ward-sort")];
  assert.equal(groups.length, 2, "Order by 与 Inverse Order by 各一个容器");
  assert.deepEqual(groups.map((g) => g.children.length), [5, 5], "每组五个排序项");
  assert.equal(groups[0].getAttribute("data-ml-ward-sort"), "1");
  assert.ok((groups[0].previousSibling.textContent || "").includes("Order by"), "容器必须留在标签之后");

  w.MapleLanternNative.refresh();
  await tick(w, 180);
  assert.equal(list.querySelectorAll(".ml-ward-sort").length, 2, "重复刷新不能套娃");
  assert.equal(list.querySelectorAll(".ml-ward-sort .ml-ward-sort").length, 0);
});

test("③ 关闭整层原生样式：排序容器拆掉，动作与链接回到列表原位", async () => {
  const { w } = createEnv({ html: shell(LIST), seed: { v: 1, lang: "zh", motion: false, native: true, optOptions: true } });
  await tick(w, 240);
  const list = w.document.querySelector("#wardrobeList");
  assert.equal(list.querySelectorAll(".ml-ward-sort").length, 2, "开态先有排序容器");

  w.localStorage.setItem("MapleLantern.settings.v1", JSON.stringify({ v: 1, lang: "zh", motion: false, native: false }));
  w.MapleLanternNative.apply();
  await tick(w, 240);

  assert.equal(list.querySelectorAll(".ml-ward-sort").length, 0, "关态必须拆掉容器");
  assert.equal(list.querySelectorAll(".wardrobe-action").length, 12, "十个排序项和两件衣物行都要还在");
  assert.equal(list.querySelectorAll("a[onclick*='wardrobeListReorder']").length, 10);
});

test("④ 样式契约：衣物行恢复 47% 两列、30px 图标；排序容器两列", () => {
  const card = ruleBodies('html[data-ml-native="on"] #passages .passage .wardrobeItem[data-ml-ward-item="1"]');
  assert.ok(card.length >= 1, "缺少衣物行规则");
  assert.match(card[0], /display:\s*inline-flex/, "必须是 inline-flex，块级 flex 会一行一件");
  assert.match(card[0], /width:\s*47%/, "宽屏恢复原版 47% 宽，两件一排");
  assert.match(card[0], /padding:\s*2px 4px/, "内边距回到原版量级");
  assert.match(card[0], /border-radius:\s*8px/, "行卡圆角收小");

  const iconCell = ruleBodies('html[data-ml-native="on"] #passages .passage .wardrobeItem[data-ml-ward-item="1"] > .ml-ward-icon');
  assert.ok(iconCell.length >= 1);
  assert.match(iconCell[0], /width:\s*30px/, "图标格回到原版 30px");
  assert.match(iconCell[0], /height:\s*30px/);

  const sort = ruleBodies('html[data-ml-native="on"] #passages .passage .ml-ward-sort');
  assert.ok(sort.length >= 1, "缺少排序容器规则");
  assert.match(sort[0], /grid-template-columns:\s*repeat\(2/, "排序项两列");
  assert.match(CSS, /@media[^{]*\(max-width:\s*600px\)[\s\S]*\.wardrobeItem\[data-ml-ward-item="1"\][\s\S]*width:\s*100%/,
    "手机宽度必须回到 100% 一件一行");
});
