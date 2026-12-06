/* 灯台 MapleLantern — 原版作弊面板（六页签 #customOverlay[data-overlay="cheats"]）
   内容区不再被正文投影接管，并铺成两列。

   为什么要有这组单测：
   面板挂在 #passages > .passage 内部，历史上灯台的正文规则整片套上去，
   把每个选项撑成整行大按钮、竖线分隔符留在按钮之间。
   这里只断言 DOM 标记层（jsdom 无布局），几何留给 tests/cheat_panel_probe.mjs
   用真机 CSS 级联 + Edge 量。
*/
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./env.js");

function tick(w, ms) {
  return new Promise((resolve) => w.setTimeout(resolve, ms || 120));
}

/* refresh 是异步 schedule；固定 200ms 在满载并行跑测试时可能截到中间态。
   等到 apply 次数与内容 HTML 连续三拍都不变，再取快照。 */
async function settle(w, ms) {
  const content = () => w.document.getElementById("customOverlayContent").innerHTML;
  const deadline = Date.now() + (ms || 4000);
  let lastHtml = null;
  let lastApplies = -1;
  let stable = 0;
  while (Date.now() < deadline) {
    await tick(w, 60);
    const html = content();
    const applies = w.MapleLanternNative.stats().applies;
    if (html === lastHtml && applies === lastApplies) {
      if (++stable >= 3) { return html; }
    } else {
      stable = 0;
      lastHtml = html;
      lastApplies = applies;
    }
  }
  return content();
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
    '<button>传送</button><button>其它</button><button>模组作弊</button><button class="customOverlayClose">✕</button></div></div>' +
    '<div id="customOverlayContent">' + html + "</div></div>";
  passage.appendChild(host);
  return host;
}

test("作弊面板：正文投影不接管面板链接，图标+链接不搬进 .ml-option-group", async () => {
  const { w } = createEnv();
  await tick(w);
  const host = openPanel(w, TELEPORT);
  w.MapleLanternNative.refresh();
  await tick(w, 200);

  /* 页面里可能同时存在游戏自带同名容器；断言必须锁定刚插入的宿主。 */
  const overlay = host.querySelector("#customOverlay");
  assert.equal(overlay.getAttribute("data-mln-ce"), "1", "六页签面板必须被识别为 CE 面板");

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
