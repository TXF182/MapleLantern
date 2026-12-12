/* 灯台 MapleLantern — 1.8.11 UI 回归（红测先行）
   覆盖用户本轮反馈的四件事：
     ① 超市顶部（收纳篮 / 搜索条）被通用正文选项卡规则撑成两倍高深色横条；
     ② 选项图标没落在选项卡内（学校地点图标、展示类物品图标浮在卡外上方）；
     ③ 战斗里「切换战斗态度」后 <<replace>> 重建的 label 不再被打标，布局退回原版；
     ④ 战斗动作按钮要按部位（#listContainer 直接子级）排成两列。
*/
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { createEnv, JSDOM_PATH } = require("./env.js");
const { JSDOM } = require(JSDOM_PATH);

const CSS = fs.readFileSync(path.join(__dirname, "..", "src", "maplelantern-native.css"), "utf8");
const ICON = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

function tick(w, ms) { return new Promise((resolve) => w.setTimeout(resolve, ms || 120)); }
function shell(html) {
  return "<div id='story'><div id='passages'><div class='passage'>" + html + "</div></div></div>" +
    "<div id='overlayButtons'><button>OPTIONS</button></div>";
}

/* 把 CSS 拆成「选择器组 → 声明块」，再挑出正文选项卡那条通用规则。
   没有花括号嵌套的行内声明里不会出现 "{"，所以按 "}" 切块足够稳。 */
function cssBlocks() {
  return CSS.split("}").map((chunk) => {
    const cut = chunk.lastIndexOf("{");
    if (cut < 0) { return null; }
    return { selector: chunk.slice(0, cut), body: chunk.slice(cut + 1) };
  }).filter(Boolean);
}
function optionCardSelectors() {
  const out = [];
  for (const b of cssBlocks()) {
    /* 1.9.16 起选项卡高度随字号滑杆变成 calc()；100% 仍等于 44px，
       但不能再只认字面量 44px，否则测试会把卡片规则整条漏掉。 */
    if (!/(?:min-height:\s*44px|min-height:\s*calc\([^)]*--mlc-font-scale)/.test(b.body)) { continue; }
    if (!/-webkit-tap-highlight-color/.test(b.body)) { continue; }
    for (const sel of b.selector.split(",")) {
      if (/a\.(?:link-internal\.)?macro-link/.test(sel)) { out.push(sel.trim()); }
    }
  }
  return out;
}

test("① 超市 #mobileHeader / .food_ui 里的链接不能被套上 44px 正文卡片", () => {
  /* 真实超市 markup：收纳篮一行百分比链接 + 购物车图标按钮，下面是搜索条。 */
  const page = "<!doctype html><html data-ml-native='on' data-ml-opt-options='1'><head><meta charset='utf-8'></head><body>" +
    "<div id='story'><div id='passages'><div class='passage'>" +
      "<div class='food_ui'>" +
        "<div id='mobileHeader'>" +
          // SugarCube <<link>> 实际输出 class="link-internal macro-link"
          "<div id='controls'><span>收纳篮： 放入 </span>" +
            "<a class='link-internal macro-link' data-passage='Basket25'>25%</a>" +
            "<a class='link-internal macro-link' data-passage='Basket50'>50%</a>" +
            "<a class='link-internal macro-link' data-passage='Basket100'>100%</a>" +
            "<a class='link-internal macro-link' id='cart' data-passage='Cart'><img class='icon' src='" + ICON + "'></a>" +
          "</div>" +
          "<div id='search'><span>搜索：</span><input type='text'></div>" +
        "</div>" +
      "</div>" +
    "</div></div></div></body></html>";
  const dom = new JSDOM(page);
  const doc = dom.window.document;
  const sels = optionCardSelectors();
  assert.ok(sels.length >= 1, "没找到通用正文 tab 规则的选择器组");
  const inner = [...doc.querySelectorAll(".food_ui a")];
  assert.ok(inner.length === 4, "测试 markup 只有 4 个购物链接");
  const hits = [];
  for (const a of inner) {
    for (const sel of sels) {
      let ok = false;
      try { ok = a.matches(sel); } catch (e) { ok = false; }
      if (ok) { hits.push(sel); }
    }
  }
  assert.equal(hits.length, 0,
    "超市内链接被正文卡片规则命中（" + (hits[0] || "") + "），#controls 会被撑成两倍高");
  dom.window.close();
});

test("② 同一段落里并排多个选项时，包在定位 span 里的图标也要进卡", async () => {
  const { w } = createEnv({
    html: shell(
      "<p>" +
        "<span style='position:relative;bottom:5px'><img class='icon' id='school' src='" + ICON + "'></span>" +
        "<a class='link-internal macro-link' data-passage='School'>School (0:01)</a>" +
        "<span><img class='icon' id='museum' src='" + ICON + "'></span>" +
        "<a class='link-internal macro-link' data-passage='Museum'>Museum (0:01)</a>" +
        "<span><img class='icon' id='bus' src='" + ICON + "'></span>" +
        "<a class='link-internal macro-link' data-passage='Bus'>Bus Stop (0:01)</a>" +
      "</p>" +
      "<img class='icon' id='leave' src='" + ICON + "'>" +
      "<a class='link-internal macro-link' data-passage='Leave'>离开</a>"
    ),
    seed: { v: 1, lang: "zh", motion: false, optOptions: true }
  });
  await tick(w, 80);
  w.MapleLanternNative.refresh();
  await tick(w, 350);
  const p = w.document.querySelector("#passages .passage");
  for (const id of ["school", "museum", "bus"]) {
    assert.ok(p.querySelector("#" + id).closest(".ml-option-group"),
      id + " 图标必须落在自己的选项卡内，不能浮在卡外上方");
  }
  const sgroup = p.querySelector("#school").closest(".ml-option-group");
  assert.equal(sgroup.querySelector("a[data-passage='School']") !== null, true,
    "学校图标要和学校链接配成同一张卡");
  assert.equal(p.querySelectorAll(".ml-option-group").length, 4,
    "三段地点选项 + 离开共 4 张卡，不能互相合并");
});

test("②b 「向她展示…」类物品图标不能被上一行的奖励行截走", async () => {
  const { w } = createEnv({
    html: shell(
      "<p><img class='icon icon-container' id='it1' src='" + ICON + "'>" +
        "<a class='link-internal macro-link' data-passage='Show1'>向她展示紧身衣</a>" +
        "<span class='gained'><br>+ 兴趣</span><br>" +
        "<img class='icon icon-container' id='it2' src='" + ICON + "'>" +
        "<a class='link-internal macro-link' data-passage='Show2'>向她展示裙子</a>" +
        "<span class='gained'><br>+ 兴趣</span><br>" +
        "<span style='position:relative;bottom:5px'>" +
          "<img class='icon icon-container' id='it3' src='" + ICON + "'></span>" +
        "<a class='link-internal macro-link' data-passage='Show3'>向她展示长袜</a></p>"
    ),
    seed: { v: 1, lang: "zh", motion: false, optOptions: true }
  });
  await tick(w, 80);
  w.MapleLanternNative.refresh();
  await tick(w, 350);
  const p = w.document.querySelector("#passages .passage");
  for (const id of ["it1", "it2", "it3"]) {
    const g = p.querySelector("#" + id).closest(".ml-option-group");
    assert.ok(g, id + " 必须被收进它自己的选项卡，不能停在卡外上方");
  }
  assert.equal(p.querySelector("#it2").closest(".ml-option-group").querySelectorAll("a").length, 1,
    "每张卡只能带一个选项链接");
});

test("③ 战斗 <<replace>> 换态后新建的 label 要重新被打标（不能退回原版行内排版）", async () => {
  const { w } = createEnv({
    html: shell(
      "<div id='listContainer'>" +
        "<div class='radioControl' id='leftaction'>" +
          "<span>你的左手是自由的。</span>" +
          "<label><input type='radio' name='action'>休息</label>" +
          "<label><input type='radio' name='action'>抚摸</label>" +
        "</div>" +
      "</div>"
    ),
    seed: { v: 1, lang: "zh", motion: false, optOptions: true }
  });
  await tick(w, 80);
  w.MapleLanternNative.refresh();
  await tick(w, 350);
  const doc = w.document;
  const before = doc.querySelectorAll("#leftaction label[data-ml-radio-row='1']");
  assert.equal(before.length, 2, "首屏战斗动作必须已被打标");

  /* 模拟 SugarCube <<replace>>：整块内容换新节点（新 label 没有标记）。 */
  const box = doc.getElementById("leftaction");
  box.innerHTML = "<span>你的左手握着一把剑。</span>" +
    "<label><input type='radio' name='action'>挥砍</label>" +
    "<label><input type='radio' name='action'>格挡</label>";
  await tick(w, 30);
  w.MapleLanternNative.refresh();
  await tick(w, 400);
  const after = doc.querySelectorAll("#leftaction label[data-ml-radio-row='1']");
  assert.equal(after.length, 2,
    "换态后的新 label 必须重新获得 data-ml-radio-row，否则整块退回原版行内排版");
  const grid = doc.querySelector("#leftaction[data-ml-radio-grid='1'], #leftaction [data-ml-radio-grid='1']");
  assert.ok(grid, "换态后部位容器要重新铺两列");
});

test("④ 战斗动作按部位分桶铺两列，长动作名整行", async () => {
  const { w } = createEnv({
    html: shell(
      "<div id='listContainer'>" +
        "<div class='radioControl' id='leftaction'>" +
          "<span>你的左手是自由的。</span>" +
          "<label><input type='radio' name='action'>休息</label>" +
          "<label><input type='radio' name='action'>抚摸</label>" +
          "<label><input type='radio' name='action'>神圣治愈 (50/10) (?)</label>" +
        "</div>" +
        "<div class='radioControl' id='rightaction'>" +
          "<span>你的右手握着鞭子。</span>" +
          "<label><input type='radio' name='action'>抽打</label>" +
          "<label><input type='radio' name='action'>缠绕</label>" +
        "</div>" +
      "</div>"
    ),
    seed: { v: 1, lang: "zh", motion: false, optOptions: true }
  });
  await tick(w, 80);
  w.MapleLanternNative.refresh();
  await tick(w, 350);
  const doc = w.document;
  assert.equal(doc.querySelector("#leftaction").getAttribute("data-ml-radio-grid"), "1",
    "左手部位要单独成网格（整体聚合会被 #listContainer 判成单列）");
  assert.equal(doc.querySelector("#rightaction").getAttribute("data-ml-radio-grid"), "1",
    "右手部位也要单独成网格");
  const short = doc.querySelector("#leftaction label[data-ml-radio-cell='1']");
  assert.ok(short, "短动作必须是网格格子，两列并排");
  assert.equal(short.getAttribute("data-ml-radio-wide"), null, "短动作不占整行");
  const long = [...doc.querySelectorAll("#leftaction label")].filter((l) =>
    /神圣治愈/.test(l.textContent))[0];
  assert.equal(long.getAttribute("data-ml-radio-wide"), "1",
    "长动作名要占整行，否则会被挤成一条窄缝");
  assert.match(CSS, /#listContainer \[data-ml-radio-wide="1"\]\s*\{[^}]*grid-column:\s*1 \/ -1/,
    "缺少长动作整行的样式");
});

test("④b 部位图标（身体示意图）不能被角色创建那条 grid 隐藏规则吃掉", () => {
  const hit = cssBlocks().filter((b) =>
    /#listContainer/.test(b.selector) && /\[data-ml-radio-grid="1"\] > img\.icon/.test(b.selector));
  assert.ok(hit.length >= 1, "缺少战斗部位的 img.icon 恢复规则");
  assert.match(hit[0].body, /display:\s*inline-block/, "部位图必须显式恢复可见");
  assert.match(hit[0].body, /grid-column:\s*1 \/ -1/, "部位图要占整行，不能挤进半格");
});

test("⑤ .food_ui 外面多包一层 wrapper 时，超市链接也不得被卡片规则命中", () => {
  /* 1.8.11 用「.passage > :not(.food_ui)」排除超市；这条链要求 .food_ui 正好是
     .passage 的直接子级。别的模组或汉化只要在外面多包一层 wrapper，排除就整条
     失效，顶栏又会被排成竖排卡片、被 54px 顶栏裁掉半截。 */
  const page = "<!doctype html><html data-ml-native='on' data-ml-opt-options='1'><head><meta charset='utf-8'></head><body>" +
    "<div id='story'><div id='passages'><div class='passage'>" +
      "<div class='ml-wrapper'>" +
        "<div class='food_ui'>" +
          "<div id='mobileHeader'><div id='controls'><div>" +
            "收纳篮： 放入 " +
            "<a class='link-internal macro-link'>25%</a> | " +
            "<a class='link-internal macro-link'>50%</a> | " +
            "<a class='link-internal macro-link'>100%</a>" +
          "</div></div></div>" +
        "</div>" +
      "</div>" +
    "</div></div></div></body></html>";
  const dom = new JSDOM(page);
  const doc = dom.window.document;
  const sels = optionCardSelectors();
  const inner = [...doc.querySelectorAll(".food_ui a")];
  assert.equal(inner.length, 3, "测试 markup 有 3 个百分比链接");
  const hits = [];
  for (const a of inner) {
    for (const sel of sels) {
      let ok = false;
      try { ok = a.matches(sel); } catch (e) { ok = false; }
      if (ok) { hits.push(sel); }
    }
  }
  assert.equal(hits.length, 0,
    "包一层 wrapper 后超市链接又被卡片规则命中（" + (hits[0] || "") + "）");
  dom.window.close();
});

test("⑤b 正向对照：正文里打了 data-ml-option 的选项仍然是卡片", () => {
  const page = "<!doctype html><html data-ml-native='on' data-ml-opt-options='1'><head><meta charset='utf-8'></head><body>" +
    "<div id='story'><div id='passages'><div class='passage'><p>" +
      "<a class='link-internal macro-link' data-ml-option='1'>离开</a>" +
    "</p></div></div></div></body></html>";
  const dom = new JSDOM(page);
  const doc = dom.window.document;
  const a = doc.querySelector(".passage a");
  const sels = optionCardSelectors();
  assert.ok(sels.some((sel) => { try { return a.matches(sel); } catch (e) { return false; } }),
    "正文选项丢了卡片样式：JS 打了 data-ml-option 却没有任何卡片规则命中");
  dom.window.close();
});

test("⑥ 超市顶栏按原版单行重建：不换行、链接退出卡片、搜索同一行", () => {
  const flat = CSS.replace(/\s+/g, " ");
  assert.match(flat, /\.food_ui #mobileHeader \{ display: flex !important; flex-flow: row nowrap !important;/,
    "缺少顶栏单行布局");
  assert.match(flat, /\.food_ui #mobileHeader #controls > div \{[^}]*white-space: nowrap/,
    "百分比那一格必须禁止换行");
  assert.match(flat, /\.food_ui #mobileHeader a\.link-internal,[^{]*\{[^}]*display: inline !important/,
    "顶栏链接要退回行内");
  assert.match(flat, /\.food_ui #mobileHeader a\.macro-link \{[^}]*min-height: 0 !important/,
    "顶栏链接不能保留 44px 卡片高度");
  assert.match(flat, /\.food_ui #search \{[^}]*flex-flow: row nowrap/,
    "搜索行必须单行");
});