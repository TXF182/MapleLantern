/* 灯台 MapleLantern — ModLoader Neo v1.0.7 / DoL 0.5.13.8 共存契约
 *
 * 证据来源：DoL-ModLoader-Neo-0.5.13.8-v1.0.7.html（66,808,443 B，
 * SHA256 5793c526…be1d）实机 DOM：
 * - 管理器 #MyConfig（.neo-shell）z-index 2147483000，自带皮肤与滚动区；
 * - 悬浮球 #neo-manager-orb 44×44、右下 14/24、z-index 2147482600；
 * - 手机 390×844 下灯台底部抽屉 8,364→382,844 与悬浮球 332,776→376,820
 *   相交：抽屉底部内容会被加载器入口压住。
 *
 * 这组用例只锁定“共存”，不接管加载器自己的 UI：
 * - 不向 #MyConfig / .neo-* 写任何样式；
 * - 适配器只报告让位；
 * - 抽屉按悬浮球真实位置预留安全带，桌面卡片不误留白。
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { createEnv } = require("./env.js");

const ROOT = path.join(__dirname, "..");
const nativeJs = fs.readFileSync(path.join(ROOT, "src", "maplelantern-native.js"), "utf8");
const renderJs = fs.readFileSync(path.join(ROOT, "src", "render.js"), "utf8");
const styleCss = fs.readFileSync(path.join(ROOT, "src", "style.css"), "utf8");
const nativeCss = fs.readFileSync(path.join(ROOT, "src", "maplelantern-native.css"), "utf8");

const NEO_ORB = "neo-manager-orb";

function addOrb(w, rect) {
  const orb = w.document.createElement("button");
  orb.id = NEO_ORB;
  orb.type = "button";
  w.document.body.appendChild(orb);
  orb.getBoundingClientRect = () => rect;
  return orb;
}

test("适配器登记 ModLoader Neo：只让位，不接管加载器 UI", () => {
  assert.match(nativeJs, /id:\s*"modloader-neo"/, "缺少 modloader-neo 适配器");
  assert.match(nativeJs, /#neo-manager-orb/, "适配器必须能识别 Neo 悬浮球");
  assert.match(nativeJs, /#MyConfig/, "适配器必须能识别 Neo 管理器");
  assert.match(nativeJs, /让位/, "适配器动作要写明让位");
  assert.doesNotMatch(styleCss + nativeCss, /#MyConfig|\.neo-shell|\.neo-manager-orb/,
    "灯台样式不得命中加载器管理器或悬浮球");
});

test("兼容报告识别 Neo 悬浮球", async () => {
  const { w } = createEnv();
  addOrb(w, { x: 1222, y: 832, top: 832, left: 1222, right: 1266, bottom: 876, width: 44, height: 44 });
  const report = w.MapleLanternNative.compatReport();
  const row = report.adapters.find((a) => a.id === "modloader-neo");
  assert.ok(row, "compatReport 缺少 modloader-neo 行");
  assert.equal(row.detected, true, "有 #neo-manager-orb 时必须识别为已检测");
  assert.ok(report.detected.some((a) => a.id === "modloader-neo"));
});

test("手机底部抽屉按 Neo 悬浮球位置预留安全带，并随移除复位", async () => {
  const { w } = createEnv({ width: 390, height: 844 });
  const orb = addOrb(w, { x: 332, y: 776, top: 776, left: 332, right: 376, bottom: 820, width: 44, height: 44 });
  w.MapleLantern.open();
  await new Promise((r) => w.setTimeout(r, 80));

  const root = w.document.getElementById("ml-root");
  assert.equal(root.getAttribute("data-ml-foreign-orb"), "neo", "抽屉未登记加载器悬浮球");
  const space = parseFloat(root.style.getPropertyValue("--ml-foreign-orb"));
  assert.ok(space >= 44, "安全带至少要覆盖悬浮球高度，实际 " + space);

  orb.remove();
  w.MapleLantern.close();
  w.MapleLantern.open();
  await new Promise((r) => w.setTimeout(r, 80));
  assert.equal(root.hasAttribute("data-ml-foreign-orb"), false, "悬浮球移除后必须还回空间");
  assert.equal(root.style.getPropertyValue("--ml-foreign-orb"), "0px");
});

test("桌面右侧卡片与右下悬浮球错开时不误留白", async () => {
  const { w } = createEnv({ width: 1280, height: 900 });
  addOrb(w, { x: 1222, y: 832, top: 832, left: 1222, right: 1266, bottom: 876, width: 44, height: 44 });
  w.MapleLantern.open();
  await new Promise((r) => w.setTimeout(r, 80));
  const root = w.document.getElementById("ml-root");
  assert.equal(root.hasAttribute("data-ml-foreign-orb"), false, "桌面卡片不应为悬浮球留白");
  assert.equal(root.style.getPropertyValue("--ml-foreign-orb"), "0px");
});

test("横屏抽屉与悬浮球横向错开时不误留白", async () => {
  const { w } = createEnv({ width: 844, height: 390 });
  addOrb(w, { x: 786, y: 322, top: 322, left: 786, right: 830, bottom: 366, width: 44, height: 44 });
  w.MapleLantern.open();
  await new Promise((r) => w.setTimeout(r, 80));
  const root = w.document.getElementById("ml-root");
  const panel = root.querySelector(".ml-panel");
  panel.getBoundingClientRect = () => ({ left: 142, top: 31, right: 702, bottom: 390, width: 560, height: 359 });
  w.dispatchEvent(new w.Event("resize"));
  await new Promise((r) => w.setTimeout(r, 260));
  assert.equal(root.hasAttribute("data-ml-foreign-orb"), false, "横屏面板没碰到球，不应留白");
  assert.equal(root.style.getPropertyValue("--ml-foreign-orb"), "0px");
});
