/* 灯台 MapleLantern — 2.1.3 审查修复回归（src/maplelantern-native.js）
   每条修复对应：可驱动的走 DOM 行为断言；内部状态/句柄类走源码静态断言。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { createEnv } = require("./env.js");
const { makeTick } = require("./helpers.js");

const tick = makeTick(30);
const NATIVE_SRC = fs.readFileSync(path.join(__dirname, "..", "src", "maplelantern-native.js"), "utf8");

/* ---------- A. 死代码：四个零调用函数已删除 ---------- */
test("审查A：isCeIconNode / isCeAnchorNode / setImp / onReady 已无引用", () => {
  assert.ok(!NATIVE_SRC.includes("isCeIconNode"), "isCeIconNode 残留");
  assert.ok(!NATIVE_SRC.includes("isCeAnchorNode"), "isCeAnchorNode 残留");
  assert.ok(!NATIVE_SRC.includes("setImp("), "setImp 残留");
  assert.ok(!NATIVE_SRC.includes("function onReady"), "onReady 残留");
});

/* ---------- B. 商店工具按钮保留 img/a，销毁后还原原节点 ---------- */
test("审查B：商店工具按钮保留线稿 img 与 a，destroy 后还原原节点", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<div id="clothingShop-div"><div id="clothes-list">' +
    '<div class="filters-button no-numberify div-link">' +
    '<img class="icon" src="filter.png" alt=""><a href="#" data-shop-tool="filters"></a></div>' +
    '<div class="clothingshop-options-button no-numberify div-link">Opt.<a href="#"></a></div>' +
    '</div></div>';
  w.MapleLanternNative.refresh();
  await tick(w);

  const tools = Array.from(p.querySelectorAll("#clothes-list .ml-shop-tool"));
  assert.equal(tools.length, 2, "工具按钮收进工具栏");
  const filters = tools[0];
  assert.ok(filters.querySelector("img"), "线稿 img 不得被 textContent 清空剥掉");
  assert.ok(filters.querySelector("a"), "链接节点保留");
  assert.ok(filters.querySelector(".ml-shop-tool-label"), "标签壳已生成");

  w.MapleLanternNative.destroy();
  const restored = p.querySelector("#clothes-list .filters-button");
  assert.ok(restored, "销毁后按钮仍在原列表内");
  assert.ok(restored.querySelector("img"), "销毁后线稿 img 还原");
  assert.ok(restored.querySelector("a"), "销毁后链接还原");
  assert.equal(p.querySelector(".ml-shop-tools"), null, "工具栏壳已拆除");
  assert.equal(restored.classList.contains("ml-shop-tool"), false, "灯台标记已清");
  assert.equal(restored.querySelector(".ml-shop-tool-label"), null, "标签壳已拆除");
});

/* ---------- C. 统计折叠体拆包后销毁还原原始子节点 ---------- */
test("审查C：统计折叠体拆包后 destroy 还原原始子节点", async () => {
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
  assert.equal(fold.querySelectorAll(".ml-stat-row").length, 2);

  w.MapleLanternNative.destroy();
  assert.equal(body.querySelector(".ml-stat-rows"), null, "两栏行壳已拆除");
  assert.equal(fold.getAttribute("data-ml-stat-rows"), null, "拆包标记已清");
  assert.match(fold.textContent, /Vaginal virginity/, "原始文本节点还原");
  assert.match(fold.textContent, /haven't gone on any dates/, "尾部备注文本还原");
  assert.equal(fold.querySelectorAll("br").length, 3, "原始 <br> 还原");
});

/* ---------- D. featsIntro 重试链句柄入 state + disposed 守卫 ---------- */
test("审查D：featsIntro 重试句柄登记 state.featsTimer，回调判 disposed，新链先清旧", () => {
  assert.ok(NATIVE_SRC.includes("state.featsTimer"), "featsTimer 未入 state");
  assert.match(NATIVE_SRC, /state\.featsTimer\s*=\s*setTimeout/);
  assert.match(NATIVE_SRC, /if \(state\.featsTimer\)\s*\{ clearTimeout\(state\.featsTimer\)/);
  assert.ok(NATIVE_SRC.includes("state.featsTimer = null"), "链首清空句柄");
  /* 重试链回调首行 disposed 守卫 */
  const armIdx = NATIVE_SRC.indexOf("function armFeatsIntro");
  const armBody = NATIVE_SRC.slice(armIdx, armIdx + 600);
  assert.match(armBody, /if \(state\.disposed\)/);
});

/* ---------- E. onClick 一次性延迟任务统一走带守卫调度器 ---------- */
test("审查E：一次性延迟任务走 later 调度器，句柄登记、销毁清空", () => {
  assert.match(NATIVE_SRC, /function later\(/);
  assert.ok(NATIVE_SRC.includes("state.lateTimers"), "延迟句柄登记入 state");
  assert.ok(NATIVE_SRC.includes("clearLateTimers"), "批量清理函数存在");
  assert.match(NATIVE_SRC, /if \(state\.disposed\) \{ return; \}/, "调度器回调首行 disposed 守卫");
  /* 旧裸 setTimeout 仅保留 rAF 回退与启动兜底；onClick 五处已改 later */
  assert.match(NATIVE_SRC, /later\(180, schedule\)/);
  assert.match(NATIVE_SRC, /later\(150, schedule\)/);
  assert.match(NATIVE_SRC, /later\(80,/);
});

/* ---------- F. resize 防抖合并，timer 登记可清理 ---------- */
test("审查F：resize 走防抖合并，resizeTimer 登记并在解绑时清除", () => {
  assert.ok(NATIVE_SRC.includes("state.resizeTimer"), "resizeTimer 未入 state");
  assert.match(NATIVE_SRC, /state\.resizeTimer\s*=\s*setTimeout/);
  assert.match(NATIVE_SRC, /if \(state\.resizeTimer\)\s*\{ clearTimeout\(state\.resizeTimer\)/);
  assert.match(NATIVE_SRC, /if \(state\.disposed\) \{ return; \}/, "防抖回调带 disposed 守卫");
});

/* ---------- G. mount 守卫同时检查 disposed 与 mounted ---------- */
test("审查G：mount() 首行守卫同时判 disposed 与 mounted", () => {
  assert.match(NATIVE_SRC, /function mount\(\) \{\s*if \(state\.disposed \|\| state\.mounted\)/);
  assert.match(NATIVE_SRC, /if \(!state\.mounted && !state\.disposed\) \{ mount\(\)/, "兜底定时器也判 disposed");
});

/* ---------- H. overlayFinder 观察目标收窄 ---------- */
test("审查H：overlayFinder 保持观察 documentElement（评估后不收窄，避免漏 #customOverlay 换代）", () => {
  assert.match(NATIVE_SRC, /overlayFinder\.observe\(doc\.documentElement, \{ childList: true, subtree: true \}\)/);
  assert.ok(!/getElementById\("story"\) \|\| doc\.body/.test(NATIVE_SRC), "不得把观察目标收窄到 #story/body");
});

/* ---------- I. 悬浮按钮尺寸缓存，避免每轮强制布局 ---------- */
test("审查I：applyFloatPosition 缓存已量尺寸，避免每轮读 offsetWidth/Height", () => {
  assert.ok(NATIVE_SRC.includes("__mlFloatW"), "宽度缓存键未使用");
  assert.ok(NATIVE_SRC.includes("__mlFloatH"), "高度缓存键未使用");
});

/* ---------- J. shellElement 表格容器白名单精确比对 ---------- */
test("审查J：display 表格容器精确白名单，不再前缀匹配 table-cell/caption", () => {
  assert.ok(!NATIVE_SRC.includes('indexOf("table")'), "前缀匹配未移除");
  assert.match(NATIVE_SRC, /d === "table" \|\| d === "inline-table"/);
});

/* ---------- K. 黑名单回退直写走净化合并，不丢其它设置 ---------- */
test("审查K：回退直写经 sanitizeSettings 合并，其它设置与黑名单都保留", async () => {
  const { w } = createEnv({
    seed: JSON.stringify({ v: 1, lang: "zh", motion: false, optFloatNext: true, optQuickNext: true })
  });
  await tick(w);
  /* 强制 persistQuickBlacklist 走直写回退分支：让 api.updateSetting 抛错。 */
  w.MapleLanternNative.refresh();
  w.MapleLantern.updateSetting = function () { throw new Error("stub: force fallback"); };
  const doc = w.document;
  const p = doc.querySelector("#passages .passage");
  p.innerHTML = '<a class="link-internal macro-link" data-passage="Leave">离开</a>';
  w.MapleLanternNative.refresh();
  await tick(w, 120);
  assert.ok(doc.querySelector(".ml-quick-next"), "快捷按钮生成");

  /* 第一次关闭：本次隐藏，不写黑名单。 */
  doc.querySelector(".ml-quick-next-close").click();
  await tick(w);
  assert.equal(doc.querySelector(".ml-quick-next"), null);

  /* 切页再返回，第二次关闭才加入黑名单（回退直写分支）。 */
  w.SugarCube.State.passage = "Garden";
  p.innerHTML = '<a class="link-internal macro-link" data-passage="Walk">离开</a>';
  w.MapleLanternNative.refresh();
  await tick(w, 120);
  w.SugarCube.State.passage = "School Hallway";
  p.innerHTML = '<a class="link-internal macro-link" data-passage="Leave">离开</a>';
  w.MapleLanternNative.refresh();
  await tick(w, 120);
  doc.querySelector(".ml-quick-next-close").click();
  await tick(w);

  const saved = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.equal(saved.lang, "zh", "其它设置（lang）未被回退合并丢掉");
  assert.deepEqual(saved.quickNextBlacklist, ["School Hallway"], "黑名单已写入");
});

/* ---------- L. 金额前后缀原样保留，关闭还原 ---------- */
test("审查L：金额币种前缀原样保留，带小数/非数字不动，destroy 还原", async () => {
  const { w } = createEnv();
  await tick(w);
  const stats = w.document.getElementById("stats");
  stats.innerHTML = "<div class='content'><div class='first-row'><div class='centered-elements'>" +
    "<div><span class='true'>$500</span></div>" +
    "<div><span class='clockContainer'>10:14</span></div>" +
    "</div></div></div>";
  w.MapleLanternNative.refresh();
  await tick(w);
  const money = stats.querySelector(".true");
  assert.equal(money.textContent, "$500.00", "美元前缀保留并补 .00");
  assert.equal(money.getAttribute("data-ml-money-base"), "$500", "原始金额入 base 供还原");

  w.MapleLanternNative.destroy();
  assert.equal(stats.querySelector(".true").textContent, "$500", "关闭后还原原始金额");
});

/* ---------- M. 拖拽防误触字段解绑/清理时复位 ---------- */
test("审查M：nextSuppressEl/nextSuppressUntil 在解绑与清理路径复位", () => {
  assert.match(NATIVE_SRC, /state\.nextSuppressEl = null/);
  assert.match(NATIVE_SRC, /state\.nextSuppressUntil = 0/);
  /* clearMarks 与 unbind 两条路径都复位 */
  const unbindIdx = NATIVE_SRC.indexOf("function unbind");
  assert.match(NATIVE_SRC.slice(unbindIdx), /nextSuppressEl = null/);
});

/* ---------- N. 适配器 actionKey 入数据，中文 action 保留兜底 ---------- */
test("审查N：六个适配器带 actionKey，compatReport 行透传，action 中文兜底保留", () => {
  const { w } = createEnv();
  const list = w.MapleLanternNative.adapters;
  const expected = ["compat.host.action", "compat.ce.action", "compat.mee.action",
    "compat.basicneeds.action", "compat.smartphone.action", "compat.modloaderNeo.action"];
  const actualKeys = list.map(a => a.actionKey);
  for (let i = 0; i < expected.length; i++) { assert.equal(actualKeys[i], expected[i]); }
  const report = w.MapleLanternNative.compatReport();
  for (const row of report.detected.concat(report.clear)) {
    assert.ok(row.actionKey, `${row.id} 行缺 actionKey`);
    assert.ok(row.action, `${row.id} 中文兜底 action 保留`);
  }
});

/* ---------- O. 统计合并搬运的节点在销毁后插回原容器 ---------- */
test("审查O：mergeStatsRows 搬走的 left-fixed 与 second-row 子节点销毁后还原", async () => {
  const { w } = createEnv();
  await tick(w);
  const stats = w.document.getElementById("stats");
  stats.innerHTML = "<div class='left-fixed expanded' tooltip='inside'>" +
    "<img class='icon_ui' src='img/ui/sidebar-open.png'></div>" +
    "<div class='content'><div class='first-row'><div class='centered-elements'>" +
    "<div><span class='true'>£95,160.00</span></div>" +
    "<div><span class='clockContainer'>10:14</span></div>" +
    "</div></div><div class='second-row'><div>" +
    "<img class='icon_ui' src='img/ui/sidebar-day.png'><span>星期四 10月23日</span>" +
    "</div></div></div>";
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(stats.getAttribute("data-ml-stats-merged"), "1");
  const wrap = stats.querySelector(".centered-elements");
  assert.equal(wrap.children.length, 4, "展开态合并四格");

  w.MapleLanternNative.destroy();
  assert.equal(stats.getAttribute("data-ml-stats-merged"), null, "合并标记已清");
  const left = stats.querySelector(":scope > .left-fixed");
  assert.ok(left, "left-fixed 插回 #stats 直属层");
  const second = stats.querySelector(".content > .second-row");
  assert.equal(second.children.length, 1, "second-row 日期子节点插回");
  assert.match(second.textContent, /10月23日/);
});

/* ---------- O. CE 分隔壳逆操作：源码含拆壳回插逻辑 ---------- */
test("审查O：clearCheatPanelLayout 拆 mln-ce-sep 壳并把子节点插回原位", () => {
  const idx = NATIVE_SRC.indexOf("function clearCheatPanelLayout");
  const body = NATIVE_SRC.slice(idx, idx + 1200);
  assert.match(body, /\.mln-ce-sep/);
  assert.match(body, /while \(sep\.firstChild\) \{ parent\.insertBefore\(sep\.firstChild, sep\); \}/);
});

/* ---------- O. radio 标记属性销毁时清除 ---------- */
test("审查O：data-ml-radio-* 标记属性在 clearMarks 中清除", () => {
  assert.match(NATIVE_SRC, /"data-ml-radio-" \+ n/);
  assert.match(NATIVE_SRC, /radioAttrs/);
  assert.match(NATIVE_SRC, /\["row", "cell", "col", "grid", "wide", "fullrow", "checked"\]/);
  const clearIdx = NATIVE_SRC.indexOf("function clearMarks");
  const body = NATIVE_SRC.slice(clearIdx, clearIdx + 4000);
  assert.match(body, /removeAttribute\(radioAttrs\[ai\]\)/);
});
