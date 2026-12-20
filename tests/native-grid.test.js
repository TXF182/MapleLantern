/* 灯台 MapleLantern — 1.7.2/1.7.4 单选组双列与角色创建菜单标记
   （markRadioGroups / markCharacterCreateMenu 此前只有 CSS 契约断言，
   无 DOM 写入单测）。只验证「写标记、不搬 DOM」的展示投影结果。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./env.js");

function tick(w, ms) {
  return new Promise((resolve) => w.setTimeout(resolve, ms || 80));
}

test("单选组双列：同名 radio 在共同容器内铺 grid，写 cell/col 标记", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  assert.ok(p, "测试环境缺少 #passages .passage");
  p.innerHTML =
    '<div id="group-gender">' +
    '<label id="g-m"><input type="radio" name="gender" checked>男性</label>' +
    '<label id="g-f"><input type="radio" name="gender">女性</label>' +
    "</div>" +
    '<div id="group-hair">' +
    '<label id="h-short"><input type="radio" name="hair" checked>短发</label>' +
    '<label id="h-long"><input type="radio" name="hair">长发</label>' +
    "</div>";
  w.MapleLanternNative.refresh();
  await tick(w);

  const g = w.document.getElementById("group-gender");
  const h = w.document.getElementById("group-hair");
  assert.equal(g.getAttribute("data-ml-radio-grid"), "1", "只有单一 radio 组的容器才铺 grid");
  assert.equal(h.getAttribute("data-ml-radio-grid"), "1");

  const cells = p.querySelectorAll("[data-ml-radio-cell='1']");
  assert.equal(cells.length, 4, "四个选项都要写 cell 标记");
  assert.deepEqual(
    ["g-m", "g-f", "h-short", "h-long"].map((id) => w.document.getElementById(id).getAttribute("data-ml-radio-cell")),
    ["1", "1", "1", "1"]
  );
  assert.equal(w.document.getElementById("g-m").getAttribute("data-ml-radio-col"), "0", "奇数位左列");
  assert.equal(w.document.getElementById("g-f").getAttribute("data-ml-radio-col"), "1", "偶数位右列");
  assert.equal(w.document.getElementById("h-short").getAttribute("data-ml-radio-col"), "0");
  assert.equal(w.document.getElementById("h-long").getAttribute("data-ml-radio-col"), "1");
});

test("长文本单选组保持整行：中文背景说明不铺 grid、不写 cell", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<div id="bg" class="settingsToggleItemWide">' +
    '<span class="gold">角色背景：</span><br>' +
    '<label id="bg-del"><span class="teal">坏学生</span> <input type="radio" name="radiobutton-background" checked> - 你的行为深受其他学生欢迎，但老师们对你有点意见。</label><br>' +
    '<label id="bg-nerd"><span class="teal">书呆子</span> <input type="radio" name="radiobutton-background"> - 成绩优秀，但经常被欺负。<span class="red">（选择此特质将无法获得“不合群的飞蛾”成就）</span></label><br>' +
    "</div>";
  w.MapleLanternNative.refresh();
  await tick(w);

  const bg = w.document.getElementById("bg");
  assert.equal(bg.hasAttribute("data-ml-radio-grid"), false,
    "长文本组铺两列会把说明挤成窄条，必须保持整行");
  assert.equal(bg.querySelectorAll("[data-ml-radio-cell='1']").length, 0,
    "整行布局不需要 cell 标记；否则 50% 宽度会把卡片重新挤到一列");
  assert.equal(bg.querySelectorAll("[data-ml-radio-col]").length, 0,
    "整行布局不写列标记");
  const rootBreaks = Array.from(bg.childNodes).filter((node) => node.nodeType === 1 && node.tagName === "BR");
  assert.equal(rootBreaks.length, 0, "组级 <br> 要移除，避免整行卡片之间多出空行");
  assert.equal(w.document.getElementById("bg-del").getAttribute("data-ml-radio-row"), "1",
    "选项仍然保留单选行标记");
});

test("passage 级直接挂着的单选组不铺半宽 grid：保持整行单列、不删正文换行", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '正文开头<br>第二行<br>' +
    '<label id="m-a"><input type="radio" name="skin" checked>浅</label> | ' +
    '<label id="m-b"><input type="radio" name="skin">深</label> | ' +
    '<label id="m-c"><input type="radio" name="tone" checked>冷</label> | ' +
    '<label id="m-d"><input type="radio" name="tone">暖</label>';
  w.MapleLanternNative.refresh();
  await tick(w);

  assert.equal(p.hasAttribute("data-ml-radio-grid"), false,
    "passage 自身不能写 grid，否则子项会被 50% 半宽卡片挤成一长串");
  assert.equal(p.querySelectorAll("[data-ml-radio-cell='1']").length, 0,
    "passage 级单选组不写 cell，让原版单选行保持 100% 整行宽度");
  assert.equal(p.querySelectorAll("label[data-ml-radio-row='1']").length, 4);
  const directBreaks = Array.from(p.childNodes).filter((n) => n.nodeType === 1 && n.tagName === "BR");
  assert.equal(directBreaks.length, 2, "正文开头的段落换行不能被单选清理误删");
  assert.equal(p.querySelectorAll("label > input").length, 4);
});

test("战斗动作按部位铺两列：1.8.11 起 #listContainer 每个部位各自成网格", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<div id="listContainer">' +
    '<div id="leftaction" class="radioControl Control">' +
    '<label id="act-rest"><input type="radio" name="leftaction" checked>休息</label>' +
    '<label id="act-pray"><input type="radio" name="leftaction">祈祷</label>' +
    "</div></div>";
  w.MapleLanternNative.refresh();
  await tick(w);

  const group = w.document.getElementById("leftaction");
  assert.equal(group.getAttribute("data-ml-radio-grid"), "1",
    "1.8.11：战斗动作改成按部位两列，左侧动作区要铺网格");
  assert.equal(w.document.getElementById("listContainer").hasAttribute("data-ml-radio-grid"), false,
    "整个 #listContainer 不能铺网格，否则所有部位会被并成一张大表");
  assert.equal(w.document.getElementById("act-rest").getAttribute("data-ml-radio-row"), "1",
    "卡片投影仍要保留");
  assert.equal(w.document.getElementById("act-pray").getAttribute("data-ml-radio-cell"), "1",
    "两列时每条动作都要写 cell 标记");
});

test("角色创建菜单：containerStart 命中关键词即标 data-ml-charcreate-menu", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<div id="cc" class="containerStart">角色创建 导出/导入设置</div>' +
    '<div id="cc-en" class="containerStart">Character Creation 导出/导入设置</div>' +
    '<div id="other" class="containerStart">普通设置</div>';
  w.MapleLanternNative.refresh();
  await tick(w);

  assert.equal(w.document.getElementById("cc").getAttribute("data-ml-charcreate-menu"), "1");
  assert.equal(w.document.getElementById("cc-en").getAttribute("data-ml-charcreate-menu"), "1",
    "英文界面 Character Creation 也要命中");
  assert.equal(w.document.getElementById("other").hasAttribute("data-ml-charcreate-menu"), false,
    "不相关的 containerStart 不得误标");
});
test("战斗区不参与正文选项卡投影，顶部预览 canvas 原样保留", async () => {
  const icon = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
  const { w } = createEnv({
    html: "<!doctype html><html><head><meta charset='utf-8'></head><body>" +
      "<div id='ui-bar'></div><div id='story'><div id='passages'><div class='passage'>" +
      "<div class='combat-grid d-grid'><div class='combat-centre'>" +
      "<div class='combat-close d-flex flex-row justify-content-center'>" +
      "<div class='combat-close-mouth'><canvas id='preview-mouth' width='64' height='64'></canvas></div>" +
      "<div class='combat-close-chest'><canvas id='preview-chest' width='64' height='64'></canvas></div>" +
      "<div class='combat-close-arse'><canvas id='preview-arse' width='64' height='64'></canvas></div>" +
      "</div></div></div>" +
      "<div id='listContainer'><div id='leftaction' class='radioControl Control'>" +
      "<label id='act-rest'><input type='radio' name='leftaction' checked>休息</label>" +
      "</div>" +
      "<div id='rightaction' class='radioControl Control'>" +
      "<label id='act-pray'><input type='radio' name='leftaction'>祈祷</label>" +
      "</div>" +
      "<div id='combat-option'><img class='icon' id='combat-icon' src='" + icon + "'>" +
      "<a class='link-internal macro-link' id='combat-link' data-passage='Action'>行动</a></div>" +
      "</div>" +
      "</div></div></div></body></html>",
    seed: { v: 1, lang: "zh", motion: false, optOptions: true }
  });
  await tick(w);
  w.MapleLanternNative.refresh();
  await tick(w, 350);

  const doc = w.document;
  ["preview-mouth", "preview-chest", "preview-arse"].forEach(function (id) {
    const c = doc.getElementById(id);
    assert.ok(c, "战斗预览 canvas 不能被删：" + id);
    assert.equal(c.width, 64, "预览 canvas 宽必须是原版 64：" + id);
    assert.equal(c.height, 64, "预览 canvas 高必须是原版 64：" + id);
    assert.equal(c.closest(".ml-option-group"), null, "预览 canvas 不能被卷进正文卡片：" + id);
  });
  assert.equal(doc.querySelector("#listContainer .ml-option-group"), null,
    "战斗动作区的图标/链接不能被正文选项卡搬走");
  assert.equal(doc.getElementById("combat-icon").closest(".ml-option-group"), null,
    "战斗动作图标必须留在 #listContainer 原结构里");
  assert.equal(doc.getElementById("combat-link").getAttribute("data-ml-option"), null,
    "战斗动作链接不能写正文整行选项标记");
  assert.equal(doc.getElementById("listContainer").getAttribute("data-ml-radio-grid"), null,
    "战斗动作组不能被铺成正文双列网格");
  assert.equal(doc.getElementById("act-rest").getAttribute("data-ml-radio-cell"), null,
    "战斗动作标签不能被写成双列单元格");
  assert.equal(doc.getElementById("act-pray").getAttribute("data-ml-radio-cell"), null,
    "战斗动作标签不能被写成双列单元格");
});
