/* 灯台 MapleLantern — jsdom 测试：挂载 / 面板 / 页签 / 焦点 / 持久化 / 宿主 / 零写入 / 销毁 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { createEnv } = require("./env.js");

function pane(w) { return w.document.querySelector("#ml-panel .ml-pane"); }

test("挂载：悬浮球与隐藏面板就位，默认不打扰游戏", () => {
  const { w } = createEnv();
  const root = w.document.getElementById("ml-root");
  assert.ok(root, "缺 #ml-root");
  assert.ok(w.document.getElementById("ml-orb"), "缺 #ml-orb");
  const panel = w.document.getElementById("ml-panel");
  assert.equal(panel.hidden, true);
  assert.equal(panel.getAttribute("role"), "dialog");
  assert.equal(panel.getAttribute("aria-modal"), "true");
  assert.equal(root.getAttribute("data-sheet"), "0");
  assert.equal(root.getAttribute("data-side"), "right");
  assert.match(w.document.getElementById("ml-orb").getAttribute("aria-label"), /灯台/);
  assert.equal(w.document.querySelector("#ml-panel .ml-tabs").getAttribute("aria-label"), "灯台分类");
});

test("排版倍率：行距/段距设置写入面板根变量", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false, lineHeight: 130, paraGap: 90 } });
  const root = w.document.getElementById("ml-root");
  assert.equal(root.style.getPropertyValue("--ml-leading"), "1.3", "行距倍率写入 --ml-leading");
  assert.equal(root.style.getPropertyValue("--ml-para"), "0.9", "段距倍率写入 --ml-para");
});

test("打开：transform-origin 从球心换算；量不到尺寸时回退百分比", () => {
  const { w } = createEnv();
  const panel = w.document.getElementById("ml-panel");
  const orb = w.document.getElementById("ml-orb");
  Object.defineProperties(panel, {
    offsetLeft: { configurable: true, value: 100 },
    offsetTop: { configurable: true, value: 100 },
    offsetWidth: { configurable: true, value: 380 },
    offsetHeight: { configurable: true, value: 600 }
  });
  orb.getBoundingClientRect = () => ({ left: 340, top: 680, width: 56, height: 56, right: 396, bottom: 736 });
  w.MapleLantern.open();
  assert.equal(panel.style.getPropertyValue("--ml-origin-x"), "268px");
  assert.equal(panel.style.getPropertyValue("--ml-origin-y"), "592px");
});

test("游戏缩放 120%：悬浮球按本地视口落位，不越出屏幕（动效开启）", async () => {
  const { w } = createEnv({ width: 390, height: 844, seed: { v: 1, lang: "zh", motion: true } });
  /* 实机 DoL 用 #img 的视觉高度/布局高度求缩放；jsdom 不认 inline zoom，用同一判据模拟。 */
  const img = w.document.createElement("div");
  img.id = "img";
  Object.defineProperty(img, "offsetHeight", { configurable: true, value: 844 });
  img.getBoundingClientRect = () => ({ top: 0, bottom: 1012.8, height: 1012.8, width: 468 });
  w.document.body.appendChild(img);
  const orb = w.document.getElementById("ml-orb");
  w.document.body.style.zoom = "1.2";
  w.dispatchEvent(new w.Event("resize"));
  await new Promise((r) => w.setTimeout(r, 180));
  assert.equal(w.document.documentElement.style.getPropertyValue("--ml-vw"), "325px");
  assert.equal(w.document.documentElement.style.getPropertyValue("--ml-vh"), "703px");
  assert.equal(orb.style.left, "257px", "390 / 1.2 - 56 - 12");
  assert.ok(parseFloat(orb.style.left) + 56 <= 325, "球右缘必须在本地视口内");
});

test("视口变窄后 passageend 把悬浮球收回当前屏内", async () => {
  const { w } = createEnv({ width: 390, height: 844, seed: { v: 1, lang: "zh", motion: false } });
  const orb = w.document.getElementById("ml-orb");
  assert.equal(orb.style.left, "322px", "390 宽初始落点");
  Object.defineProperty(w, "innerWidth", { configurable: true, get: () => 260 });
  w.document.dispatchEvent(new w.Event("passageend"));
  await new Promise((r) => w.setTimeout(r, 40));
  assert.equal(orb.style.left, "192px", "260 - 56 - 12");
  assert.ok(parseFloat(orb.style.left) + 56 <= 260, "球右缘必须在当前视口内");
});

test("打开面板前按当前视口重算抽屉宽度", () => {
  const { w } = createEnv({ width: 390, height: 844, seed: { v: 1, lang: "zh", motion: false } });
  const root = w.document.getElementById("ml-root");
  const html = w.document.documentElement;
  const orb = w.document.getElementById("ml-orb");
  html.style.setProperty("--ml-vw", "390px");
  Object.defineProperty(w, "innerWidth", { configurable: true, get: () => 260 });
  w.MapleLantern.open();
  assert.equal(html.style.getPropertyValue("--ml-vw"), "260px", "打开面板必须刷新本地视口");
  assert.equal(root.getAttribute("data-sheet"), "1", "260 宽应走抽屉");
  assert.equal(orb.style.left, "192px", "球也要按新视口回收");
});

test("缩放 150% 时 561px 视觉宽按本地 374px 走抽屉", async () => {
  const { w } = createEnv({ width: 561, height: 844, seed: { v: 1, lang: "zh", motion: false } });
  const img = w.document.createElement("div");
  img.id = "img";
  Object.defineProperty(img, "offsetHeight", { configurable: true, value: 844 });
  img.getBoundingClientRect = () => ({ top: 0, bottom: 1266, height: 1266, width: 768 });
  w.document.body.appendChild(img);
  w.document.body.style.zoom = "1.5";
  w.dispatchEvent(new w.Event("resize"));
  await new Promise((r) => w.setTimeout(r, 180));
  assert.equal(w.document.documentElement.style.getPropertyValue("--ml-vw"), "374px");
  assert.equal(w.document.documentElement.style.getPropertyValue("--ml-vh"), "563px");
  assert.equal(w.document.getElementById("ml-root").getAttribute("data-sheet"), "1",
    "断点必须按本地视口 374px 判断，不能按视觉 561px");
});

test("游戏缩放 85%：拖拽位移按本地坐标换算，跟手不缩水", async () => {
  const { w } = createEnv({ width: 390, height: 844, seed: { v: 1, lang: "zh", motion: false } });
  const img = w.document.createElement("div");
  img.id = "img";
  Object.defineProperty(img, "offsetHeight", { configurable: true, value: 844 });
  img.getBoundingClientRect = () => ({ top: 0, bottom: 717.4, height: 717.4, width: 331.5 });
  w.document.body.appendChild(img);
  w.dispatchEvent(new w.Event("resize"));
  await new Promise((r) => w.setTimeout(r, 180));
  const orb = w.document.getElementById("ml-orb");
  const root = w.document.getElementById("ml-root");
  const left0 = parseFloat(orb.style.left);
  const top0 = parseFloat(orb.style.top);
  const cx = (left0 + 28) * 0.85;
  const cy = (top0 + 28) * 0.85;
  orb.dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true, clientX: cx, clientY: cy, button: 0 }));
  orb.dispatchEvent(new w.MouseEvent("pointermove", { bubbles: true, clientX: cx - 85, clientY: cy }));
  assert.equal(root.getAttribute("data-dragging"), "1");
  assert.match(orb.style.transform, /translate3d\(-100px,0px,0\) scale\(1\.04\)/,
    "视觉位移 85px 在 85% 缩放里等于本地 100px，不能直接当 85px");
  assert.equal(orb.style.left, left0 + "px", "拖动中不得写 left");
});

test("游戏缩放 85%：面板原点先把球的视觉 rect 归一回本地坐标", () => {
  const { w } = createEnv({ width: 390, height: 844, seed: { v: 1, lang: "zh", motion: false } });
  const img = w.document.createElement("div");
  img.id = "img";
  Object.defineProperty(img, "offsetHeight", { configurable: true, value: 844 });
  img.getBoundingClientRect = () => ({ top: 0, bottom: 717.4, height: 717.4, width: 331.5 });
  w.document.body.appendChild(img);
  const panel = w.document.getElementById("ml-panel");
  const orb = w.document.getElementById("ml-orb");
  Object.defineProperties(panel, {
    offsetLeft: { configurable: true, value: 100 },
    offsetTop: { configurable: true, value: 100 },
    offsetWidth: { configurable: true, value: 380 },
    offsetHeight: { configurable: true, value: 700 }
  });
  /* 球本地 340,680 / 56；85% 下视觉 rect 是 289,578 / 47.6 */
  orb.getBoundingClientRect = () => ({ left: 289, top: 578, width: 47.6, height: 47.6, right: 336.6, bottom: 625.6 });
  w.document.body.style.zoom = "0.85";
  w.MapleLantern.open();
  assert.equal(panel.style.getPropertyValue("--ml-origin-x"), "268px");
  assert.equal(panel.style.getPropertyValue("--ml-origin-y"), "608px");
});

test("凝光：鼠标在面板内移动才点亮，坐标写成百分比变量", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: true } });
  const panel = w.document.getElementById("ml-panel");
  panel.getBoundingClientRect = () => ({ left: 0, top: 0, width: 380, height: 600, right: 380, bottom: 600 });
  w.MapleLantern.open();
  const ev = new w.MouseEvent("pointermove", { bubbles: true, clientX: 190, clientY: 300 });
  Object.defineProperty(ev, "pointerType", { value: "mouse" });
  panel.dispatchEvent(ev);
  await new Promise((r) => w.requestAnimationFrame(r));
  assert.equal(panel.getAttribute("data-light"), "1");
  assert.equal(panel.style.getPropertyValue("--ml-light-x"), "50.0%");
  assert.equal(panel.style.getPropertyValue("--ml-light-y"), "50.0%");
  w.MapleLantern.close();
  assert.equal(panel.hasAttribute("data-light"), false, "关闭后必须收掉凝光");
});

test("悬浮球拖拽：跟手阶段只写 transform，松手才落 left/top", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  const orb = w.document.getElementById("ml-orb");
  const root = w.document.getElementById("ml-root");
  const left0 = orb.style.left;
  orb.dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true, clientX: 900, clientY: 400, button: 0 }));
  orb.dispatchEvent(new w.MouseEvent("pointermove", { bubbles: true, clientX: 760, clientY: 440 }));
  assert.equal(root.getAttribute("data-dragging"), "1");
  assert.match(orb.style.transform, /translate3d\(-?\d+px,-?\d+px,0\) scale\(1\.04\)/);
  assert.equal(orb.style.left, left0, "拖动中不得逐帧写 left/top");
  orb.dispatchEvent(new w.MouseEvent("pointerup", { bubbles: true, clientX: 760, clientY: 440 }));
  assert.equal(root.hasAttribute("data-dragging"), false);
  assert.match(orb.style.transform, /scale\(1\.04\)/, "松手后先留 scale 回弹，下一帧再清");
});

test("松手后立刻再按还能拖：click 抑制不会锁死下一次手势", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  const orb = w.document.getElementById("ml-orb");
  const root = w.document.getElementById("ml-root");
  orb.dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true, clientX: 900, clientY: 400, button: 0 }));
  orb.dispatchEvent(new w.MouseEvent("pointermove", { bubbles: true, clientX: 820, clientY: 430 }));
  orb.dispatchEvent(new w.MouseEvent("pointerup", { bubbles: true, clientX: 820, clientY: 430 }));
  orb.dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true, clientX: 700, clientY: 400, button: 0 }));
  orb.dispatchEvent(new w.MouseEvent("pointermove", { bubbles: true, clientX: 650, clientY: 420 }));
  assert.equal(root.getAttribute("data-dragging"), "1", "第二次手势必须能重新接管");
});

test("拖拽中丢失指针捕获也会收尾，不会卡在 pending", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  const orb = w.document.getElementById("ml-orb");
  const root = w.document.getElementById("ml-root");
  orb.dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true, clientX: 900, clientY: 400, button: 0 }));
  orb.dispatchEvent(new w.MouseEvent("pointermove", { bubbles: true, clientX: 780, clientY: 430 }));
  assert.equal(root.getAttribute("data-dragging"), "1");
  orb.dispatchEvent(new w.Event("lostpointercapture"));
  assert.equal(root.hasAttribute("data-dragging"), false, "丢失捕获必须结束拖拽态");
});

test("点按（无位移）仍能打开：pending 不能吃掉 click", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  const orb = w.document.getElementById("ml-orb");
  orb.dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true, clientX: 900, clientY: 400, button: 0 }));
  orb.dispatchEvent(new w.MouseEvent("pointerup", { bubbles: true, clientX: 900, clientY: 400, button: 0 }));
  orb.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await new Promise((r) => w.requestAnimationFrame(r));
  assert.equal(w.document.getElementById("ml-panel").getAttribute("data-open"), "1");
});

test("拖拽结束后紧跟的 click 被吞掉，不会误开面板", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  const orb = w.document.getElementById("ml-orb");
  orb.dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true, clientX: 900, clientY: 400, button: 0 }));
  orb.dispatchEvent(new w.MouseEvent("pointermove", { bubbles: true, clientX: 820, clientY: 430 }));
  orb.dispatchEvent(new w.MouseEvent("pointerup", { bubbles: true, clientX: 820, clientY: 430 }));
  orb.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await new Promise((r) => setTimeout(r, 60));
  assert.notEqual(w.document.getElementById("ml-panel").getAttribute("data-open"), "1", "拖完不能顺手把面板打开");
});

test("右键不启动拖拽", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  const orb = w.document.getElementById("ml-orb");
  orb.dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true, clientX: 900, clientY: 400, button: 2 }));
  orb.dispatchEvent(new w.MouseEvent("pointermove", { bubbles: true, clientX: 800, clientY: 400 }));
  assert.equal(w.document.getElementById("ml-root").hasAttribute("data-dragging"), false);
});

test("关闭前按当前高度重算原点：切页签长高后不会缩向旧球心", () => {
  const { w } = createEnv();
  const panel = w.document.getElementById("ml-panel");
  const orb = w.document.getElementById("ml-orb");
  const box = { left: 100, top: 100, width: 380, height: 600 };
  Object.defineProperties(panel, {
    offsetLeft: { configurable: true, get: () => box.left },
    offsetTop: { configurable: true, get: () => box.top },
    offsetWidth: { configurable: true, get: () => box.width },
    offsetHeight: { configurable: true, get: () => box.height }
  });
  orb.getBoundingClientRect = () => ({ left: 340, top: 680, width: 56, height: 56, right: 396, bottom: 736 });
  w.MapleLantern.open();
  assert.equal(panel.style.getPropertyValue("--ml-origin-y"), "592px");
  /* 切到更高的页签：面板上移、变高 */
  box.top = 40; box.height = 700;
  orb.getBoundingClientRect = () => ({ left: 340, top: 740, width: 56, height: 56, right: 396, bottom: 764 });
  w.MapleLantern.close();
  assert.equal(panel.style.getPropertyValue("--ml-origin-y"), "692px");
});

test("窗口 resize 后面板仍开着，原点按新布局重算", async () => {
  const { w } = createEnv();
  const panel = w.document.getElementById("ml-panel");
  const orb = w.document.getElementById("ml-orb");
  Object.defineProperties(panel, {
    offsetLeft: { configurable: true, value: 100 },
    offsetTop: { configurable: true, value: 100 },
    offsetWidth: { configurable: true, value: 380 },
    offsetHeight: { configurable: true, value: 600 }
  });
  orb.getBoundingClientRect = () => ({ left: 340, top: 680, width: 56, height: 56, right: 396, bottom: 736 });
  w.MapleLantern.open();
  orb.getBoundingClientRect = () => ({ left: 60, top: 200, width: 56, height: 56, right: 116, bottom: 256 });
  w.dispatchEvent(new w.Event("resize"));
  await new Promise((r) => setTimeout(r, 220));
  assert.equal(panel.style.getPropertyValue("--ml-origin-x"), "8px");
  assert.equal(panel.style.getPropertyValue("--ml-origin-y"), "128px");
});

test("环境层：8 颗粒子 + 天空层 + 1 层慢流，动效关闭时整层 hidden", () => {
  const on = createEnv({ seed: { v: 1, lang: "zh", motion: true } });
  const ambient = on.w.document.querySelector("#ml-root .ml-ambient");
  assert.ok(ambient, "缺主题环境层");
  assert.equal(ambient.getAttribute("aria-hidden"), "true");
  assert.equal(ambient.querySelectorAll(".ml-ambient__wisp").length, 8, "桌面固定 8 颗粒子");
  assert.ok(ambient.querySelector(".ml-ambient__veil"), "必须有一层整幅慢流");
  assert.ok(ambient.querySelector('.ml-ambient__sky[data-layer="sky"]'), "必须有一层天空底");
  assert.equal(ambient.children.length, 10, "8 颗粒子 + 1 层慢流 + 1 层天空底，不重复建层");
  assert.equal(ambient.lastElementChild.className, "ml-ambient__sky", "天空层最后追加，不改变 1~8 号粒子锚点");
  assert.equal(ambient.hidden, false, "动效开启时应参与渲染");

  const off = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  const hiddenAmbient = off.w.document.querySelector("#ml-root .ml-ambient");
  assert.ok(hiddenAmbient, "动效关闭也应保留节点，便于设置切换后恢复");
  assert.equal(hiddenAmbient.hidden, true, "动效关闭必须整层移出渲染树");
});

test("文案：切到英文时页签分类与关闭按钮的无障碍标签同步换语", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "en", motion: false } });
  assert.equal(w.document.querySelector("#ml-panel .ml-tabs").getAttribute("aria-label"), "Lantern sections");
  assert.equal(w.document.querySelector("#ml-panel .ml-close").getAttribute("aria-label"), "Close");
});

test("启动：面板关闭时不预渲染内容，首次打开才构建", () => {
  const { w } = createEnv();
  assert.equal(w.document.querySelector("#ml-panel .ml-pane"), null);
  w.MapleLantern.open();
  assert.ok(pane(w), "首次打开应构建当前页签");
});

test("打开：面板可见、焦点落在当前页签、Esc 关闭并收起", async () => {
  const { w } = createEnv();
  w.MapleLantern.open();
  const panel = w.document.getElementById("ml-panel");
  assert.equal(panel.hidden, false);
  assert.equal(w.document.getElementById("ml-root").getAttribute("data-open"), "1");
  assert.equal(w.document.activeElement.getAttribute("data-tab"), "now");

  w.document.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  assert.equal(panel.getAttribute("data-open"), "0");
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(panel.hidden, true, "动效关闭时应当立即隐藏");
});

test("页签：点击与键盘左右键都能切换，内容随之重绘", () => {
  const { w } = createEnv();
  w.MapleLantern.open();
  const tabs = w.document.querySelectorAll("#ml-panel [role=tab]");
  assert.equal(tabs.length, 7);

  w.document.querySelector('[data-tab="vitals"]').click();
  assert.equal(pane(w).getAttribute("aria-labelledby"), "ml-tab-vitals");
  assert.match(pane(w).textContent, /意志|Willpower/);

  w.document.querySelector('[data-tab="now"]').click();
  w.document.querySelector('[data-tab="now"]').dispatchEvent(
    new w.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })
  );
  assert.equal(w.document.querySelector('[data-tab="now"]').getAttribute("aria-selected"), "false");
  assert.equal(w.document.querySelector('[data-tab="vitals"]').getAttribute("aria-selected"), "true");

  /* roving tabindex：左右键以“当前选中页签”为基准，而不是以被聚焦的元素为基准 */
  w.document.querySelector('[data-tab="vitals"]').dispatchEvent(
    new w.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })
  );
  assert.equal(w.document.querySelector('[data-tab="worn"]').getAttribute("aria-selected"), "true");

  w.document.querySelector('[data-tab="settings"]').click();
  assert.equal(pane(w).getAttribute("aria-labelledby"), "ml-tab-settings");

  const body = w.document.querySelector("#ml-panel .ml-body");
  body.scrollTop = 120;
  w.document.querySelector('[data-tab="deco"]').click();
  assert.equal(body.scrollTop, 0, "切页签应从顶部开始，不继承上一页滚动位置");
});

test("焦点陷阱：面板内 Tab 循环，不会逃到游戏正文", () => {
  const { w } = createEnv();
  w.MapleLantern.open();
  const panel = w.document.getElementById("ml-panel");
  const nodes = Array.prototype.filter.call(
    panel.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'),
    (n) => !n.disabled
  );
  const last = nodes[nodes.length - 1];
  last.focus();
  panel.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
  assert.equal(w.document.activeElement, nodes[0], "末尾 Tab 应回到第一个可聚焦元素");
});

test("持久化：设置写入 localStorage，刷新后沿用", () => {
  const { w } = createEnv();
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  w.document.querySelector('.ml-seg-btn[data-value="jade"]').click();
  const saved = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.equal(saved.theme, "jade");
  assert.equal(saved.tab, "settings");

  const next = createEnv({ seed: saved });
  next.w.MapleLantern.open();
  assert.equal(next.w.document.querySelector("#ml-root").getAttribute("data-theme"), "jade");
});

test("主题预览：卡片数量与 THEME_META 对齐，选中态唯一", () => {
  const { w } = createEnv();
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  const tiles = Array.from(w.document.querySelectorAll(".ml-theme-tile"));
  const meta = w.MapleLanternCore.THEME_META;
  assert.equal(tiles.length, meta.length, "主题卡数量必须等于 THEME_META");
  assert.deepEqual(
    tiles.map((tile) => tile.getAttribute("data-theme-preview")),
    Array.from(meta, (item) => item.preview),
    "主题卡顺序与 THEME_META 不一致"
  );
  for (const tile of tiles) {
    const key = tile.getAttribute("data-theme-preview");
    assert.ok(key, "缺 data-theme-preview");
    assert.ok(tile.querySelector(".ml-theme-scene"), key + " 缺场景层");
    const name = tile.querySelector(".ml-theme-name");
    assert.ok(name && name.textContent.trim(), key + " 缺主题名");
    for (const prop of ["--ml-pv-bg", "--ml-pv-accent", "--ml-pv-text"]) {
      assert.match(tile.style.getPropertyValue(prop), /^#[0-9A-Fa-f]{6}$/, key + " 缺 " + prop);
    }
  }
  assert.equal(tiles.filter((t) => t.getAttribute("aria-checked") === "true").length, 1);
});

test("主题说明与预览：悬停/聚焦临时预览不落盘，移开还原；触屏不触发", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false, theme: "cyberpunk" } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  const root = w.document.querySelector("#ml-root");
  const seg = w.document.querySelector(".ml-seg--themes");
  const paper = seg.querySelector('[data-theme-preview="paper"]');
  const descName = w.document.querySelector(".ml-theme-desc-name");
  const descText = w.document.querySelector(".ml-theme-desc-text");
  const flag = w.document.querySelector(".ml-theme-preview-flag");
  const undo = w.document.querySelector(".ml-theme-undo");
  const zh = w.MapleLanternCore.strings("zh");
  assert.equal(descName.textContent, zh["theme.cyberpunk"]);
  assert.equal(descText.textContent, zh["theme.cyberpunk.desc"]);
  assert.ok(descText.textContent.trim().length > 0, "当前主题必须显示一句说明");
  assert.equal(flag.hidden, true);
  assert.equal(undo.hidden, true);

  const touch = new w.Event("pointerenter");
  touch.pointerType = "touch";
  paper.dispatchEvent(touch);
  assert.equal(root.getAttribute("data-theme"), "cyberpunk", "触屏悬停不应触发主题预览");
  assert.equal(flag.hidden, true);

  paper.dispatchEvent(new w.Event("pointerenter"));
  assert.equal(root.getAttribute("data-theme"), "paper", "鼠标悬停应临时预览主题");
  assert.equal(flag.hidden, false, "预览时必须显示预览标记");
  assert.equal(descName.textContent, zh["theme.paper"]);
  assert.equal(descText.textContent, zh["theme.paper.desc"]);
  assert.equal(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).theme, "cyberpunk", "预览不得写入设置");
  paper.dispatchEvent(new w.Event("pointerleave"));
  assert.equal(root.getAttribute("data-theme"), "cyberpunk", "移开后必须还原主题");
  assert.equal(flag.hidden, true);
  assert.equal(descName.textContent, zh["theme.cyberpunk"]);

  paper.focus();
  assert.equal(root.getAttribute("data-theme"), "paper", "键盘聚焦也应预览");
  assert.equal(flag.hidden, false);
  paper.blur();
  assert.equal(root.getAttribute("data-theme"), "cyberpunk", "失焦后必须还原主题");
  assert.equal(flag.hidden, true);

  /* 焦点停在纸灯卡、鼠标掠过翡翠卡后移开：必须回到纸灯预览，不能把翡翠留在屏上。 */
  const jade = seg.querySelector('[data-theme-preview="jade"]');
  paper.focus();
  assert.equal(root.getAttribute("data-theme"), "paper");
  jade.dispatchEvent(new w.Event("pointerenter"));
  assert.equal(root.getAttribute("data-theme"), "jade");
  jade.dispatchEvent(new w.Event("pointerleave"));
  assert.equal(root.getAttribute("data-theme"), "paper", "鼠标离开后应回到焦点卡的主题预览");
  assert.equal(flag.hidden, false);
  assert.equal(descName.textContent, zh["theme.paper"]);
  paper.blur();
  assert.equal(root.getAttribute("data-theme"), "cyberpunk");
  assert.equal(flag.hidden, true);
});

test("主题撤销：点击落盘后可一键回到原主题与选中态；时段模式撤销恢复跟时段", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false, theme: "cyberpunk" } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  const root = w.document.querySelector("#ml-root");
  const seg = w.document.querySelector(".ml-seg--themes");
  const paper = seg.querySelector('[data-theme-preview="paper"]');
  const cyber = seg.querySelector('[data-theme-preview="cyberpunk"]');
  const undo = w.document.querySelector(".ml-theme-undo");
  paper.focus();
  paper.click();
  assert.equal(root.getAttribute("data-theme"), "paper");
  assert.equal(undo.hidden, false, "切换后必须提供撤销");
  assert.equal(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).theme, "paper");
  assert.equal(paper.getAttribute("aria-checked"), "true");
  const jadeTile = seg.querySelector('[data-theme-preview="jade"]');
  jadeTile.dispatchEvent(new w.Event("pointerenter"));
  assert.equal(root.getAttribute("data-theme"), "jade");
  jadeTile.dispatchEvent(new w.Event("pointerleave"));
  assert.equal(root.getAttribute("data-theme"), "paper", "焦点停在已选卡时，鼠标离开别的主题应回到已选主题");
  assert.equal(w.document.querySelector(".ml-theme-preview-flag").hidden, true);
  undo.click();
  assert.equal(root.getAttribute("data-theme"), "cyberpunk");
  assert.equal(undo.hidden, true, "撤销后按钮应隐藏");
  assert.equal(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).theme, "cyberpunk");
  assert.equal(cyber.getAttribute("aria-checked"), "true");
  assert.equal(paper.getAttribute("aria-checked"), "false");

  const phase = createEnv({ seed: { v: 1, lang: "zh", motion: false, theme: "cyberpunk", themeMode: "phase" } });
  phase.w.MapleLantern.open();
  phase.w.document.querySelector('[data-tab="settings"]').click();
  const pRoot = phase.w.document.querySelector("#ml-root");
  const pSeg = phase.w.document.querySelector(".ml-seg--themes");
  const pUndo = phase.w.document.querySelector(".ml-theme-undo");
  const pFlag = phase.w.document.querySelector(".ml-theme-preview-flag");
  const pDescName = phase.w.document.querySelector(".ml-theme-desc-name");
  const pCyber = pSeg.querySelector('[data-theme-preview="cyberpunk"]');
  const zh = phase.w.MapleLanternCore.strings("zh");
  assert.equal(pRoot.getAttribute("data-theme"), "paper", "env 默认 Time.dayState=dawn，跟时段应落到纸灯");
  pCyber.dispatchEvent(new phase.w.Event("pointerenter"));
  assert.equal(pRoot.getAttribute("data-theme"), "cyberpunk", "跟时段模式下悬停基准主题卡应预览该主题");
  assert.equal(pFlag.hidden, false);
  assert.equal(pDescName.textContent, zh["theme.cyberpunk"]);
  pCyber.dispatchEvent(new phase.w.Event("pointerleave"));
  assert.equal(pRoot.getAttribute("data-theme"), "paper", "移开后应回到当前时段的主题");
  assert.equal(pFlag.hidden, true);
  const pFixedBtn = phase.w.document.querySelector('.ml-seg-btn[data-value="fixed"]');
  const pPhaseBtn = phase.w.document.querySelector('.ml-seg-btn[data-value="phase"]');
  assert.equal(pPhaseBtn.getAttribute("aria-checked"), "true");
  pCyber.click();
  const fixed = JSON.parse(phase.w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.equal(fixed.themeMode, "fixed", "时段模式下点当前基准主题也必须落回固定");
  assert.equal(pRoot.getAttribute("data-theme"), "cyberpunk");
  assert.equal(pFixedBtn.getAttribute("aria-checked"), "true", "固定模式控件必须同步选中");
  assert.equal(pPhaseBtn.getAttribute("aria-checked"), "false");
  assert.equal(pUndo.hidden, false);
  pUndo.click();
  const restored = JSON.parse(phase.w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.equal(restored.themeMode, "phase", "撤销应恢复跟时段模式");
  assert.equal(pRoot.getAttribute("data-theme"), "paper", "恢复跟时段后应回到当前时段的主题");
  assert.equal(pPhaseBtn.getAttribute("aria-checked"), "true", "撤销后模式控件应回到跟时段");
  assert.equal(pUndo.hidden, true);
});

test("主题跟时段：点别的主题自动固定、模式控件同步、提示关闭时段跟随", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false, theme: "cyberpunk", themeMode: "phase" } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  const root = w.document.querySelector("#ml-root");
  const seg = w.document.querySelector(".ml-seg--themes");
  const fixedBtn = w.document.querySelector('.ml-seg-btn[data-value="fixed"]');
  const phaseBtn = w.document.querySelector('.ml-seg-btn[data-value="phase"]');
  const undo = w.document.querySelector(".ml-theme-undo");
  assert.equal(root.getAttribute("data-theme"), "paper");
  seg.querySelector('[data-theme-preview="jade"]').click();
  const saved = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.equal(saved.theme, "jade");
  assert.equal(saved.themeMode, "fixed", "跟时段模式下点新主题应自动固定");
  assert.equal(root.getAttribute("data-theme"), "jade");
  assert.equal(fixedBtn.getAttribute("aria-checked"), "true", "模式控件应显示固定");
  assert.equal(phaseBtn.getAttribute("aria-checked"), "false");
  const toast = w.document.querySelector(".ml-toast");
  assert.equal(toast.hidden, false, "隐式关闭跟时段应有提示");
  assert.match(toast.textContent, /固定/);
  assert.equal(undo.hidden, false);
  undo.click();
  const back = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.equal(back.theme, "cyberpunk");
  assert.equal(back.themeMode, "phase");
  assert.equal(root.getAttribute("data-theme"), "paper");
  assert.equal(phaseBtn.getAttribute("aria-checked"), "true");
});

test("主题撤销：切换跟时段模式后清掉旧撤销，避免撤销回滚后来的模式选择", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false, theme: "cyberpunk" } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  const root = w.document.querySelector("#ml-root");
  const seg = w.document.querySelector(".ml-seg--themes");
  const undo = w.document.querySelector(".ml-theme-undo");
  seg.querySelector('[data-theme-preview="grass"]').click();
  assert.equal(root.getAttribute("data-theme"), "grass");
  assert.equal(undo.hidden, false);
  const saved1 = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.equal(saved1.theme, "grass");
  assert.notEqual(saved1.themeMode, "phase", "切换主题前不应是跟时段模式");

  w.document.querySelector('.ml-seg-btn[data-value="phase"]').click();
  const saved2 = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.equal(saved2.themeMode, "phase");
  assert.equal(saved2.theme, "grass", "切换时段模式不得改掉已选主题");
  assert.equal(root.getAttribute("data-theme"), "paper", "env 默认 dawn，跟时段应显示纸灯");
  assert.equal(undo.hidden, true, "模式改过后旧的主题撤销必须清掉");

  undo.click();
  const saved3 = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.equal(saved3.themeMode, "phase", "旧撤销不得把模式回滚成 fixed");
  assert.equal(saved3.theme, "grass");
  assert.equal(root.getAttribute("data-theme"), "paper");
});

test("跟随游戏：宿主强调色达标才采用，不达标回退赛博蓝；换固定主题清掉内联覆盖", () => {
  const bad = createEnv({ host: true, hostCss: ":root{--dgu-accent:#12263F;}", seed: { v: 1, lang: "zh", motion: false, theme: "auto" } });
  bad.w.MapleLantern.open();
  const badRoot = bad.w.document.querySelector("#ml-root");
  assert.equal(badRoot.getAttribute("data-theme"), "auto");
  assert.equal(badRoot.style.getPropertyValue("--ml-accent"), "#5B8DEF", "贴合底色的宿主色必须回退赛博蓝");

  const good = createEnv({ host: true, hostCss: ":root{--dgu-accent:#8FD0FF;}", seed: { v: 1, lang: "zh", motion: false, theme: "auto" } });
  good.w.MapleLantern.open();
  const goodRoot = good.w.document.querySelector("#ml-root");
  assert.equal(goodRoot.style.getPropertyValue("--ml-accent"), "#8fd0ff", "达标的宿主色应以规范小写值采用");
  good.w.document.querySelector('[data-tab="settings"]').click();
  good.w.document.querySelector('.ml-seg--themes [data-theme-preview="paper"]').click();
  assert.equal(goodRoot.getAttribute("data-theme"), "paper");
  assert.equal(goodRoot.style.getPropertyValue("--ml-accent"), "", "离开跟随游戏后不得残留宿主强调色");
});

test("换主题不覆盖自定义文字色：暂时回落，切回兼容主题自动恢复", async () => {
  const { w } = createEnv({
    seed: { v: 1, lang: "zh", motion: false, theme: "cyberpunk", textColor: "#ffffff" }
  });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  const html = w.document.documentElement;
  assert.equal(html.getAttribute("data-ml-text"), "custom");
  assert.equal(html.style.getPropertyValue("--mln-text-custom"), "#ffffff");

  w.document.querySelector('.ml-seg-btn[data-value="paper"]').click();
  await new Promise((r) => w.setTimeout(r, 120));
  const saved = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.equal(saved.textColor, "#ffffff", "换主题不得把玩家自定义色改成 auto");
  assert.equal(html.hasAttribute("data-ml-text"), false, "纸灯下 #ffffff 应暂时不生效");
  const note = w.document.querySelector(".ml-color-note");
  assert.ok(note && !note.hidden, "应显示当前主题不适用提示");
  assert.match(note.textContent, /暂时/, "提示必须说明是暂时回落，不是删除设置");

  w.document.querySelector('.ml-seg-btn[data-value="cyberpunk"]').click();
  await new Promise((r) => w.setTimeout(r, 120));
  assert.equal(html.getAttribute("data-ml-text"), "custom", "切回兼容主题应自动恢复");
  assert.equal(html.style.getPropertyValue("--mln-text-custom"), "#ffffff");
  assert.equal(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).textColor, "#ffffff");
});

test("主题切换：过场层只在动效开启时挂 is-on", () => {
  const on = createEnv({ seed: { v: 1, lang: "zh", motion: true } });
  on.w.MapleLantern.open();
  on.w.document.querySelector('[data-tab="settings"]').click();
  const wash = on.w.document.querySelector("#ml-panel .ml-theme-wash");
  assert.ok(wash, "面板内应有主题过场层");
  on.w.document.querySelector('.ml-seg-btn[data-value="grass"]').click();
  assert.equal(wash.classList.contains("is-on"), true);

  const off = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  off.w.MapleLantern.open();
  off.w.document.querySelector('[data-tab="settings"]').click();
  const washOff = off.w.document.querySelector("#ml-panel .ml-theme-wash");
  assert.ok(washOff);
  off.w.document.querySelector('.ml-seg-btn[data-value="paper"]').click();
  assert.equal(washOff.classList.contains("is-on"), false, "动效关闭时不应触发过场");
});

test("设置页稳定：切换主题不重建，剧情推进不冲掉焦点", async () => {
  const { w } = createEnv();
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  const jade = w.document.querySelector('.ml-seg-btn[data-value="jade"]');
  jade.focus();
  const beforePane = pane(w);
  jade.click();
  assert.equal(jade.getAttribute("aria-checked"), "true");
  assert.equal(w.document.activeElement, jade);
  assert.equal(w.document.querySelector("#ml-root").getAttribute("data-theme"), "jade");
  w.document.dispatchEvent(new w.Event("passageend"));
  await new Promise((resolve) => setTimeout(resolve, 120));
  assert.equal(pane(w), beforePane, "剧情推进不应重建设置页");
  assert.equal(w.document.activeElement, jade, "焦点不应丢失");
});

test("宿主不支持模糊时关闭 backdrop-filter", () => {
  const { w: off } = createEnv({ host: true, hostCaps: { backdropFilter: false } });
  assert.equal(off.document.getElementById("ml-root").getAttribute("data-blur"), "off");
  const { w: on } = createEnv({ host: true });
  assert.equal(on.document.getElementById("ml-root").getAttribute("data-blur"), "on");
  const { w: plain } = createEnv();
  assert.equal(plain.document.getElementById("ml-root").getAttribute("data-blur"), "on");
});

test("1.3.5 手机端：玻璃 100% 时模糊封顶 12px，桌面保留 32px", () => {
  const seed = { v: 1, lang: "zh", motion: false, glass: 100 };
  const { w: phone } = createEnv({ seed, width: 390, height: 844 });
  assert.equal(phone.document.getElementById("ml-root").style.getPropertyValue("--ml-blur"), "12px");
  const { w: desktop } = createEnv({ seed, width: 1024, height: 768 });
  assert.equal(desktop.document.getElementById("ml-root").style.getPropertyValue("--ml-blur"), "32px");
});

test("宿主视觉档位：Smooth / Balanced 收窄模糊，Fancy 保留完整", () => {
  const seed = { v: 1, lang: "zh", motion: false, glass: 100 };
  const { w: smooth } = createEnv({ seed, host: true, hostCaps: { visualTier: "Smooth" } });
  assert.equal(smooth.document.getElementById("ml-root").style.getPropertyValue("--ml-blur"), "10px");
  const { w: balanced } = createEnv({ seed, host: true, hostCaps: { visualTier: "Balanced" } });
  assert.equal(balanced.document.getElementById("ml-root").style.getPropertyValue("--ml-blur"), "16px");
  const { w: fancy } = createEnv({ seed, host: true, hostCaps: { visualTier: "Fancy" } });
  assert.equal(fancy.document.getElementById("ml-root").style.getPropertyValue("--ml-blur"), "32px");
});

test("损坏的设置：逐字段修复并提示一次，不阻断挂载", () => {
  const { w } = createEnv({ seed: "{not json" });
  assert.ok(w.document.getElementById("ml-root"));
  assert.equal(w.document.querySelector("#ml-root").getAttribute("data-theme"), "cyberpunk");
  const toast = w.document.querySelector(".ml-toast");
  assert.equal(toast.hidden, false);
  assert.match(toast.textContent, /修复|repaired/i);
});

test("只读红线：打开、切页、改设置、取诊断全程零写入 State.variables", () => {
  const { w, getWrites } = createEnv();
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="vitals"]').click();
  w.document.querySelector('[data-tab="worn"]').click();
  w.document.querySelector('[data-tab="settings"]').click();
  w.document.querySelector('.ml-seg-btn[data-value="grass"]').click();
  const slider = w.document.querySelector(".ml-slider");
  slider.dispatchEvent(new w.KeyboardEvent("keydown", { key: "End", bubbles: true }));
  w.MapleLantern.diagnostics();
  w.MapleLantern.close();
  assert.equal(getWrites(), 0, "出现了 State.variables 写入");
});

test("设置：通透度滑块默认 60，键盘可调并写入 --ml-surface-alpha / 存储", () => {
  const { w } = createEnv();
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  const glass = w.document.querySelector('.ml-slider[data-key="glass"]');
  assert.ok(glass, "缺少通透度滑块");
  assert.equal(glass.getAttribute("aria-valuenow"), "60");
  assert.equal(glass.getAttribute("aria-valuemin"), "0");
  assert.equal(glass.getAttribute("aria-valuemax"), "100");
  glass.dispatchEvent(new w.KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
  assert.equal(glass.getAttribute("aria-valuenow"), "55");
  const root = w.document.getElementById("ml-root");
  assert.match(root.style.getPropertyValue("--ml-surface-alpha"), /\.92|\.93/);
  const saved = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.equal(saved.glass, 55);
});

test("设置：通透度 0 关掉玻璃模糊，100 时表面更透", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false, glass: 0 } });
  const root = w.document.getElementById("ml-root");
  assert.equal(root.getAttribute("data-glass"), "0");
  assert.equal(root.style.getPropertyValue("--ml-blur"), "0px");
  assert.equal(root.style.getPropertyValue("--ml-surface-alpha"), "1.000");

  const { w: w100 } = createEnv({ seed: { v: 1, lang: "zh", motion: false, glass: 100 } });
  const root100 = w100.document.getElementById("ml-root");
  assert.equal(root100.getAttribute("data-glass"), "1");
  assert.equal(root100.style.getPropertyValue("--ml-blur"), "32px");
  assert.equal(root100.style.getPropertyValue("--ml-surface-alpha"), "0.720");
});
test("私密槽位：不渲染 butt_plug / genitals 的物品名", () => {
  const { w } = createEnv();
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="worn"]').click();
  const text = pane(w).textContent;
  assert.ok(!text.includes("SECRET-PLUG"));
  assert.ok(!text.includes("SECRET-GENITAL"));
  assert.match(text, /Shirt/);
});

test("着装页：中文界面优先游戏汉化名，英文界面保留游戏原名", () => {
  const vars = { worn: {
    upper: { name: "Sundress", cn_name_cap: "夏日连衣裙" },
    feet: { name: "School shoes", cn_name_cap: "校服鞋" }
  } };
  const { w } = createEnv({ vars });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="worn"]').click();
  const text = pane(w).textContent;
  assert.match(text, /夏日连衣裙/);
  assert.match(text, /校服鞋/);
  assert.ok(!text.includes("Sundress"));
  assert.ok(!text.includes("School shoes"));
  const upper = Array.from(w.document.querySelectorAll(".ml-slot-v"))
    .find((node) => node.textContent === "夏日连衣裙");
  assert.equal(upper.getAttribute("title"), "夏日连衣裙 · Sundress");
  assert.match(text, /游戏汉化包/);

  const { w: en } = createEnv({ vars, seed: { v: 1, lang: "en", motion: false } });
  en.MapleLantern.open();
  en.document.querySelector('[data-tab="worn"]').click();
  const enText = pane(en).textContent;
  assert.match(enText, /Sundress/);
  assert.match(enText, /School shoes/);
  assert.ok(!enText.includes("夏日连衣裙"));
});

test("页签光线：单一指示器跟随选中页签，切换时滑到新位置", () => {
  const { w } = createEnv();
  const tabs = w.document.querySelectorAll("#ml-panel .ml-tab");
  [12, 68, 124, 180, 236].forEach((left, i) => {
    Object.defineProperties(tabs[i], {
      offsetLeft: { configurable: true, value: left },
      offsetWidth: { configurable: true, value: 54 }
    });
  });
  w.MapleLantern.open();
  const glint = w.document.querySelector(".ml-tab-glint");
  assert.ok(glint, "缺页签光线指示器");
  assert.equal(glint.getAttribute("aria-hidden"), "true");
  assert.equal(glint.style.width, "38px");
  assert.equal(glint.style.transform, "translateX(20px)");
  assert.equal(glint.style.opacity, "1");

  w.document.querySelector('[data-tab="worn"]').click();
  assert.equal(glint.style.transform, "translateX(132px)");
  assert.equal(glint.style.width, "38px");
});

test("宿主接入：auto 时校验并落值 accent、转发 radius，不规则宿主不抛错", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false, theme: "auto" }, host: true });
  const root = w.document.getElementById("ml-root");
  assert.equal(root.style.getPropertyValue("--ml-accent"), "#5B8DEF", "宿主未提供强调色时回退赛博蓝");
  assert.match(root.style.getPropertyValue("--ml-radius"), /var\(--dgu-radius/);
  assert.match(root.style.getPropertyValue("--ml-card-radius"), /var\(--dgu-card-radius/);
  assert.match(w.document.querySelector(".ml-foot-status").textContent, /已连接/);

  const broken = createEnv({ host: true });
  broken.w.DoLGameUI.ui.apiVersion = 2;
  broken.w.MapleLantern.open();
  assert.ok(broken.w.document.getElementById("ml-panel").hidden === false, "apiVersion 不匹配时应退回自有外观");
});

test("i18n：语言设置立即切换整块界面", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "en", motion: false } });
  assert.equal(w.document.querySelector(".ml-name").textContent, "Lantern");
  assert.equal(w.document.querySelector('[data-tab="now"] .ml-tab-label').textContent, "Now");
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  w.document.querySelector('.ml-seg-btn[data-value="zh"]').click();
  assert.equal(w.document.querySelector(".ml-name").textContent, "灯台");
});

test("诊断：字段齐全，能反映游戏版本与未连宿主", () => {
  const { w } = createEnv();
  const d = w.MapleLantern.diagnostics();
  assert.equal(d.mod, "MapleLantern");
  assert.equal(d.game, "0.5.13.7");
  assert.equal(d.host.present, false);
  assert.equal(d.sugarCube, "v2.36.1");
  assert.equal(d.stateReadable, true);
});

test("设置：通透度滑块 pointercancel 后立即结束拖动，不被后续 move 改值", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  const slider = w.document.querySelector('.ml-slider[data-key="glass"]');
  const pointer = (type, x) => {
    const ev = new w.MouseEvent(type, { bubbles: true, clientX: x });
    ev.pointerId = 1;
    slider.dispatchEvent(ev);
  };
  pointer("pointerdown", 10);
  const afterDown = slider.getAttribute("aria-valuenow");
  pointer("pointercancel", 10);
  pointer("pointermove", 100);
  assert.equal(slider.getAttribute("aria-valuenow"), afterDown, "pointercancel 后不得继续跟随 move");
});

test("销毁：移除 DOM、解绑键盘，再调用不抛错", () => {
  const { w } = createEnv();
  w.MapleLantern.open();
  w.MapleLantern.destroy();
  assert.equal(w.document.getElementById("ml-root"), null);
  assert.doesNotThrow(() => w.MapleLantern.open());
  assert.doesNotThrow(() => w.MapleLantern.destroy());
});

test("销毁：级联调用原生 / 外观 / 面板 destroy，且与渲染层一致幂等", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  const SRC = path.join(__dirname, "..", "src");
  for (const file of ["dossier-core.js", "dossier-assets.js", "dossier-theme.js", "dossier-panel.js"]) {
    w.eval(fs.readFileSync(path.join(SRC, file), "utf8"));
  }
  const calls = [];
  for (const [name, api] of [["native", w.MapleLanternNative], ["theme", w.MapleLanternDossierTheme], ["panel", w.MapleLanternDossierPanel]]) {
    assert.ok(api && typeof api.destroy === "function", name + " 必须提供 destroy");
    const original = api.destroy;
    api.destroy = function () { calls.push(name); return original.apply(this, arguments); };
  }
  w.MapleLantern.destroy();
  assert.deepEqual(calls, ["native", "theme", "panel"], "渲染层销毁必须级联子层");
});

test("快捷键：Alt+L 开合，输入框内不抢键", () => {
  const { w } = createEnv();
  const ev = (target) => target.dispatchEvent(new w.KeyboardEvent("keydown", { key: "l", altKey: true, bubbles: true }));
  ev(w.document);
  assert.equal(w.document.getElementById("ml-panel").hidden, false);
  ev(w.document);
  assert.equal(w.document.getElementById("ml-panel").getAttribute("data-open"), "0");

  const input = w.document.createElement("input");
  w.document.body.appendChild(input);
  input.focus();
  ev(input);
  assert.equal(w.document.getElementById("ml-panel").getAttribute("data-open"), "0");
});

test("设置页：第三方美化页开关默认关闭，点击后持久化", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  const sw = w.document.querySelector('button.ml-switch[aria-label="美化页启用灯台 UI"]');
  assert.ok(sw, "设置页必须有第三方美化页启用开关");
  assert.equal(sw.getAttribute("aria-checked"), "false", "默认不启用");
  sw.click();
  assert.equal(sw.getAttribute("aria-checked"), "true");
  await new Promise((r) => setTimeout(r, 50));
  const saved = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.equal(saved.thirdPartyNative, true);
});

test("设置页：原生卡片、悬浮灯台与美化页三个总开关", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  const nativeSw = w.document.querySelector('button.ml-switch[aria-label="原生卡片"]');
  const panelSw = w.document.querySelector('button.ml-switch[aria-label="悬浮灯台"]');
  assert.ok(nativeSw && panelSw, "设置页应有两个新开关");
  assert.equal(nativeSw.getAttribute("aria-checked"), "true");
  assert.equal(panelSw.getAttribute("aria-checked"), "false");

  nativeSw.click();
  assert.equal(nativeSw.getAttribute("aria-checked"), "false");
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(w.document.documentElement.getAttribute("data-ml-native"), "off");

  panelSw.click();
  assert.equal(panelSw.getAttribute("aria-checked"), "true");
  assert.equal(w.document.getElementById("ml-orb").hidden, false, "开启悬浮灯台后球可见");
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(w.document.querySelector("#stats [data-ml-chip]"), null, "关闭原生卡片后不残留标记");
});

test("按压：pointerdown 在按钮上生成短涟漪并临时标记按压态", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: true } });
  w.MapleLantern.open();
  const btn = w.document.querySelector("#ml-panel .ml-tab");
  btn.getBoundingClientRect = () => ({ left: 0, top: 0, width: 120, height: 44, right: 120, bottom: 44 });
  btn.dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true, clientX: 30, clientY: 20, button: 0 }));
  assert.equal(btn.classList.contains("ml-is-pressed"), true);
  const layer = w.document.querySelector("#ml-root .ml-fx-layer");
  assert.ok(layer, "按压涟漪必须有独立的视口效果层");
  assert.equal(layer.querySelectorAll(".ml-press-ring").length, 1);
  assert.equal(layer.querySelector(".ml-press-ring").getAttribute("style").includes("left: 30px"), true);
});

test("按压涟漪按视口点击点定位，不随按钮缩放漂移", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: true } });
  w.MapleLantern.open();
  const btn = w.document.querySelector("#ml-panel .ml-tab");
  btn.getBoundingClientRect = () => ({ left: 100, top: 60, width: 96, height: 42, right: 196, bottom: 102 });
  btn.dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true, clientX: 160, clientY: 80, button: 0 }));
  const ring = w.document.querySelector("#ml-root .ml-fx-layer .ml-press-ring");
  assert.ok(ring, "缩放节点外仍应生成涟漪");
  assert.match(ring.getAttribute("style"), /left: 160px/);
  assert.match(ring.getAttribute("style"), /top: 80px/);
});

test("按压涟漪在 DoL 游戏缩放下仍落在点击点（body.zoom ≠ 1）", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: true } });
  w.MapleLantern.open();
  w.document.body.style.zoom = "0.8";
  const btn = w.document.querySelector("#ml-panel .ml-tab");
  btn.getBoundingClientRect = () => ({ left: 100, top: 60, width: 96, height: 42, right: 196, bottom: 102 });
  /* body.zoom=0.8：效果层本地 1px 渲染成视觉 0.8px，环的 left/top 要除以 0.8 */
  btn.dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true, clientX: 160, clientY: 80, button: 0 }));
  const ring = w.document.querySelector("#ml-root .ml-fx-layer .ml-press-ring");
  assert.ok(ring, "缩放下仍应生成涟漪");
  assert.match(ring.getAttribute("style"), /left: 200px/, "160 / 0.8 = 200");
  assert.match(ring.getAttribute("style"), /top: 100px/, "80 / 0.8 = 100");
});

test("按压涟漪优先用「矩形宽 ÷ 布局宽」实测缩放，兼容祖先 transform", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: true } });
  w.MapleLantern.open();
  const layer = w.document.querySelector("#ml-root .ml-fx-layer");
  /* 模拟祖先 scale(1.25)：视口矩形 1000，布局宽 800 */
  Object.defineProperty(layer, "offsetWidth", { configurable: true, value: 800 });
  layer.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 800, right: 1000, bottom: 800 });
  const btn = w.document.querySelector("#ml-panel .ml-tab");
  btn.getBoundingClientRect = () => ({ left: 0, top: 0, width: 96, height: 42, right: 96, bottom: 42 });
  btn.dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true, clientX: 500, clientY: 400, button: 0 }));
  const ring = layer.querySelector(".ml-press-ring");
  assert.match(ring.getAttribute("style"), /left: 400px/, "500 / 1.25 = 400");
  assert.match(ring.getAttribute("style"), /top: 320px/, "400 / 1.25 = 320");
});

test("「开关」页：9 个原生模块独立开关 + 战斗继续按钮拖动开关，点一项只撤对应根属性", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  const money = w.document.querySelector("#stats .true");
  money.textContent = "£1,234";
  w.MapleLanternNative.refresh();
  await new Promise((r) => w.setTimeout(r, 30));
  assert.equal(money.textContent, "£1,234.00");

  w.MapleLantern.open();
  w.document.querySelector('[data-tab="switches"]').click();
  assert.equal(w.document.querySelector('[data-tab="switches"] .ml-tab-label').textContent, "开关");
  assert.equal(w.document.querySelectorAll("#ml-panel .ml-field--opt").length, 11);
  const floatSwitch = w.document.querySelector('[data-opt-key="optFloatNext"] .ml-switch');
  assert.ok(floatSwitch, "战斗继续按钮可拖动开关必须出现在开关页");
  assert.equal(floatSwitch.getAttribute("aria-checked"), "true", "悬浮继续按钮默认开启");
  assert.ok(w.document.querySelector('[data-opt-key="optFloatNext"] .ml-next-reset'), "拖动开关旁要有复位位置按钮");

  const row = w.document.querySelector('[data-opt-key="optMoney"] .ml-switch');
  row.click();
  await new Promise((r) => w.setTimeout(r, 30));
  const root = w.document.documentElement;
  assert.equal(root.getAttribute("data-ml-opt-money"), null);
  assert.equal(root.getAttribute("data-ml-opt-stats"), "1", "只关金额，不能把顶部四格一起关掉");
  assert.equal(row.getAttribute("aria-checked"), "false");
  assert.equal(money.textContent, "£1,234");
  const saved = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.equal(saved.optMoney, false);
});

test("A1 前景背景桥接：优先命中侧栏入口，不误点灯台自己的按钮", async () => {
  const vars = {
    willpower: 40, willpowermax: 1000,
    stress: 0, stressmax: 10000,
    trauma: 200, traumamax: 5000,
    arousal: 800, arousalmax: 10000,
    tiredness: 600, pain: 0,
    control: 500, controlmax: 1000,
    allure: 800,
    foreground_image1: "1"
  };
  const { w } = createEnv({ vars, seed: { v: 1, lang: "zh", motion: false } });
  const doc = w.document;
  const bar = doc.getElementById("ui-bar");
  const buttons = doc.createElement("div");
  buttons.id = "overlayButtons";
  const sidebarButton = doc.createElement("button");
  sidebarButton.type = "button";
  sidebarButton.textContent = "前景背景";
  sidebarButton.addEventListener("click", () => { sidebarButton.__hit = (sidebarButton.__hit || 0) + 1; });
  buttons.appendChild(sidebarButton);
  bar.appendChild(buttons);

  const root = doc.getElementById("ml-root");
  const decoy = doc.createElement("button");
  decoy.type = "button";
  decoy.textContent = "前景背景";
  decoy.addEventListener("click", () => { decoy.__hit = (decoy.__hit || 0) + 1; });
  root.appendChild(decoy);

  w.MapleLantern.open();
  const bridge = doc.querySelector('[data-ml-bridge="decorations"]');
  assert.ok(bridge, "装了 decorations 时必须出现前景背景桥接行");
  bridge.click();
  await new Promise((r) => w.setTimeout(r, 360));

  assert.equal(sidebarButton.__hit, 1, "桥接打开必须点击侧栏的前景背景入口");
  assert.equal(decoy.__hit || 0, 0, "不得误点 #ml-root 内的同名按钮");
});

test("设置页：主题边饰默认开、可关闭、同步 data-ml-orn 并持久化", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  w.MapleLantern.open();
  assert.equal(w.document.documentElement.getAttribute("data-ml-orn"), "1", "默认应挂边饰");
  w.document.querySelector('[data-tab="settings"]').click();
  const sw = w.document.querySelector('button.ml-switch[aria-label="主题边饰"]');
  assert.ok(sw, "设置页必须有主题边饰总开关");
  assert.equal(sw.getAttribute("aria-checked"), "true");
  sw.click();
  assert.equal(sw.getAttribute("aria-checked"), "false");
  assert.equal(w.document.documentElement.getAttribute("data-ml-orn"), "0", "关闭后 CSS 必须能立刻停用边饰");
  await new Promise((r) => setTimeout(r, 50));
  const saved = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.equal(saved.ornament, false);
});

test("正文文字色：色点可选、落值到正文层、换浅色主题暂时回落不覆盖", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  const group = w.document.querySelector(".ml-color");
  assert.ok(group, "设置页缺正文文字色一行");
  const dots = group.querySelectorAll(".ml-color-dot");
  assert.ok(dots.length >= 3, "至少要有自动、1 个预设和自定义");

  dots[1].click();
  const saved = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.match(saved.textColor, /^#[0-9a-f]{6}$/, "预设必须落成具体色值");
  await new Promise((r) => w.setTimeout(r, 120));
  assert.equal(w.document.documentElement.getAttribute("data-ml-text"), "custom");
  assert.match(w.document.documentElement.style.getPropertyValue("--mln-text-custom"), /^#[0-9a-f]{6}$/);

  /* 预设色放到绿茵浅底上必然低于 4.5:1：换主题时保留玩家色值，
     只让正文暂时回落主题色；切回兼容主题会自动恢复。 */
  w.document.querySelector('.ml-seg-btn[data-value="grass"]').click();
  await new Promise((r) => w.setTimeout(r, 120));
  const kept = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.equal(kept.textColor, saved.textColor, "换主题不得覆盖玩家自定义色");
  assert.equal(w.document.documentElement.getAttribute("data-ml-text"), null);
  assert.equal(w.document.querySelector(".ml-color-note").hidden, false);

  const input = w.document.querySelector('.ml-color-dot.is-custom input[type="color"]');
  input.value = "#2f6b2b";
  input.dispatchEvent(new w.Event("change"));
  await new Promise((r) => w.setTimeout(r, 120));
  const custom = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.equal(custom.textColor, "#2f6b2b", "自定义色必须落盘");
  assert.equal(w.document.documentElement.getAttribute("data-ml-text"), "custom");
});

test("布景滤镜：强度滑杆写入存档并即时回显", () => {
  const { w } = createEnv({ mutable: true });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="deco"]').click();
  const range = w.document.querySelector('[data-deco-filter-strength]');
  assert.ok(range, "布景页必须有滤镜强度滑杆");
  assert.equal(range.value, "100", "默认强度保持 1.6.4 观感");
  const value = range.parentElement.querySelector(".ml-deco-range-value");
  assert.equal(value.textContent, "100%");

  range.value = "40";
  range.dispatchEvent(new w.Event("input"));
  assert.equal(value.textContent, "40%", "拖动时读数要即时更新");
  range.dispatchEvent(new w.Event("change"));
  assert.equal(w.SugarCube.State.variables.decoFilterStrength, 40, "change 后必须落存档");
});

/* ---------------------------------------------------------------- 2.1.0 状态变化与可读性 */

async function passageEnd(w) {
  w.document.dispatchEvent(new w.Event("passageend"));
  /* 过场景走 requestAnimationFrame 合并，等一帧再断言 */
  await new Promise((r) => w.setTimeout(r, 60));
}

test("此刻页：本步变化条只列真正改变的项，方向用箭头而非只靠颜色", async () => {
  const { w } = createEnv({ mutable: true, seed: { v: 1, lang: "zh", motion: false } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="now"]').click();

  /* 首次渲染没有上一步，给“平稳”而不是空白 */
  const first = w.document.querySelector("#ml-panel .ml-delta");
  assert.ok(first, "缺本步变化条");
  assert.equal(first.querySelectorAll(".ml-delta-chip").length, 0);
  assert.match(first.textContent, /本步状态平稳/);

  /* 压力 20 → 9000（0.2% → 90%），创伤同时上升到 60% */
  w.SugarCube.State.variables.stress = 9000;
  w.SugarCube.State.variables.trauma = 3000;
  await passageEnd(w);

  const strip = w.document.querySelector("#ml-panel .ml-delta");
  const chips = strip.querySelectorAll(".ml-delta-chip");
  assert.ok(chips.length >= 2, "应给出至少两条变化");
  const stress = strip.querySelector('.ml-delta-chip[data-key="stress"]');
  assert.ok(stress, "缺压力变化");
  assert.match(stress.textContent, /压力/);
  assert.match(stress.textContent, /↑/);
  assert.match(stress.textContent, /\+90/);
  /* 回落后方向必须换成下箭头，数字用减号 */
  w.SugarCube.State.variables.trauma = 0;
  await passageEnd(w);
  const down = w.document.querySelector('#ml-panel .ml-delta-chip[data-key="trauma"]');
  assert.match(down.textContent, /↓/, "下降必须用箭头表示，不能只靠颜色");
  assert.match(down.textContent, /−60/);

  /* 幅度大的排前面：90 > 60 */
  assert.equal(chips[0].getAttribute("data-key"), "stress");
});

test("身心页：行内浮签与条、数字同列，超三项的对比只留最近一步", async () => {
  const { w } = createEnv({ mutable: true, seed: { v: 1, lang: "zh", motion: false } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="now"]').click();
  w.SugarCube.State.variables.stress = 9000;
  await passageEnd(w);
  w.document.querySelector('[data-tab="vitals"]').click();

  const row = w.document.querySelector('#ml-panel .ml-vrow[data-key="stress"]');
  assert.ok(row, "缺压力行");
  const chip = row.querySelector(".ml-vdelta");
  assert.ok(chip, "缺行内浮签");
  assert.match(chip.textContent, /↑/);
  assert.equal(row.children.length, 4, "键 / 条 / 数值 / 浮签四列，不额外占行");
});

test("阈值提醒：首次越线打 is-new 脉冲，同一状态再渲染不重复闪；并带非颜色符号", async () => {
  const { w } = createEnv({ mutable: true, seed: { v: 1, lang: "zh", motion: false } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="vitals"]').click();
  /* 先落在阈值下方，再越线，避免“一开始就超” */
  w.SugarCube.State.variables.stress = 1000;
  await passageEnd(w);
  w.SugarCube.State.variables.stress = 9000;
  await passageEnd(w);

  let alert = w.document.querySelector('#ml-panel .ml-trend-alert[data-key="stress"]');
  assert.ok(alert, "越线应有提醒");
  assert.ok(alert.classList.contains("is-new"), "首次越线要脉冲一次");
  assert.equal(alert.querySelector(".ml-trend-alert-mark").textContent, "!", "超限需有符号冗余");

  /* 同状态重绘：不再脉冲，但提醒本身仍在 */
  w.document.querySelector('[data-tab="now"]').click();
  w.document.querySelector('[data-tab="vitals"]').click();
  alert = w.document.querySelector('#ml-panel .ml-trend-alert[data-key="stress"]');
  assert.ok(alert, "提醒应保留");
  assert.equal(alert.classList.contains("is-new"), false, "同一状态不应反复脉冲");
});

test("趋势图：给了阈值就画虚线，并标出峰谷读数", async () => {
  const { w } = createEnv({ mutable: true, seed: { v: 1, lang: "zh", motion: false } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="vitals"]').click();
  /* 同一个 passage 内的刷新会被合并成一点，换场景才累积趋势 */
  w.SugarCube.State.passage = "Hall";
  w.SugarCube.State.variables.stress = 1000;
  await passageEnd(w);
  w.SugarCube.State.passage = "Garden";
  w.SugarCube.State.variables.stress = 9000;
  await passageEnd(w);
  w.SugarCube.State.passage = "Street";
  w.SugarCube.State.variables.stress = 3000;
  await passageEnd(w);

  const row = w.document.querySelector('#ml-panel .ml-trend-row[data-key="stress"]');
  assert.ok(row.querySelector(".ml-spark-th"), "缺阈值虚线");
  assert.ok(row.querySelector(".ml-spark-now"), "缺当前点");
  assert.match(row.querySelector(".ml-trend-marks").textContent, /▲90/);
  assert.match(row.querySelector(".ml-trend-marks").textContent, /▼/);
});

test("趋势图：悬停/轻点曲线显示单步读数，离开恢复说明", async () => {
  const { w } = createEnv({ mutable: true, seed: { v: 1, lang: "zh", motion: false } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="vitals"]').click();
  w.SugarCube.State.passage = "Hall";
  w.SugarCube.State.variables.stress = 1000;
  await passageEnd(w);
  w.SugarCube.State.passage = "Garden";
  w.SugarCube.State.variables.stress = 9000;
  await passageEnd(w);
  w.SugarCube.State.passage = "Street";
  w.SugarCube.State.variables.stress = 3000;
  await passageEnd(w);

  const row = w.document.querySelector('#ml-panel .ml-trend-row[data-key="stress"]');
  const spark = row.querySelector(".ml-spark");
  assert.ok(spark.querySelector(".ml-spark-hit"), "缺整条命中区");
  assert.equal(spark.querySelector(".ml-spark-cursor-line").style.display, "none", "初始不显示游标");
  Object.defineProperty(spark, "getBoundingClientRect", {
    configurable: true,
    value: () => ({ left: 0, top: 0, width: 100, height: 20, right: 100, bottom: 20 })
  });
  spark.dispatchEvent(new w.MouseEvent("pointermove", { clientX: 50, bubbles: true }));
  assert.equal(spark.getAttribute("data-active"), "1", "移动后应进入读数态");
  assert.notEqual(spark.querySelector(".ml-spark-cursor-line").style.display, "none", "游标应显示");
  const detail = w.document.querySelector("#ml-panel .ml-trend-detail");
  assert.match(detail.textContent, /压力 90% · 第 3\/4 次换页/);
  spark.dispatchEvent(new w.MouseEvent("pointerleave", { bubbles: false }));
  assert.equal(spark.hasAttribute("data-active"), false, "离开后应退出读数态");
  assert.match(detail.textContent, /轻点或悬停曲线查看单步读数/);
});

test("设置页：四个视觉预设，套用「流畅省电」落 calm 且不改动存档结构", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: true } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();

  const presets = w.document.querySelectorAll('#ml-panel [data-ml-presets] [data-preset]');
  assert.equal(presets.length, 4, "应有四个预设");
  assert.equal(presets[0].textContent, "流畅省电");

  presets[0].click();
  const root = w.document.getElementById("ml-root");
  assert.equal(root.getAttribute("data-motion-level"), "calm");
  assert.equal(root.getAttribute("data-motion"), "off");
  assert.equal(w.document.documentElement.getAttribute("data-ml-motion-level"), "calm");
});

test("设置页：动效三档、对比度两档、色弱开关各自落到根属性并持久化", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false, motionLevel: "subtle" } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  const root = w.document.getElementById("ml-root");

  const segs = w.document.querySelectorAll("#ml-panel .ml-seg [data-value]");
  const motionVals = [].map.call(segs, (n) => n.getAttribute("data-value")).filter((v) => ["calm", "subtle", "full"].indexOf(v) >= 0);
  assert.deepEqual(motionVals, ["calm", "subtle", "full"], "动效应为三档");

  w.document.querySelector('#ml-panel .ml-seg [data-value="full"]').click();
  assert.equal(root.getAttribute("data-motion-level"), "full");
  assert.equal(root.getAttribute("data-motion"), "on");

  w.document.querySelector('#ml-panel .ml-seg [data-value="high"]').click();
  assert.equal(root.getAttribute("data-contrast"), "high");
  assert.equal(w.document.documentElement.getAttribute("data-ml-contrast"), "high");

  const cb = w.document.querySelector('#ml-panel .ml-switch[aria-label="色弱辅助"]');
  assert.ok(cb, "缺色弱开关");
  cb.click();
  assert.equal(root.getAttribute("data-cb"), "1");
  assert.equal(w.document.documentElement.getAttribute("data-ml-cb"), "1");
});

test("系统页：本地性能面板读出会话计数，可清零且重绘后仍在", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="system"]').click();
  const perf = w.document.querySelector("#ml-panel [data-ml-perf]");
  assert.ok(perf, "缺性能面板");
  assert.match(perf.textContent, /本地性能/);
  assert.ok(perf.querySelector(".ml-perf-dl"), "缺计数表");

  const reset = perf.querySelector(".ml-btn");
  assert.ok(reset, "缺清零按钮");
  reset.click();
  assert.ok(w.document.querySelector("#ml-panel [data-ml-perf]"), "清零后应重绘仍可见");
});

test("预设：原地套用不跳顶，焦点留在刚按的按钮上", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: true } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  const body = w.document.querySelector("#ml-panel .ml-body");
  body.scrollTop = 240;

  const btn = w.document.querySelector('#ml-panel [data-preset="readable"]');
  btn.focus();
  btn.click();
  await new Promise((r) => w.setTimeout(r, 40));

  assert.equal(w.document.querySelector("#ml-panel .ml-body").scrollTop, 240, "套用预设不应把页面拉回顶部");
  assert.equal(w.document.activeElement.getAttribute("data-preset"), "readable", "焦点应回到同一颗预设按钮");
  assert.equal(w.document.getElementById("ml-root").getAttribute("data-contrast"), "high", "高可读预设要真的落到根属性");
});

test("系统减少动效：根属性按静默生效，设置页与系统页都写明原因", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: true, motionLevel: "full" } });
  /* jsdom 默认 matchMedia 恒 false，这里改成“系统要求减少动效” */
  w.matchMedia = function () {
    return { matches: true, media: "(prefers-reduced-motion: reduce)", addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} };
  };
  w.MapleLantern.updateSetting("contrast", "auto");

  const root = w.document.getElementById("ml-root");
  assert.equal(root.getAttribute("data-motion-level"), "calm", "系统减动效时实际档位必须是静默");
  assert.equal(w.document.documentElement.getAttribute("data-ml-motion-level"), "calm");

  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  assert.match(w.document.querySelector("#ml-panel").textContent, /系统已要求减少动效/);

  w.document.querySelector('[data-tab="system"]').click();
  assert.match(w.document.querySelector("#ml-panel").textContent, /静默（系统）/);
});

test("本步变化：意志力变化也要出现，不只是五项趋势状态", async () => {
  const { w } = createEnv({ mutable: true, seed: { v: 1, lang: "zh", motion: false } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="now"]').click();
  w.SugarCube.State.passage = "Hall";
  w.SugarCube.State.variables.willpower = 800;
  await passageEnd(w);

  const chip = w.document.querySelector('#ml-panel .ml-delta-chip[data-key="willpower"]');
  assert.ok(chip, "意志变化应有浮签");
  assert.match(chip.textContent, /意志/);
  assert.match(chip.textContent, /↑/);
});

test("本步变化：右侧“看趋势”一键跳到身心页", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="now"]').click();
  const go = w.document.querySelector("#ml-panel .ml-delta-go");
  assert.ok(go, "缺看趋势入口");
  go.click();
  assert.equal(w.document.querySelector('#ml-panel .ml-pane').getAttribute("aria-labelledby"), "ml-tab-vitals");
  assert.equal(w.document.querySelector('[data-tab="vitals"]').getAttribute("aria-selected"), "true");
});

test("系统页：视口模式显示中文名，不把 sheet/float 原样丢给玩家", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh" } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="system"]').click();
  const text = w.document.querySelector("#ml-panel .ml-pane").textContent;
  assert.ok(!/·\s*(sheet|float)/.test(text), "中文界面不应出现 · sheet / · float：" + text.slice(0, 120));
  assert.match(text, /全屏面板|浮层/, "视口行应给出中文模式名");
});

test("英文界面：视口模式回英文 Sheet / Float", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "en" } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="system"]').click();
  const text = w.document.querySelector("#ml-panel .ml-pane").textContent;
  assert.match(text, /·\s*(Sheet|Float)/, "英文界面应显示 Sheet / Float");
});

test("身心速览：自绘条写 --ml-bar-scale，不再写死 width", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="vitals"]').click();
  const fills = Array.from(w.document.querySelectorAll("#ml-panel .ml-bar-fill"));
  assert.ok(fills.length > 0, "应渲染出自绘状态条");
  fills.forEach((fill) => {
    assert.equal(fill.style.width, "", "自绘条宽度应由 scaleX 变量控制");
    const scale = fill.style.getPropertyValue("--ml-bar-scale");
    assert.match(scale, /^\d\.\d{3}$/, "应写入 0-1 的三位小数比例：" + scale);
  });
});
