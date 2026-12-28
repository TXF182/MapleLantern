/* 灯台 MapleLantern — 原版作弊面板（六页签 #customOverlay[data-overlay="cheats"]）
   内容区不再被正文投影接管，并铺成两列。

   为什么要有这组单测：
   面板挂在 #passages > .passage 内部，历史上灯台的正文规则整片套上去，
   把每个选项撑成整行大按钮、竖线分隔符留在按钮之间。
   这里只断言 DOM 标记层（jsdom 无布局）；真实几何由历史真机探针取证后已归档删除（见 tests/README.md §2）。
*/
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./env.js");
const { makeTick } = require("./helpers.js");

const tick = makeTick(120);

/* settle 节拍与超时：连续三拍 HTML/applies 不变才算稳定；超时未稳定直接抛错，
   不在可能仍在重排的快照上断言。 */
const SETTLE_TIMEOUT_MS = 4000;
const SETTLE_TICK_MS = 60;
const SETTLE_STABLE_ROUNDS = 3;

/* refresh 是异步 schedule；固定 200ms 在满载并行跑测试时可能截到中间态。
   等到 apply 次数与内容 HTML 连续三拍都不变，再取快照。 */
async function settle(w, ms) {
  const content = () => w.document.getElementById("customOverlayContent").innerHTML;
  const timeout = ms || SETTLE_TIMEOUT_MS;
  const deadline = Date.now() + timeout;
  let lastHtml = null;
  let lastApplies = -1;
  let stable = 0;
  while (Date.now() < deadline) {
    await tick(w, SETTLE_TICK_MS);
    const html = content();
    const applies = w.MapleLanternNative.stats().applies;
    if (html === lastHtml && applies === lastApplies) {
      if (++stable >= SETTLE_STABLE_ROUNDS) { return html; }
    } else {
      stable = 0;
      lastHtml = html;
      lastApplies = applies;
    }
  }
  throw new Error("settle 超时：面板未在 " + timeout + "ms 内稳定");
}

/* 面板骨架：与游戏内建 <<cheats-*>> 部件一致（图标 + 链接 + <br>，选项用裸 | 分隔）。 */
const TELEPORT = `
<div class="settingsGrid">
  <div class="settingsToggleItem">
    <span class="gold">城镇地点</span><br>
    <span class="icon-container"><img class="icon" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></span>
    <a class="link-internal macro-link" data-passage="孤儿院">孤儿院</a><br>
    <span class="icon-container"><img class="icon" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></span>
    <a class="link-internal macro-link" data-passage="警察局">警察局</a><br>
  </div>
</div>`;

/* 0.5.14.4 的 cheats-teleport：两个 .settingsToggleItem 各自用 <hr> 分出第二类。
   前一项是「镇内 / 镇外」，后一项是「城镇街道 / 地下」。 */
const TELEPORT_GROUPS = `
<div class="settingsGrid">
  <div class="settingsToggleItem">
    <span class="gold">镇内</span><br>
    <span class="icon-container"><img class="icon" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></span>
    <a class="link-internal macro-link" data-passage="孤儿院">孤儿院</a><br>
    <span class="icon-container"><img class="icon" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></span>
    <a class="link-internal macro-link" data-passage="医院">医院</a><br>
    <hr>
    <span class="gold">镇外</span><br>
    <span class="icon-container"><img class="icon" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></span>
    <a class="link-internal macro-link" data-passage="森林">森林</a><br>
    <span class="icon-container"><img class="icon" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></span>
    <a class="link-internal macro-link" data-passage="鹰塔">鹰塔</a><br>
  </div>
  <div class="settingsToggleItem">
    <span class="gold">城镇街道</span><br>
    <a class="link-internal macro-link" data-passage="宅邸街">宅邸街</a><br>
    <a class="link-internal macro-link" data-passage="商业街">商业街</a><br>
    <hr>
    <span class="gold">地下</span><br>
    <a class="link-internal macro-link" data-passage="住宅区排水系统">住宅区排水系统</a><br>
    <a class="link-internal macro-link" data-passage="工业区排水系统">工业区排水系统</a><br>
  </div>
</div>`;

const BODY = `
<div class="settingsGrid">
  <div class="settingsToggleItem">
    <span class="gold">身体</span><br>
    <span id="statsBodyType"><span class="goldLink"><a class="link-internal macro-link">男性化</a></span>|<span class="unselected"><a class="link-internal macro-link">女性化</a></span>|<span class="unselected"><a class="link-internal macro-link">中性化</a></span></span>
  </div>
</div>`;

function openPanel(w, html) {
  const doc = w.document;
  const passage = doc.querySelector("#passages .passage");
  /* 面板容器真的在 .passage 里面 —— 这正是正文规则会误伤它的原因。 */
  const host = doc.createElement("div");
  host.id = "customOverlayContainer";
  host.className = "customOverlayContainer";
  host.innerHTML =
    '<div id="customOverlay" class="customOverlay" data-overlay="cheats">' +
    '<div id="customOverlayTitle"><span>作弊</span>' +
    '<div id="overlayTabs"><button class="tab-selected">状态</button><button>外观</button><button>NPC</button>' +
    '<button>传送</button><button>其它</button><button>模组作弊</button><button>生育扩展作弊</button><button class="customOverlayClose">✕</button></div></div>' +
    '<div id="customOverlayContent">' + html + "</div></div>";
  passage.appendChild(host);
  return host;
}

/* 0.5.14.4 的 <<cheats-transform>>：转化种类每一行是
   「图标 + 名称：<a>设置</a> | <a>清除</a><br>」。动作之间的竖线不是成组选项的
   分隔符，必须保留；<br> 也必须留给版式，不能被正文规则或分隔符处理吃掉。 */
const TRANSFORM = `
<div class="settingsGrid">
  <div class="settingsToggleItem" data-probe="tf-types">
    <span class="gold">转化种类</span><br>
    <span class="description">同一时间只能拥有一个动物转化与一个神圣转化。</span><br>
    <span class="icon-container"><img class="icon" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></span>
    天使：<a class="link-internal macro-link">设置</a> | <a class="link-internal macro-link">清除</a><br>
    <span class="icon-container"><img class="icon" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></span>
    狼：<a class="link-internal macro-link">设置</a> | <a class="link-internal macro-link">清除</a><br>
  </div>
</div>`;

test("作弊面板：转化页动作间竖线保留，且非 CE 面板容器抬到 body", async () => {
  const { w } = createEnv();
  await tick(w);
  const host = openPanel(w, TRANSFORM);
  w.MapleLanternNative.refresh();
  await tick(w, 200);

  const overlay = host.querySelector("#customOverlay");
  assert.equal(overlay.getAttribute("data-mln-ce"), null, "7 个原版页签 + 模组页签不得误判成 CE");
  assert.equal(host.parentElement, w.document.body,
    "非 CE 作弊面板容器要抬到 body，脱离 #passages .passage 的正文规则（尤其 a.macro-link + br 隐藏）");
  const content = overlay.querySelector("#customOverlayContent");
  assert.equal(content.querySelectorAll(".mln-ce-sep").length, 0,
    "「设置 | 清除」之间的竖线是动作分隔，不能包进 .mln-ce-sep 被隐藏");
  const links = [...content.querySelectorAll("a")];
  assert.equal(links.length, 4);
  for (let i = 0; i < links.length; i += 2) {
    assert.match(links[i].nextSibling.nodeValue || "", /\|/, "设置链接后的竖线文本必须原样留在原位");
    assert.match(links[i + 1].previousSibling.nodeValue || "", /\|/, "清除链接前的竖线文本必须原样留在原位");
  }
  assert.ok(content.querySelectorAll("br").length >= 3, "<br> 换行必须保留");
  assert.equal(content.querySelectorAll(".mln-ce-locs").length, 0, "转化页不得被误收成传送地点卡");
});

test("作弊面板：正文投影不接管面板链接，图标+链接不搬进 .ml-option-group", async () => {
  const { w } = createEnv();
  await tick(w);
  const host = openPanel(w, TELEPORT);
  w.MapleLanternNative.refresh();
  await tick(w, 200);

  /* 页面里可能同时存在游戏自带同名容器；断言必须锁定刚插入的宿主。 */
  const overlay = host.querySelector("#customOverlay");
  assert.equal(overlay.getAttribute("data-mln-ce"), null,
    "只往原版 #overlayTabs 追加模组/生育扩展页签，不得误判成 CE 面板（否则手机端会丢掉滚动）");

  const links = host.querySelectorAll("#customOverlayContent a");
  assert.equal(links.length, 2);
  for (const a of links) {
    assert.equal(a.hasAttribute("data-ml-option"), false,
      "面板里的链接不能被打成正文选项（否则就是整行大按钮的来源）");
    assert.equal(a.hasAttribute("data-ml-pack"), false, "面板里的链接不能被正文打包器接管");
  }
  assert.equal(host.querySelectorAll("#customOverlayContent .ml-option-group").length, 0,
    "面板内容不得被搬进 .ml-option-group（套娃方框的来源）");
});

test("作弊面板：传送页地点收成两列卡片，图标进卡，不留外层竖排流水", async () => {
  const { w } = createEnv();
  await tick(w);
  const host = openPanel(w, TELEPORT);
  const overlay = host.querySelector("#customOverlay");
  /* 灯台靠页签选中态判断传送页（原版 #overlayTabs 用 tab-selected）。 */
  const tabs = w.document.querySelectorAll("#overlayTabs button");
  for (const b of tabs) { b.classList.toggle("tab-selected", b.textContent.trim() === "传送"); }
  w.MapleLanternNative.refresh();
  await tick(w, 200);

  const content = overlay.querySelector("#customOverlayContent");
  const box = content.querySelector(".mln-ce-locs");
  assert.ok(box, "传送页地点必须被收进 .mln-ce-locs");
  const cards = box.querySelectorAll(".mln-ce-loc");
  assert.equal(cards.length, 2, "两个地点 → 两张卡");
  for (const card of cards) {
    assert.ok(card.querySelector(".icon-container, img.icon"), "每张卡内部都要有图标");
    assert.equal(card.querySelectorAll("a").length, 1, "每张卡一张链接");
  }
  /* 原流水里的裸 <br> 不能再把卡片挤成一行一个。 */
  assert.equal(content.querySelectorAll(".settingsToggleItem > a").length, 0,
    "地点链接必须离开 .settingsToggleItem 的直接子级");
  assert.equal(overlay.getAttribute("data-mln-ce-page"), "teleport", "传送页标记要写上");
});

test("作弊面板：传送页 <hr> 分出的镇内/镇外、城镇街道/地下各自成网格", async () => {
  const { w } = createEnv();
  await tick(w);
  const host = openPanel(w, TELEPORT_GROUPS);
  const overlay = host.querySelector("#customOverlay");
  for (const b of w.document.querySelectorAll("#overlayTabs button")) {
    b.classList.toggle("tab-selected", b.textContent.trim() === "传送");
  }
  w.MapleLanternNative.refresh();
  await tick(w, 200);

  const content = overlay.querySelector("#customOverlayContent");
  const grids = [...content.querySelectorAll(".mln-ce-locs")];
  assert.equal(grids.length, 4, "四个分类必须各自一个网格，不能全部并进第一个网格");
  assert.deepEqual(
    grids.map((g) => [...g.querySelectorAll(".mln-ce-loc > a")].map((a) => a.textContent.trim())),
    [["孤儿院", "医院"], ["森林", "鹰塔"], ["宅邸街", "商业街"], ["住宅区排水系统", "工业区排水系统"]]
  );

  /* 标题后面必须紧跟自己那一组的网格，不能标题留在末尾、条目挂在上一组下面。 */
  const first = content.querySelectorAll(".settingsToggleItem")[0];
  const order = [...first.children].filter((n) => n.matches("span.gold, hr, .mln-ce-locs"));
  assert.deepEqual(order.map((n) => n.matches("span.gold") ? "H:" + n.textContent.trim()
    : n.matches("hr") ? "HR" : "GRID"), ["H:镇内", "GRID", "HR", "H:镇外", "GRID"]);
  for (const heading of content.querySelectorAll(".settingsToggleItem > span.gold")) {
    let next = heading.nextElementSibling;
    while (next && next.matches("br")) { next = next.nextElementSibling; }
    assert.ok(next && next.matches(".mln-ce-locs"), `「${heading.textContent.trim()}」分类下没有内容`);
    assert.ok(next.querySelectorAll(".mln-ce-loc").length > 0);
  }
  for (const card of content.querySelectorAll(".mln-ce-loc")) {
    assert.ok(card.querySelector(".icon-container, img.icon") || !card.textContent.includes("孤儿院"),
      "图标应跟随所属分组进入卡片");
  }
});

test("作弊面板：成组选项铺两列并包住竖线（不再满宽单列）", async () => {
  const { w } = createEnv();
  await tick(w);
  openPanel(w, BODY);
  w.MapleLanternNative.refresh();
  await tick(w, 200);

  const group = w.document.getElementById("statsBodyType");
  assert.equal(group.getAttribute("data-mln-opt-grid"), "1", "成组选项要写两列标记");
  const seps = group.querySelectorAll(".mln-ce-sep");
  assert.equal(seps.length, 2, "两条竖线都要被包进 .mln-ce-sep");
  for (const s of seps) {
    assert.equal(s.textContent.trim(), "|");
    assert.equal(s.getAttribute("aria-hidden"), "true");
  }
  assert.equal(group.querySelectorAll("a").length, 3, "三个选项原样保留");
});

test("作弊面板：面板切走后撤回标记，OPTIONS 不继承面板样式", async () => {
  const { w } = createEnv();
  await tick(w);
  const host = openPanel(w, BODY);
  w.MapleLanternNative.refresh();
  await tick(w, 200);

  const doc = w.document;
  /* 同名容器不止一个时，必须按本次插入的宿主取节点。 */
  const overlay = host.querySelector("#customOverlay");
  const content = overlay.querySelector("#customOverlayContent");
  assert.equal(host.getAttribute("data-mln-cheat"), "1", "先要在作弊面板上打好标记");

  /* 游戏内 overlayReplace 会改写 data-overlay 并整块换内容；OPTIONS 页没有 #overlayTabs。 */
  overlay.setAttribute("data-overlay", "options");
  const bar = overlay.querySelector("#overlayTabs");
  if (bar) { bar.remove(); }
  content.innerHTML = '<div class="settingsGrid"><div class="settingsToggleItem"><a class="link-internal macro-link">选项</a></div></div>';
  w.MapleLanternNative.refresh();
  await tick(w, 200);

  assert.equal(overlay.getAttribute("data-mln-cheat"), null, "面板标记必须撤回");
  assert.equal(host.getAttribute("data-mln-cheat"), null, "宿主标记必须撤回");
  assert.equal(content.getAttribute("data-mln-cheat"), null, "内容区标记必须撤回（否则继承面板深色底）");
  assert.equal(content.querySelectorAll("[data-mln-opt-grid]").length, 0, "普通浮层不得被强制两列");
});

test("作弊面板：重复排版幂等，不会叠加卡片或分隔符", async () => {
  const { w } = createEnv();
  await tick(w);
  openPanel(w, TELEPORT + BODY);
  /* 地点卡只在传送页收，先把选中页签切到传送。 */
  for (const b of w.document.querySelectorAll("#overlayTabs button")) {
    b.classList.toggle("tab-selected", b.textContent.trim() === "传送");
  }
  w.MapleLanternNative.refresh();
  await tick(w, 200);
  const before = await settle(w);
  w.MapleLanternNative.refresh();
  const after = await settle(w);
  /* 第二次 refresh 只允许 ceStructureSig 变化（面板节点数没变），内容结构必须稳定。 */
  assert.equal(after, before, "重复排版不得再包一层 seps 或再插一个 .mln-ce-locs");
  assert.equal(w.document.querySelectorAll(".mln-ce-locs").length, 1);
});
