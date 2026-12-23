/* 灯台 MapleLantern — 独立布景页 jsdom 契约测试 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./env.js");

function wait(ms) { return new Promise((resolve) => setTimeout(resolve, ms || 0)); }

function fakeRenderer(extraLayer) {
  const template = { width: 256, height: 256, frames: 2, layers: {} };
  if (extraLayer) template.layers.decoration_background1 = { name: "decoration_background1", animation: "idle", srcfn: () => "img/decorations/background1/town.png", showfn: () => true, zfn: () => -30 };
  return {
    CanvasModels: { main: template },
    CanvasModelCaches: { main: { slot: { layers: {}, layerList: [] } } },
    RenderingPipeline: [],
    createCanvas() { return { canvas: {}, fillRect() {}, drawImage() {} }; }
  };
}

async function openDeco(opts) {
  const dataUrl = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  opts = Object.assign({}, opts, { modUtils: opts.modUtils || { getImage: () => dataUrl } });
  const env = createEnv(opts);
  env.w.MapleLantern.open();
  env.w.document.querySelector('[data-tab="deco"]').click();
  await wait(5);
  if (env.w.MapleLanternDecoPanel && typeof env.w.MapleLanternDecoPanel.boot === "function") {
    env.w.MapleLanternDecoPanel.boot();
  }
  await wait(5);
  return env;
}

function setupTown() {
  return { Locations: { get: () => "town" }, locations: { world: { parent: undefined, outside: 1 }, town: { parent: "world", outside: 1 } } };
}

test("独立布景页：第 7 个页签，入口不再嵌在设置页，也不再生成工作台弹层", async () => {
  const { w } = await openDeco({
    mutable: true,
    seed: { v: 1, lang: "zh", motion: false },
    setup: setupTown(),
    renderer: fakeRenderer()
  });
  const doc = w.document;
  assert.equal(doc.querySelectorAll(".ml-tabs .ml-tab").length, 7, "布景必须是独立第 7 页签");
  assert.equal(doc.querySelector('[data-tab="deco"]').getAttribute("aria-selected"), "true");
  assert.equal(doc.getElementById("ml-pane").getAttribute("aria-labelledby"), "ml-tab-deco");
  assert.ok(doc.querySelector("#ml-pane [data-deco-page]"), "布景内容必须直接渲染在页签内");
  assert.equal(doc.querySelector("[data-ml-deco-entry]"), null, "设置页不得再出现布景入口");
  assert.equal(doc.querySelector("[data-ml-deco-modal]"), null, "不得再生成独立工作台弹层");
  assert.equal(doc.querySelectorAll("[data-deco-page] .ml-deco-card").length, 9, "九层卡片");
  const page = doc.querySelector("[data-deco-page]");
  assert.match(page.textContent, /九层图层/);
  assert.match(page.textContent, /预设/);
  assert.match(page.textContent, /自动布景/);
  assert.ok(page.querySelector("[data-deco-auto-toggle]"), "自动背景开关");
  assert.ok(page.querySelector("[data-deco-auto-fg-toggle]"), "自动前景开关与背景并排");
  assert.match(page.textContent, /已停用/);
  assert.match(page.textContent, /图库已接入/);
  assert.ok(page.querySelector("[data-deco-pack-status]").textContent.includes("背景 " + w.MapleLanternDeco.CATALOG.length + " / 前景 " + w.MapleLanternDeco.CATALOG.length), "图库状态数量应随 CATALOG 同步");
  ["套用", "储存", "删除", "+ 新增预设", "添加", "加入当前地点", "一键添加所有地点", "关闭自动并清空名单", "恢复玩家背景"].forEach((label) => {
    assert.match(page.textContent, new RegExp(label.replace("+", "\\+")));
  });
  assert.equal(page.querySelectorAll("details[data-deco-group]").length, 2, "背景/前景两个折叠组");
  assert.match(page.querySelector('[data-deco-group="background"] summary').textContent, /背景 1–4/);
  assert.match(page.querySelector('[data-deco-group="foreground"] summary').textContent, /前景 1–5/);
  assert.equal(page.querySelector('[data-deco-picker] select'), null, "来源文件夹下拉框已删除");
  assert.equal(page.querySelectorAll("[data-deco-filter-layer]").length, 4, "滤镜只列 4 个背景层");
  assert.ok(page.querySelector('[data-deco-filter-layer="background4"]'));
  assert.equal(page.querySelector('[data-deco-filter-layer="foreground1"]'), null);
  assert.equal(w.MapleLanternDeco.mode(), "native");
  assert.equal(w.MapleLanternDeco.collectLayers(w.Renderer).decoration_background1.__mlDeco, true);
});

test("选图：页内图库直接选中，写入兼容变量并自动收起", async () => {
  const { w } = await openDeco({
    mutable: true,
    seed: { v: 1, lang: "zh", motion: false },
    setup: setupTown(),
    renderer: fakeRenderer()
  });
  const page = w.document.querySelector("[data-deco-page]");
  const bg1 = Array.from(page.querySelectorAll(".ml-deco-card")).find((card) => card.getAttribute("data-layer") === "background1");
  assert.ok(bg1);
  bg1.querySelector("[data-deco-select-image]").click();
  await wait(2);
  const picker = page.querySelector(".ml-deco-picker");
  assert.equal(picker.hidden, false, "图库应展开在页内");
  assert.match(picker.querySelector("[data-deco-picker-source]").textContent, /背景 1 · background1/);
  assert.equal(picker.querySelector(".ml-deco-pick").getAttribute("data-deco-pick-folder"), "background1");
  const beach = Array.from(picker.querySelectorAll(".ml-deco-pick")).find((item) => /beach/.test(item.textContent));
  assert.ok(beach);
  beach.click();
  await wait(2);
  const v = w.SugarCube.State.variables;
  assert.equal(v.background_image1, "beach");
  assert.equal(v.show_background1, true);
  assert.equal(v.decoAutoBgEnabled, false, "手动选图应关闭自动覆盖");
  assert.equal(w.document.querySelector("[data-deco-page] .ml-deco-picker").hidden, true, "选完应自动收起");
});

test("前景选图：只读 foreground1，写入前景路径，不碰背景变量", async () => {
  const { w } = await openDeco({
    mutable: true,
    seed: { v: 1, lang: "zh", motion: false },
    setup: setupTown(),
    renderer: fakeRenderer()
  });
  const page = w.document.querySelector("[data-deco-page]");
  const fg1 = Array.from(page.querySelectorAll(".ml-deco-card")).find((card) => card.getAttribute("data-layer") === "foreground1");
  assert.ok(fg1);
  assert.equal(fg1.getAttribute("data-deco-folder"), "foreground1");
  fg1.querySelector("[data-deco-select-image]").click();
  await wait(2);
  const picker = page.querySelector(".ml-deco-picker");
  assert.match(picker.querySelector("[data-deco-picker-source]").textContent, /前景 1 · foreground1/);
  assert.equal(picker.querySelector(".ml-deco-pick").getAttribute("data-deco-pick-folder"), "foreground1");
  const beach = Array.from(picker.querySelectorAll(".ml-deco-pick")).find((item) => /beach/.test(item.textContent));
  assert.ok(beach);
  beach.click();
  await wait(2);
  const v = w.SugarCube.State.variables;
  assert.equal(v.foreground_image1, "beach");
  assert.equal(v.show_foreground1, true);
  assert.equal(v.decoImagePath.foreground1, "img/decorations/ml/foreground1/beach.png");
  assert.equal(v.background_image1, undefined, "前景选图不得写背景变量");
  assert.equal(v.decoAutoFgEnabled, false, "手动选前景应关闭自动前景覆盖");
  assert.equal(w.document.querySelector("[data-deco-page] .ml-deco-picker").hidden, true, "选完应自动收起");
});


test("关闭图库后回到发起选图的图层卡，不把页面留在下层", async () => {
  const { w } = await openDeco({
    mutable: true,
    seed: { v: 1, lang: "zh", motion: false },
    setup: setupTown(),
    renderer: fakeRenderer()
  });
  const page = w.document.querySelector("[data-deco-page]");
  const bg1 = Array.from(page.querySelectorAll(".ml-deco-card")).find((card) => card.getAttribute("data-layer") === "background1");
  assert.ok(bg1);
  const proto = w.HTMLElement.prototype;
  const had = "scrollIntoView" in proto;
  const old = proto.scrollIntoView;
  const seen = [];
  proto.scrollIntoView = function () {
    var layer = this.getAttribute && this.getAttribute("data-layer");
    if (layer) seen.push(layer);
  };
  try {
    bg1.querySelector("[data-deco-select-image]").click();
    await wait(2);
    page.querySelector(".ml-deco-picker .ml-deco-close").click();
    await wait(2);
    assert.equal(w.document.querySelector("[data-deco-page] .ml-deco-picker").hidden, true);
    assert.equal(seen[seen.length - 1], "background1", "关闭图库应回到 background1 卡片");
  } finally {
    if (had) proto.scrollIntoView = old;
    else delete proto.scrollIntoView;
  }
});

test("预设：新增 / 储存 / 套用 / 删除都在布景页内完成", async () => {
  const { w } = await openDeco({
    mutable: true,
    seed: { v: 1, lang: "zh", motion: false },
    setup: setupTown(),
    renderer: fakeRenderer()
  });
  const v = w.SugarCube.State.variables;
  w.prompt = () => "海边";
  w.confirm = () => true;
  w.MapleLanternDecoPanel.setImage(w.MapleLanternDeco.LAYERS[0], "beach", "background1");
  await wait(2);
  let page = w.document.querySelector("[data-deco-page]");
  page.querySelector("[data-deco-preset-new]").click();
  await wait(2);
  assert.ok(v.decoPresets[1]);
  assert.equal(v.decoPresets[1].background1, "beach");
  assert.equal(v.decoPresets[1].name, "海边");

  w.prompt = () => "海边改名";
  page = w.document.querySelector("[data-deco-page]");
  page.querySelector("[data-deco-preset-save]").click();
  await wait(2);
  assert.equal(v.decoPresets[1].name, "海边改名");

  w.MapleLanternDecoPanel.setImage(w.MapleLanternDeco.LAYERS[0], "none", "background1");
  await wait(2);
  page = w.document.querySelector("[data-deco-page]");
  page.querySelector("[data-deco-preset-apply]").click();
  await wait(2);
  assert.equal(v.background_image1, "beach");

  page = w.document.querySelector("[data-deco-page]");
  page.querySelector("[data-deco-preset-delete]").click();
  await wait(2);
  assert.equal(v.decoPresets[1], undefined);
});

test("室内借用页：加入当前地点与匹配按 passage 命中键收录", async () => {
  const { w } = await openDeco({
    mutable: true,
    seed: { v: 1, lang: "zh", motion: false },
    vars: { location: "town", outside: 0 },
    setup: { Locations: { get: () => "town" }, locations: { world: { parent: undefined, outside: 1 }, town: { parent: "world", outside: 1 } } },
    renderer: fakeRenderer()
  });
  const v = w.SugarCube.State.variables;
  const btn = (re) => Array.from(w.document.querySelectorAll("[data-deco-page] button")).find((b) => re.test(b.textContent || ""));
  w.SugarCube.State.passage = "Bus Station";
  w.document.querySelector("[data-deco-location-current]").click();
  await wait(2);
  assert.ok(v.decoAutoBgLocations.includes("bus_station"), "车站页「加入当前地点」应收录 bus_station");
  assert.ok(!v.decoAutoBgLocations.includes("town"), "不得再收录共用地点 town");

  w.SugarCube.State.passage = "Soup Kitchen";
  v.location = "temple";
  btn(/匹配当前地点/).click();
  await wait(2);
  assert.ok(v.decoAutoBgLocations.includes("soup_kitchen"), "施粥所页「匹配当前地点」应收录 soup_kitchen");
  assert.equal(v.background_image1, "soup_kitchen", "匹配后应立即套用施粥所图");

  w.SugarCube.State.passage = "Police Back Office";
  v.location = "police_station";
  btn(/按当前地点套用/).click();
  await wait(2);
  assert.equal(v.background_image1, "police_back_office", "办公室页「按当前地点套用」应套 police_back_office");
});

test("自动背景：默认关闭、严格名单增删与重置", async () => {
  const { w } = await openDeco({
    mutable: true,
    seed: { v: 1, lang: "zh", motion: false },
    setup: { Locations: { get: () => "home" }, locations: { world: { parent: undefined, outside: 1 }, home: { parent: "world", outside: 0 } } },
    renderer: fakeRenderer()
  });
  const page = w.document.querySelector("[data-deco-page]");
  const v = w.SugarCube.State.variables;
  const auto = page.querySelector("[data-deco-auto-toggle]");
  assert.equal(auto.checked, false, "自动背景默认必须关闭");
  assert.match(page.querySelector("[data-deco-auto-state]").textContent, /已停用/);
  assert.match(page.querySelector("[data-deco-locations]").textContent, /列表为空/);
  auto.click();
  await wait(2);
  assert.equal(v.decoAutoBgEnabled, true);
  assert.ok(v.decoAutoBgLocations.includes("home"), "开启自动背景必须自动收录当前地点");
  assert.match(w.document.querySelector("[data-deco-locations]").textContent, /home/);
  assert.equal(v.background_image1, "home");
  assert.match(w.document.querySelector("[data-deco-auto-state]").textContent, /已启用/);
  w.document.querySelector("[data-deco-auto-toggle]").click();
  await wait(2);
  assert.equal(v.decoAutoBgEnabled, false);
  assert.match(w.document.querySelector("[data-deco-auto-state]").textContent, /已停用/);

  const input = w.document.querySelector("[data-deco-location-input]");
  input.value = "home";
  w.document.querySelector("[data-deco-location-add]").click();
  await wait(2);
  assert.deepEqual(Array.from(v.decoAutoBgLocations), ["home"]);
  assert.match(w.document.querySelector("[data-deco-locations]").textContent, /home/);

  w.document.querySelector("[data-deco-location-remove='home']").click();
  await wait(2);
  assert.equal(v.decoAutoBgLocations.length, 0);
  assert.equal(v.decoAutoBgDisabled, undefined, "删除地点不再写入隐藏停用名单");
  assert.ok(v.decoAutoBgExcluded.includes("home"), "删除地点必须记为手动排除，避免自动回流");

  w.document.querySelector("[data-deco-location-current]").click();
  await wait(2);
  assert.ok(v.decoAutoBgLocations.includes("home"));
  assert.ok(!v.decoAutoBgExcluded.includes("home"), "手动加入当前地点必须解除排除");

  w.document.querySelector("[data-deco-location-reset]").click();
  await wait(2);
  assert.equal(v.decoAutoBgEnabled, false);
  assert.equal(v.decoAutoBgFilterEnabled, undefined, "重置自动背景不误关独立滤镜");
  assert.equal(v.decoAutoBgLocations.length, 0);
  assert.equal(v.decoAutoBgDisabled, undefined);
  assert.equal(v.decoAutoBgExcluded, undefined, "重置自动背景必须清空排除名单");
  assert.match(w.document.querySelector("[data-deco-auto-state]").textContent, /已停用/);
});

test("自动前景：与自动背景并排，共用地点名单，只写 foreground1", async () => {
  const { w } = await openDeco({
    mutable: true,
    seed: { v: 1, lang: "zh", motion: false },
    setup: { Locations: { get: () => "home" }, locations: { world: { parent: undefined, outside: 1 }, home: { parent: "world", outside: 0 } } },
    renderer: fakeRenderer()
  });
  let page = w.document.querySelector("[data-deco-page]");
  const v = w.SugarCube.State.variables;
  const fgAuto = page.querySelector("[data-deco-auto-fg-toggle]");
  assert.equal(fgAuto.checked, false, "自动前景默认必须关闭");
  assert.match(page.querySelector("[data-deco-auto-state]").textContent, /前景：已停用/);
  fgAuto.click();
  await wait(2);
  assert.equal(v.decoAutoFgEnabled, true);
  assert.equal(v.decoAutoBgEnabled, undefined, "只开前景不得打开自动背景");
  assert.ok(v.decoAutoBgLocations.includes("home"), "前景与背景共用当前地点收录");
  assert.equal(v.foreground_image1, "home");
  assert.equal(v.background_image1, undefined, "只开前景不得写背景变量");
  assert.match(w.document.querySelector("[data-deco-auto-state]").textContent, /前景：已启用/);
  page = w.document.querySelector("[data-deco-page]");
  page.querySelector("[data-deco-auto-fg-toggle]").click();
  await wait(2);
  assert.equal(v.decoAutoFgEnabled, false);
  assert.equal(v.decoAutoFgActive, false);
  assert.match(w.document.querySelector("[data-deco-auto-state]").textContent, /前景：已停用/);
});

test("自动背景：一键添加所有图库地点并解除排除", async () => {
  const { w } = await openDeco({
    mutable: true,
    seed: { v: 1, lang: "zh", motion: false },
    setup: setupTown(),
    renderer: fakeRenderer()
  });
  const page = w.document.querySelector("[data-deco-page]");
  const v = w.SugarCube.State.variables;
  v.decoAutoBgExcluded = ["home"];
  page.querySelector("[data-deco-location-add-all]").click();
  await wait(2);
  assert.equal(v.decoAutoBgLocations.length, w.MapleLanternDeco.CATALOG.length, "一键添加应覆盖全部图库地点");
  assert.equal(v.decoAutoBgExcluded, undefined, "一键添加所有地点必须解除全部排除");
  assert.equal(w.document.querySelectorAll("[data-deco-location-remove]").length, w.MapleLanternDeco.CATALOG.length);
});

test("缩略图：有 IntersectionObserver 时不预拉全部图库", async () => {
  const dataUrl = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  let loads = 0;
  const observers = [];
  class FakeObserver {
    constructor(callback) { this.callback = callback; this.nodes = []; observers.push(this); }
    observe(node) { this.nodes.push(node); }
    unobserve(node) { this.nodes = this.nodes.filter((n) => n !== node); }
    disconnect() { this.disconnected = true; }
    trigger() { this.callback(this.nodes.map((node) => ({ isIntersecting: true, target: node }))); }
    triggerOne(node) { this.callback([{ isIntersecting: true, target: node }]); }
  }
  const { w } = await openDeco({
    mutable: true,
    seed: { v: 1, lang: "zh", motion: false },
    setup: setupTown(),
    renderer: fakeRenderer(),
    IntersectionObserver: FakeObserver,
    modUtils: { getImage: () => { loads++; return dataUrl; } }
  });
  await wait(15);
  assert.equal(loads, 6, "进入页面只探测背景/前景各三个图库哨兵，不批量拉图");
  const page = w.document.querySelector("[data-deco-page]");
  const bg1 = Array.from(page.querySelectorAll(".ml-deco-card")).find((card) => card.getAttribute("data-layer") === "background1");
  bg1.querySelector("[data-deco-select-image]").click();
  await wait(5);
  assert.equal(loads, 6, "打开图库也只登记观察，不加载全部 88 张");
  const pickerObservers = observers.filter((observer) => observer.nodes.some((node) => node.classList && node.classList.contains("ml-deco-pick-thumb")));
  assert.equal(pickerObservers.length, 1, "122 项图库应共用一只观察器，而不是一图一只");
  const pickerObserver = pickerObservers[0];
  const firstThumb = pickerObserver.nodes.find((node) => node.classList && node.classList.contains("ml-deco-pick-thumb"));
  pickerObserver.triggerOne(firstThumb);
  await wait(5);
  assert.equal(loads, 7, "进入视口的那一张才真正读取");
});

test("图库缺包：状态提示与图片缺失文案", async () => {
  const { w } = await openDeco({
    mutable: true,
    seed: { v: 1, lang: "zh", motion: false },
    setup: setupTown(),
    renderer: fakeRenderer(),
    modUtils: { getImage: () => undefined }
  });
  await wait(15);
  let page = w.document.querySelector("[data-deco-page]");
  assert.match(page.querySelector("[data-deco-pack-status]").textContent, /图库包未加载/);
  assert.ok(page.querySelector("[data-deco-pack-status]").classList.contains("is-missing"));
  assert.equal(page.querySelector("[data-deco-auto-toggle]").disabled, true, "缺包时不得开启自动背景");
  assert.equal(page.querySelector("[data-deco-location-add-all]").disabled, true, "缺包时不得一键添加所有地点");
  assert.equal(page.querySelector("[data-deco-pack-retry]").hidden, false, "缺包时应给重新检测入口");
  assert.equal(w.MapleLanternDecoPanel.mode(), "native");

  const bg1 = Array.from(page.querySelectorAll(".ml-deco-card")).find((node) => node.getAttribute("data-layer") === "background1");
  bg1.querySelector("[data-deco-select-image]").click();
  await wait(2);
  const picker = page.querySelector(".ml-deco-picker");
  const beach = Array.from(picker.querySelectorAll(".ml-deco-pick")).find((item) => /beach/.test(item.textContent));
  const none = Array.from(picker.querySelectorAll(".ml-deco-pick")).find((item) => /^无/.test(item.textContent.trim()));
  assert.equal(beach.disabled, true, "缺包时不得从图库选中不存在的图");
  assert.equal(none.disabled, false, "缺包时仍应允许清除背景");

  w.MapleLanternDecoPanel.setImage(w.MapleLanternDeco.LAYERS[0], "beach", "background1");
  await wait(2);
  page = w.document.querySelector("[data-deco-page]");
  const card = Array.from(page.querySelectorAll(".ml-deco-card")).find((node) => node.getAttribute("data-layer") === "background1");
  assert.equal(card.querySelector(".ml-deco-thumb-empty").textContent, "图片缺失");
  assert.equal(card.querySelector(".ml-deco-thumb").getAttribute("data-thumb-state"), "missing");
});

test("图库抽查：部分缺图显示不完整，重新检测后恢复", async () => {
  const dataUrl = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  let ready = false;
  const calls = [];
  const { w } = await openDeco({
    mutable: true,
    seed: { v: 1, lang: "zh", motion: false },
    setup: setupTown(),
    renderer: fakeRenderer(),
    modUtils: {
      getImage: () => {
        calls.push(1);
        return (ready || calls.length === 1) ? dataUrl : undefined;
      }
    }
  });
  await wait(15);
  let page = w.document.querySelector("[data-deco-page]");
  assert.match(page.querySelector("[data-deco-pack-status]").textContent, /图库不完整/);
  assert.ok(page.querySelector("[data-deco-pack-status]").classList.contains("is-partial"));
  assert.equal(page.querySelector("[data-deco-pack-hint]").hidden, false);
  assert.equal(page.querySelector("[data-deco-pack-retry]").hidden, false);
  assert.ok(calls.length >= 3, "应抽查多个哨兵");

  ready = true;
  page.querySelector("[data-deco-pack-retry]").click();
  await wait(20);
  page = w.document.querySelector("[data-deco-page]");
  assert.match(page.querySelector("[data-deco-pack-status]").textContent, /图库已接入/);
  assert.ok(page.querySelector("[data-deco-pack-status]").classList.contains("is-ready"));
  assert.equal(page.querySelector("[data-deco-pack-hint]").hidden, true);
  assert.equal(page.querySelector("[data-deco-pack-retry]").hidden, true);
  assert.ok(calls.length > 3, "重新检测必须重新读取哨兵");
});

test("自动名单：图库无图的地点明确标记并警告", async () => {
  const { w } = await openDeco({
    mutable: true,
    seed: { v: 1, lang: "zh", motion: false },
    setup: setupTown(),
    renderer: fakeRenderer()
  });
  const page = w.document.querySelector("[data-deco-page]");
  const input = page.querySelector("[data-deco-location-input]");
  input.value = "world";
  page.querySelector("[data-deco-location-add]").click();
  await wait(2);
  const v = w.SugarCube.State.variables;
  assert.deepEqual(Array.from(v.decoAutoBgLocations), ["world"]);
  const fresh = w.document.querySelector("[data-deco-page]");
  const remove = fresh.querySelector("[data-deco-location-remove='world']");
  assert.ok(remove);
  const chip = remove.parentNode;
  assert.ok(chip.classList.contains("is-missing"), "无图地点应有缺失标记");
  assert.match(chip.textContent, /图库无此图/);
  assert.match(fresh.querySelector("[data-deco-auto-no-image]").textContent, /world/);
});

test("原模组存在时让位：布景页显示原模组接管，不重复注册", async () => {
  const renderer = fakeRenderer(true);
  const { w } = await openDeco({
    mutable: true,
    seed: { v: 1, lang: "zh", motion: false },
    setup: setupTown(),
    renderer
  });
  assert.equal(w.MapleLanternDeco.mode(), "external");
  assert.match(w.document.querySelector("[data-deco-page]").textContent, /原模组接管/);
  assert.match(w.document.querySelector("[data-deco-page]").textContent, /不注册布景层/);
});

test("销毁：移除布景页并清空 API", async () => {
  const { w } = await openDeco({
    mutable: true,
    seed: { v: 1, lang: "zh", motion: false },
    setup: setupTown(),
    renderer: fakeRenderer()
  });
  assert.ok(w.document.querySelector("[data-deco-page]"));
  const api = w.MapleLanternDecoPanel;
  api.destroy();
  assert.equal(w.MapleLanternDecoPanel, null);
  assert.equal(w.document.querySelector("[data-deco-page]"), null);
});

test("1.7.0 布景页：逐层透明度/混合、场景预设开关、本地图入口", async () => {
  const { w } = await openDeco({
    mutable: true,
    seed: { v: 1, lang: "zh", motion: false },
    setup: setupTown(),
    renderer: fakeRenderer()
  });
  const page = w.document.querySelector("[data-deco-page]");
  const alpha = page.querySelector('[data-deco-alpha="background1"]');
  assert.ok(alpha, "每层必须有透明度滑杆");
  alpha.value = "40";
  alpha.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(2);
  assert.equal(w.SugarCube.State.variables.decoImageAlpha.background1, 0.4);

  const blend = page.querySelector('[data-deco-blend="background1"]');
  assert.ok(blend, "每层必须有混合模式下拉");
  blend.value = "multiply";
  blend.dispatchEvent(new w.Event("change", { bubbles: true }));
  await wait(2);
  assert.equal(w.SugarCube.State.variables.decoImageComposite.background1, "multiply");

  assert.ok(page.querySelector("[data-deco-auto-scene-toggle]"), "场景预设开关");
  assert.ok(page.querySelector('[data-deco-local-import="background1"]'), "本地图导入入口");
  assert.ok(page.querySelector('[data-deco-preset-locations="1"]'), "预设显示地点绑定");
});

test("独立布景页：图层未选图时显示“无”，不把内部值 none 丢给玩家", async () => {
  const { w } = await openDeco({
    mutable: true,
    seed: { v: 1, lang: "zh", motion: false },
    setup: setupTown(),
    renderer: fakeRenderer()
  });
  const names = [...w.document.querySelectorAll("[data-deco-page] .ml-deco-name")].map((n) => n.textContent.trim());
  assert.ok(names.length >= 9, "九层都要有图层名");
  assert.ok(!names.includes("none"), "未选图的图层应显示本地化占位，实际：" + names.join(" | "));
  assert.ok(names.filter((n) => n === "无").length >= 1, "中文界面应显示“无”");
});
