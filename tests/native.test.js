/* 灯台 MapleLantern — 原生 UI 展示投影测试 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./env.js");

function tick(w, ms) {
  return new Promise((resolve) => w.setTimeout(resolve, ms || 30));
}

function openOptions(w) {
  const container = w.document.getElementById("customOverlayContainer");
  const overlay = w.document.getElementById("customOverlay");
  container.classList.remove("hidden");
  overlay.classList.remove("hidden");
  w.MapleLanternNative.refresh();
}

test("默认：原生卡片开启，悬浮球关闭，钱/时间/星期与 7 行状态就位", async () => {
  const { w } = createEnv();
  await tick(w);
  assert.equal(w.document.documentElement.getAttribute("data-ml-native"), "on");
  assert.equal(w.document.documentElement.getAttribute("data-ml-theme"), "cyberpunk");
  assert.equal(w.document.getElementById("ml-orb").hidden, true, "默认不常驻悬浮球");

  const chips = w.document.querySelectorAll("#stats .centered-elements > div[data-ml-chip]");
  assert.equal(chips.length, 4);
  const kinds = Array.from(chips).map((n) => n.getAttribute("data-ml-chip")).sort();
  assert.deepEqual(kinds, ["day", "money", "time", "toggle"]);
  assert.equal(w.document.querySelector('#stats [data-ml-chip="money"]').textContent.trim(), "£9,998.99");

  const cards = w.document.querySelectorAll("#statmeters > div[data-ml-stat-card]");
  assert.equal(cards.length, 7);
  assert.equal(w.document.getElementById("paincaption").getAttribute("data-ml-value"), "0.00 · 0%");
  assert.equal(w.document.getElementById("paincaption").getAttribute("data-ml-current"), "0");
  assert.equal(w.document.getElementById("paincaption").getAttribute("data-ml-percent"), "0%");
  assert.equal(w.document.getElementById("paincaption").getAttribute("data-ml-readout"), "0/100");
  assert.equal(w.document.getElementById("traumacaption").getAttribute("data-ml-value"), "39.80 · 40%");
  assert.equal(w.document.getElementById("traumacaption").getAttribute("data-ml-readout"), "39.8/5000");
  assert.equal(w.document.getElementById("traumacaption").getAttribute("data-ml-total"), "5000");
  assert.equal(w.document.getElementById("traumacaption").getAttribute("data-ml-stat-key"), "trauma");
});

test("日期格图片路径被翻译改写时，仍按 ml-src 或中文星期标记为 day", async () => {
  const { w } = createEnv();
  await tick(w);
  const cells = w.document.querySelectorAll("#stats .centered-elements > div");
  const day = cells[cells.length - 1];
  const img = day.querySelector("img");

  img.removeAttribute("src");
  img.setAttribute("ml-src", "img/ui/sidebar-day.png");
  w.MapleLanternNative.refresh();
  await tick(w, 60);
  assert.equal(day.getAttribute("data-ml-chip"), "day", "图片被替换后 ml-src 仍应保留日期标记");

  img.setAttribute("ml-src", "img/translated/calendar.png");
  day.querySelector("span").textContent = "星期日 9月4日";
  w.MapleLanternNative.refresh();
  await tick(w, 60);
  assert.equal(day.getAttribute("data-ml-chip"), "day", "翻译改图后应靠中文星期文本兜底");
});

function expandedStatsHtml() {
  return "<div class='left-fixed expanded' tooltip='inside'>" +
    "<img class='icon_ui' src='img/ui/sidebar-open.png'></div>" +
    "<div class='content'><div class='first-row'><div class='centered-elements'>" +
    "<div><span class='true'>£95,160.00</span></div>" +
    "<div><span class='clockContainer'>10:14</span></div>" +
    "</div></div><div class='second-row'><div>" +
    "<img class='icon_ui' src='img/ui/sidebar-day.png'><span>星期四 10月23日</span>" +
    "</div></div></div>";
}

function collapsedStatsHtml() {
  return "<div class='content'><div class='first-row'><div class='centered-elements'>" +
    "<div><img src='sidebar-open.png'></div>" +
    "<div><span class='true'>£95,160.00</span></div>" +
    "<div><span class='clockContainer'>10:14</span></div>" +
    "<div><img src='sidebar-day.png'><span>星期四</span></div>" +
    "</div></div></div>";
}

test("展开态：left-fixed 与 second-row 日期合并回四格，金额/时间/日期齐", async () => {
  const { w } = createEnv();
  await tick(w);
  const stats = w.document.getElementById("stats");
  stats.innerHTML = expandedStatsHtml();
  w.MapleLanternNative.refresh();
  await tick(w, 80);

  const wrap = stats.querySelector(".centered-elements");
  assert.equal(stats.getAttribute("data-ml-stats-merged"), "1");
  assert.equal(wrap.children.length, 4, "展开态必须合并成四个直系格子");
  assert.equal(wrap.firstElementChild.classList.contains("left-fixed"), true, "开关应回到第一格");
  const kinds = Array.from(wrap.children).map((n) => n.getAttribute("data-ml-chip")).sort();
  assert.deepEqual(kinds, ["day", "money", "time", "toggle"]);
  assert.equal(stats.querySelector(".second-row").children.length, 0, "日期不应留在网格外");
  assert.match(wrap.lastElementChild.textContent, /10月23日/);
});

test("点击 #stats 重建后，展开/收起两态都会重新打标", async () => {
  const { w } = createEnv();
  await tick(w);
  const stats = w.document.getElementById("stats");
  let expanded = false;
  stats.addEventListener("click", () => {
    expanded = !expanded;
    stats.innerHTML = expanded ? expandedStatsHtml() : collapsedStatsHtml();
  });
  for (const state of [true, false]) {
    stats.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    await tick(w, 240);
    const wrap = stats.querySelector(".centered-elements");
    const chips = Array.from(wrap.children).map((n) => n.getAttribute("data-ml-chip")).sort();
    assert.deepEqual(chips, ["day", "money", "time", "toggle"], "切换后四个格子都必须重新打标");
    assert.equal(wrap.children.length, 4, "切换后仍应是四个直系格子");
  }
});

test("图标路径被改写且日期只剩“星期”时，首尾格仍能兜底识别", async () => {
  const { w } = createEnv();
  await tick(w);
  const stats = w.document.getElementById("stats");
  stats.innerHTML = collapsedStatsHtml()
    .replace("src='sidebar-open.png'", "src='data:image/png;base64,AA'")
    .replace("src='sidebar-day.png'", "src='data:image/png;base64,AA'")
    .replace("<span>星期四</span>", "<span>星期</span>");
  w.MapleLanternNative.refresh();
  await tick(w, 80);
  const wrap = stats.querySelector(".centered-elements");
  assert.equal(wrap.firstElementChild.getAttribute("data-ml-chip"), "toggle");
  assert.equal(wrap.lastElementChild.getAttribute("data-ml-chip"), "day");
});

test("缩放 85%：--ml-caption-top 按元素本地像素归一化，不写视觉坐标", async () => {
  const { w } = createEnv();
  await tick(w);
  const body = w.document.body;
  const bar = w.document.getElementById("ui-bar");
  const img = w.document.createElement("div");
  img.id = "img";
  const caption = w.document.createElement("div");
  caption.id = "storyCaptionDiv";
  body.appendChild(img);
  bar.appendChild(caption);
  body.classList.add("has-images");

  Object.defineProperty(img, "offsetHeight", { configurable: true, value: 192 });
  img.getBoundingClientRect = () => ({ top: 0, bottom: 163.2, height: 163.2, width: 183.6 });
  bar.getBoundingClientRect = () => ({ top: 0, bottom: 2354, height: 2354, width: 238 });
  body.style.zoom = "0.85";
  w.dispatchEvent(new w.Event("resize"));

  w.MapleLanternNative.refresh();
  await tick(w, 60);
  assert.equal(
    w.document.documentElement.style.getPropertyValue("--ml-caption-top"),
    "192px",
    "163.2 是 body zoom 后的视觉高度，本地 top 必须还原成 192，否则会被再缩一次"
  );
});

test("game zoom 发布本地视口变量，供 120% 以上收住弹层宽高", async () => {
  const { w } = createEnv({ width: 390, height: 844 });
  await tick(w);
  const img = w.document.createElement("div");
  img.id = "img";
  Object.defineProperty(img, "offsetHeight", { configurable: true, value: 844 });
  img.getBoundingClientRect = () => ({ top: 0, bottom: 1012.8, height: 1012.8, width: 468 });
  w.document.body.appendChild(img);
  w.document.body.style.zoom = "1.2";
  w.MapleLanternNative.refresh();
  await tick(w, 50);
  assert.equal(w.document.documentElement.style.getPropertyValue("--ml-vw"), "325px");
  assert.equal(w.document.documentElement.style.getPropertyValue("--ml-vh"), "703px");
  assert.equal(w.document.documentElement.style.getPropertyValue("--ml-zoom"), "1.2");
});

test("body zoom 变化会触发一次重算，不必等下一次 passage", async () => {
  const { w } = createEnv();
  await tick(w);
  const body = w.document.body;
  const bar = w.document.getElementById("ui-bar");
  const img = w.document.createElement("div");
  img.id = "img";
  const caption = w.document.createElement("div");
  caption.id = "storyCaptionDiv";
  body.appendChild(img);
  bar.appendChild(caption);
  body.classList.add("has-images");

  Object.defineProperty(img, "offsetHeight", { configurable: true, value: 192 });
  img.getBoundingClientRect = () => ({ top: 0, bottom: 192, height: 192, width: 216 });
  bar.getBoundingClientRect = () => ({ top: 0, bottom: 2354, height: 2354, width: 280 });
  w.MapleLanternNative.refresh();
  await tick(w, 60);
  const before = w.MapleLanternNative.stats().applies;

  img.getBoundingClientRect = () => ({ top: 0, bottom: 163.2, height: 163.2, width: 183.6 });
  body.setAttribute("style", "zoom: 0.85");
  await tick(w, 90);

  assert.ok(w.MapleLanternNative.stats().applies > before, "body[style] 的 zoom 变化没有触发 apply");
  assert.equal(w.document.documentElement.style.getPropertyValue("--ml-caption-top"), "192px");
});

test("正文空行：起始空行移除，连续 <br> 折叠为一行", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.insertAdjacentHTML("afterbegin", "<br><br>");
  p.insertAdjacentHTML("beforeend", "<br><br><span>after</span>");
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(p.querySelectorAll("br").length, 1, "连续空行没有折叠");
  const first = Array.from(p.childNodes).find((n) => n.nodeType === 3 ? n.nodeValue.trim() : true);
  assert.notEqual(first.nodeName, "BR", "正文起始仍留有空白行");
});

test("状态值：中文全角冒号 title 也能读出当前值/上限", async () => {
  const { w } = createEnv();
  await tick(w);
  const pain = w.document.getElementById("paincaption");
  pain.setAttribute("title", "疼痛：24.5");
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(pain.getAttribute("data-ml-current"), "24.5");
  assert.equal(pain.getAttribute("data-ml-readout"), "24.5/100");
});

test("左轨：7 项按固定顺序挂只读百分比，时间块不挂", async () => {
  const { w } = createEnv({ vars: { pain: 25, money: 1234 } });
  await tick(w);
  const rail = w.document.getElementById("mobileStats");
  const stat = rail.querySelector(".stat:not(.time)");
  assert.equal(stat.getAttribute("data-ml-rail-key"), "pain");
  assert.equal(stat.getAttribute("data-ml-rail-pct"), "25");
  assert.equal(stat.style.getPropertyValue("--ml-rail-pct"), "25%");
  assert.equal(rail.querySelector(".stat.time").getAttribute("data-ml-rail-key"), null);
});

test("幂等：重复 refresh 不会重复卡片、入口或徽标", async () => {
  const { w } = createEnv();
  await tick(w);
  w.MapleLanternNative.refresh();
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(w.document.querySelectorAll("#statmeters > div[data-ml-stat-card]").length, 7);
  assert.equal(w.document.querySelectorAll("#stats .centered-elements > div[data-ml-chip]").length, 4);
});

test("正文选项：只标记 macro-link，行内链接与 data-passage 原样保留", async () => {
  const { w } = createEnv();
  await tick(w);
  const options = w.document.querySelectorAll("#passages a.link-internal.macro-link");
  assert.equal(options.length, 1);
  assert.equal(options[0].getAttribute("data-ml-option"), "1");
  assert.equal(options[0].getAttribute("data-passage"), "Garden");
  const inline = w.document.querySelector("#passages a.link-internal:not(.macro-link)");
  assert.equal(inline.getAttribute("data-ml-option"), null);
  assert.equal(inline.getAttribute("data-passage"), "Inline");
});

test("图标 + 选项：同一张卡内图标在左、文字在右，并去掉组前空行", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<br><img class="icon" src="wardrobe.png"><br><a class="link-internal macro-link" data-passage="A">(3) Wardrobe</a>' +
    '<br><img class="icon" src="mirror.png"><br><a class="link-internal macro-link" data-passage="B">(4) Mirror</a>';
  w.MapleLanternNative.refresh();
  await tick(w);
  const groups = p.querySelectorAll(".ml-option-group");
  assert.equal(groups.length, 2, "两组图标选项都应打包");
  assert.equal(groups[0].querySelector("img.icon") !== null, true);
  assert.equal(groups[0].querySelector("a.macro-link") !== null, true);
  assert.equal(groups[0].querySelectorAll("img").length + groups[0].querySelectorAll("a").length, 2);
  assert.equal(p.querySelectorAll("br").length, 0, "组前空行应被清掉");
  assert.equal(p.querySelector('.ml-option-group a[data-passage="A"]') !== null, true);
  assert.equal(p.querySelector('.ml-option-group a[data-passage="B"]') !== null, true);
});

test("图标 + 选项：选项被本地化包裹时也能并入同一张卡", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<img class="icon" src="bath.png"><br><span class="option-wrap"><a class="link-internal macro-link" data-passage="B">(4) Bathroom</a></span>';
  w.MapleLanternNative.refresh();
  await tick(w);
  const groups = p.querySelectorAll(".ml-option-group");
  assert.equal(groups.length, 1, "包裹层里的选项也应打包");
  assert.equal(groups[0].querySelector("a.macro-link") !== null, true);
  /* 1.4.6：宿主包裹层不再删除，改为隐藏锚点，关闭原生卡片时可原样还原。 */
  const shell = p.querySelector(".option-wrap");
  assert.ok(shell, "包裹层应保留");
  assert.equal(shell.getAttribute("data-ml-empty-holder"), "1", "包裹层应打隐藏标记");
  assert.equal(shell.children.length, 0, "包裹层内不应残留内容");
  assert.equal(p.querySelectorAll("br").length, 0, "组前空行应被清掉");
});

test("图标 + 选项：图标与链接同在一个容器内时也能进同一张卡", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<div class="option-line"><img class="icon" src="popcorn.png"><br><a class="link-internal macro-link" data-passage="Cinema">(2) Cinema</a></div>' +
    '<div class="option-line"><img class="icon" src="gamepad.png"><br><a class="link-internal macro-link" data-passage="Arcade">(3) Arcade</a></div>';
  w.MapleLanternNative.refresh();
  await tick(w);
  const groups = p.querySelectorAll(".ml-option-group");
  assert.equal(groups.length, 2, "同容器内的图标与链接都应打包");
  for (const group of groups) {
    assert.equal(group.querySelector("img.icon") !== null, true);
    assert.equal(group.querySelector("a.macro-link") !== null, true);
    assert.equal(group.children.length, 2, "卡片内只应保留图标与链接");
  }
  /* 1.4.6：容器不删除，改为隐藏锚点，保证关闭原生卡片后可还原。 */
  const shells = p.querySelectorAll(".option-line");
  assert.equal(shells.length, 2, "空容器应保留为还原锚点");
  for (const s of shells) {
    assert.equal(s.getAttribute("data-ml-empty-holder"), "1", "容器应打隐藏标记");
    assert.equal(s.children.length, 0, "容器内不应残留内容");
  }
  assert.equal(p.querySelectorAll("br").length, 0, "容器内的换行不应留下空行");});

test("正文选项：场景图标包在装饰层里时也能进同一张卡", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<span class="icon-container icon infront"><span><img class="icon" src="pond-grass.png"></span></span>' +
    '<span class="water-outdoor-night"><img class="icon" src="pond-base.gif"></span>' +
    '<a class="link-internal macro-link" data-passage="A">(1) Check your reflection</a>' +
    '<div class="ml-option-group" data-ml-option-group="1"><img class="icon" src="swim.png"><a class="link-internal macro-link" data-passage="B">(2) Swim</a></div>' +
    '<span class="icon-container icon infront"><span><img class="icon" src="waterfall-rock.png"></span></span>' +
    '<span class="water-outdoor-night"><img class="icon" src="waterfall-base.gif"></span>' +
    '<a class="link-internal macro-link" data-passage="C">(3) South to waterfall</a>';
  w.MapleLanternNative.refresh();
  await tick(w);
  const groups = p.querySelectorAll(".ml-option-group");
  assert.equal(groups.length, 3, "场景装饰层里的图标也应打包");
  for (const group of groups) {
    assert.equal(group.querySelector("img.icon") !== null, true);
    assert.equal(group.querySelector("a.macro-link") !== null, true);
    assert.equal(group.children.length, 2, "卡片内只应保留一个图标与一个链接");
  }
  assert.equal(p.querySelectorAll("span.water-outdoor-night").length, 2, "两个场景选项的叠层都应保留在卡内");
  assert.equal(p.querySelectorAll(".icon-container").length, 2, "两个纹样容器都应保留在卡内");
  assert.ok(p.querySelector(".ml-option-group span.water-outdoor-night"), "场景叠层必须在卡内");
  assert.ok(p.querySelector(".ml-option-group .icon-container"), "纹样容器必须在卡内");
  const outside = [...p.querySelectorAll(".icon-container")].filter((el) => !el.closest(".ml-option-group"));
  assert.equal(outside.length, 0, "卡外不能留下图标容器");
  assert.equal(p.querySelector('.ml-option-group a[data-passage="A"]') !== null, true);
  assert.equal(p.querySelector('.ml-option-group a[data-passage="C"]') !== null, true);
});

test("正文选项：同一装饰层里叠两个图标时，优先把可见场景图搬进卡", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<span class="scene">' +
    '<span class="icon-container icon infront"><img class="icon" src="hidden.png"></span>' +
    '<img class="icon" src="scene.png">' +
    '</span>' +
    '<a class="link-internal macro-link" data-passage="A">(1) Check your reflection</a>';
  w.MapleLanternNative.refresh();
  await tick(w);
  const group = p.querySelector(".ml-option-group");
  assert.equal(group !== null, true);
  const srcs = [...group.querySelectorAll("img.icon")].map((img) => img.getAttribute("src"));
  assert.ok(srcs.includes("scene.png"), "可见场景图必须在卡内");
  assert.ok(srcs.includes("hidden.png"), "叠在场景图前的纹样层也要一起进卡，不能丢");
  assert.equal(group.querySelector('a[data-passage="A"]') !== null, true);
});

test("正文选项：span.icon-container 图标也能整组搬进卡", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<span class="icon-container"><span class="icon swim"></span></span>' +
    '<a class="link-internal macro-link" data-passage="A">(3) 游泳</a>';
  w.MapleLanternNative.refresh();
  await tick(w);
  const group = p.querySelector(".ml-option-group");
  assert.equal(group !== null, true);
  assert.equal(group.querySelector(".icon-container") !== null, true, "图标容器应搬进卡内");
  assert.equal(group.querySelector(".icon") !== null, true);
  assert.equal(p.querySelectorAll(".icon-container").length, 1, "卡外不应再留图标容器");
  assert.equal(group.querySelector('a[data-passage="A"]') !== null, true);
});

test("正文选项：pointerdown 生成原生主题环并进入按压态", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: true } });
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<div class="option-line"><img class="icon" src="forest.png"><br><a class="link-internal macro-link" data-passage="Forest">(1) Forest</a></div>';
  w.MapleLanternNative.refresh();
  await tick(w);
  const group = p.querySelector(".ml-option-group");
  assert.ok(group, "选项卡片应已生成");
  group.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 44, right: 300, bottom: 44 });
  group.querySelector("a.macro-link").dispatchEvent(
    new w.MouseEvent("pointerdown", { bubbles: true, clientX: 40, clientY: 22, button: 0 })
  );
  assert.equal(group.classList.contains("mln-is-pressed"), true);
  const layer = w.document.querySelector("#ml-root .ml-fx-layer");
  assert.ok(layer, "原生按压涟漪也必须走独立视口层");
  assert.equal(layer.querySelectorAll(".mln-press-ring").length, 1);
  assert.equal(layer.querySelector(".mln-press-ring").getAttribute("style").includes("left: 40px"), true);
});

test("内层页：裸竖线清理，商店分类图标归入同一张卡", async () => {
  const { w } = createEnv();
  await tick(w);
  const passages = w.document.getElementById("passages");
  passages.innerHTML =
    '<div class="wardrobe-action"><a class="link-internal macro-link">(2) Strip all</a></div>|' +
    '<div class="wardrobe-action"><a class="link-internal macro-link">(3) Wear random</a></div>' +
    '<div id="listoutfits"><label class="no-numberify"><a class="link-internal macro-link">Create new set</a></label>|' +
    '<label>Wear</label>|<label>Delete</label></div>' +
    '<div id="clothingShop-div"><img class="icon" src="x.png"><a class="link-internal macro-link">(4) View Tops</a></div>';
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(passages.textContent.indexOf("|"), -1, "裸竖线应被清掉");
  const cat = passages.querySelector("#clothingShop-div .ml-shop-cat");
  assert.ok(cat, "图标与链接应包进分类卡");
  assert.equal(cat.querySelector("img.icon") !== null, true);
  assert.equal(cat.querySelector("a.macro-link") !== null, true);
});

test("OPTIONS 弹层：入口幂等注入，点击打开灯台面板", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  await tick(w);
  const entries = w.document.querySelectorAll('#customOverlay [data-ml-entry="panel"]');
  assert.equal(entries.length, 1, "入口只能有一个");
  assert.match(entries[0].textContent, /灯台|Lantern/);

  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(w.document.querySelectorAll('#customOverlay [data-ml-entry="panel"]').length, 1);

  entries[0].click();
  assert.equal(w.document.getElementById("ml-panel").hidden, false);
});

test("宿主启用：独立外观层仍按玩家开关挂载，不因宿主存在而整层让位", async () => {
  const { w } = createEnv({ host: true });
  await tick(w);
  assert.equal(w.document.documentElement.getAttribute("data-ml-native"), "on");
  assert.equal(w.document.querySelectorAll("#statmeters > div[data-ml-stat-card]").length > 0, true);
  openOptions(w);
  await tick(w);
  assert.equal(w.document.querySelectorAll('#customOverlay [data-ml-entry="panel"]').length, 1);
});

test("原生开关关闭：不加原生标记，但选项里的灯台入口仍保留", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false, native: false } });
  await tick(w);
  assert.equal(w.document.documentElement.getAttribute("data-ml-native"), "off");
  assert.equal(w.document.querySelectorAll("#statmeters > div[data-ml-stat-card]").length, 0);
  openOptions(w);
  await tick(w);
  assert.equal(w.document.querySelectorAll('#customOverlay [data-ml-entry="panel"]').length, 1,
    "关闭原生卡片后，玩家仍需要从选项进入灯台面板");
});

test("原生卡片关→开：选项弹层不关闭，入口不丢，页签容器不被重排", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  await tick(w);
  const overlay = w.document.getElementById("customOverlay");
  const container = w.document.getElementById("customOverlayContainer");
  const content = w.document.getElementById("customOverlayContent");
  const tabs = w.document.createElement("div");
  tabs.id = "overlayTabs";
  tabs.innerHTML = '<button type="button">General</button><button type="button">Theme</button>';
  w.document.getElementById("customOverlayTitle").appendChild(tabs);
  const tabToggle = { on: false, toggle() { this.on = !this.on; } };
  w.T = { tab: tabToggle };
  assert.equal(overlay.classList.contains("hidden"), false);

  w.localStorage.setItem("MapleLantern.settings.v1", JSON.stringify({ v: 1, lang: "zh", motion: false, native: false }));
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(w.document.documentElement.getAttribute("data-ml-native"), "off");
  assert.equal(overlay.classList.contains("hidden"), false, "关原生卡片不应把选项弹层关掉");
  assert.equal(container.parentNode, w.document.body, "弹层容器不应被搬回正文层");
  assert.equal(overlay.querySelectorAll('[data-ml-entry="panel"]').length, 1, "入口不应随原生卡片关闭被删");
  assert.equal(content.firstElementChild && content.firstElementChild.className, "ml-native-entry-wrap");
  const offEntry = overlay.querySelector('[data-ml-entry="panel"]');
  offEntry.click();
  assert.equal(w.document.getElementById("ml-panel").hidden, false, "关闭原生卡片后入口仍能打开面板");
  w.MapleLantern.close();

  w.localStorage.setItem("MapleLantern.settings.v1", JSON.stringify({ v: 1, lang: "zh", motion: false, native: true }));
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(w.document.documentElement.getAttribute("data-ml-native"), "on");
  assert.equal(overlay.classList.contains("hidden"), false, "重新开启原生卡片不应关掉选项弹层");
  assert.equal(overlay.querySelectorAll('[data-ml-entry="panel"]').length, 1, "重新开启后入口仍在");
  assert.equal(w.document.getElementById("overlayTabs"), tabs, "页签容器不应被重建");
  assert.equal(w.T.tab, tabToggle, "T.tab 不应被本模组清掉");

  tabs.querySelector("button").addEventListener("click", () => tabToggle.toggle());
  tabs.querySelector("button").click();
  assert.equal(tabToggle.on, true, "页签按钮仍能调用原版 T.tab.toggle()");
});

test("原生模块开关：关闭单项只撤该模块，其他模块保持", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false, native: true } });
  await tick(w);
  const doc = w.document;
  const root = doc.documentElement;
  const allOn = ["stats", "money", "rail-skin", "rail-pct", "meter-skin",
    "meter-value", "options", "sidebar", "overlay"];
  for (const key of allOn) {
    assert.equal(root.getAttribute("data-ml-opt-" + key), "1", key + " 默认必须开启");
  }

  const money = doc.querySelector("#stats .true");
  money.textContent = "£1,234";
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(money.textContent, "£1,234.00", "金额两位小数默认生效");
  assert.ok(doc.querySelector("#statmeters #paincaption").getAttribute("data-ml-readout"), "状态数值默认可读");
  assert.ok(doc.querySelector("#mobileStats .stat.green").getAttribute("data-ml-rail-pct"), "左轨百分比默认可读");
  assert.equal(doc.querySelector("#passages a.link-internal.macro-link").getAttribute("data-ml-option"), "1");

  w.localStorage.setItem("MapleLantern.settings.v1", JSON.stringify({
    v: 1, lang: "zh", motion: false, native: true,
    optMoney: false, optRailPct: false, optMeterValue: false,
    optOptions: false, optSidebar: false, optOverlay: false
  }));
  w.MapleLanternNative.refresh();
  await tick(w);

  for (const key of ["money", "rail-pct", "meter-value", "options", "sidebar", "overlay"]) {
    assert.equal(root.getAttribute("data-ml-opt-" + key), null, key + " 必须撤掉根属性");
  }
  for (const key of ["stats", "rail-skin", "meter-skin"]) {
    assert.equal(root.getAttribute("data-ml-opt-" + key), "1", key + " 不能被别的开关误关");
  }
  assert.equal(money.textContent, "£1,234", "关闭金额开关只还原金额文本");
  assert.equal(doc.querySelector("#statmeters #paincaption").getAttribute("data-ml-readout"), null);
  assert.equal(doc.querySelector("#mobileStats .stat.green").getAttribute("data-ml-rail-pct"), null);
  assert.equal(doc.querySelector("#mobileStats .stat.green").style.getPropertyValue("--ml-rail-pct"), "");
  assert.equal(doc.querySelector("#passages a.link-internal.macro-link").getAttribute("data-ml-option"), null);
  assert.equal(doc.querySelectorAll("#passages .ml-option-group").length, 0, "关闭选项卡片必须把分组拆回正文");

  w.localStorage.setItem("MapleLantern.settings.v1", JSON.stringify({ v: 1, lang: "zh", motion: false, native: true }));
  w.MapleLanternNative.refresh();
  await tick(w);
  for (const key of allOn) {
    assert.equal(root.getAttribute("data-ml-opt-" + key), "1", key + " 重新开启必须恢复");
  }
  assert.equal(money.textContent, "£1,234.00", "重新开启金额开关恢复两位小数");
  assert.equal(doc.querySelector("#passages a.link-internal.macro-link").getAttribute("data-ml-option"), "1");
});

test("解析失败：条目保留、卡片标记仍在、不写假数值", async () => {
  const { w } = createEnv();
  await tick(w);
  const card = w.document.getElementById("allurecaption");
  card.setAttribute("title", "Allure: 读不到");
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(card.getAttribute("data-ml-stat-card"), "1");
  assert.equal(card.getAttribute("data-ml-value"), null);
});

test("FEATS 弹层：顶部说明包成说明卡，筛选控件留在卡外", async () => {
  const { w } = createEnv();
  await tick(w);
  const body = w.document.getElementById("customOverlayContent");
  const overlay = w.document.getElementById("customOverlay");
  body.innerHTML = '<br> As you play, obtain <span class="gold">feats</span>.<br><br>Filter by: <select id="featTypes"></select><div id="featsList"></div>';
  overlay.setAttribute("data-overlay", "gameFeats");
  w.MapleLanternNative.refresh();
  await tick(w);
  const intro = body.querySelector("[data-ml-feats-intro]");
  assert.ok(intro, "说明卡未生成");
  assert.match(intro.textContent, /As you play/);
  assert.equal(body.querySelector("#featTypes").closest("[data-ml-feats-intro]"), null, "筛选控件被误包进说明卡");
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(body.querySelectorAll("[data-ml-feats-intro]").length, 1, "说明卡重复生成");
});

test("Statistics 折叠体：标签与值拆成两栏行，重复刷新不重复拆", async () => {
  const { w } = createEnv();
  await tick(w);
  const body = w.document.getElementById("customOverlayContent");
  const overlay = w.document.getElementById("customOverlay");
  body.innerHTML = '<div class="foldout"><div class="foldoutBody">Vaginal virginity: <span class="gold">Present</span><br>Total: 0<br><br>You haven\'t gone on any dates!</div></div>';
  overlay.setAttribute("data-overlay", "statistics");
  w.MapleLanternNative.refresh();
  await tick(w);
  const fold = body.querySelector(".foldoutBody");
  assert.equal(fold.getAttribute("data-ml-stat-rows"), "1");
  const rows = fold.querySelectorAll(".ml-stat-row");
  assert.equal(rows.length, 2);
  assert.equal(rows[0].querySelector(".ml-stat-label").textContent.trim(), "Vaginal virginity");
  assert.equal(rows[0].querySelector(".ml-stat-value").textContent.trim(), "Present");
  assert.equal(rows[1].querySelector(".ml-stat-label").textContent.trim(), "Total");
  assert.equal(rows[1].querySelector(".ml-stat-value").textContent.trim(), "0");
  assert.match(fold.querySelector(".ml-stat-note").textContent, /haven't gone/);
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(fold.querySelectorAll(".ml-stat-row").length, 2);
});

test("商店工具栏：中文环境下把原版硬编码英文换成中文，已本地化原文保留", async () => {
  const { w } = createEnv();
  await tick(w);
  const passages = w.document.getElementById("passages");
  passages.innerHTML =
    '<div id="clothes-list">' +
    '<button class="filters-button">Filters</button>' +
    '<button class="clothingshop-options-button"></button>' +
    '<button class="shop-legend-button">Legend</button>' +
    '</div>';
  w.MapleLanternNative.refresh();
  await tick(w);
  const labels = Array.from(passages.querySelectorAll(".ml-shop-tool-label")).map((n) => n.textContent);
  assert.deepEqual(labels, ["筛选", "选项", "图例"], "英文硬编码应在中文环境汉化，空按钮回退中文");
});

test("商店工具栏：已经是中文的原文保持不动，不覆盖游戏本地化", async () => {
  const { w } = createEnv();
  await tick(w);
  const passages = w.document.getElementById("passages");
  passages.innerHTML =
    '<div id="clothes-list">' +
    '<button class="filters-button">筛选</button>' +
    '<button class="clothingshop-options-button">选项</button>' +
    '<button class="shop-legend-button">图例</button>' +
    '</div>';
  w.MapleLanternNative.refresh();
  await tick(w);
  const labels = Array.from(passages.querySelectorAll(".ml-shop-tool-label")).map((n) => n.textContent);
  assert.deepEqual(labels, ["筛选", "选项", "图例"], "已本地化原文不应被改写");
});

test("存档空槽：只读标记空槽，保留保存/读取/删除按钮", async () => {
  const { w } = createEnv();
  await tick(w);
  const body = w.document.getElementById("customOverlayContent");
  const overlay = w.document.getElementById("customOverlay");
  body.innerHTML =
    '<div id="saves-list-container">' +
    '<div class="savesListRow"><div class="saveGroup"><div class="saveId">#</div><div class="saveName">ID/名称</div><div class="saveDetails">描述</div></div></div>' +
    '<div class="savesListRow" id="empty-row"><div class="saveGroup"><div class="saveId">1</div><div class="saveName"></div>' +
    '<div class="saveDetails"><span>&nbsp;</span><span class="datestamp">&nbsp;</span></div>' +
    '<div class="saveButton"><button disabled>保存</button><button disabled>读取</button></div></div>' +
    '<button class="deleteButton right" disabled>删除</button></div>' +
    '<div class="savesListRow" id="filled-row"><div class="saveGroup"><div class="saveId">2</div><div class="saveName"></div>' +
    '<div class="saveDetails"><span>学校门口</span><span class="datestamp">2026-11-11</span></div>' +
    '<div class="saveButton"><input type="button" value="保存"><input type="button" value="读取"></div></div>' +
    '<button class="deleteButton right">删除</button></div>' +
    '</div>';
  overlay.setAttribute("data-overlay", "saves");
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(w.document.getElementById("empty-row").getAttribute("data-ml-save-empty"), "1");
  assert.equal(w.document.getElementById("filled-row").getAttribute("data-ml-save-empty"), null);
  assert.equal(w.document.querySelectorAll("#empty-row .saveButton button").length, 2, "空槽按钮不能少");
  assert.equal(w.document.querySelectorAll("#filled-row .saveButton input").length, 2, "存档 input 按钮不能少");
});

test("只读：原生层全程不写 State.variables", async () => {
  const { w, getWrites } = createEnv();
  await tick(w);
  openOptions(w);
  await tick(w);
  w.document.querySelector('#customOverlay [data-ml-entry="panel"]').click();
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(getWrites(), 0, "出现了 State.variables 写入");
});

test("CE 平铺页签：灯台不写 inline，排布交还原版", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  const content = w.document.getElementById("customOverlayContent");
  content.innerHTML =
    '<div id="cheat_extended_options">' +
    ['状态', '外观', 'NPC', '传送', '其它', '模组作弊', '生育扩展作弊'].map((t) => '<button>' + t + '</button>').join('') +
    '</div>';
  await tick(w, 320);
  const tabs = content.querySelector("#cheat_extended_options");
  assert.ok(tabs, "CE 面板应存在");
  assert.equal(tabs.getAttribute("style") || "", "", "页签容器不得被灯台写 inline 布局");
  const buttons = tabs.querySelectorAll("button");
  assert.equal(buttons.length, 7);
  for (const b of buttons) {
    assert.ok(!/width|font-size|border-radius|flex/.test(b.getAttribute("style") || ""),
      "页签按钮外观与排布交还原版，不得写 inline，实际: " + (b.getAttribute("style") || ""));
  }
});

test("CE numberStepper：非按钮循环整树跳过，不写 inline 破坏叠合/居中", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  const content = w.document.getElementById("customOverlayContent");
  content.innerHTML =
    '<div id="cheat_extended_options">' +
    ['状态', '外观', 'NPC', '传送', '其它', '模组作弊', '生育扩展作弊'].map((t) => '<button>' + t + '</button>').join('') +
    '</div>' +
    '<div class="numberStepperContainer">' +
    '<div class="titleRow">马</div>' +
    '<div class="numberStepperGroup">' +
    '<button class="numberStepper doubleIcon"><span class="fa-icon fa-bar"></span><span class="fa-icon fa-left"></span></button>' +
    '<button class="numberStepper doubleIcon hideable"><span class="fa-icon fa-left"></span><span class="fa-icon fa-left"></span></button>' +
    '<button class="numberStepper"><span class="fa-icon fa-left"></span></button>' +
    '<div class="titlePercentage"><span class="numberStepperDivider">title: </span><span class="red percentage">0</span></div>' +
    '<button class="numberStepper"><span class="fa-icon fa-right"></span></button>' +
    '<button class="numberStepper doubleIcon hideable"><span class="fa-icon fa-right"></span><span class="fa-icon fa-right"></span></button>' +
    '<button class="numberStepper doubleIcon"><span class="fa-icon fa-right"></span><span class="fa-icon fa-bar"></span></button>' +
    '</div></div>';
  await tick(w, 320);
  const container = content.querySelector(".numberStepperContainer");
  assert.ok(container, "numberStepper 容器应存在");
  const selects = [".numberStepperContainer", ".titleRow", ".numberStepperGroup",
    ".titlePercentage", ".percentage", ".numberStepperDivider", ".fa-icon"];
  for (const sel of selects) {
    const el = container.matches(sel) ? container : container.querySelector(sel);
    assert.ok(el, "应能找到 " + sel);
    const st = el.getAttribute("style") || "";
    assert.ok(!/overflow-wrap|min-width|box-sizing|max-width/.test(st),
      sel + " 不得被写 inline 布局样式（会打乱 |< 叠合与数值居中），实际: " + st);
  }
});

test("CE 传送页：只打页面标记，列表布局交还原版", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  const content = w.document.getElementById("customOverlayContent");
  content.innerHTML =
    '<div id="cheat_extended_options">' +
    ['状态', '外观', 'NPC', '传送', '其它', '模组作弊', '生育扩展作弊']
      .map((t) => '<button class="' + (t === "传送" ? "CEtabSelected" : "") + '">' + t + '</button>').join('') +
    '</div>' +
    '<div id="loc-list">' +
    ['城镇地点', '孤儿院', '出租屋', '购物中心', '舞蹈室', '康努达塔斯街'].map((t) => '<a href="#">' + t + '</a>').join('') +
    '</div>';
  await tick(w, 320);
  const overlay = w.document.getElementById("customOverlay");
  const list = content.querySelector("#loc-list");
  assert.equal(overlay.getAttribute("data-mln-ce-page"), "teleport", "传送页应打上页面标记");
  assert.equal(list.getAttribute("style") || "", "", "地点列表不得被灯台改成纵向 flex");
});

test("CE 传送页：图标与链接交还原版平铺，不插入包装行", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  const content = w.document.getElementById("customOverlayContent");
  content.innerHTML =
    '<div id="cheat_extended_options">' +
    '<button>状态</button><button class="CEtabSelected">传送</button>' +
    '</div>' +
    '<div id="loc-list">' +
    '<b>城镇地点</b>' +
    '<span class="icon-container"><img class="icon" src="orphan.png"></span><a href="#">孤儿院</a>' +
    '<span class="icon-container"><img class="icon" src="rent.png"></span><a href="#">出租屋</a>' +
    '<span class="icon-container"><img class="icon" src="mall.png"></span><a href="#">购物中心</a>' +
    '</div>';
  await tick(w, 320);
  const list = content.querySelector("#loc-list");
  const rows = list.querySelectorAll('[data-mln-ce-loc-row="1"]');
  assert.equal(rows.length, 0, "灯台不得再插入地点包装行");
  assert.ok(list.querySelector("b"), "分组标题必须保持原样");
  assert.equal(list.getAttribute("style") || "", "", "列表容器不得被写 inline 布局");
});

test("纯原版作弊页（无 CE 节点）仍按原版结构，不被标成 CE 面板", async () => {
  const { w } = createEnv();
  await tick(w);
  const container = w.document.getElementById("customOverlayContainer");
  const overlay = w.document.getElementById("customOverlay");
  const title = w.document.getElementById("customOverlayTitle");
  const content = w.document.getElementById("customOverlayContent");
  container.classList.remove("hidden");
  overlay.classList.remove("hidden");
  overlay.setAttribute("data-overlay", "cheats");
  title.innerHTML =
    '<div id="overlayTabs"><button>状态</button><button>外观</button><button>NPC</button></div>';
  content.innerHTML = '<div id="cheatsShown"><p>原版作弊项</p></div>';
  w.MapleLanternNative.refresh();
  await tick(w, 400);

  assert.equal(overlay.getAttribute("data-mln-ce"), null,
    "纯原版 titleCheats 结构不得被标成 CE 面板");
  assert.equal(content.getAttribute("data-mln-ce-content"), null,
    "纯原版内容区不得套 CE 让位属性");
  assert.equal(container.getAttribute("data-mln-ce-host"), null,
    "纯原版容器不得被 CE 全视口规则接管");
  assert.equal(w.document.getElementById("story").hasAttribute("data-mln-ce-open"), false,
    "纯原版作弊页不得抬 CE 图层");
});

test("原版五页签 + 移动端 Close 按钮不被当成第三方扩展", async () => {
  const { w } = createEnv();
  await tick(w);
  const container = w.document.getElementById("customOverlayContainer");
  const overlay = w.document.getElementById("customOverlay");
  const title = w.document.getElementById("customOverlayTitle");
  const content = w.document.getElementById("customOverlayContent");
  container.classList.remove("hidden");
  overlay.classList.remove("hidden");
  overlay.setAttribute("data-overlay", "cheats");
  title.innerHTML =
    '<div id="overlayTabs"><button>状态</button><button>外观</button><button>NPC</button>' +
    '<button>传送</button><button>其它</button><button>Close</button></div>';
  content.innerHTML = '<div id="cheatsShown"><p>原版作弊项</p></div>';
  w.MapleLanternNative.refresh();
  await tick(w, 400);

  assert.equal(overlay.getAttribute("data-mln-ce"), null,
    "closeButtonMobile 的 Close 按钮不是第六个页签，不能把原版页判成 CE");
  assert.equal(content.getAttribute("data-mln-ce-content"), null);
});

test("原版作弊页追加第六个第三方页签后，即使 CE 节点暂时消失也保持 CE 面板", async () => {
  const { w } = createEnv();
  await tick(w);
  const container = w.document.getElementById("customOverlayContainer");
  const overlay = w.document.getElementById("customOverlay");
  const title = w.document.getElementById("customOverlayTitle");
  const content = w.document.getElementById("customOverlayContent");
  container.classList.remove("hidden");
  overlay.classList.remove("hidden");
  overlay.setAttribute("data-overlay", "cheats");
  title.innerHTML =
    '<div id="overlayTabs"><button>状态</button><button>外观</button><button>NPC</button>' +
    '<button>传送</button><button>其它</button><button>模组作弊</button></div>';
  content.innerHTML =
    '<div id="cheatsShown"><div id="CE_settingsDiv"><p>CE 内容</p></div></div>';
  w.MapleLanternNative.refresh();
  await tick(w, 400);

  assert.equal(overlay.getAttribute("data-mln-ce"), "1",
    "第六个「模组作弊」页签本身就是第三方扩展，不能判回纯原版页");
  assert.equal(content.getAttribute("data-mln-ce-content"), "1");
  assert.equal(container.getAttribute("data-mln-ce-host"), "1");
  assert.equal(w.document.getElementById("story").getAttribute("data-mln-ce-open"), "1");

  /* 模拟点击第六页：MapleBirch 的 <<replace #cheatsShown>> 会把 CE 节点整块换掉。
     此时页签仍在，面板归属不能跟着内容翻回灯台。 */
  content.innerHTML = '<div id="cheatsShown"><p>模组作弊内容</p></div>';
  await tick(w, 400);

  assert.equal(overlay.getAttribute("data-mln-ce"), "1",
    "切到模组作弊页后 CE 节点消失，但第六页签仍在，必须继续按 CE 面板让位");
  assert.equal(content.getAttribute("data-mln-ce-content"), "1",
    "内容区不能因换页被灯台接管");
  assert.equal(container.getAttribute("data-mln-ce-host"), "1");
  assert.equal(w.document.getElementById("story").getAttribute("data-mln-ce-open"), "1");
});

test("原版作弊页嵌 CE 内容时仍按 CE 面板让位，外观保持 CE 原版", async () => {
  const { w } = createEnv();
  await tick(w);
  const container = w.document.getElementById("customOverlayContainer");
  const overlay = w.document.getElementById("customOverlay");
  const title = w.document.getElementById("customOverlayTitle");
  const content = w.document.getElementById("customOverlayContent");
  container.classList.remove("hidden");
  overlay.classList.remove("hidden");
  overlay.setAttribute("data-overlay", "cheats");
  title.innerHTML =
    '<div id="overlayTabs"><button>状态</button><button>外观</button><button>NPC</button></div>';
  content.innerHTML =
    '<div id="cheat_extended_options"><button>CE 页签</button></div>' +
    '<div id="CE_settingsDiv"><p>CE 内容</p></div>';
  w.MapleLanternNative.refresh();
  await tick(w, 400);

  assert.equal(overlay.getAttribute("data-mln-ce"), "1",
    "嵌 CE 内容的 titleCheats 仍须标成 CE 面板，不能套回灯台底色/纹理/边框");
  assert.equal(content.getAttribute("data-mln-ce-content"), "1",
    "CE 内容区必须保持 CE 原版");
  assert.equal(container.getAttribute("data-mln-ce-host"), "1",
    "CE 容器仍按 CE 全视口规则");
  assert.equal(w.document.getElementById("story").getAttribute("data-mln-ce-open"), "1",
    "CE 面板仍须抬到侧栏之上");
});

test("CE 关闭按钮：inline onclick 保留，原生先跑且只跑一次", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  const overlay = w.document.getElementById("customOverlay");
  const title = w.document.getElementById("customOverlayTitle");
  const content = w.document.getElementById("customOverlayContent");
  title.innerHTML =
    '<div id="cheat_extended_options"><button>状态</button><button class="CEtabSelected">传送</button></div>' +
    '<button class="CE-close-btn" onclick="ceCloseNative()">✖</button>';
  content.innerHTML = '<div id="CE_settingsDiv"><p>模组作弊</p></div>';

  let closed = 0;
  w.ceCloseNative = function () {
    closed++;
    overlay.classList.add("hidden");
    overlay.parentNode.classList.add("hidden");
  };
  await tick(w, 400);

  const btn = title.querySelector(".CE-close-btn");
  assert.ok(btn, "CE 关闭按钮必须在标题层");
  assert.equal(btn.hasAttribute("data-mln-close"), false, "灯台不得再标记/接管 CE 关闭键");
  assert.equal(btn.getAttribute("onclick"), "ceCloseNative()", "CE 自己的 onclick 必须原样保留");
  assert.equal(btn.style.getPropertyValue("width"), "", "不得改写 CE 按钮尺寸");
  assert.equal(btn.style.getPropertyValue("height"), "");

  btn.dispatchEvent(new w.Event("click", { bubbles: true, cancelable: true }));
  assert.equal(closed, 1, "原生 click 必须只调用一次");
  assert.ok(overlay.classList.contains("hidden"), "关闭后 overlay 必须隐藏");
  assert.ok(overlay.parentNode.classList.contains("hidden"), "关闭后容器必须隐藏");

  /* CE 重开面板会换一个新按钮；新节点同样不能被灯台接管。 */
  overlay.classList.remove("hidden");
  overlay.parentNode.classList.remove("hidden");
  title.innerHTML =
    '<div id="cheat_extended_options"><button>状态</button><button class="CEtabSelected">传送</button></div>' +
    '<button class="CE-close-btn" onclick="ceCloseNative()">✖</button>';
  await tick(w, 400);
  const btn2 = title.querySelector(".CE-close-btn");
  assert.equal(btn2.hasAttribute("data-mln-close"), false, "新按钮不得被标记");
  btn2.dispatchEvent(new w.Event("click", { bubbles: true, cancelable: true }));
  assert.equal(closed, 2, "新按钮的原生 click 必须能关闭");
});

test("CE 图层：面板打开时把 #story 抬到浮层与侧栏之上，关闭后还原", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  const overlay = w.document.getElementById("customOverlay");
  const title = w.document.getElementById("customOverlayTitle");
  const content = w.document.getElementById("customOverlayContent");
  const story = w.document.getElementById("story");
  title.innerHTML =
    '<div id="cheat_extended_options"><button class="CEtabSelected">状态</button></div>' +
    '<button class="CE-close-btn" onclick="ceCloseNative()">✖</button>';
  content.innerHTML = '<div id="CE_settingsDiv"><p>模组作弊</p></div>';
  w.ceCloseNative = function () {
    overlay.classList.add("hidden");
    overlay.parentNode.classList.add("hidden");
  };
  await tick(w, 400);
  assert.equal(story.getAttribute("data-mln-ce-open"), "1", "CE 打开时 #story 必须形成更高的层叠上下文");
  assert.equal(w.document.getElementById("customOverlayContainer").getAttribute("data-mln-ce-host"), "1");

  title.querySelector(".CE-close-btn").dispatchEvent(new w.Event("click", { bubbles: true, cancelable: true }));
  assert.equal(story.hasAttribute("data-mln-ce-open"), false, "CE 关闭后必须撤掉抬层标记");
  assert.equal(w.document.getElementById("customOverlayContainer").hasAttribute("data-mln-ce-host"), false);
});

test("CE 被系统返回键直接关掉后，下一次触摸也要撤掉抬层标记", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  const overlay = w.document.getElementById("customOverlay");
  const title = w.document.getElementById("customOverlayTitle");
  const content = w.document.getElementById("customOverlayContent");
  const story = w.document.getElementById("story");
  title.innerHTML =
    '<div id="cheat_extended_options"><button class="CEtabSelected">状态</button></div>' +
    '<button class="CE-close-btn">✖</button>';
  content.innerHTML = '<div id="CE_settingsDiv"><p>模组作弊</p></div>';
  await tick(w, 400);
  assert.equal(story.getAttribute("data-mln-ce-open"), "1");

  /* 模拟系统返回键/CE 自己的 close 路径：只把 overlay 隐藏，不走 X。 */
  overlay.classList.add("hidden");
  w.document.body.dispatchEvent(new w.Event("pointerdown", { bubbles: true, cancelable: true }));
  assert.equal(story.hasAttribute("data-mln-ce-open"), false, "残留的抬层标记必须在下一次触摸清掉");
  assert.equal(w.document.getElementById("customOverlayContainer").hasAttribute("data-mln-ce-host"), false);
});

test("CE 关闭：关闭键被遮挡层吞掉时按落点兜底收层，落点在外不误关", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  const overlay = w.document.getElementById("customOverlay");
  const title = w.document.getElementById("customOverlayTitle");
  const content = w.document.getElementById("customOverlayContent");
  title.innerHTML =
    '<div id="cheat_extended_options"><button class="CEtabSelected">状态</button></div>' +
    '<button class="CE-close-btn">✖</button>';
  content.innerHTML = '<div id="CE_settingsDiv"><p>模组作弊</p></div>';
  await tick(w, 400);

  const btn = title.querySelector(".CE-close-btn");
  btn.getBoundingClientRect = () => ({ left: 100, top: 100, right: 144, bottom: 144, width: 44, height: 44 });
  const blocker = w.document.createElement("div");
  blocker.id = "ce-blocker";
  overlay.parentNode.appendChild(blocker);

  /* 遮罩吞掉 pointerdown：落点仍压在可见 ✕ 上，必须按矩形兜底收层。 */
  blocker.dispatchEvent(new w.MouseEvent("pointerdown", {
    bubbles: true,
    cancelable: true,
    clientX: 122,
    clientY: 122
  }));
  blocker.dispatchEvent(new w.MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    clientX: 122,
    clientY: 122
  }));
  await tick(w, 260);
  assert.ok(overlay.classList.contains("hidden"), "落点在关闭键上时，事件被截走也要能关");

  /* 同一条遮罩，落点离开 ✕ 矩形就不得误关。 */
  overlay.classList.remove("hidden");
  overlay.parentNode.classList.remove("hidden");
  blocker.dispatchEvent(new w.MouseEvent("pointerdown", {
    bubbles: true,
    cancelable: true,
    clientX: 320,
    clientY: 600
  }));
  blocker.dispatchEvent(new w.MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    clientX: 320,
    clientY: 600
  }));
  await tick(w, 260);
  assert.ok(!overlay.classList.contains("hidden"), "落点不在关闭键上时不得被坐标兜底误关");
});

test("CE 关闭：✖ 类名不一致时不再按右上角坐标兜底", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  const overlay = w.document.getElementById("customOverlay");
  const title = w.document.getElementById("customOverlayTitle");
  const content = w.document.getElementById("customOverlayContent");
  title.innerHTML =
    '<div id="cheat_extended_options"><button class="CEtabSelected">状态</button></div>' +
    '<button class="x-close-custom">✖</button>';
  content.innerHTML = '<div id="CE_settingsDiv"><p>模组作弊</p></div>';
  let closed = 0;
  w.closeOverlay = function () {
    closed++;
    overlay.classList.add("hidden");
    overlay.parentNode.classList.add("hidden");
  };
  await tick(w, 400);

  overlay.getBoundingClientRect = () => ({ left: 0, top: 0, right: 600, bottom: 800, width: 600, height: 800 });
  overlay.dispatchEvent(new w.MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    clientX: 580,
    clientY: 20
  }));
  await tick(w, 20);
  assert.equal(closed, 0, "类名不匹配时必须交还原版，不得按右上角坐标猜测关闭");
  assert.ok(!overlay.classList.contains("hidden"));
});

test("CE 重开：新按钮没等到 normalize 时，原生 onclick 仍能关闭", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  const overlay = w.document.getElementById("customOverlay");
  const title = w.document.getElementById("customOverlayTitle");
  const content = w.document.getElementById("customOverlayContent");
  title.innerHTML =
    '<div id="cheat_extended_options"><button class="CEtabSelected">状态</button></div>' +
    '<button class="CE-close-btn" onclick="ceCloseNative()">✖</button>';
  content.innerHTML = '<div id="CE_settingsDiv"><p>模组作弊</p></div>';
  let closed = 0;
  w.ceCloseNative = function () {
    closed++;
    overlay.classList.add("hidden");
    overlay.parentNode.classList.add("hidden");
  };
  await tick(w, 400);

  title.innerHTML =
    '<div id="cheat_extended_options"><button class="CEtabSelected">状态</button></div>' +
    '<button class="CE-close-btn" onclick="ceCloseNative()">✖</button>';
  /* CE 重建 overlay 时可能把 data-mln-ce 一起丢掉，原生 handler 不能因此失效。 */
  overlay.removeAttribute("data-mln-ce");
  const fresh = title.querySelector(".CE-close-btn");
  assert.equal(fresh.hasAttribute("data-mln-close"), false, "新按钮在 normalize 前不能被灯台接管");
  fresh.dispatchEvent(new w.Event("click", { bubbles: true, cancelable: true }));
  assert.equal(closed, 1, "文档级兜底不能依赖按钮上是否已绑定");
});

test("CE 传送页标记：选中态不是 .CEtabSelected 时仍能识别", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  const content = w.document.getElementById("customOverlayContent");
  content.innerHTML =
    '<div id="cheat_extended_options">' +
    '<button>状态</button><button aria-selected="true">传送</button>' +
    '</div><div id="loc-list"><a>城镇地点</a><a>孤儿院</a><a>出租屋</a></div>';
  await tick(w, 320);
  assert.equal(w.document.getElementById("customOverlay").getAttribute("data-mln-ce-page"), "teleport");
});

test("CE 传送页标记：切到非传送页签后必须摘掉，避免误伤其它页", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  const content = w.document.getElementById("customOverlayContent");
  content.innerHTML =
    '<div id="cheat_extended_options">' +
    '<button>状态</button><button class="CEtabSelected">传送</button>' +
    '</div><div id="loc-list"><a>城镇地点</a><a>孤儿院</a><a>出租屋</a></div>';
  await tick(w, 320);
  const overlay = w.document.getElementById("customOverlay");
  assert.equal(overlay.getAttribute("data-mln-ce-page"), "teleport");
  content.innerHTML =
    '<div id="cheat_extended_options">' +
    '<button class="CEtabSelected">状态</button><button>传送</button>' +
    '</div><p>状态页</p>';
  await tick(w, 320);
  assert.equal(overlay.hasAttribute("data-mln-ce-page"), false, "离开传送页应移除标记");
});
test("性能：补扫停止后晚到 2 秒的链接仍由 MutationObserver 接回卡片", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML = '<p>旧页</p><img class="icon" src="a.png"><a class="link-internal macro-link" data-passage="A">A</a>';
  w.document.dispatchEvent(new w.Event("passageend"));
  await tick(w, 2000);
  assert.ok(w.MapleLanternNative.stats().sweeps <= 4, "补扫应已停止");
  p.innerHTML = '<p>新页</p>' +
    '<img class="icon" src="b.png"><a class="link-internal macro-link" data-passage="B">B</a>' +
    '<img class="icon" src="c.png"><a class="link-internal macro-link" data-passage="C">C</a>';
  await tick(w, 400);
  const groups = p.querySelectorAll(".ml-option-group");
  assert.equal(groups.length, 2, "晚到选项应重新成组");
  for (const g of groups) {
    assert.ok(g.querySelector("img.icon") && g.querySelector("a.macro-link"), "图标与链接必须在同一张卡");
  }
});

test("性能：分组稳定后重复 apply 不再重跑 pack 全页遍历", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML = '<p>测试页</p>' +
    '<img class="icon" src="a.png"><a class="link-internal macro-link" data-passage="A">A</a>' +
    '<img class="icon" src="b.png"><a class="link-internal macro-link" data-passage="B">B</a>';
  w.MapleLanternNative.refresh();
  await tick(w, 50);
  const base = w.MapleLanternNative.stats();
  for (let i = 0; i < 20; i++) { w.MapleLanternNative.apply(); }
  const after = w.MapleLanternNative.stats();
  assert.ok(after.packs - base.packs <= 1, "稳定页最多再 pack 1 次，实际 " + (after.packs - base.packs));
});

test("性能：静态页补扫连续两拍无变化即停，不再固定空跑 6 秒", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML = '<p>测试页</p><a class="link-internal macro-link" data-passage="Next">继续</a>';
  const before = w.MapleLanternNative.stats();
  w.document.dispatchEvent(new w.Event("passageend"));
  await tick(w, 2600);
  const after = w.MapleLanternNative.stats();
  assert.ok(after.sweeps - before.sweeps <= 4, "稳定页最多 4 拍补扫，实际 " + (after.sweeps - before.sweeps));
  assert.ok(after.applies - before.applies <= 8, "稳定页 apply 次数应受控，实际 " + (after.applies - before.applies));
});

test("性能：CE 面板未变脏时，正文 refresh 不再重复重排", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  const content = w.document.getElementById("customOverlayContent");
  content.innerHTML = '<div id="cheat_extended_options"><button>状态</button><button>传送</button></div>';
  await tick(w, 700);
  const base = w.MapleLanternNative.stats();
  assert.ok(base.ceNorm >= 1, "面板出现时应重排一次");
  for (let i = 0; i < 3; i++) {
    w.MapleLanternNative.refresh();
    await tick(w, 120);
  }
  const after = w.MapleLanternNative.stats();
  assert.equal(after.ceNorm, base.ceNorm, "未变脏时不应重复重排");
  content.innerHTML = '<div id="cheat_extended_options"><button>状态</button><button>传送</button></div><p>另一个页签</p><button>新按钮</button>';
  await tick(w, 300);
  assert.equal(w.MapleLanternNative.stats().ceNorm, base.ceNorm + 1, "页签内容变化应只重排一次");
});
test("选项分组：组前后空 <p> 不残留，避免把 3px 间距重新撑大", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<p>孤儿院大厅</p>' +
    '<img class="icon" src="garden.png"><p></p><a class="link-internal macro-link" data-passage="Garden">(1) 花园</a><p></p>' +
    '<img class="icon" src="office.png"><p></p><a class="link-internal macro-link" data-passage="Office">(2) 办公室</a><p></p>' +
    '<p>尾注</p>';
  w.MapleLanternNative.refresh();
  await tick(w);
  const groups = p.querySelectorAll(".ml-option-group");
  assert.equal(groups.length, 2);
  for (const g of groups) {
    assert.ok(g.querySelector("img.icon"), "每组都要有图标");
    assert.ok(g.querySelector("a.macro-link"), "每组都要有链接");
  }
  const emptyP = Array.from(p.querySelectorAll("p")).filter((n) => !(n.textContent || "").trim());
  assert.equal(emptyP.length, 0, "空 <p> 应被清掉");
  assert.equal(p.querySelectorAll("p").length, 2, "正文首尾段落应保留");
});

test("性能：状态卡同值不重复写，数值变化仍更新", async () => {
  const { w } = createEnv();
  await tick(w);
  const card = w.document.getElementById("paincaption");
  assert.equal(card.getAttribute("data-ml-value"), "0.00 · 0%", "首轮应写入显示值");
  const base = w.MapleLanternNative.stats();
  for (let i = 0; i < 10; i++) { w.MapleLanternNative.apply(); }
  const steady = w.MapleLanternNative.stats();
  assert.equal(steady.writes - base.writes, 0, "同值重复 apply 不应产生属性写入");
  assert.ok(steady.writesSaved - base.writesSaved > 0, "应累计跳过同值写入");
  card.setAttribute("title", "Pain: 12.00");
  w.MapleLanternNative.apply();
  assert.equal(card.getAttribute("data-ml-current"), "12", "数值变化必须写回");
  assert.equal(card.getAttribute("data-ml-readout"), "12/100", "上限拼接必须保持");
  assert.equal(w.MapleLanternNative.stats().writes > steady.writes, true, "变化时应产生写入");
});

test("1.1.18：CE 面板不写 inline 宽度，关闭后标记与样式都还原", async () => {
  const { w } = createEnv();
  await tick(w);
  w.innerWidth = 390;
  openOptions(w);
  const overlay = w.document.getElementById("customOverlay");
  const content = w.document.getElementById("customOverlayContent");
  const originalOverlay = overlay.getAttribute("style");
  const originalContent = content.getAttribute("style");

  const tabs = w.document.createElement("div");
  tabs.id = "cheat_extended_options";
  tabs.innerHTML = "<button class=\"CEtabSelected\">状态</button><button>模组作弊</button>";
  content.appendChild(tabs);
  w.MapleLanternNative.refresh();
  await tick(w, 200);
  assert.equal(overlay.style.getPropertyValue("width"), "",
    "CE 面板的宽度与排版交还原版，灯台不得写 inline 宽度");
  /* 手机端 CSS 靠这两个标记把 CE 面板与灯台自己的弹层分流；
     标记缺失时 CE 会被灯台的标题栏/页签规则接管。 */
  assert.equal(overlay.getAttribute("data-mln-ce"), "1",
    "CE 打开时必须给 #customOverlay 打上 CE 标记");
  assert.equal(w.document.getElementById("customOverlayContainer").getAttribute("data-mln-ce-host"), "1",
    "CE 打开时必须给容器打上 CE 宿主标记");

  tabs.remove();
  w.MapleLanternNative.refresh();
  await tick(w, 200);
  assert.equal(overlay.getAttribute("style"), originalOverlay,
    "CE 关闭后 overlay 必须回到打开前的 inline style");
  assert.equal(content.getAttribute("style"), originalContent,
    "CE 关闭后 content 必须回到打开前的 inline style");
  assert.equal(overlay.hasAttribute("data-mln-ce"), false,
    "CE 关闭后必须摘掉面板标记，普通弹层才能恢复 left:0");
  assert.equal(w.document.getElementById("customOverlayContainer").hasAttribute("data-mln-ce-host"), false,
    "CE 关闭后必须摘掉容器标记，普通弹层容器才能恢复全视口 fixed");
});

test("第三方页面：Dynamicest / 前景背景复用 options 容器时仍插入口，默认不套原生层", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  await tick(w);
  const overlay = w.document.getElementById("customOverlay");
  const content = w.document.getElementById("customOverlayContent");
  overlay.getBoundingClientRect = () => ({ width: 500, height: 600, left: 0, top: 0, right: 500, bottom: 600 });

  content.innerHTML = '<h3>极致动态</h3><img src="img/dynamicest/logo.png"><div class="settingsGrid"></div>';
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(w.document.documentElement.getAttribute("data-ml-native"), "off",
    "第三方美化页默认只插入口，不应立即套原生卡片");
  assert.equal(overlay.querySelectorAll('[data-ml-entry="panel"]').length, 1,
    "Dynamicest 设置页也要能从选项进灯台");
  assert.equal(overlay.getAttribute("data-ml-thirdparty"), "dynamicest");
  assert.equal(content.getAttribute("data-ml-thirdparty"), "dynamicest");
  assert.equal(w.document.querySelectorAll("#statmeters > div[data-ml-stat-card]").length, 0,
    "默认不套原生层时不能残留状态卡标记");

  content.innerHTML = '<div id="decoImageSelector"></div><div id="decoImagePreset"></div>';
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(overlay.querySelectorAll('[data-ml-entry="panel"]').length, 1,
    "前景背景设置页也要能从选项进灯台");
  assert.equal(overlay.getAttribute("data-ml-thirdparty"), "decorations");
  assert.equal(content.getAttribute("data-ml-thirdparty"), "decorations");

  content.innerHTML = "<p>选项</p>";
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(w.document.documentElement.getAttribute("data-ml-native"), "on",
    "离开第三方页后原生层必须恢复");
  assert.equal(overlay.querySelectorAll('[data-ml-entry="panel"]').length, 1,
    "回到普通 OPTIONS 主菜单后入口必须保留");
  assert.equal(overlay.hasAttribute("data-ml-thirdparty"), false);
  assert.equal(content.hasAttribute("data-ml-thirdparty"), false);
  assert.equal(w.document.querySelectorAll("#statmeters > div[data-ml-stat-card]").length, 7);
});

test("未检测到第三方美化页：第三方开关关闭也立即套原生层", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", thirdPartyNative: false } });
  await tick(w);
  openOptions(w);
  await tick(w);
  const overlay = w.document.getElementById("customOverlay");
  overlay.getBoundingClientRect = () => ({ width: 500, height: 600, left: 0, top: 0, right: 500, bottom: 600 });
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(w.document.documentElement.getAttribute("data-ml-native"), "on",
    "没有第三方美化页时必须立即套原生层");
  assert.equal(overlay.hasAttribute("data-ml-thirdparty"), false);
  assert.equal(overlay.querySelectorAll('[data-ml-entry="panel"]').length, 1);
  assert.equal(w.document.querySelectorAll("#statmeters > div[data-ml-stat-card]").length, 7);
});

test("第三方美化页：启用开关后套原生卡片，关闭后恢复入口-only", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  await tick(w);
  const overlay = w.document.getElementById("customOverlay");
  const content = w.document.getElementById("customOverlayContent");
  overlay.getBoundingClientRect = () => ({ width: 500, height: 600, left: 0, top: 0, right: 500, bottom: 600 });
  content.innerHTML = '<h3>极致动态</h3><div class="settingsGrid"></div>';
  w.MapleLanternNative.refresh();
  await tick(w, 80);

  assert.equal(w.document.documentElement.getAttribute("data-ml-native"), "off");
  const entry = overlay.querySelector('[data-ml-entry="panel"]');
  assert.ok(entry, "默认必须先有入口");
  entry.click();
  await tick(w, 80);
  assert.equal(w.document.getElementById("ml-panel").getAttribute("data-open"), "1",
    "入口点击必须能打开灯台，即使原生层关闭");

  const saved = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  saved.thirdPartyNative = true;
  w.localStorage.setItem("MapleLantern.settings.v1", JSON.stringify(saved));
  w.MapleLanternNative.refresh();
  await tick(w, 80);
  assert.equal(w.document.documentElement.getAttribute("data-ml-native"), "on",
    "启用后第三方页才允许套原生卡片");
  assert.equal(overlay.getAttribute("data-ml-thirdparty"), "dynamicest");
  assert.equal(overlay.querySelectorAll('[data-ml-entry="panel"]').length, 1);
  assert.equal(w.document.querySelectorAll("#statmeters > div[data-ml-stat-card]").length, 7);

  saved.thirdPartyNative = false;
  w.localStorage.setItem("MapleLantern.settings.v1", JSON.stringify(saved));
  w.MapleLanternNative.refresh();
  await tick(w, 80);
  assert.equal(w.document.documentElement.getAttribute("data-ml-native"), "off",
    "关闭后必须回到入口-only");
  assert.equal(overlay.querySelectorAll('[data-ml-entry="panel"]').length, 1);
  assert.equal(w.document.querySelectorAll("#statmeters > div[data-ml-stat-card]").length, 0);

  overlay.classList.add("hidden");
  w.document.getElementById("customOverlayContainer").classList.add("hidden");
  w.MapleLanternNative.refresh();
  await tick(w, 80);
  assert.equal(w.document.documentElement.getAttribute("data-ml-native"), "on",
    "第三方页收起后原生层必须恢复");
});

test("第三方标记只看 #customOverlayContent，页签上的 Dynamicest logo 不误伤主菜单", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  await tick(w);
  const overlay = w.document.getElementById("customOverlay");
  const content = w.document.getElementById("customOverlayContent");
  const tabs = w.document.createElement("div");
  tabs.id = "overlayTabs";
  tabs.innerHTML = "<button type=button><span class=dynamicest-settings-title><img src='img/dynamicest/logo.png'></span>极致动态</button>";
  w.document.getElementById("customOverlayTitle").appendChild(tabs);

  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(overlay.querySelectorAll('[data-ml-entry="panel"]').length, 1,
    "主菜单仍要保留入口，不能被页签 logo 误判成第三方设置页");
  assert.equal(overlay.hasAttribute("data-ml-thirdparty"), false);
  assert.equal(content.hasAttribute("data-ml-thirdparty"), false);
});

test("关闭原生卡片时，第三方页仍插入口", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false, native: false } });
  await tick(w);
  openOptions(w);
  await tick(w);
  const overlay = w.document.getElementById("customOverlay");
  const content = w.document.getElementById("customOverlayContent");
  overlay.getBoundingClientRect = () => ({ width: 500, height: 600, left: 0, top: 0, right: 500, bottom: 600 });
  content.innerHTML = '<div id="decoImageSelector"></div>';
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(w.document.documentElement.getAttribute("data-ml-native"), "off");
  assert.equal(overlay.querySelectorAll('[data-ml-entry="panel"]').length, 1,
    "关闭原生卡片后也必须能进灯台");
  assert.equal(overlay.getAttribute("data-ml-thirdparty"), "decorations");
  assert.equal(w.document.querySelectorAll("#statmeters > div[data-ml-stat-card]").length, 0);
});

test("商店工具按钮：换标签时保留内部链接，点击仍能落到链接", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<div id="clothingShop-div"><div id="clothes-list">' +
    '<div class="button-back-to-shop">Back</div>' +
    '<div class="filters-button no-numberify div-link">Filters<a href="#" data-shop-tool="filters"></a></div>' +
    '<div class="clothingshop-options-button no-numberify div-link">Opt.<a href="#" data-shop-tool="options"></a></div>' +
    '<div class="shop-legend-button no-numberify div-link">Help<a href="#" data-shop-tool="legend"></a></div>' +
    '</div></div>';
  w.MapleLanternNative.refresh();
  await tick(w);

  const tools = Array.from(p.querySelectorAll("#clothes-list .ml-shop-tool"));
  assert.equal(tools.length, 3, "三个商店工具按钮都要收进工具栏");
  for (const tool of tools) {
    assert.ok(tool.querySelector("a"), "换标签不能删掉按钮内部的链接节点");
  }

  let hits = 0;
  const filters = tools[0];
  const link = filters.querySelector("a");
  link.addEventListener("click", (e) => { e.preventDefault(); hits += 1; });
  /* 复刻原版 linkifyDivs：点外层 div 时触发内部第一个链接。 */
  filters.addEventListener("click", () => { filters.querySelector("a").click(); });
  filters.click();
  assert.equal(hits, 1, "点按钮必须仍能触发内部链接");
});

test("商店分类栏：分类图标留在 category-tab 内，不被正文选项卡片打包", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<div id="shopCategories" class="shop-category-tabs"><div class="category-group">' +
    '<div class="div-link category-tab active"><img class="icon" src="all.png"><a class="link-internal macro-link" data-passage="All"></a></div>' +
    '</div><div class="category-group"><div class="div-link category-tab"><img class="icon" src="upper.png"><a class="link-internal macro-link" data-passage="Upper"></a></div>' +
    '</div></div>';
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(p.querySelectorAll("#shopCategories .ml-option-group").length, 0,
    "商店分类不是正文选项，不能生成整宽选项卡");
  const tabs = p.querySelectorAll("#shopCategories .category-tab");
  assert.equal(tabs.length, 2);
  for (const tab of tabs) {
    assert.equal(tab.querySelector("img.icon") !== null, true, "分类图标必须留在 44px 分类格内");
    assert.equal(tab.querySelector("a.macro-link") !== null, true, "分类链接必须留在分类格内");
    assert.equal(tab.getAttribute("data-ml-empty-holder"), null, "分类格不能被标记成空壳");
  }
});

test("性能：稳定页 apply 不再全量扫描选项链接", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<img class="icon" src="a.png"><a class="link-internal macro-link" data-passage="A">A</a>' +
    '<img class="icon" src="b.png"><a class="link-internal macro-link" data-passage="B">B</a>';
  w.MapleLanternNative.refresh();
  await tick(w, 80);
  const doc = w.document;
  const proto = w.Element.prototype;
  const orig = proto.querySelectorAll;
  let hits = 0;
  proto.querySelectorAll = function (sel) {
    const s = String(sel);
    if (s.indexOf("a.link-internal.macro-link") >= 0 && s.indexOf("a.macro-link") >= 0) { hits += 1; }
    return orig.call(this, sel);
  };
  try { w.MapleLanternNative.apply(); } finally { proto.querySelectorAll = orig; }
  assert.equal(hits, 0, "稳定页不应再全量扫描选项链接，实际命中 " + hits + " 次");
});

test("性能：没有存档容器时不再全文档扫描存档行", async () => {
  const { w } = createEnv();
  await tick(w, 80);
  const doc = w.document;
  const orig = doc.querySelectorAll.bind(doc);
  let hits = 0;
  doc.querySelectorAll = function (sel) {
    if (String(sel).indexOf("#saves-list-container .savesListRow") >= 0) { hits += 1; }
    return orig(sel);
  };
  try { w.MapleLanternNative.apply(); } finally { doc.querySelectorAll = orig; }
  assert.equal(hits, 0, "无存档容器时不应全文档查存档行，实际命中 " + hits + " 次");
});

test("性能：纯文本链接不付祖先 computed style", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  let html = "<p>测试页</p>";
  for (let i = 0; i < 100; i++) {
    html += '<a class="link-internal macro-link" data-passage="P' + i + '">(' + i + ') 文本选项</a>';
  }
  p.innerHTML = html;
  let calls = 0;
  const proto = w.Element.prototype;
  const orig = proto.getAttribute;
  proto.getAttribute = function (name) {
    if (name === "data-ml-layout") { calls += 1; }
    return orig.call(this, name);
  };
  try { w.MapleLanternNative.apply(); } finally { proto.getAttribute = orig; }
  await tick(w, 80);
  assert.equal(p.querySelectorAll(".ml-option-group").length, 0, "纯文本链接不应成组");
  assert.equal(calls, 0, "纯文本链接不应逐条走 layoutShell，实际 " + calls + " 次");
});

test("商店页：容器外的正文选项仍卡片化，商品区保持原样", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<div id="clothingShop-div"><div id="clothes-list">' +
    '<div class="clothing-item"><img class="icon" src="i0.png">' +
    '<a class="link-internal macro-link" data-passage="Item0">(1) Item</a></div>' +
    '</div></div>' +
    '<img class="icon" src="talk.png">' +
    '<a class="link-internal macro-link" data-passage="Gwylan Talk Shop">(2) Look for Gwylan</a>';
  w.MapleLanternNative.refresh();
  await tick(w, 120);

  assert.equal(p.querySelectorAll("#clothingShop-div .ml-option-group").length, 0,
    "商品区在 blocked 子树内，不能被打包");
  const groups = p.querySelectorAll(".ml-option-group");
  assert.equal(groups.length, 1, "商店容器外带图标的正文选项必须成组");
  assert.ok(groups[0].querySelector("img.icon"), "图标必须被收进卡片内");
  assert.equal(groups[0].querySelector('a[data-passage="Gwylan Talk Shop"]') !== null, true);
});

test("衣物选项：配件叠加图标进卡，关闭原生卡片后按原顺序还原", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<div class="no-numberify" id="acc-row">' +
    '<img class="icon icon-black" src="hat.png">' +
    '<span class="spanIcon"><img class="accIcon" src="hat-acc.png"></span>' +
    '<span class="spanIcon"><img class="accIcon" src="hat-detail.png"></span>' +
    '<a class="link-internal macro-link" data-passage="Gwylan Talk Clothes Witch 2">Show him the witch hat</a>' +
    '<span class="green">+ 爱意</span><br>' +
    '<img class="icon" src="coat.png">' +
    '<a class="link-internal macro-link" data-passage="Gwylan Talk Clothes Coat">Show him the coat</a>' +
    '</div>';
  w.MapleLanternNative.refresh();
  await tick(w, 120);

  const groups = p.querySelectorAll(".ml-option-group");
  assert.equal(groups.length, 2, "两行带图标的衣物选项都要成卡");
  const cell = Array.from(groups[0].children).find((n) => n.classList.contains("ml-option-icon"));
  assert.ok(cell, "带配件叠加图时必须生成图标格");
  assert.equal(cell.querySelectorAll("img").length, 3, "主图标 + 两个配件叠加图都要收进卡内");
  assert.equal(cell.querySelector("img.icon").getAttribute("src"), "hat.png", "主图标仍是第一张");
  const stray = Array.from(p.querySelectorAll(".spanIcon")).filter((n) => !n.closest(".ml-option-group"));
  assert.equal(stray.length, 0, "配件壳不能留在卡片外（原版绝对定位会飘到卡外）");

  w.localStorage.setItem("MapleLantern.settings.v1", JSON.stringify({ v: 1, lang: "zh", motion: false, native: false }));
  w.MapleLanternNative.apply();
  assert.equal(p.querySelectorAll(".ml-option-group").length, 0, "关闭原生卡片后必须拆卡");
  const row = w.document.getElementById("acc-row");
  const shape = Array.from(row.children).map((n) => n.tagName.toLowerCase() + "." + (n.className || ""));
  assert.deepEqual(shape.slice(0, 5), ["img.icon icon-black", "span.spanIcon", "span.spanIcon",
    "a.link-internal macro-link", "span.green"],
    "还原顺序必须是 主图标 → 配件壳 ×2 → 链接 → 爱意");
  assert.equal(p.querySelectorAll(".ml-option-icon").length, 0, "还原后图标格必须拆掉");
});

test("性能：商店长列表不触发选项卡片打包", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  let html = '<div id="clothingShop-div"><div id="clothes-list">';
  for (let i = 0; i < 200; i++) {
    html += '<div class="clothing-item"><img class="icon" src="i' + i + '.png">' +
      '<a class="link-internal macro-link" data-passage="Item' + i + '">(' + i + ') Item</a></div>';
  }
  html += '</div></div>';
  p.innerHTML = html;
  const before = w.MapleLanternNative.stats();
  w.MapleLanternNative.refresh();
  await tick(w, 100);
  const after = w.MapleLanternNative.stats();
  assert.equal(p.querySelectorAll(".ml-option-group").length, 0,
    "商店列表不应生成正文选项卡片");
  assert.equal(after.packs - before.packs, 0, "商店列表不应触发 pack，实际 " + (after.packs - before.packs));
});

test("性能：分批新增选项只处理新增节点", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  let html = "<p>长页</p>";
  for (let i = 0; i < 120; i++) {
    html += '<img class="icon" src="a' + i + '.png"><br><a class="link-internal macro-link" data-passage="A' + i + '">A' + i + '</a>';
  }
  p.innerHTML = html;
  w.MapleLanternNative.refresh();
  await tick(w, 100);
  assert.equal(p.querySelectorAll(".ml-option-group").length, 120, "首批应成 120 组");

  let calls = 0;
  const orig = w.getComputedStyle;
  Object.defineProperty(w, "getComputedStyle", {
    configurable: true,
    value: function (el) { calls += 1; return orig.call(w, el); }
  });
  const batch = w.document.createElement("div");
  let more = "";
  for (let i = 120; i < 125; i++) {
    more += '<img class="icon" src="a' + i + '.png"><br><a class="link-internal macro-link" data-passage="A' + i + '">A' + i + '</a>';
  }
  batch.innerHTML = more;
  p.appendChild(batch);
  await tick(w, 350);
  Object.defineProperty(w, "getComputedStyle", { configurable: true, value: orig });
  assert.equal(p.querySelectorAll(".ml-option-group").length, 125, "新增 5 项应补成 125 组");
  assert.ok(calls < 80, "分批新增不应重扫全部旧项，实际 computed style " + calls + " 次");
});

test("性能：商店分批新增商品只扫新增行", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  let html = '<div id="clothingShop-div"><div id="clothes-list">';
  for (let i = 0; i < 200; i++) {
    html += '<div class="clothing-item"><img class="icon" src="i' + i + '.png">' +
      '<a class="link-internal macro-link" data-passage="Item' + i + '">(' + i + ') Item</a>' +
      '<div class="clothing-name">Item ' + i + ' | Owned: 1</div>' +
      '<div class="clothing-details"></div></div>';
  }
  html += '</div></div>';
  p.innerHTML = html;
  w.MapleLanternNative.refresh();
  await tick(w, 120);

  const shop = w.document.getElementById("clothingShop-div");
  const protoQsa = w.Element.prototype.querySelectorAll;
  let full = 0;
  shop.querySelectorAll = function (sel) {
    const s = String(sel);
    if (s.indexOf("img.icon") >= 0 || s.indexOf(".clothing-name") >= 0 || s.indexOf(".clothing-details") >= 0) {
      full += 1;
    }
    return protoQsa.call(this, sel);
  };
  const batch = w.document.createElement("div");
  batch.innerHTML =
    '<div class="clothing-item"><img class="icon" src="new.png">' +
    '<a class="link-internal macro-link" data-passage="New">New</a>' +
    '<div class="clothing-name">New Item | Owned: 1</div>' +
    '<div class="clothing-details"></div></div>';
  p.querySelector("#clothes-list").appendChild(batch);
  await tick(w, 350);
  delete shop.querySelectorAll;
  assert.equal(full, 0, "商店分批新增时不应全量重扫旧商品，实际 " + full + " 次");
  const name = batch.querySelector(".clothing-name");
  assert.equal(/\|/.test(name.textContent), false, "新增商品名的竖线也要清掉");
  assert.equal(batch.querySelector(".clothing-details").getAttribute("data-ml-empty"), "1",
    "新增空详情也要标记");
});

test("性能：原生层关闭后不再每拍全页清标", async () => {
  const { w } = createEnv();
  await tick(w, 100);
  const key = w.MapleLanternCore.STORAGE_KEY || "MapleLantern.settings.v1";
  const raw = w.localStorage.getItem(key);
  const settings = raw ? JSON.parse(raw) : { v: 1, lang: "zh", native: true };
  settings.native = false;
  w.localStorage.setItem(key, JSON.stringify(settings));
  w.MapleLanternNative.refresh();
  await tick(w, 160);

  const doc = w.document;
  const orig = doc.querySelectorAll.bind(doc);
  let hits = 0;
  doc.querySelectorAll = function (sel) {
    if (String(sel).indexOf("[data-ml-chip]") >= 0) { hits += 1; }
    return orig(sel);
  };
  try { w.MapleLanternNative.apply(); } finally { doc.querySelectorAll = orig; }
  assert.equal(hits, 0, "原生层已关闭时不应每拍全页清标，实际命中 " + hits + " 次");
  assert.equal(doc.querySelectorAll("[data-ml-option]").length, 0, "关闭后不应残留选项标记");
});

test("性能：商店内一次点击只安排一拍补扫", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML = '<div id="clothes-list"><div class="clothing-item">' +
    '<img class="icon" src="a.png"><a class="link-internal macro-link" data-passage="A">A</a></div></div>';
  w.MapleLanternNative.refresh();
  await tick(w, 300);
  const before = w.MapleLanternNative.stats().applies;
  p.querySelector("#clothes-list .clothing-item").dispatchEvent(
    new w.MouseEvent("click", { bubbles: true, cancelable: true })
  );
  await tick(w, 260);
  const after = w.MapleLanternNative.stats().applies;
  assert.ok(after - before <= 1, "商店内单击只应安排一拍 apply，实际 " + (after - before));
});


test("衣柜衣物行：图标收进行卡，动作按钮仍是无图标的动作行", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<div id="wardrobewear">' +
    '<div class="wardrobeItem wardrobe-action no-numberify"><img class="icon" src="shoe.png">' +
    '<a class="link-internal macro-link">鞋罩短靴</a><span class="pink">♀</span>' +
    '<span class="pink">（医院粉）</span><span class="gold">有品位</span></div>' +
    '<div class="wardrobeItem wardrobe-action no-numberify"><img class="icon" src="boot.png">' +
    '<a class="link-internal macro-link">褶皱长靴</a><span class="brown">（棕色）</span></div>' +
    '<div class="wardrobeItem wardrobe-action no-numberify">' +
    '<a class="link-internal macro-link">Strip</a></div>' +
    '</div>';
  w.MapleLanternNative.refresh();
  await tick(w, 120);
  const rows = p.querySelectorAll("#wardrobewear .wardrobeItem");
  assert.equal(rows.length, 3);
  const row = rows[0];
  assert.equal(row.getAttribute("data-ml-ward-item"), "1", "衣物行应标记为行卡");
  assert.equal(row.querySelectorAll(".ml-option-group").length, 0, "衣物行不应再被选项卡片包成独立卡");
  const icon = row.querySelector("img.icon");
  const cell = row.querySelector(":scope > .ml-ward-icon");
  assert.ok(cell, "图标必须先进入定位格");
  assert.equal(icon.parentElement, cell, "图标必须在图标的定位格里");
  assert.equal(cell.parentElement, row, "定位格必须在行卡内");
  const body = row.querySelector(".ml-ward-body");
  assert.ok(body, "缺少正文包裹层");
  assert.equal(body.querySelector("a").textContent, "鞋罩短靴");
  assert.equal(body.querySelectorAll("span").length, 3, "颜色/属性必须留在正文里");
  const action = rows[2];
  assert.equal(action.getAttribute("data-ml-ward-item"), null, "无图标动作行不应套衣物行卡");
  assert.equal(action.querySelector(".ml-ward-body"), null);
});
test("1.7.0 兼容诊断：第三方签名命中、选择器与让位原因可读", async () => {
  const { w } = createEnv();
  await tick(w);
  const base = w.MapleLanternNative.compatReport();
  assert.ok(Array.isArray(base.adapters) && base.adapters.length >= 5);
  assert.equal(base.host, false);

  w.document.body.insertAdjacentHTML("beforeend",
    '<div id="cheat_extended_options"></div><div id="titleCarriedclothes"></div>' +
    '<div class="bn-bp"></div><div id="phone-wrapper"></div>');
  const r = w.MapleLanternNative.compatReport();
  const ids = Array.from(r.detected, (x) => x.id).sort();
  assert.deepEqual(ids, ["basicneeds", "ce", "mee", "smartphone"]);
  const ce = r.detected.find((x) => x.id === "ce");
  assert.equal(ce.hits[0].selector, "#cheat_extended_options");
  assert.match(ce.action, /让出/);
  assert.equal(w.MapleLanternCore.selectorCanary(w.document).ok, true, "默认宿主必需锚点应齐全");
});

test("原版关闭：inline closeOverlay 先跑，抛错后才异步兜底", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  const overlay = w.document.getElementById("customOverlay");
  const title = w.document.getElementById("customOverlayTitle");
  title.innerHTML =
    '<div id="overlayTabs"><div class="tab"><button>状态</button><button>模组作弊</button></div></div>' +
    '<div class="customOverlayClose" onclick="closeOverlay()"></div>';
  let called = 0;
  w.closeOverlay = function () {
    called++;
    throw new Error("journalNotesTextareaSave is not defined");
  };
  await tick(w, 400);

  const btn = title.querySelector(".customOverlayClose");
  assert.ok(btn, "原版 24px 关闭按钮必须在标题层");
  assert.equal(btn.getAttribute("style") || "", "", "不得把 CE 的 44px 几何套到原版按钮上");
  assert.equal(btn.getAttribute("onclick"), "closeOverlay()", "灯台不得摘掉原版 inline 关闭");
  assert.equal(btn.__mlnCloseBound, undefined, "灯台不得再给原版 ✖ 绑按钮级 handler");

  btn.dispatchEvent(new w.Event("click", { bubbles: true, cancelable: true }));
  assert.equal(called, 1, "原生 inline 必须只调用一次");
  await tick(w, 20);
  assert.ok(overlay.classList.contains("hidden"), "原 handler 抛错后必须由异步兜底隐藏");
  assert.ok(overlay.parentNode.classList.contains("hidden"), "容器必须一起隐藏");
});

test("原版关闭：document 捕获被 stopImmediatePropagation 截断时，window 捕获仍能兜底", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  const overlay = w.document.getElementById("customOverlay");
  const container = w.document.getElementById("customOverlayContainer");
  const title = w.document.getElementById("customOverlayTitle");
  title.innerHTML = '<div class="customOverlayClose" onclick="closeOverlay()"></div>';
  let called = 0;
  w.closeOverlay = function () {
    called++;
    throw new Error("journalNotesTextareaSave is not defined");
  };
  const block = (ev) => ev.stopImmediatePropagation();
  w.document.addEventListener("click", block, true);
  await tick(w, 400);

  const btn = title.querySelector(".customOverlayClose");
  btn.dispatchEvent(new w.Event("click", { bubbles: true, cancelable: true }));
  assert.equal(called, 0,
    "document 捕获被 stopImmediatePropagation 后，原生 inline 收不到这一下");
  await tick(w, 30);
  assert.ok(overlay.classList.contains("hidden"),
    "事件到不了按钮时，window 捕获必须仍按 DOM 状态兜底收起");
  assert.ok(container.classList.contains("hidden"), "容器必须一起收起");
  w.document.removeEventListener("click", block, true);
});

test("原版关闭：click 被吞掉时，pointerup 仍能兜底收层", async () => {
  const { w } = createEnv();
  await tick(w);
  openOptions(w);
  const overlay = w.document.getElementById("customOverlay");
  const container = w.document.getElementById("customOverlayContainer");
  const title = w.document.getElementById("customOverlayTitle");
  title.innerHTML = '<div class="customOverlayClose" onclick="closeOverlay()"></div>';
  let called = 0;
  w.closeOverlay = function () { called++; throw new Error("boom"); };
  await tick(w, 400);

  const btn = title.querySelector(".customOverlayClose");
  btn.dispatchEvent(new w.Event("pointerup", { bubbles: true, cancelable: true }));
  assert.equal(called, 0, "没有 click 时原生 handler 不会跑");
  await tick(w, 180);
  assert.ok(overlay.classList.contains("hidden"), "松手落在关闭键上，click 被吞也必须收起");
  assert.ok(container.classList.contains("hidden"), "容器必须一起收起");
});

test("原版作弊页的 ✖ 不被灯台接管：inline 保留、只调用一次", async () => {
  const { w } = createEnv();
  await tick(w);
  const container = w.document.getElementById("customOverlayContainer");
  const overlay = w.document.getElementById("customOverlay");
  const title = w.document.getElementById("customOverlayTitle");
  container.classList.remove("hidden");
  overlay.classList.remove("hidden");
  overlay.setAttribute("data-overlay", "cheats");
  title.innerHTML = '<div class="customOverlayClose" onclick="closeOverlay()"></div>';
  let called = 0;
  w.closeOverlay = function () {
    called++;
    overlay.classList.add("hidden");
    container.classList.add("hidden");
  };
  w.MapleLanternNative.refresh();
  await tick(w, 400);

  const btn = title.querySelector(".customOverlayClose");
  assert.equal(btn.__mlnCloseBound, undefined, "原版 ✖ 不再持有灯台 handler");
  assert.equal(btn.getAttribute("onclick"), "closeOverlay()", "inline closeOverlay 必须保留");

  btn.dispatchEvent(new w.Event("click", { bubbles: true, cancelable: true }));
  assert.equal(called, 1, "原生关闭只能跑一次，不能被灯台重复调用");
  assert.ok(overlay.classList.contains("hidden"), "原生 closeOverlay 应正常收起 overlay");
  assert.ok(container.classList.contains("hidden"), "容器必须一起收起");
});

test("原版弹层关闭：overlay 带 hidden 类仍被灯台顶着显示时，点 ✖ 兜底收容器", async () => {
  const { w } = createEnv();
  await tick(w);
  const container = w.document.getElementById("customOverlayContainer");
  const overlay = w.document.getElementById("customOverlay");
  const title = w.document.getElementById("customOverlayTitle");
  container.classList.remove("hidden");
  overlay.classList.add("hidden");
  title.innerHTML = '<div class="customOverlayClose" onclick="closeOverlay()"></div>';
  w.closeOverlay = function () { throw new Error("boom"); };
  w.MapleLanternNative.refresh();
  await tick(w, 400);

  const btn = title.querySelector(".customOverlayClose");
  btn.dispatchEvent(new w.Event("click", { bubbles: true, cancelable: true }));
  await tick(w, 20);
  assert.ok(overlay.classList.contains("hidden"), "overlay 必须保持 hidden");
  assert.ok(container.classList.contains("hidden"), "容器必须被兜底隐藏，不能停在半开");
});

test("CE 关闭键与普通页签：原生 onclick 保留，灯台不拦截", async () => {
  const { w } = createEnv();
  await tick(w);
  const container = w.document.getElementById("customOverlayContainer");
  const overlay = w.document.getElementById("customOverlay");
  const title = w.document.getElementById("customOverlayTitle");
  container.classList.remove("hidden");
  overlay.classList.remove("hidden");
  overlay.setAttribute("data-overlay", "cheats");
  title.innerHTML =
    '<div id="overlayTabs"><div class="tab"><button id="ml-tab">状态</button></div></div>' +
    '<div class="CE-close-btn" onclick="ceCloseNative()"></div>';
  let ceCalled = 0;
  w.ceCloseNative = function () {
    ceCalled++;
    overlay.classList.add("hidden");
    container.classList.add("hidden");
  };
  w.MapleLanternNative.refresh();
  await tick(w, 400);

  const tab = title.querySelector("#ml-tab");
  tab.dispatchEvent(new w.Event("click", { bubbles: true, cancelable: true }));
  await tick(w, 20);
  assert.ok(!overlay.classList.contains("hidden"), "普通页签不得触发关闭兜底");

  const btn = title.querySelector(".CE-close-btn");
  assert.equal(btn.getAttribute("onclick"), "ceCloseNative()", "CE 自己的关闭 handler 必须保留");
  btn.dispatchEvent(new w.Event("click", { bubbles: true, cancelable: true }));
  assert.equal(ceCalled, 1, "CE 原生关闭只能跑一次");
  assert.ok(overlay.classList.contains("hidden"), "CE 原生关闭应正常收起 overlay");
  assert.ok(container.classList.contains("hidden"), "容器必须一起收起");
});

test("过场景时收起作弊浮层：传送/换 passage 后不再留下 T.tab 失效的页签", async () => {
  const { w } = createEnv();
  await tick(w);
  const container = w.document.getElementById("customOverlayContainer");
  const overlay = w.document.getElementById("customOverlay");
  container.classList.remove("hidden");
  overlay.classList.remove("hidden");
  overlay.setAttribute("data-overlay", "cheats");
  overlay.setAttribute("data-mln-ce", "1");
  overlay.innerHTML =
    '<div id="customOverlayTitle"><div id="overlayTabs"><button>状态</button><button>模组作弊</button></div></div>' +
    '<div id="customOverlayContent" data-mln-ce-content="1"><div id="cheat_extended_options"></div></div>';
  w.T = {};

  w.document.dispatchEvent(new w.Event("passagestart"));
  await tick(w, 40);

  assert.ok(overlay.classList.contains("hidden"), "过场景后作弊浮层必须收起");
  assert.ok(container.classList.contains("hidden"), "容器必须一起收起");
  assert.equal(overlay.getAttribute("data-mln-ce"), null, "CE 让位属性必须撤掉");
});

test("T.tab 被 passage 重置后，页签被按前按当前 DOM 重建 Tab", async () => {
  const { w } = createEnv();
  await tick(w);
  const container = w.document.getElementById("customOverlayContainer");
  const overlay = w.document.getElementById("customOverlay");
  const title = w.document.getElementById("customOverlayTitle");
  container.classList.remove("hidden");
  overlay.classList.remove("hidden");
  title.innerHTML = '<div id="overlayTabs"><button>状态</button><button>外观</button></div>';
  w.T = {};

  let built = 0;
  w.Tab = function (element, selectedClass) {
    built++;
    this.element = element;
    this.selectedClass = selectedClass;
  };

  const second = title.querySelectorAll("#overlayTabs button")[1];
  second.dispatchEvent(new w.Event("click", { bubbles: true, cancelable: true }));

  assert.equal(built, 1, "T.tab 缺失时应重建一次 Tab");
  assert.ok(w.T.tab, "重建结果必须挂回 T.tab");
  assert.equal(w.T.tab.element, "overlayTabs");
});

