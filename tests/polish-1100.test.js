/* MapleLantern 1.10.0–1.10.1 — 页签自适应 / 触控下限 / 外观页 i18n / 配置导入 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { createEnv } = require("./env.js");

const SRC = path.join(__dirname, "..", "src");
const load = (w, file) => w.eval(fs.readFileSync(path.join(SRC, file), "utf8"));

function mockTabGeometry(w, labelWidths) {
  const tabs = w.document.querySelector("#ml-panel .ml-tabs");
  const buttons = Array.from(tabs.querySelectorAll(".ml-tab"));
  buttons.forEach((btn, i) => {
    btn.getBoundingClientRect = () => ({ left: 0, right: 51, top: 0, bottom: 44, width: 51, height: 44 });
    const icon = btn.querySelector(".ml-ico");
    const label = btn.querySelector(".ml-tab-label");
    icon.getBoundingClientRect = () => ({ left: 0, right: 13, top: 0, bottom: 13, width: 13, height: 13 });
    label.getBoundingClientRect = () => ({ left: 15, right: 15 + labelWidths[i], top: 0, bottom: 13, width: labelWidths[i], height: 13 });
  });
  return tabs;
}

test("页签：内容超出等分宽度时切多行，短标签保持单行", () => {
  const { w } = createEnv({ width: 390, height: 844, seed: { v: 1, lang: "en", motion: false } });
  w.MapleLantern.open();
  const tabs = mockTabGeometry(w, [20, 26, 24, 38, 35, 43, 40]);
  w.MapleLantern._fitTabs();
  assert.equal(tabs.getAttribute("data-wrap"), "4", "英文长标签应切 4 列多行");
  const zh = mockTabGeometry(w, [22, 22, 22, 22, 22, 22, 22]);
  w.MapleLantern._fitTabs();
  assert.equal(zh.getAttribute("data-wrap"), null, "中文两字标签应保持单行");
});

test("触控：手机粗指针下所有紧凑主操作至少 44px 高", () => {
  const css = fs.readFileSync(path.join(SRC, "custom.css"), "utf8") + "\n" +
    fs.readFileSync(path.join(SRC, "deco.css"), "utf8");
  assert.match(css, /@media\s*\(pointer:\s*coarse\)[\s\S]*?\.ml-btn\.ml-btn-sm[\s\S]{0,120}?min-height:\s*44px/);
  assert.match(css, /@media\s*\(pointer:\s*coarse\)[\s\S]*?\.md-mini[\s\S]{0,160}?min-height:\s*44px/);
  assert.match(css, /@media\s*\(pointer:\s*coarse\)[\s\S]*?\.md-color-input[\s\S]{0,160}?min-height:\s*44px/);
});

test("外观页：英文界面不残留中文硬编码", async () => {
  const { w } = createEnv({ width: 390, height: 844, seed: { v: 1, lang: "en", motion: false } });
  load(w, "dossier-core.js");
  load(w, "dossier-assets.js");
  load(w, "dossier-theme.js");
  load(w, "dossier-panel.js");
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  await new Promise((r) => w.setTimeout(r, 160));
  const group = w.document.querySelector("[data-mdd-custom]");
  assert.ok(group, "外观组应已注入");
  const text = group.textContent;
  assert.doesNotMatch(text, /[\u4e00-\u9fff]/, "英文外观组不得出现中文: " + text.slice(0, 160));
  assert.match(text, /Appearance|Lantern look/i);
  if (w.MapleLanternDossierPanel) { w.MapleLanternDossierPanel.destroy(); }
  w.MapleLantern.close();
  w.close();
});

test("设置页：目录可跳转，备份区与复位区都有锚点", () => {
  const { w } = createEnv({ width: 390, height: 844 });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  const nav = w.document.querySelector(".ml-setnav");
  assert.ok(nav, "设置页应有 sticky 目录");
  assert.equal(nav.querySelectorAll(".ml-setnav-btn").length, 4);
  for (const id of ["ml-settings-general", "ml-settings-look", "ml-settings-backup", "ml-settings-reset"]) {
    assert.ok(w.document.getElementById(id), "缺设置锚点 " + id);
  }
  assert.ok(w.document.querySelector("#ml-settings-look-body"), "外观组容器必须存在");
  assert.ok(w.document.querySelector("#ml-settings-backup .ml-set-actions"), "备份区必须有导出/导入按钮");
});

test("全量配置：导出只含灯台设置，导入不写游戏存档", () => {
  const { w, getWrites } = createEnv({ width: 390, height: 844 });
  w.eval(fs.readFileSync(path.join(SRC, "dossier-core.js"), "utf8"));
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  w.localStorage.setItem("MapleLanternDossier.settings.v1", JSON.stringify({ v: 1, custom: { surfaceAlpha: 55, bgOpacity: 80 } }));

  const text = w.MapleLantern._exportConfigText();
  const payload = JSON.parse(text);
  assert.equal(payload.schema, "maplelantern.config");
  assert.equal(payload.schemaVersion, 1);
  assert.equal(payload.settings.scale, 100);
  assert.equal(payload.dossier.custom.surfaceAlpha, 55);
  assert.doesNotMatch(text, /willpower|trauma|money/, "配置不得包含游戏存档字段");

  const writes = getWrites();
  const res = w.MapleLantern._importConfigText(JSON.stringify({
    schema: "maplelantern.config",
    schemaVersion: 1,
    settings: { v: 1, lang: "en", theme: "jade", scale: 135, panel: true },
    dossier: { v: 1, custom: { surfaceAlpha: 45 } }
  }));
  assert.equal(res.ok, true);
  assert.equal(res.repaired, false);
  assert.equal(getWrites(), writes, "导入不得写 State.variables");
  assert.equal(w.document.querySelector("#ml-root").getAttribute("data-theme"), "jade");
  assert.equal(w.document.querySelector("#ml-root").getAttribute("data-lang"), null);
  assert.equal(w.document.documentElement.getAttribute("data-ml-lang"), "en");
  const saved = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.equal(saved.scale, 135);
  const dossier = JSON.parse(w.localStorage.getItem("MapleLanternDossier.settings.v1"));
  assert.equal(dossier.custom.surfaceAlpha, 45);
  assert.equal(w.MapleLantern._importConfigText('{"schema":"wrong"}').ok, false, "坏配置必须拒绝");
  assert.equal(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).scale, 135, "坏配置不得改动现状");
});

test("配置导入：自定义外观立即应用，回执不被重绘吞掉", async () => {
  const { w } = createEnv({ width: 390, height: 844, seed: { v: 1, lang: "zh", motion: false } });
  load(w, "dossier-core.js");
  load(w, "dossier-assets.js");
  load(w, "dossier-theme.js");
  load(w, "custom.js");
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  const input = w.document.querySelector("#ml-settings-backup input[type=file]");
  assert.ok(input, "备份区应有隐藏的文件选择框");
  const payload = {
    schema: "maplelantern.config", schemaVersion: 1,
    settings: { v: 1, lang: "zh", scale: 115 },
    dossier: { v: 1, custom: { colors: { accent: "#ff0000", surface: "#000000", text: "#ffffff", line: "#333333" }, surfaceAlpha: 40 } }
  };
  const file = new w.File([JSON.stringify(payload)], "config.json", { type: "application/json" });
  Object.defineProperty(input, "files", { configurable: true, value: [file] });
  input.dispatchEvent(new w.Event("change"));
  await new Promise((r) => w.setTimeout(r, 160));
  assert.equal(w.document.documentElement.style.getPropertyValue("--mln-accent"), "#ff0000",
    "导入的自定义强调色应当场落到页面");
  assert.equal(w.document.documentElement.style.getPropertyValue("--mln-surface"), "#000000");
  const status = w.document.querySelector("#ml-settings-backup p[role=status]").textContent;
  assert.match(status, /配置已导入/, "导入成功后新的状态节点必须显示成功回执: " + status);
  assert.equal(JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1")).scale, 115);

  /* 导出的“无自定义外观”配置也必须能清掉当前外观，而不是只留着旧色。 */
  const clean = w.MapleLantern._importConfigText(JSON.stringify({
    schema: "maplelantern.config", schemaVersion: 1,
    settings: { v: 1, lang: "zh" }, dossier: null
  }));
  assert.equal(clean.ok, true);
  assert.equal(w.document.documentElement.style.getPropertyValue("--mln-accent"), "",
    "导入无外观配置应撤掉旧强调色");
  w.close();
});

test("首次引导：默认不显示悬浮球，一次性小卡可打开或关闭", async () => {
  const { w } = createEnv({ width: 390, height: 844, seed: { v: 1, lang: "zh", motion: false, panel: false, seen: false } });
  assert.equal(w.document.querySelector("#ml-orb").hidden, true, "默认不应常驻悬浮球");
  await new Promise((r) => setTimeout(r, 1000));
  const coach = w.document.querySelector(".ml-coach");
  assert.equal(coach.hidden, false, "首次安装应出现引导卡");
  coach.querySelector(".ml-coach-dismiss").click();
  assert.equal(coach.hidden, true);
  const saved = JSON.parse(w.localStorage.getItem("MapleLantern.settings.v1"));
  assert.equal(saved.seen, true, "关闭引导必须落 seen");
  w.close();
});

test("状态趋势：阈值提醒、sparkline 与本地历史不写存档", () => {
  const { w, getWrites } = createEnv({
    width: 390,
    height: 844,
    vars: {
      willpower: 40, willpowermax: 1000, stress: 8200, stressmax: 10000,
      trauma: 3000, traumamax: 5000, arousal: 9000, arousalmax: 10000,
      tiredness: 1500, money: 10,
      worn: {}
    },
    seed: { v: 1, lang: "zh", motion: false, alertStress: 70, alertTrauma: 50, alertTired: 80, alertArousal: 85, alertPain: 60 }
  });
  w.localStorage.setItem("MapleLantern.insights.v1", JSON.stringify({ v: 1, points: [
    { t: "3月14日 08:00", passage: "A", values: { stress: 40, trauma: 20, tiredness: 30, arousal: 22, pain: 5 } },
    { t: "3月14日 08:10", passage: "B", values: { stress: 62, trauma: 35, tiredness: 55, arousal: 44, pain: 8 } },
    { t: "3月14日 08:20", passage: "C", values: { stress: 82, trauma: 60, tiredness: 75, arousal: 90, pain: 12 } }
  ] }));
  w.MapleLantern._reloadInsights();
  const writes = getWrites();
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="vitals"]').click();
  const trend = w.document.querySelector(".ml-trend");
  assert.ok(trend, "身心页应渲染趋势卡");
  assert.ok(trend.querySelectorAll(".ml-trend-row").length >= 4, "应至少画四条曲线");
  assert.ok(trend.querySelectorAll(".ml-spark polyline").length >= 4);
  const alerts = Array.from(trend.querySelectorAll(".ml-trend-alert")).map((n) => n.textContent).join(" ");
  assert.match(alerts, /压力/);
  assert.match(alerts, /创伤/);
  assert.equal(getWrites(), writes, "读历史/画趋势不得写 State.variables");
  assert.ok(w.localStorage.getItem("MapleLantern.insights.v1"), "历史应保存在灯台 localStorage");
  w.close();
});

test("趋势采样：换 passage 追加本地历史，仍不写存档", async () => {
  const { w, getWrites } = createEnv({ width: 390, height: 844, seed: { v: 1, lang: "zh", motion: false } });
  /* 布景页自己会在 passageend 清理自动布景字段，这是另一个模块的既有写入口；
     这里拆掉它，只验证灯台的趋势采样不碰 State.variables。 */
  if (w.MapleLanternDecoPanel) { w.MapleLanternDecoPanel.destroy(); }
  w.localStorage.removeItem("MapleLantern.insights.v1");
  w.MapleLantern._reloadInsights();
  const writes = getWrites();
  w.SugarCube.State.passage = "New Passage";
  w.Time.hour = 9;
  w.Time.minute = 5;
  w.document.dispatchEvent(new w.Event("passageend"));
  await new Promise((r) => setTimeout(r, 60));
  const saved = JSON.parse(w.localStorage.getItem("MapleLantern.insights.v1"));
  assert.ok(saved && saved.points.length >= 1, "换页后必须追加一个采样点");
  assert.equal(saved.points[saved.points.length - 1].passage, "New Passage");
  assert.equal(getWrites(), writes, "采样不得写 State.variables");
  w.close();
});

test("外观页中文：分组标题与控件文案完整，不显示 i18n key", async () => {
  const { w } = createEnv({ width: 390, height: 844, seed: { v: 1, lang: "zh", motion: false } });
  load(w, "dossier-core.js");
  load(w, "dossier-assets.js");
  load(w, "dossier-theme.js");
  load(w, "dossier-panel.js");
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="settings"]').click();
  await new Promise((r) => w.setTimeout(r, 160));
  const group = w.document.querySelector("[data-mdd-custom]");
  const text = group.textContent;
  assert.match(text, /灯台外观/);
  assert.match(text, /导入背景图/);
  assert.match(text, /跟随中/);
  assert.doesNotMatch(text, /\b(?:import|kind|reset|pos|stage|note)\.[a-zA-Z]/);
  w.MapleLanternDossierPanel.destroy();
  w.close();
});
