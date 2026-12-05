/* 性玩具店（Adult Shop Menu / 妙趣屋）网格是异步填充的：
   passage 先输出空的 #sexShopMenuContainer，再由 sexShopGridInit 在
   jQuery ready 后塞入 .ssm_item。正文选项卡片收尾时若把空 DIV 当空行删掉，
   网格容器就永久消失，页面只剩「离开」——贴吧反馈的“玩具店无法购买”即此。
   空容器带 id / ssm_gridContainer 语义时必须保留。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./env.js");

function tick(w, ms) {
  return new Promise((resolve) => w.setTimeout(resolve, ms || 120));
}

const ICON = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

function shell(html) {
  return "<div id='story'><div id='passages'><div class='passage'>" + html + "</div></div></div>" +
    "<div id='overlayButtons'><button>OPTIONS</button></div>";
}

test("性玩具网格空容器不能被正文卡片收尾当空行删掉", async () => {
  const { w } = createEnv({
    html: shell(
      "<div id='sexShopMenuContainer' class='ssm_gridContainer'></div>" +
      "<div id='ssmDescPillContainer' class='ssm_gridDescContainer' style='display:none'>" +
      "<div id='ssm_descContainer' class='ssm_descContainer'></div></div>" +
      "<img class='icon' src='" + ICON + "'>" +
      "<a class='link-internal macro-link' data-passage='Adult Shop'>离开</a>"
    ),
    seed: { v: 1, lang: "zh", motion: false, native: true, optOptions: true }
  });
  await tick(w, 300);
  const doc = w.document;

  assert.ok(doc.querySelector("#sexShopMenuContainer"),
    "异步商店网格容器不能消失，否则 sexShopGridInit 无处可填");
  assert.ok(doc.querySelector("#ssmDescPillContainer"),
    "商品详情宿主容器同样要保留");
  assert.equal(doc.querySelectorAll("#sexShopMenuContainer .ssm_item").length, 0,
    "夹具本身不应预先塞商品");
  const leave = doc.querySelector("a[data-passage='Adult Shop']");
  assert.ok(leave && leave.closest(".ml-option-group"),
    "真正的正文选项仍要正常收进选项卡");
});
