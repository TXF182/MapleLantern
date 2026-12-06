/* 灯台 MapleLantern — 1.8.9/1.8.10 贴吧反馈回归（红测先行）
   覆盖：
     ① 手机衣柜衣物名被属性挤成一字宽；
     ② 服装店颜色按钮被主题底色盖住、文字竖排；
     ③ 超市 .food_ui 与农产品/集市 #itemList 被正文选项卡片打包，分类/购物车布局被撑坏；
     ④ 学科奖励星标被当成下一个选项的图标；
     ⑤ 单对图标+链接落在 grid 壳里时，图标仍留在卡外。
*/
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { createEnv } = require("./env.js");

const CSS = fs.readFileSync(path.join(__dirname, "..", "src", "maplelantern-native.css"), "utf8");
const ICON = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

function tick(w, ms) { return new Promise((resolve) => w.setTimeout(resolve, ms || 120)); }
function shell(html) {
  return "<div id='story'><div id='passages'><div class='passage'>" + html + "</div></div></div>" +
    "<div id='overlayButtons'><button>OPTIONS</button></div>";
}
function ruleBodies(sel) {
  const out = [];
  const escaped = sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp("(?:^|\\n)" + escaped + "\\s*(?:,[^{}]*)?\\{([^}]*)\\}", "g");
  let m;
  while ((m = re.exec(CSS))) { out.push(m[1]); }
  return out;
}

test("① 衣柜正文列必须允许换行，长属性不能把衣物名挤成一字宽", () => {
  const body = ruleBodies('html[data-ml-native="on"] #passages .passage .wardrobeItem[data-ml-ward-item="1"] > .ml-ward-body');
  assert.ok(body.length >= 1, "缺少 .ml-ward-body 规则");
  assert.match(body[0], /flex-wrap:\s*wrap/, "窄屏必须允许属性换行；nowrap 会把名字链接压到 min-content");
  assert.match(body[0], /gap:\s*[^;]*\b[2-9]px/, "换行后需要行间距，不能属性贴在一起");
});

test("② 颜色按钮不得用主题底色覆盖颜色预览，也不能继承 44px 文案按钮排版", () => {
  const btn = ruleBodies('html[data-ml-native="on"] .colour-button');
  assert.ok(btn.length >= 1, "缺少 .colour-button 规则");
  assert.match(btn[0], /background-color:\s*transparent/, "颜色按钮必须透出父级色块，主题底色不能盖成黑块");
  assert.match(btn[0], /min-height:\s*0/, "颜色按钮不能继承 44px 通用按钮高度");
  assert.match(btn[0], /padding:\s*0/, "颜色按钮不能继承 9px 14px 通用按钮内边距");
  assert.match(btn[0], /white-space:\s*nowrap/, "颜色名不能被逐字拆行");
  assert.match(btn[0], /overflow-wrap:\s*normal/, "颜色名不能被 anywhere 强行断字");
});

test("③ 超市 .food_ui 内不生成正文选项卡，分类图标和购物车保持原结构", async () => {
  const { w } = createEnv({
    html: shell(
      '<div class="food_ui">' +
        '<button id="basket"><img class="icon" src="' + ICON + '"></button>' +
        '<div class="food-category"><img class="icon" id="meat" src="' + ICON + '">' +
        '<a class="link-internal macro-link" data-passage="Meat">肉食</a></div>' +
      '</div>' +
      '<img class="icon" id="leave-icon" src="' + ICON + '">' +
      '<a class="link-internal macro-link" data-passage="Leave">离开</a>'
    ),
    seed: { v: 1, lang: "zh", motion: false, optOptions: true }
  });
  await tick(w, 80);
  w.MapleLanternNative.refresh();
  await tick(w, 350);
  const p = w.document.querySelector("#passages .passage");
  assert.equal(p.querySelectorAll(".food_ui .ml-option-group").length, 0,
    "超市分类/购物车不是正文选项，不能被包成整宽卡片");
  assert.equal(p.querySelector("#meat").closest(".ml-option-group"), null,
    "肉食分类图标必须留在 .food_ui 内");
  assert.match(CSS, /\.food_ui button\s*\{[^}]*min-height:\s*0[^}]*padding:\s*0/s,
    "超市小按钮必须压过正文通用 44px/9px 规则，否则顶栏会被撑坏");
  assert.match(CSS, /\.passage #search[^}]*white-space:\s*nowrap/s,
    "「搜索：」标签不能被挤成竖排；produceDisplay 没有 .food_ui，不能只限定超市");
  assert.doesNotMatch(CSS, /\.food_ui #search[^}]*white-space:\s*nowrap/s,
    "搜索条规则不能只挂在 .food_ui 上");
  assert.equal(p.querySelector(".food_ui a[data-passage='Meat']").getAttribute("data-ml-option"), null,
    "超市分类链接不能写正文选项标记");
  assert.ok(p.querySelector("#leave-icon").closest(".ml-option-group"),
    "超市容器外的真正正文选项仍要正常成卡");
});

test("③b 农产品/集市 #itemList 不能被正文选项卡投影", async () => {
  const { w } = createEnv({
    html: shell(
      '<div id="produceDisplay"><div id="body"><div id="mainSection"><div id="itemList">' +
        '<div class="item"><div class="details">' +
          '<span class="icon-container"><img class="icon" id="apple-icon" src="' + ICON + '"></span>' +
          '<a class="link-internal macro-link" data-passage="Apple">苹果</a>' +
          '<button id="sell">卖出</button>' +
        '</div></div>' +
      '</div></div></div></div>' +
      '<img class="icon" id="outside-icon" src="' + ICON + '">' +
      '<a class="link-internal macro-link" data-passage="Leave">离开</a>'
    ),
    seed: { v: 1, lang: "zh", motion: false, optOptions: true }
  });
  await tick(w, 80);
  w.MapleLanternNative.refresh();
  await tick(w, 350);
  const p = w.document.querySelector("#passages .passage");
  assert.equal(p.querySelectorAll("#itemList .ml-option-group").length, 0,
    "原版农产品列表不能被正文选项卡搬走");
  assert.equal(p.querySelector("#apple-icon").closest(".ml-option-group"), null,
    "农产品图标必须留在 #itemList 原结构里");
  assert.equal(p.querySelector("#itemList a[data-passage='Apple']").getAttribute("data-ml-option"), null,
    "农产品链接不能写正文整行选项标记");
  assert.ok(p.querySelector("#outside-icon").closest(".ml-option-group"),
    "容器外的真正正文选项仍要正常成卡");
});

test("④ 学科奖励星标不能被收进下一条选项", async () => {
  const { w } = createEnv({
    html: shell(
      '<a class="link-internal macro-link" data-passage="Help">(1) 寻求帮助</a><br>' +
      '<span class="gained">+ 压力 | + 语文</span><br>' +
      '<img class="icon star" id="star" src="' + ICON + '">' +
      '<a class="link-internal macro-link" data-passage="Nothing">(2) 说你没事</a>'
    ),
    seed: { v: 1, lang: "zh", motion: false, optOptions: true }
  });
  await tick(w, 80);
  w.MapleLanternNative.refresh();
  await tick(w, 350);
  const p = w.document.querySelector("#passages .passage");
  const star = p.querySelector("#star");
  assert.equal(star.closest(".ml-option-group"), null,
    "奖励星标属于上一行，不能成为下一条选项的图标");
  const groups = [...p.querySelectorAll(".ml-option-group")];
  assert.equal(groups.some((g) => g.contains(star)), false, "星标不能出现在任何选项卡内");
});

test("⑤ 单对图标+链接落在 grid 壳里时，图标不能被留在卡外", async () => {
  const { w } = createEnv({
    html: shell(
      '<div style="display:grid"><img class="icon" id="school" src="' + ICON + '">' +
      '<a class="link-internal macro-link" data-passage="School">学校 (0:02)</a></div>' +
      '<img class="icon" id="museum" src="' + ICON + '">' +
      '<a class="link-internal macro-link" data-passage="Museum">博物馆 (0:01)</a>'
    ),
    seed: { v: 1, lang: "zh", motion: false, optOptions: true }
  });
  await tick(w, 80);
  w.MapleLanternNative.refresh();
  await tick(w, 350);
  const p = w.document.querySelector("#passages .passage");
  assert.ok(p.querySelector("#school").closest(".ml-option-group"),
    "单对图标+链接的 grid 壳应允许恢复成一张卡，不能把学校图标留在卡外上方");
  assert.ok(p.querySelector("#museum").closest(".ml-option-group"),
    "普通兄弟图标+链接仍要正常成卡");
});
