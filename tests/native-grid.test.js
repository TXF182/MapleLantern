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

test("单选组双列：同一容器内两组不同名 radio 视为 mixed，不铺 grid", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<label id="m-a"><input type="radio" name="skin" checked>浅</label>' +
    '<label id="m-b"><input type="radio" name="skin">深</label>' +
    '<label id="m-c"><input type="radio" name="tone" checked>冷</label>' +
    '<label id="m-d"><input type="radio" name="tone">暖</label>';
  w.MapleLanternNative.refresh();
  await tick(w);

  assert.equal(p.hasAttribute("data-ml-radio-grid"), false,
    "同容器混两组 radio 时不得铺 grid，否则会把另一组一起卷进两列");
  assert.equal(p.querySelectorAll("[data-ml-radio-cell='1']").length, 4,
    "mixed 场景仍要逐 label 写 cell，让 50% 宽度自然换行");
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
