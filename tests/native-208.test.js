/* 灯台 MapleLantern — 2.0.8 贴吧反馈修复回归
   覆盖：
     ① 冒号/多 span 的难度与加成提示完整收进选项卡，颜色类原样保留；
     ② 提示挂入链接末尾并保持行内流，不再独占第二行；
     ③ 开关「选项卡片」往返后文本与节点完整还原、可重复开启；
     ④ passage 级单选组（跳舞/观众/舞姿）整行单列，不铺半宽 grid，不误删正文换行；
     ⑤ 设置页专用容器仍保持两列；
     ⑥ 侧栏状态色交还原版语义类，仅 paper/grass 亮底主题保留深墨映射。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { createEnv } = require("./env.js");
const C = require("../src/core.js");

const CSS_RAW = fs.readFileSync(path.join(__dirname, "..", "src", "maplelantern-native.css"), "utf8");
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\s+/g, " ");

function tick(w, ms) { return new Promise((r) => w.setTimeout(r, ms || 30)); }
function cssRules() {
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(CSS))) {
    out.push({ sel: m[1].trim(), body: m[2].trim() });
  }
  return out;
}
function ruleBody(selPart) {
  const hits = cssRules().filter((r) => r.sel.includes(selPart));
  return hits.map((r) => r.body).join(" ");
}

test("多节点冒号提示：技能：难度（lewd/lblue）与 Success Chance 整段收进同一张卡", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<a class="link-internal macro-link" data-passage="A">闲聊</a> | ' +
    '<span class="orange">语文</span>：<span class="green">易如反掌</span> | ' +
    '<span class="lewd">诱惑</span>：<span class="lblue">略有难度</span><br>' +
    '<a class="link-internal macro-link" data-passage="B">撬锁</a> | ' +
    'Success Chance: <span class="lblue">85%</span><br>' +
    '<a class="link-internal macro-link" data-passage="C">探索</a> | ' +
    '<span class="orange">诡术</span>：<span class="green">易如反掌</span><br>' +
    '<a class="link-internal macro-link" data-passage="D">观察</a> | ' +
    '<span class="brown">压力</span>：<span class="anxious">焦虑</span>';
  w.MapleLanternNative.refresh();
  await tick(w);

  const a = p.querySelector('a[data-passage="A"]');
  const fx = a.querySelector('[data-ml-option-effects="1"]');
  assert.ok(fx, "提示盒必须挂在选项链接内部");
  assert.equal(fx.parentElement, a);
  assert.equal(fx.querySelectorAll(".ml-option-effect-item").length, 2, "竖线分段数必须正确");
  assert.equal(fx.querySelectorAll(".ml-option-effect-item")[0].textContent, "语文：易如反掌",
    "单个分段内的冒号、文本、技能色与难度色必须作为一个整体");
  assert.ok(fx.querySelector(".orange"), "技能色 orange 必须保留");
  assert.ok(fx.querySelector(".green"), "难度色 green 必须保留");
  assert.ok(fx.querySelector(".lewd"), "lewd 语义色必须识别并保留");
  assert.ok(fx.querySelector(".lblue"), "lblue 语义色必须识别并保留");

  const b = p.querySelector('a[data-passage="B"]');
  const fb = b.querySelector('[data-ml-option-effects="1"]');
  assert.ok(fb, "Success Chance 必须收进链接内部");
  assert.equal(fb.querySelectorAll(".ml-option-effect-item").length, 1);
  assert.equal(fb.textContent, "Success Chance: 85%", "冒号后的原始空格不能丢");
  assert.ok(fb.querySelector(".lblue"));

  const c = p.querySelector('a[data-passage="C"]');
  assert.equal(c.querySelector("[data-ml-option-effects]").textContent, "诡术：易如反掌");

  assert.equal(/(^|\s)[：:]\s*易如反掌/.test(p.textContent), false, "带前导冒号的难度不能漏在卡外");
  assert.equal((p.textContent.match(/Success Chance:/g) || []).length, 1, "文本提示只能出现一次，不能漏在卡外");
  const d = p.querySelector('a[data-passage="D"]');
  assert.equal(d.querySelector("[data-ml-option-effects]").textContent, "压力：焦虑");
  assert.ok(d.querySelector(".brown") && d.querySelector(".anxious"), "brown/anxious 等扩展语义色也要按整体收进提示");

  assert.equal(p.querySelectorAll(".ml-option-group").length, 4, "四个选项各自成卡，不能互相吞并");
});

test("开关选项卡片往返：文本与节点完整还原，再开幂等不重复竖线", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<a class="link-internal macro-link" data-passage="A">闲聊</a> | ' +
    '<span class="orange">语文</span>：<span class="green">易如反掌</span> | ' +
    '<span class="lewd">诱惑</span>：<span class="lblue">略有难度</span> | ' +
    'Success Chance: <span class="lblue">85%</span><br>' +
    '<a class="link-internal macro-link" data-passage="B">离开</a>';
  w.MapleLanternNative.refresh();
  await tick(w);

  const saved = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  saved.optOptions = false;
  w.localStorage.setItem("MapleLantern.settings.v1", JSON.stringify(saved));
  w.MapleLanternNative.refresh();
  await tick(w);

  assert.equal(p.querySelectorAll(".ml-option-group").length, 0, "关闭后选项卡要拆回原版");
  const a = p.querySelector('a[data-passage="A"]');
  assert.equal(a.textContent, "闲聊");
  assert.equal(p.querySelectorAll(".ml-option-effect-text").length, 0, "内部文本包装不能漏回原版");
  assert.equal(a.nextSibling.nodeValue, " | ", "链接与提示之间要补回原版分隔符");
  assert.ok(p.textContent.startsWith("闲聊 | 语文：易如反掌 | 诱惑：略有难度 | Success Chance: 85%"),
    "拆组后提示文本与空格要和原版一致");
  assert.ok(p.querySelector("span.orange") && p.querySelector("span.green") && p.querySelector("span.lewd") && p.querySelector("span.lblue"));
  assert.equal(p.querySelectorAll("a[data-passage='A'] span").length, 0, "提示不能仍留在链接里");

  saved.optOptions = true;
  w.localStorage.setItem("MapleLantern.settings.v1", JSON.stringify(saved));
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(p.querySelectorAll('[data-ml-option-effects="1"]').length, 1);
  assert.equal(p.querySelectorAll(".ml-option-effect-item").length, 3, "重复开启不能复制提示");
  assert.equal(p.querySelector(".ml-option-effects").textContent, "语文：易如反掌诱惑：略有难度Success Chance: 85%");
  assert.equal(/[|]/.test(p.textContent), false, "重新收卡后竖线由 CSS 伪元素提供，文本节点不残留竖线");
});

test("2.0.8 CSS 契约：默认关闭胶囊时提示在标题行内流、无第二行网格", () => {
  const fx = cssRules().filter((r) => r.sel.includes(".ml-option-effects") &&
    !r.sel.includes('data-ml-opt-option-pills')).map((r) => r.body).join(" ");
  assert.match(fx, /display: inline !important/, "提示盒必须 inline 跟在标题后");
  assert.equal(/grid-column/.test(fx), false, "不能再占整行 grid-column");
  assert.equal(/border|background|border-radius/.test(fx), false, "提示不能再画胶囊框撑高卡片");
  assert.match(fx, /white-space: normal/, "长提示允许自然折行");
  assert.match(ruleBody(".ml-option-effect-item"), /display: inline/);
  const sep = ruleBody(".ml-option-effect-item + .ml-option-effect-item::before");
  assert.match(sep, /content: " \| "/);
  assert.match(ruleBody(".ml-option-group > a.link-internal.macro-link"), /display: block !important/,
    "链接内提示要参与同一行文本流，链接不再用 flex 分栏");
  assert.match(ruleBody(".ml-option-group > a.link-internal.macro-link"), /line-height: 1\.45/);
  assert.match(ruleBody(".ml-option-group > a.link-internal.macro-link"),
    /padding: calc\(2px \+ 2px \* var\(--mlc-font-scale, 1\)\) 0 !important/,
    "胶囊或标题折行时上下保留呼吸位，不贴卡片边框");
  assert.match(ruleBody(".ml-option-group > a.link-internal.macro-link"), /align-content: center/,
    "保留整卡点击热区的同时，单行文字要在卡内垂直居中");
  assert.match(ruleBody('[data-ml-option-plain="1"] > a.link-internal.macro-link'), /align-content: center/,
    "无图标纯文本选项也要垂直居中");
});

test("加成胶囊开关：默认开启，可关闭恢复行内文字并持久化，CSS 仍跟随标题行内流", async () => {
  assert.equal(C.DEFAULTS.optOptionPills, true, "加成胶囊默认开启");
  assert.equal(C.sanitizeSettings({ optOptionPills: false }).value.optOptionPills, false);
  const invalid = C.sanitizeSettings({ optOptionPills: "yes" });
  assert.equal(invalid.value.optOptionPills, true, "非布尔值回默认开启");
  assert.equal(invalid.repaired, true);
  assert.ok(String(C.STRINGS.zh["opt.optionPills"]).trim().length > 0);
  assert.ok(String(C.STRINGS.en["opt.optionPills"]).trim().length > 0);

  const fx = cssRules().filter((r) => r.sel.includes('data-ml-opt-option-pills="1"') &&
    /\.ml-option-effects\b/.test(r.sel)).map((r) => r.body).join(" ");
  assert.match(fx, /display: inline-flex !important/, "胶囊组仍参与标题行内流");
  assert.equal(/grid-column/.test(fx), false, "胶囊不能强制独占第二行");
  assert.match(fx, /flex-wrap: wrap/);
  assert.match(fx, /vertical-align: middle/);
  const item = cssRules().filter((r) => r.sel.includes('data-ml-opt-option-pills="1"') &&
    r.sel.includes(".ml-option-effect-item") && !r.sel.includes("::before")).map((r) => r.body).join(" ");
  assert.match(item, /border-radius: 999px/, "开启后恢复圆角胶囊");
  assert.match(item, /border: 1px solid/);
  assert.match(item, /background:/);
  const sep = cssRules().filter((r) => r.sel.includes('data-ml-opt-option-pills="1"') &&
    r.sel.includes("::before")).map((r) => r.body).join(" ");
  assert.match(sep, /content: none/, "胶囊之间不再画竖线分隔符");

  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false, optOptions: true } });
  await tick(w);
  const root = w.document.documentElement;
  assert.equal(root.getAttribute("data-ml-opt-option-pills"), "1", "默认根属性开启胶囊");
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML = '<a class="link-internal macro-link" data-passage="A">观察这里</a> | ' +
    '<span class="brown">压力</span>：<span class="anxious">焦虑</span>';
  w.MapleLanternNative.refresh();
  await tick(w);
  assert.equal(p.querySelectorAll('[data-ml-option-effects="1"]').length, 1);

  w.MapleLantern.open();
  w.document.querySelector('[data-tab="switches"]').click();
  const sw = w.document.querySelector('[data-opt-key="optOptionPills"] .ml-switch');
  assert.ok(sw, "开关页要有选项加成胶囊开关");
  assert.equal(sw.getAttribute("aria-checked"), "true");
  sw.click();
  await tick(w);
  assert.equal(root.getAttribute("data-ml-opt-option-pills"), null, "关闭后撤销根属性");
  assert.equal(sw.getAttribute("aria-checked"), "false");
  assert.equal(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).optOptionPills, false);
  assert.equal(p.querySelectorAll('[data-ml-option-effects="1"]').length, 1, "切换样式不重复搬提示节点");
  assert.equal(p.querySelector(".ml-option-effects").textContent, "压力：焦虑");
  sw.click();
  await tick(w);
  assert.equal(root.getAttribute("data-ml-opt-option-pills"), "1", "再次开启恢复胶囊属性");
  assert.equal(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).optOptionPills, true);
});

test("passage 级单选组（跳舞/舞姿）整行单列；设置页专用容器仍双列", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '舞会中场<br>观众们在等。<br>' +
    '<div class="dance_box"><label><input type="radio" name="dance" checked> 舞姿一</label></div> | ' +
    '<div class="dance_box"><label><input type="radio" name="dance"> 舞姿二</label></div> | ' +
    '<div class="dance_box"><label><input type="radio" name="dance"> 舞姿三</label></div>' +
    '<div class="settingsToggleItem">' +
      '<label><input type="radio" name="opt" checked>甲</label> | ' +
      '<label><input type="radio" name="opt">乙</label>' +
    '</div>';
  w.MapleLanternNative.refresh();
  await tick(w);
  w.MapleLanternNative.refresh();
  await tick(w);

  assert.equal(p.hasAttribute("data-ml-radio-grid"), false, "passage 自身绝不能铺 grid");
  assert.equal(p.querySelectorAll("[data-ml-radio-cell='1']").length, 2,
    "只有设置页容器里的两个 label 写 cell，舞姿选项不能写");
  assert.equal(p.querySelectorAll(".dance_box[data-ml-radio-fullrow='1']").length, 3,
    "跳舞包装必须整行单列且重复刷新幂等");
  assert.equal(p.querySelectorAll(".dance_box [data-ml-radio-cell='1']").length, 0);
  const directBr = Array.from(p.childNodes).filter((n) => n.nodeType === 1 && n.tagName === "BR");
  assert.equal(directBr.length, 2, "正文段落换行不能被单选清理误删");
  assert.equal(/[|]/.test(p.textContent), false, "组内竖线分隔符要清干净");
  assert.equal(p.querySelector(".settingsToggleItem").getAttribute("data-ml-radio-grid"), "1",
    "设置页专用容器保持两列 grid");
  assert.equal(p.querySelectorAll(".settingsToggleItem [data-ml-radio-cell='1']").length, 2);
  const full = ruleBody('[data-ml-radio-fullrow="1"]');
  assert.match(full, /display: block !important/);
  assert.match(full, /width: 100% !important/);
});

test("原版观众 dance_box：清理句内前导竖线但保留正文，包装整行显示", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '观众们<br>' +
    '<div class="dance_box"><label><span class="pink">The person watches.</span> | Dance near him. <input type="radio" name="dance_place" autocheck></label></div><br>' +
    '<div class="dance_box"><label><span class="pink">The person watches.</span> | Dance near her. <input type="radio" name="dance_place"></label></div>';
  w.MapleLanternNative.refresh();
  await tick(w);

  const boxes = p.querySelectorAll(".dance_box");
  assert.equal(boxes.length, 2);
  assert.equal(p.querySelectorAll(".dance_box[data-ml-radio-fullrow='1']").length, 2);
  assert.equal(boxes[0].querySelector("label").textContent.replace(/\s+/g, " ").trim(),
    "The person watches. Dance near him.", "句内用来分句的前导竖线清理，后面的句子完整保留");
  assert.equal(/[|]/.test(p.textContent), false, "位于文本节点边界的竖线分隔符要清掉");
  const directBr = Array.from(p.childNodes).filter((n) => n.nodeType === 1 && n.tagName === "BR");
  assert.equal(directBr.length, 1, "只保留正文到第一项之间的段落换行");
});

test("非 passage 的 mixed 单选容器：不铺 grid，仍逐 label 写半宽 cell", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<div class="settingsToggleItem">' +
      '<label><input type="radio" name="skin" checked>浅</label>' +
      '<label><input type="radio" name="skin">深</label>' +
      '<label><input type="radio" name="tone" checked>冷</label>' +
      '<label><input type="radio" name="tone">暖</label>' +
    '</div>';
  w.MapleLanternNative.refresh();
  await tick(w);

  const box = p.querySelector(".settingsToggleItem");
  assert.equal(box.hasAttribute("data-ml-radio-grid"), false,
    "同容器混两组 radio 时不铺 grid，否则另一组会被一起卷进两列网格");
  assert.equal(box.querySelectorAll("[data-ml-radio-cell='1']").length, 4,
    "mixed 容器维持旧行为：逐 label 写 cell 让 50% 宽度自然换行");
});


test("左轨百分比按条目语义认键：低值条目被省略后，创伤 0 仍显示 0%", async () => {
  const { w } = createEnv({ vars: { tiredness: 1200, stress: 100, stressmax: 10000, trauma: 0, traumamax: 5000, control: 50, controlmax: 1000, allure: 800 } });
  await tick(w);
  const rail = w.document.getElementById("mobileStats");
  rail.innerHTML =
    '<div class="stat time"><span>07</span></div>' +
    '<div class="stat green"><mouse>疲<span>疲劳：1200.00</span></mouse></div>' +
    '<div class="stat lblue"><mouse>压<span>压力：100.00</span></mouse></div>' +
    '<div class="stat green"><mouse>创<span>创伤：0.00</span></mouse></div>' +
    '<div class="stat green"><mouse>控<span>控制：50.00</span></mouse></div>' +
    '<div class="stat blue"><mouse>诱<span>诱惑：800.00</span></mouse></div>' +
    '<div class="stat green"><mouse>惧<span>恐惧：受创伤影响</span></mouse></div>';
  w.MapleLanternNative.refresh();
  await tick(w);

  const nodes = rail.querySelectorAll(".stat:not(.time)");
  assert.equal(nodes[0].getAttribute("data-ml-rail-key"), "tiredness");
  assert.equal(nodes[0].getAttribute("data-ml-rail-pct"), "60");
  assert.equal(nodes[1].getAttribute("data-ml-rail-key"), "stress");
  assert.equal(nodes[1].getAttribute("data-ml-rail-pct"), "1");
  assert.equal(nodes[2].getAttribute("data-ml-rail-key"), "trauma");
  assert.equal(nodes[2].getAttribute("data-ml-rail-pct"), "0", "创伤为 0 时不能拿到前一项的百分比");
  assert.equal(nodes[2].style.getPropertyValue("--ml-rail-pct"), "0%");
  assert.equal(nodes[3].getAttribute("data-ml-rail-key"), "control");
  assert.equal(nodes[3].getAttribute("data-ml-rail-pct"), "5");
  assert.equal(nodes[4].getAttribute("data-ml-rail-key"), "allure");
  assert.equal(nodes[4].getAttribute("data-ml-rail-pct"), "10");
  assert.equal(nodes[5].getAttribute("data-ml-rail-key"), null, "未知扩展条目不能硬套固定下标");
  assert.equal(nodes[5].getAttribute("data-ml-rail-pct"), null);
  assert.equal(nodes[5].style.getPropertyValue("--ml-rail-pct"), "");
});

test("左轨语义认键：原版缩写、天真分支与醉酒/药物/致幻都能取到正确百分比", async () => {
  const { w } = createEnv({ vars: {
    pain: 25, arousal: 1000, arousalmax: 10000, tiredness: 500, stress: 2000, stressmax: 10000,
    awareness: -60, control: 250, controlmax: 1000, allure: 800,
    drunk: 250, drugged: 100, hallucinogen: 50
  } });
  await tick(w);
  const rail = w.document.getElementById("mobileStats");
  rail.innerHTML =
    '<div class="stat time"><span>07</span></div>' +
    '<div class="stat green"><mouse>P<span>Pain: 25.00</span></mouse></div>' +
    '<div class="stat green"><mouse>Ar<span>Arousal: 1000.00</span></mouse></div>' +
    '<div class="stat green"><mouse>F<span>Fatigue: 500.00</span></mouse></div>' +
    '<div class="stat green"><mouse>S<span>Stress: 2000.00</span></mouse></div>' +
    '<div class="stat green"><mouse>I<span>Innocence: 60.00</span></mouse></div>' +
    '<div class="stat green"><mouse>C<span>Control: 250.00</span></mouse></div>' +
    '<div class="stat green"><mouse>Al<span>Allure: 800.00</span></mouse></div>' +
    '<div class="stat green"><mouse>Dk<span>Drunk: 250.00</span></mouse></div>' +
    '<div class="stat green"><mouse>Dg<span>Drugged: 100.00</span></mouse></div>' +
    '<div class="stat green"><mouse>H<span>Hallucinogen: 50.00</span></mouse></div>';
  w.MapleLanternNative.refresh();
  await tick(w);

  const got = Array.from(rail.querySelectorAll(".stat:not(.time)")).map((n) => [
    n.getAttribute("data-ml-rail-key"), n.getAttribute("data-ml-rail-pct")
  ]);
  assert.deepEqual(got, [
    ["pain", "25"], ["arousal", "10"], ["tiredness", "25"], ["stress", "20"],
    ["innocence", "30"], ["control", "25"], ["allure", "10"],
    ["drunk", "50"], ["drugged", "20"], ["hallucinogen", "10"]
  ]);
});


test("开关页由声明表驱动，顺序与根属性映射不再手写第二份", async () => {
  const { w } = createEnv();
  await tick(w);
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="switches"]').click();
  await tick(w);
  const rendered = Array.from(w.document.querySelectorAll("#ml-panel .ml-field--opt"))
    .map((n) => n.getAttribute("data-opt-key"));
  const expected = C.OPTION_SWITCHES.filter((def) => !def.nested).map((def) => def.key);
  assert.deepEqual(rendered, expected, "开关页顺序必须直接来自 OPTION_SWITCHES");
  for (const key of Object.keys(C.OPT_ATTRS)) {
    const attr = C.OPT_ATTRS[key];
    assert.equal(w.document.documentElement.getAttribute(attr), "1", key + " 默认应写根属性 " + attr);
  }
  w.localStorage.setItem("MapleLantern.settings.v1", JSON.stringify({ v: 1, lang: "zh", native: false }));
  w.MapleLanternNative.refresh();
  await tick(w);
  for (const key of Object.keys(C.OPT_ATTRS)) {
    assert.equal(w.document.documentElement.getAttribute(C.OPT_ATTRS[key]), null, "关原生层必须清空 " + key);
  }
});

test("侧栏状态色交还原版语义类：暗色/霓虹主题无固定粉彩覆盖，亮底主题保留深墨映射", () => {
  const rules = cssRules();
  const semantic = /\.stat\.(green|teal|blue|lblue|pink|purple|red|orange)\b/;
  const themed = rules.filter((r) => semantic.test(r.sel) && /(^|;)\s*color\s*:/.test(r.body));
  assert.equal(themed.length >= 16, true, "paper/grass 两套亮底主题仍应有语义深墨色");
  for (const r of themed) {
    assert.match(r.sel, /\[data-ml-theme="(paper|grass)"\]/,
      "只有亮底主题可以覆盖语义色：" + r.sel);
  }
  const baseDark = rules.filter((r) => r.sel.endsWith('#mobileStats .stat') &&
    !r.sel.includes('.time') && !/\[data-ml-theme="(paper|grass)"\]/.test(r.sel));
  assert.equal(baseDark.length >= 1, true);
  for (const r of baseDark) {
    assert.equal(/(^|;)\s*color\s*:/.test(r.body), false,
      "暗色/霓虹侧栏基础 .stat 不能写 color 压掉原版语义类");
  }
  const cp = rules.find((r) => r.sel.endsWith('[data-ml-theme="cyberpunk"] #mobileStats .stat'));
  assert.ok(cp, "cyberpunk 侧栏基础样式仍在");
  assert.equal(/(^|;)\s*color\s*:/.test(cp.body), false, "cyberpunk 不能再压状态色");
  assert.match(cp.body, /text-shadow: none/);
});
