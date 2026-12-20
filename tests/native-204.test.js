/* 灯台 MapleLantern — 2.0.4 原生细节回归
   覆盖：
     ① 普通 passage 选项后的加成/好感/露出癖提示并入同一张选项卡；
     ② 战斗动作卡尾部孤立的「|」清理，单选选中态跟随互斥组；
     ③ 战斗「继续」按钮识别为主按钮，可开「自由移动」并记忆位置；
     ④ 布景地点胶囊在触屏下保持紧凑、独立外观移动端面板贴底兜底。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { createEnv } = require("./env.js");

const CSS = fs.readFileSync(path.join(__dirname, "..", "src", "maplelantern-native.css"), "utf8").replace(/\s+/g, " ");
const STYLE = fs.readFileSync(path.join(__dirname, "..", "src", "style.css"), "utf8").replace(/\s+/g, " ");
const DECO = fs.readFileSync(path.join(__dirname, "..", "src", "deco.css"), "utf8").replace(/\s+/g, " ");
const ICON = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

function tick(w, ms) { return new Promise((r) => w.setTimeout(r, ms || 30)); }
function shell(html) {
  return "<div id='story'><div id='passages'><div class='passage'>" + html + "</div></div></div>" +
    "<div id='overlayButtons'><button>OPTIONS</button></div>";
}
function combatHtml(extra) {
  return shell(
    "<div id='listContainer'>" +
      "<div class='radioControl' id='leftaction'>" +
        "<span>你的左手是自由的。</span>" +
        "<label><input type='radio' name='action' checked><span class='blue'> 挥砍 </span><span class='green'>(50/10)</span> |\u00a0</label>" +
        "<label><input type='radio' name='action'><span class='blue'> 格挡 </span><span class='green'>(10/5)</span></label>" +
      "</div>" +
    "</div>" +
    (extra || "")
  );
}

test("普通 passage 选项后的加成提示收进同张卡片，不留在卡外", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<a class="link-internal macro-link" data-passage="A">Watch Robin play (0:30)</a> | ' +
    '<span class="pink">露出癖 5</span> | <span class="green">+爱意</span> | <span class="red">-创伤</span> | ' +
    '<span class="red">-压力</span><br>' +
    '<a class="link-internal macro-link" data-passage="B">Play with Robin</a>';
  w.MapleLanternNative.refresh();
  await tick(w);

  const group = p.querySelector('.ml-option-group[data-ml-option-plain="1"]');
  assert.ok(group, "无图标的选项带加成时也要有自己的卡片组");
  assert.equal(group.querySelector('a[data-passage="A"]') !== null, true);
  const fx = group.querySelector('[data-ml-option-effects="1"]');
  assert.ok(fx, "加成提示必须和选项在同一张卡片内");
  assert.equal(fx.querySelectorAll(".ml-option-effect-item").length, 4, "四个提示分段都要保留");
  assert.equal(fx.querySelectorAll(".pink, .green, .red").length, 4, "四个原版彩色提示 span 都要保留");
  assert.equal(fx.querySelector(".pink").textContent, "露出癖 5");
  assert.equal(fx.querySelector(".green").textContent, "+爱意");
  assert.equal(/[|]/.test(p.textContent), false, "卡外不能再残留孤立竖线");
  assert.equal(p.textContent.includes("露出癖 5"), true);
  const b = p.querySelector('a[data-passage="B"]');
  assert.ok(b && !b.closest("[data-ml-option-group]"), "没有加成的兄弟选项不应被误并进这一张卡");

  /* 加成前夹了 <br> 的写法：BR 随加成一起收走，不能在卡外留下空行。 */
  p.innerHTML = '<a class="link-internal macro-link" data-passage="C">Rest</a><br> | ' +
    '<span class="blue">+露出癖</span>';
  w.MapleLanternNative.refresh();
  await tick(w);
  const groupC = p.querySelector('.ml-option-group[data-ml-option-plain="1"]');
  assert.ok(groupC && groupC.querySelector('[data-ml-option-effects="1"]'), "BR 后的加成也要并进同一张卡");
  assert.equal(groupC.querySelector(".blue").textContent, "+露出癖");
  assert.equal(p.querySelectorAll("br").length, 0, "被收走的 BR 不能在卡外残留");
});

test("带图标选项的加成提示并入原卡片；关闭选项卡片后提示节点仍保留", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<img class="icon" src="' + ICON + '"><a class="link-internal macro-link" data-passage="A">Wardrobe</a> | ' +
    '<span class="pink">露出癖 5</span> | <span class="green">+爱意</span><br>' +
    '<img class="icon" src="' + ICON + '"><a class="link-internal macro-link" data-passage="B">Mirror</a>';
  w.MapleLanternNative.refresh();
  await tick(w);

  const first = p.querySelector('.ml-option-group a[data-passage="A"]').closest(".ml-option-group");
  assert.ok(first.querySelector('[data-ml-option-effects="1"]'), "加成提示要在原有图标卡片内");
  assert.equal(first.querySelectorAll(".ml-option-effects > .ml-option-effect-item").length, 2);
  assert.equal(first.querySelectorAll(".ml-option-effects .pink, .ml-option-effects .green").length, 2, "提示颜色 span 必须保留");

  const saved = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  saved.optOptions = false;
  w.localStorage.setItem("MapleLantern.settings.v1", JSON.stringify(saved));
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(p.querySelectorAll(".ml-option-group").length, 0, "关闭后应拆回原版");
  assert.ok(p.querySelector('span.pink'), "拆组不能弄丢彩色加成提示");
  assert.equal(p.querySelector('a[data-passage="A"]').textContent, "Wardrobe");
  assert.equal(p.textContent.includes("Wardrobe | 露出癖 5 | +爱意"), true, "拆组后要补回原版「|」分隔符");
});

test("战斗动作卡尾部孤立「|」清理，选中态随互斥组切换", async () => {
  const { w } = createEnv({ html: combatHtml() });
  await tick(w, 80);
  w.MapleLanternNative.refresh();
  await tick(w, 250);
  const doc = w.document;
  const labels = doc.querySelectorAll("#leftaction label[data-ml-radio-row='1']");
  assert.equal(labels.length, 2);
  for (const label of labels) {
    assert.equal(/[|]/.test(label.textContent), false, "label 文本里不能残留竖线：" + label.textContent);
  }
  assert.equal(labels[0].getAttribute("data-ml-radio-checked"), "1", "已选动作要有选中态");
  assert.equal(labels[1].getAttribute("data-ml-radio-checked"), null);

  const r1 = labels[0].querySelector("input");
  const r2 = labels[1].querySelector("input");
  r1.checked = false;
  r2.checked = true;
  r2.dispatchEvent(new w.Event("change", { bubbles: true }));
  assert.equal(labels[0].getAttribute("data-ml-radio-checked"), null, "改选后旧动作必须取消选中态");
  assert.equal(labels[1].getAttribute("data-ml-radio-checked"), "1", "改选后新动作要获得选中态");
});

test("战斗「继续」按钮：带序号文本也能识别成整行主按钮，关闭悬浮时不悬浮", async () => {
  const extra = "<div class='ml-extra-buttons'><button type='button'>(1) 自由</button>" +
    "<button type='button' class='ml-continue'>(1) 继续</button>" +
    "<button type='button'>(1) 战斗菜单</button></div>";
  const { w } = createEnv({ html: combatHtml(extra), seed: { v: 1, lang: "zh", motion: false, optFloatNext: false } });
  await tick(w, 80);
  w.MapleLanternNative.refresh();
  await tick(w, 250);
  const doc = w.document;
  const btn = doc.querySelector("button.ml-continue");
  assert.equal(btn.getAttribute("data-ml-combat-next"), "1");
  assert.equal(btn.getAttribute("data-ml-next-float"), null, "关闭开关时不能悬浮");
  assert.equal(doc.querySelector("button[data-ml-combat-next]").textContent.trim(), "(1) 继续");
  assert.equal(doc.querySelectorAll("[data-ml-combat-next='1']").length, 1, "自由/战斗菜单不能被误标成继续");
});

test("自由移动继续按钮默认开启：可拖动并记住位置，误触点击被拦截，刷新后恢复位置", async () => {
  const extra = "<div id='next'><a class='macro-link' data-passage='Next'>(1) 继续</a></div>";
  const { w } = createEnv({
    html: combatHtml(extra),
    seed: { v: 1, lang: "zh", motion: false }
  });
  w.localStorage.removeItem("MapleLantern.nextPos.v1");
  await tick(w, 80);
  w.MapleLanternNative.refresh();
  await tick(w, 250);
  const doc = w.document;
  const a = doc.querySelector("#next a[data-ml-combat-next='1']");
  assert.ok(a, "#next 内的继续链接必须命中");
  assert.equal(a.getAttribute("data-ml-next-float"), "1");
  assert.equal(doc.getElementById("next").getAttribute("data-ml-combat-next-wrap"), "1", "#next 独占时要给外层整行标记");

  let clicked = 0;
  a.addEventListener("click", (e) => { e.preventDefault(); clicked++; });
  a.dispatchEvent(new w.MouseEvent("mousedown", { bubbles: true, button: 0, clientX: 700, clientY: 500 }));
  doc.dispatchEvent(new w.MouseEvent("mousemove", { bubbles: true, clientX: 560, clientY: 360 }));
  doc.dispatchEvent(new w.MouseEvent("mouseup", { bubbles: true, clientX: 560, clientY: 360 }));
  const pos = JSON.parse(w.localStorage.getItem("MapleLantern.nextPos.v1"));
  assert.ok(pos && typeof pos.x === "number" && typeof pos.y === "number", "拖动结束要写入位置");
  assert.equal(a.style.getPropertyValue("--ml-next-x"), Math.round(pos.x) + "px");
  assert.equal(a.style.getPropertyValue("--ml-next-y"), Math.round(pos.y) + "px");

  a.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
  assert.equal(clicked, 0, "刚拖完的 click 是误触，必须屏蔽");
  await tick(w, 500);
  a.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
  assert.equal(clicked, 1, "超过误触保护窗口后恢复正常点击");

  /* 模拟战斗下一轮 DOM 重建：新节点没有内联样式，refresh 后要按记忆位置恢复。 */
  const fresh = doc.querySelector("#next a");
  fresh.removeAttribute("style");
  fresh.removeAttribute("data-ml-combat-next");
  w.MapleLanternNative.refresh();
  await tick(w, 120);
  assert.equal(fresh.getAttribute("data-ml-combat-next"), "1");
  assert.equal(fresh.style.getPropertyValue("--ml-next-x"), Math.round(pos.x) + "px", "重渲染后要回到保存的 x");
  assert.equal(fresh.style.getPropertyValue("--ml-next-y"), Math.round(pos.y) + "px", "重渲染后要回到保存的 y");
});

test("开关页：战斗继续按钮拖动默认开启；关闭后撤销并持久化；复位位置清空存储", async () => {
  const extra = "<div id='next'><a class='macro-link' data-passage='Next'>(1) 继续</a></div>";
  const { w } = createEnv({ html: combatHtml(extra) });
  await tick(w, 80);
  w.localStorage.setItem("MapleLantern.nextPos.v1", JSON.stringify({ x: 40, y: 60 }));
  w.MapleLanternNative.refresh();
  await tick(w, 120);
  const doc = w.document;
  assert.equal(doc.querySelector("#next a").getAttribute("data-ml-next-float"), "1", "默认开启时立即悬浮");
  assert.equal(doc.querySelector("#next a").style.getPropertyValue("--ml-next-x"), "40px");

  w.MapleLantern.open();
  doc.querySelector('[data-tab="switches"]').click();
  const sw = doc.querySelector('[data-opt-key="optFloatNext"] .ml-switch');
  assert.equal(sw.getAttribute("aria-checked"), "true");
  sw.click();
  await tick(w, 160);
  assert.equal(sw.getAttribute("aria-checked"), "false");
  assert.equal(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).optFloatNext, false);
  assert.equal(doc.querySelector("#next a").getAttribute("data-ml-next-float"), null, "关闭开关后当前战斗页立即撤销悬浮");
  sw.click();
  await tick(w, 160);
  assert.equal(sw.getAttribute("aria-checked"), "true");
  const floated = doc.querySelector("#next a");
  assert.equal(floated.getAttribute("data-ml-next-float"), "1", "重新打开后当前战斗页立即生效");
  assert.equal(floated.style.getPropertyValue("--ml-next-x"), "40px");

  doc.querySelector('[data-opt-key="optFloatNext"] .ml-next-reset').click();
  await tick(w, 160);
  assert.equal(w.localStorage.getItem("MapleLantern.nextPos.v1"), null, "复位位置要清掉记忆");
  const after = doc.querySelector("#next a");
  assert.equal(after.getAttribute("data-ml-next-float"), "1", "复位只清位置，不关掉拖动开关");
  assert.equal(after.style.getPropertyValue("--ml-next-x"), "", "复位后回到 CSS 默认落点");
});

test("独立外观移动端：物理屏宽或粗指针下也走抽屉贴底，不再按桌面浮窗悬空", async () => {
  const { w } = createEnv({ width: 700, height: 900, seed: { v: 1, lang: "zh", motion: false } });
  const root = w.document.getElementById("ml-root");
  w.MapleLantern.open();
  assert.equal(root.getAttribute("data-sheet"), "0", "基线：700×900 桌面视口是浮窗");
  w.MapleLantern.close();
  await tick(w, 50);

  Object.defineProperty(w.screen, "width", { configurable: true, value: 390 });
  w.MapleLantern.open();
  assert.equal(root.getAttribute("data-sheet"), "1", "物理屏宽 390 时即使本地视口算宽也要走抽屉");
  w.MapleLantern.close();
  await tick(w, 50);

  Object.defineProperty(w.screen, "width", { configurable: true, value: 1024 });
  w.matchMedia = (q) => ({ matches: /pointer:\s*coarse/.test(q), media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  w.MapleLantern.open();
  assert.equal(root.getAttribute("data-sheet"), "1", "粗指针设备同样走抽屉");
});

test("2.0.4 CSS 契约：加成卡片/战斗主按钮/移动端贴底/布景胶囊紧凑", () => {
  assert.match(CSS, /\.ml-option-effects \{[^}]*display: inline !important/);
  assert.equal(/\.ml-option-effects \{[^}]*grid-column: 1 \/ -1/.test(CSS), false, "加成提示不能独占第二行");
  assert.match(CSS, /\.ml-option-effect-item \+ \.ml-option-effect-item::before/);
  assert.match(CSS, /\.ml-option-group\[data-ml-option-plain="1"\] \{[^}]*grid-template-columns: minmax\(0, 1fr\) !important/);
  assert.match(CSS, /\[data-ml-combat-next="1"\][^{]*\{[^}]*min-height: calc\(31px \+ 21px \* var\(--mlc-font-scale, 1\)\)/);
  assert.match(CSS, /\[data-ml-next-float="1"\] \{[^}]*position: fixed !important/);
  assert.match(CSS, /a\.macro-link\[data-ml-option\]\[data-ml-combat-next="1"\]\[data-ml-next-float="1"\]/, "悬浮态需高优先级覆盖选项卡 width/margin，否则会被拉成整行");
  assert.match(CSS, /label\[data-ml-radio-row="1"\] > span:not\(:first-of-type\) \{[^}]*white-space: nowrap/, "难度列不能拆成两行");
  assert.match(CSS, /#listContainer label\[data-ml-radio-row="1"\]\[data-ml-radio-checked="1"\]/);
  assert.match(CSS, /#listContainer \[data-ml-radio-grid="1"\] label\[data-ml-radio-row="1"\] > span:first-of-type \{[^}]*white-space: normal/);

  assert.match(STYLE, /@media \(max-width: 600px\) \{ #ml-root \.ml-panel \{[^}]*bottom: 0 !important/);
  assert.match(STYLE, /@media \(max-width: 600px\) \{ #ml-root \.ml-panel \{[^}]*max-height: calc\(var\(--ml-vh, 100vh\) \* \.88\) !important/);

  const coarse = DECO.match(/@media \(pointer: coarse\), \(hover: none\) \{(.*)$/);
  assert.ok(coarse, "缺少触屏媒体查询块");
  assert.equal(/\.ml-deco-chip \{[^}]*min-height: 44px/.test(DECO), false, "地点胶囊不能再被触屏规则撑到 44px");
  assert.equal(/\.ml-deco-chip-x \{[^}]*min-height: 44px/.test(DECO), false, "× 不能再被撑成 44px 巨块");
  assert.match(DECO, /\.ml-deco-chip \{ min-height: 30px; padding: 3px 10px; \}/);
  assert.match(DECO, /\.ml-deco-chip-x::after \{ content: ""; position: absolute; inset: -10px; border-radius: 50%; \}/);
});
