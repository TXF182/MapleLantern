/* 灯台 MapleLantern — 2.0.6 日常快速按钮回归
   覆盖：
     ① 设置默认值、清洗、开关页子项、关键词/黑名单编辑与配置导入导出；
     ② 普通 passage 内联「离开/继续/返回」按优先级生成镜像按钮并转发点击；
     ③ 否定词、隐藏/禁用/侧栏/弹层/外链、#next/战斗页/OPT 冲突跳过；
     ④ 重复扫描、源链接消失后重扫、可拖动与防误触；
     ⑤ 关闭角标：临时隐藏 → 再关进黑名单 → 清空恢复；
     ⑥ 与战斗悬浮继续共用宽高变量、位置记忆与拖拽状态机。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { createEnv } = require("./env.js");

const CSS = fs.readFileSync(path.join(__dirname, "..", "src", "maplelantern-native.css"), "utf8").replace(/\s+/g, " ");
const STYLE = fs.readFileSync(path.join(__dirname, "..", "src", "style.css"), "utf8").replace(/\s+/g, " ");
const C = require("../src/core.js");
const BOOT = require("../src/boot.json");
const { makeTick } = require("./helpers.js");

const tick = makeTick(30);
function shell(html) {
  return "<div id='story'><div id='passages'><div class='passage'>" + html + "</div></div></div>" +
    "<div id='ui-bar'><a class='link-internal' data-passage='Sidebar'>离开</a></div>";
}
async function boot(w) {
  await tick(w, 80);
  w.MapleLanternNative.refresh();
  await tick(w, 180);
}
const ON = { v: 1, lang: "zh", motion: false, optFloatNext: true, optQuickNext: true };

test("2.0.6 核心设置：两类悬浮按钮默认开启，关键词与黑名单逐项清洗", () => {
  assert.equal(C.VERSION, BOOT.version);
  assert.equal(C.DEFAULTS.optFloatNext, true);
  assert.equal(C.DEFAULTS.optQuickNext, true);
  assert.ok(Array.isArray(C.DEFAULTS.quickNextRules));
  assert.ok(C.DEFAULTS.quickNextRules.includes("离开"));
  assert.deepEqual(C.DEFAULTS.quickNextBlacklist, []);
  const def = C.sanitizeSettings({});
  assert.equal(def.value.optQuickNext, true);
  assert.deepEqual(def.value.quickNextRules, C.DEFAULTS.quickNextRules);
  const bad = C.sanitizeSettings({
    optQuickNext: "yes",
    quickNextRules: [" 离开 ", "离开", "Leave", "leave", "", 12],
    quickNextBlacklist: [" School Hallway ", "School Hallway", "", 42, "y".repeat(100)]
  });
  assert.equal(bad.repaired, true);
  assert.equal(bad.value.optQuickNext, true, "非布尔值回默认开");
  assert.equal(bad.value.quickNextRules.length, 2, "关键词去重并忽略非法项");
  assert.equal(bad.value.quickNextRules[0], "离开");
  assert.equal(bad.value.quickNextRules[1], "Leave", "英文关键词只保留首次出现的写法");
  assert.equal(bad.value.quickNextBlacklist.length, 2);
  assert.equal(bad.value.quickNextBlacklist[0], "School Hallway");
  assert.equal(bad.value.quickNextBlacklist[1].length, 80, "黑名单单条最长 80 字符");
  assert.equal(C.cleanQuickRules(["x".repeat(30)])[0].length, 20, "关键词单条最长 20 字符");
  assert.deepEqual(C.sanitizeSettings({ quickNextRules: [] }).value.quickNextRules, [], "显式清空必须保存为空");
  assert.deepEqual(C.cleanQuickRules([" 返回 ", "返回", "出去"]), ["返回", "出去"]);
  assert.deepEqual(C.cleanQuickBlacklist([" A ", "A", "B"]), ["A", "B"]);
});

test("开关页：两类按钮默认开启；日常快速按钮挂在首卡尺寸区下，可关闭并从界面恢复", async () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  await tick(w, 80);
  w.MapleLantern.open();
  const doc = w.document;
  doc.querySelector('[data-tab="switches"]').click();
  const fields = doc.querySelectorAll(".ml-field--opt");
  assert.equal(fields.length, 11, "子设置不能多占一个主开关卡");
  const card = doc.querySelector('[data-opt-key="optFloatNext"]');
  const quickBox = card.querySelector('[data-quick-next-settings="1"]');
  assert.ok(quickBox, "首卡必须包含日常快速按钮设置区");
  assert.equal(quickBox.hidden, false, "默认开启时日常设置区直接展开");
  const sub = card.querySelector('[data-opt-key="optQuickNext"] .ml-switch');
  assert.ok(sub, "总开关下要有日常快速按钮子开关");
  assert.equal(sub.getAttribute("aria-checked"), "true");
  const detail = quickBox.querySelector('[data-quick-detail="1"]');
  assert.equal(detail.hidden, false, "默认开启时关键词与黑名单直接展开");

  card.querySelector('[data-opt-key="optFloatNext"] .ml-switch').click();
  await tick(w, 120);
  assert.equal(quickBox.hidden, true, "关闭总开关后整块收起");
  card.querySelector('[data-opt-key="optFloatNext"] .ml-switch').click();
  await tick(w, 120);
  assert.equal(quickBox.hidden, false, "重新打开总开关后显示日常设置");
  sub.click();
  await tick(w, 120);
  assert.equal(sub.getAttribute("aria-checked"), "false");
  assert.equal(detail.hidden, true, "关闭日常快速按钮后详情收起");
  assert.equal(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).optQuickNext, false);
  sub.click();
  await tick(w, 120);
  assert.equal(sub.getAttribute("aria-checked"), "true");
  assert.equal(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).optQuickNext, true);
  assert.equal(detail.hidden, false);
  const rulesTa = quickBox.querySelector('textarea[data-quick-text="rules"]');
  assert.ok(rulesTa.value.includes("离开"), "关键词框应带出默认关键词");
  const blackTa = quickBox.querySelector('textarea[data-quick-text="blacklist"]');
  assert.ok(blackTa);

  rulesTa.value = "返回\n 离开 \n返回\n";
  rulesTa.dispatchEvent(new w.Event("change", { bubbles: true }));
  assert.deepEqual(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).quickNextRules, ["返回", "离开"]);
  rulesTa.value = "";
  rulesTa.dispatchEvent(new w.Event("change", { bubbles: true }));
  assert.deepEqual(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).quickNextRules, [], "清空关键词必须保存为空数组");
  quickBox.querySelector('[data-quick-action="reset-rules"]').click();
  assert.deepEqual(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).quickNextRules, C.DEFAULTS.quickNextRules.slice());
  assert.ok(rulesTa.value.includes("离开"), "恢复默认后文本框同步");

  blackTa.value = "School Hallway\n\nGarden\nSchool Hallway";
  blackTa.dispatchEvent(new w.Event("change", { bubbles: true }));
  assert.deepEqual(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).quickNextBlacklist, ["School Hallway", "Garden"]);
  quickBox.querySelector('[data-quick-action="clear-blacklist"]').click();
  assert.deepEqual(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).quickNextBlacklist, [], "清空黑名单必须真正保存为空");
  assert.equal(blackTa.value, "");
});

test("配置导入导出：关键词与黑名单随基础设置一起保存，空列表不被默认值覆盖", async () => {
  const { w } = createEnv({ seed: ON });
  await tick(w, 80);
  w.MapleLantern.open();
  const exported = JSON.parse(w.MapleLantern._exportConfigText());
  assert.equal(exported.settings.optQuickNext, true);
  assert.ok(Array.isArray(exported.settings.quickNextRules));
  const res = w.MapleLantern._importConfigText(JSON.stringify({
    schema: "maplelantern.config", schemaVersion: 1,
    settings: {
      v: 1, lang: "zh", optFloatNext: true, optQuickNext: true,
      quickNextRules: [" 离开 ", "离开", "返回"],
      quickNextBlacklist: [" School Hallway ", "School Hallway", "Garden"]
    }
  }));
  assert.equal(res.ok, true);
  let saved = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.deepEqual(saved.quickNextRules, ["离开", "返回"]);
  assert.deepEqual(saved.quickNextBlacklist, ["School Hallway", "Garden"]);
  const cleared = w.MapleLantern._importConfigText(JSON.stringify({
    schema: "maplelantern.config", schemaVersion: 1,
    settings: { v: 1, lang: "zh", optFloatNext: true, optQuickNext: true, quickNextRules: [], quickNextBlacklist: [] }
  }));
  assert.equal(cleared.ok, true);
  saved = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.deepEqual(saved.quickNextRules, []);
  assert.deepEqual(saved.quickNextBlacklist, []);
});

test("普通 passage：按关键词优先级生成一个镜像按钮，去序号/耗时并转发原选项点击", async () => {
  const { w } = createEnv({
    seed: ON,
    html: shell(
      '<p>走廊尽头。</p>' +
      '<a class="link-internal macro-link" data-passage="Hall">返回大厅 (0:02)</a>' +
      '<a class="link-internal macro-link" data-passage="Leave">(1) 离开 (0:05)</a>' +
      '<a class="link-internal macro-link" data-passage="Next">继续</a>'
    )
  });
  await boot(w);
  const doc = w.document;
  const wrap = doc.querySelector(".ml-quick-next[data-ml-quick-next='1']");
  assert.ok(wrap, "普通 passage 应有日常快捷按钮");
  assert.equal(doc.querySelectorAll(".ml-quick-next").length, 1, "每页只生成一个");
  assert.equal(wrap.getAttribute("data-ml-next-float"), "1");
  const action = wrap.querySelector(".ml-quick-next-btn");
  assert.equal(action.textContent, "离开", "默认关键词里「离开」优先于「继续/返回」，且要去掉序号和耗时");
  assert.equal(action.getAttribute("aria-label"), "快捷选项：离开");

  const source = doc.querySelector('a[data-passage="Leave"]');
  let leaveClicks = 0, sideClicks = 0, otherClicks = 0;
  source.addEventListener("click", (e) => { e.preventDefault(); leaveClicks++; });
  doc.querySelector('#ui-bar a').addEventListener("click", (e) => { e.preventDefault(); sideClicks++; });
  doc.querySelectorAll("#passages a[data-passage]").forEach((a) => {
    if (a !== source) { a.addEventListener("click", (e) => { e.preventDefault(); otherClicks++; }); }
  });
  action.click();
  assert.equal(leaveClicks, 1, "点击镜像按钮要转发一次原选项");
  assert.equal(sideClicks, 0, "侧栏里的同名「离开」不能被扫描");
  assert.equal(otherClicks, 0);

  w.MapleLantern.updateSetting("quickNextRules", ["返回", "离开"]);
  w.MapleLanternNative.refresh();
  await tick(w, 160);
  const changed = doc.querySelector(".ml-quick-next .ml-quick-next-btn");
  assert.equal(changed.textContent, "返回大厅", "关键词行序就是优先级");
  changed.click();
  assert.equal(otherClicks, 1, "改写关键词后应转发新的源选项");

  /* 否定词不能误命中；同关键词取 DOM 第一个可见链接。 */
  const p = doc.querySelector("#passages .passage");
  p.innerHTML = '<a class="link-internal macro-link" data-passage="No1">不离开</a>' +
    '<a class="link-internal macro-link" data-passage="No2">无法离开房间</a>' +
    '<a class="link-internal macro-link" data-passage="Keep">继续</a>';
  w.MapleLantern.updateSetting("quickNextRules", ["离开", "继续"]);
  w.MapleLanternNative.refresh();
  await tick(w, 160);
  assert.equal(doc.querySelector(".ml-quick-next .ml-quick-next-btn").textContent, "继续", "否定式「不离开/无法离开」不能当成离开");
});

test("跳过规则：隐藏/禁用/弹层/外链不参与；标准 #next 页、战斗页与 OPT 快捷继续让位", async () => {
  const { w } = createEnv({
    seed: ON,
    html: shell(
      '<a class="link-internal macro-link" data-passage="Hidden" style="display:none">离开</a>' +
      '<a class="link-internal macro-link" data-passage="Disabled" aria-disabled="true">离开</a>' +
      '<a class="link-internal macro-link" href="https://example.com">离开</a>' +
      '<div id="customOverlayContainer"><div id="customOverlay"><div id="customOverlayContent">' +
      '<a class="link-internal macro-link" data-passage="Overlay">离开</a></div></div></div>' +
      '<a class="link-internal macro-link" data-passage="Back">返回</a>'
    )
  });
  await boot(w);
  const doc = w.document;
  let wrap = doc.querySelector(".ml-quick-next");
  assert.ok(wrap);
  assert.equal(wrap.querySelector(".ml-quick-next-btn").textContent, "返回", "隐藏/禁用/外链/弹层都被排除");
  let clicks = 0;
  doc.querySelector('a[data-passage="Back"]').addEventListener("click", (e) => { e.preventDefault(); clicks++; });
  wrap.querySelector(".ml-quick-next-btn").click();
  assert.equal(clicks, 1);

  const p = doc.querySelector("#passages .passage");
  p.innerHTML = '<a class="link-internal macro-link" data-passage="Back">返回</a>';

  const add = (id, html) => {
    const d = doc.createElement("div");
    d.id = id;
    d.innerHTML = html;
    doc.body.appendChild(d);
    return d;
  };
  const next = add("next", '<button>(1) 继续</button>');
  w.MapleLanternNative.refresh();
  await tick(w, 120);
  assert.equal(doc.querySelector(".ml-quick-next"), null, "有 #next 的标准页跳过日常快捷按钮");
  next.remove();

  const list = add("listContainer", '<a class="link-internal macro-link" data-passage="X">离开</a>');
  w.MapleLanternNative.refresh();
  await tick(w, 120);
  assert.equal(doc.querySelector(".ml-quick-next"), null, "战斗/替换动作页跳过日常快捷按钮");
  list.remove();

  w.DolOptimization = { data: { NextButton: true } };
  w.MapleLanternNative.refresh();
  await tick(w, 120);
  assert.equal(doc.querySelector(".ml-quick-next"), null, "原版优化已启用快速继续时让位");
  w.DolOptimization = { data: { NextButton: false } };
  w.MapleLanternNative.refresh();
  await tick(w, 120);
  assert.ok(doc.querySelector(".ml-quick-next"), "OPT 关闭后灯台按钮恢复");
  delete w.DolOptimization;

  /* 关键词清空后不生成按钮。 */
  w.MapleLantern.updateSetting("quickNextRules", []);
  w.MapleLanternNative.refresh();
  await tick(w, 120);
  assert.equal(doc.querySelector(".ml-quick-next"), null);
});

test("幂等扫描与源链接替换：重复刷新不重复插按钮；源消失后重扫同文字新链接或移除", async () => {
  const { w } = createEnv({
    seed: ON,
    html: shell('<a class="link-internal macro-link" data-passage="Leave">离开</a>')
  });
  await boot(w);
  const doc = w.document;
  const p = doc.querySelector("#passages .passage");
  const first = doc.querySelector(".ml-quick-next");
  assert.ok(first);
  w.MapleLanternNative.refresh();
  await tick(w, 80);
  w.MapleLanternNative.refresh();
  await tick(w, 80);
  assert.equal(doc.querySelectorAll(".ml-quick-next").length, 1, "重复刷新只保留一个");
  assert.equal(doc.querySelector(".ml-quick-next"), first, "同一源链接不重建按钮（避免拖拽/按压被重置）");

  /* 源链接被重建，旧按钮还没刷新：点击时重新扫描并转发同文字的新链接。 */
  p.innerHTML = '<a class="link-internal macro-link" data-passage="Fresh">离开</a>';
  let freshClicks = 0;
  doc.querySelector('a[data-passage="Fresh"]').addEventListener("click", (e) => { e.preventDefault(); freshClicks++; });
  first.querySelector(".ml-quick-next-btn").click();
  assert.equal(freshClicks, 1, "源链接消失时按相同文字重扫并转发");

  /* 没有任何候选后刷新，旧按钮必须清掉。 */
  p.innerHTML = '<p>空房间。</p>';
  w.MapleLanternNative.refresh();
  await tick(w, 120);
  assert.equal(doc.querySelector(".ml-quick-next"), null);
});

test("日常按钮可拖动：与战斗按钮共用位置记忆，拖动后 450ms 防误触，关闭角标不触发拖动", async () => {
  const { w } = createEnv({
    seed: ON,
    width: 390,
    height: 844,
    html: shell('<a class="link-internal macro-link" data-passage="Leave">离开</a>')
  });
  w.localStorage.removeItem("MapleLantern.nextPos.v1");
  await boot(w);
  const doc = w.document;
  const wrap = doc.querySelector(".ml-quick-next");
  const btn = wrap.querySelector(".ml-quick-next-btn");
  const source = doc.querySelector('a[data-passage="Leave"]');
  let clicks = 0;
  source.addEventListener("click", (e) => { e.preventDefault(); clicks++; });

  btn.dispatchEvent(new w.MouseEvent("mousedown", { bubbles: true, button: 0, clientX: 300, clientY: 500 }));
  doc.dispatchEvent(new w.MouseEvent("mousemove", { bubbles: true, clientX: 160, clientY: 360 }));
  doc.dispatchEvent(new w.MouseEvent("mouseup", { bubbles: true, clientX: 160, clientY: 360 }));
  const pos = JSON.parse(w.localStorage.getItem("MapleLantern.nextPos.v1"));
  assert.ok(pos && typeof pos.x === "number" && typeof pos.y === "number", "拖动日常按钮也要写入同一位置记忆");
  assert.equal(wrap.style.getPropertyValue("--ml-next-x"), Math.round(pos.x) + "px");
  assert.equal(wrap.style.getPropertyValue("--ml-next-y"), Math.round(pos.y) + "px");
  assert.equal(wrap.getAttribute("data-ml-quick-next"), "1");

  btn.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
  assert.equal(clicks, 0, "刚拖完的 click 是误触，必须屏蔽");
  await tick(w, 500);
  btn.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
  assert.equal(clicks, 1, "超过 450ms 后正常转发");

  /* 关闭角标上的按下不进入拖动状态，也不能改位置。 */
  const before = w.localStorage.getItem("MapleLantern.nextPos.v1");
  const close = wrap.querySelector(".ml-quick-next-close");
  close.dispatchEvent(new w.MouseEvent("mousedown", { bubbles: true, button: 0, clientX: 300, clientY: 500 }));
  doc.dispatchEvent(new w.MouseEvent("mousemove", { bubbles: true, clientX: 80, clientY: 80 }));
  doc.dispatchEvent(new w.MouseEvent("mouseup", { bubbles: true, clientX: 80, clientY: 80 }));
  assert.equal(w.localStorage.getItem("MapleLantern.nextPos.v1"), before, "点角标不能拖走按钮");
  assert.equal(wrap.getAttribute("data-ml-next-dragging"), null);
});

test("关闭角标：首次隐藏本页本次，切页返回后再关加入黑名单，清空黑名单恢复显示", async () => {
  const { w } = createEnv({
    seed: ON,
    html: shell('<a class="link-internal macro-link" data-passage="Leave">离开</a>')
  });
  await boot(w);
  const doc = w.document;
  const p = doc.querySelector("#passages .passage");
  assert.ok(doc.querySelector(".ml-quick-next"));
  doc.querySelector(".ml-quick-next-close").click();
  assert.equal(doc.querySelector(".ml-quick-next"), null, "第一次关闭移除当前页按钮");
  assert.match((doc.querySelector(".ml-quick-toast") || {}).textContent || "", /本页本次已隐藏/);
  const savedAfterFirst = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.ok(!savedAfterFirst.quickNextBlacklist || savedAfterFirst.quickNextBlacklist.length === 0, "第一次不写黑名单");
  w.MapleLanternNative.refresh();
  await tick(w, 120);
  assert.equal(doc.querySelector(".ml-quick-next"), null, "同页刷新仍保持本次隐藏");

  /* 切到别的 passage 再回来，按钮重新出现，第二次关闭才加入黑名单。 */
  w.SugarCube.State.passage = "Garden";
  p.innerHTML = '<a class="link-internal macro-link" data-passage="Walk">离开</a>';
  w.MapleLanternNative.refresh();
  await tick(w, 120);
  assert.ok(doc.querySelector(".ml-quick-next"), "新页面正常显示");

  w.SugarCube.State.passage = "School Hallway";
  p.innerHTML = '<a class="link-internal macro-link" data-passage="Leave">离开</a>';
  w.MapleLanternNative.refresh();
  await tick(w, 120);
  assert.ok(doc.querySelector(".ml-quick-next"), "返回原页先恢复显示，等待第二次关闭");
  doc.querySelector(".ml-quick-next-close").click();
  assert.equal(doc.querySelector(".ml-quick-next"), null);
  assert.match((doc.querySelector(".ml-quick-toast") || {}).textContent || "", /已加入黑名单/);
  assert.deepEqual(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).quickNextBlacklist, ["School Hallway"]);

  w.MapleLanternNative.refresh();
  await tick(w, 120);
  assert.equal(doc.querySelector(".ml-quick-next"), null, "黑名单 passage 不再生成按钮");

  w.MapleLantern.updateSetting("quickNextBlacklist", []);
  w.MapleLanternNative.refresh();
  await tick(w, 120);
  assert.ok(doc.querySelector(".ml-quick-next"), "清空黑名单后恢复显示");
});

test("CSS 契约：日常按钮复用宽高变量、固定悬浮与拖拽手势，关闭角标有独立命中区", () => {
  assert.match(CSS, /\.ml-quick-next\[data-ml-quick-next="1"\]/);
  assert.match(CSS, /position:\s*fixed\s*!important/);
  assert.match(CSS, /min-width:\s*min\(calc\(6\.5em \* var\(--ml-next-w, 1\)\), calc\(100vw - 24px\)\)\s*!important/);
  assert.match(CSS, /min-height:\s*min\(calc\(\(30px \+ 22px \* var\(--mlc-font-scale, 1\)\) \* var\(--ml-next-h, 1\)\), calc\((?:var\(--ml-vh, 100vh\)|100vh) - 24px\)\)\s*!important/);
  assert.match(CSS, /cursor:\s*grab\s*!important/);
  assert.match(CSS, /touch-action:\s*none/);
  assert.match(CSS, /\.ml-quick-next-close\s*\{[^}]*width:\s*26px[^}]*height:\s*26px[^}]*min-height:\s*0/);
  assert.match(CSS, /@media\s*\(pointer:\s*coarse\)[^{]*\{\s*html\[data-ml-native="on"\] \.ml-quick-next \.ml-quick-next-close/);
  assert.match(CSS, /\.ml-quick-toast\s*\{/);
  assert.match(STYLE, /\.ml-quick-settings\s*\{/);
  assert.match(STYLE, /\.ml-quick-textfield \.ml-textarea\s*\{/);
});