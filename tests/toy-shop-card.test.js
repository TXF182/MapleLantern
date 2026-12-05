/* 玩具店价格链接不能被「正文选项卡片」接管。
   真实结构：Toy Shop Item → #toyContainer → .shopBlock > label
   = [img.icon][span 名称] | [a.macro-link £40]。
   价格是行内购买键；一旦被 markOptions 打标 / packIconOptions 搬进
   .ml-option-group，44px 行会变 88px，购买键被挤到第二行。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { createEnv } = require("./env.js");

function tick(w, ms) {
  return new Promise((resolve) => w.setTimeout(resolve, ms || 120));
}

const ICON = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

function shell(html) {
  return "<div id='story'><div id='passages'><div class='passage'>" + html + "</div></div></div>" +
    "<div id='overlayButtons'><button>OPTIONS</button></div>";
}

const TOY_ROW =
  "<div id='toyContainer'><div id='toy-menu-container'>" +
  "<div class='shopBlock no-numberify'><label>" +
  "<img class='icon' src='" + ICON + "'>" +
  "<span class='tan'>泰迪熊</span> | " +
  "<a class='link-internal macro-link' data-passage='Toy Shop Item'>£40</a>" +
  "</label></div></div></div>";

test("玩具店价格链接保持行内：不打选项标记、不进 .ml-option-group", async () => {
  const { w } = createEnv({
    html: shell(TOY_ROW +
      "<img class='icon' src='" + ICON + "'>" +
      "<a class='link-internal macro-link' data-passage='Garden'>花园</a>"),
    seed: { v: 1, lang: "zh", motion: false, native: true, optOptions: true }
  });
  await tick(w, 240);
  const doc = w.document;
  const price = doc.querySelector("#toyContainer .shopBlock a");
  const option = doc.querySelector("a[data-passage='Garden']");

  assert.ok(price, "夹具必须命中价格链接");
  assert.equal(price.getAttribute("data-ml-option"), null,
    "价格链接不是正文选项，不能写入 data-ml-option");
  assert.equal(price.closest(".ml-option-group"), null,
    "价格链接必须留在 label 行内，不能被搬进选项卡");
  assert.equal(price.parentElement.tagName, "LABEL");

  assert.equal(option.getAttribute("data-ml-option"), "1",
    "真正的正文选项仍要打标");
  assert.ok(option.closest(".ml-option-group"),
    "真正的正文选项仍要收进选项卡");
});

test("家具店与墙纸店 .shopBlock 价格链接同样保持行内", async () => {
  const row = (id, name, price) =>
    "<div id='" + id + "'><div class='shopBlock no-numberify'>" +
    "<img class='icon' src='" + ICON + "'>" +
    "<span>" + name + "</span> | " +
    "<a class='link-internal macro-link' data-passage='" + id + "'>£" + price + "</a>" +
    "</div></div>";
  const { w } = createEnv({
    html: shell(row("furnitureContainer", "单人床", "1680") +
      row("paperContainer", "海报", "135")),
    seed: { v: 1, lang: "zh", motion: false, native: true, optOptions: true }
  });
  await tick(w, 240);
  const doc = w.document;
  for (const id of ["furnitureContainer", "paperContainer"]) {
    const price = doc.querySelector("#" + id + " .shopBlock a");
    assert.ok(price, id + " 夹具必须命中价格链接");
    assert.equal(price.getAttribute("data-ml-option"), null,
      id + " 价格链接不是正文选项，不能写入 data-ml-option");
    assert.equal(price.closest(".ml-option-group"), null,
      id + " 价格链接必须留在商品行内，不能被搬进选项卡");
  }
});

test("CSS 把玩具店价格链接还原成行内购买键", () => {
  const css = fs.readFileSync(path.join(__dirname, "..", "src", "maplelantern-native.css"), "utf8");
  assert.match(css,
    /#toyContainer \.shopBlock a\.macro-link[\s\S]{0,900}?display:\s*inline\s*!important/,
    "缺少玩具店价格链接的行内还原规则");
  assert.match(css,
    /#toyContainer \.shopBlock a\.macro-link:hover[\s\S]{0,3000}?transform:\s*none\s*!important/,
    "悬停/按压不能保留卡片位移");
  assert.match(css,
    /#furnitureContainer \.shopBlock a\.macro-link[\s\S]{0,900}?display:\s*inline\s*!important/,
    "缺少家具店价格链接的行内还原规则");
  assert.match(css,
    /#paperContainer \.shopBlock a\.macro-link[\s\S]{0,900}?display:\s*inline\s*!important/,
    "缺少墙纸店价格链接的行内还原规则");
});
