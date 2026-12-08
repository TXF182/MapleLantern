/* 灯台 MapleLantern — DoL 0.5.13.8 + ModLoader Neo v1.0.7 共存冒烟
 *
 * 做什么：
 *   1. 临时 profile 打开官方单文件 HTML（file://），不碰玩家真实 IndexedDB；
 *   2. 用 ModLoader Neo 自己的 API（modModLoadController.addModIndexDB）装入 .mod.zip；
 *   3. reload 后确认 #ml-root 注入、页签数、管理器与悬浮球零改写；
 *   4. 390×844 开抽屉量安全带，1280×900 确认不误留白。
 *
 * 用法：
 *   ML_GAME=/path/DoL-ModLoader-Neo-0.5.13.8-v1.0.7.html \
 *   ML_ZIP=dist/MapleLantern-1.9.1.mod.zip \
 *   node tools/loader-neo-smoke.js
 * 可选：ML_CHROMIUM=/usr/local/bin/chromium（缺省用 Playwright 自带浏览器）
 *       ML_SKIP_INSTALL=1 复用 profile 里已装的包
 */
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");

const GAME = process.env.ML_GAME;
const ZIP = process.env.ML_ZIP || path.join(__dirname, "..", "dist", "MapleLantern-1.9.1.mod.zip");
const PROFILE = process.env.ML_PROFILE || fs.mkdtempSync(path.join(os.tmpdir(), "ml-loader-neo-"));
if (!GAME || !fs.existsSync(GAME)) { console.error("缺少 ML_GAME（0.5.13.8 单文件 HTML）"); process.exit(2); }
if (!fs.existsSync(ZIP)) { console.error("缺少 ML_ZIP: " + ZIP); process.exit(2); }

function loadPlaywright() {
  const tries = [process.env.ML_PLAYWRIGHT, "playwright", "playwright-core",
    "/opt/vm/preinstall/npm-global/lib/node_modules/playwright"].filter(Boolean);
  for (const t of tries) { try { return require(t); } catch (e) {} }
  throw new Error("找不到 playwright，可设 ML_PLAYWRIGHT 指向模块目录");
}
const { chromium } = loadPlaywright();
const fileUrl = (p) => "file://" + p.replace(/\\/g, "/").replace(/#/g, "%23");

function overlap(a, b) {
  return !!a && !!b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}
const grab = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; };

(async () => {
  fs.mkdirSync(PROFILE, { recursive: true });
  const ctx = await chromium.launchPersistentContext(PROFILE, {
    executablePath: process.env.ML_CHROMIUM || undefined,
    headless: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true,
  });
  const page = ctx.pages()[0] || await ctx.newPage();
  await page.goto(fileUrl(GAME), { waitUntil: "domcontentloaded", timeout: 120000 });
  // 等内置 mod 全部起来，确保索引库命名空间已完成初始化；过早安装会写进未命名空间库，重载后不生效。
  await page.waitForFunction(() => window.modSC2DataManager && window.modSC2DataManager.getModLoader().getModAllName().length > 20, null, { timeout: 120000 });

  if (process.env.ML_SKIP_INSTALL !== "1") {
    const b64 = fs.readFileSync(ZIP).toString("base64");
    const installed = await page.evaluate(async () => await window.modModLoadController.listModIndexDB());
    if (!installed.includes(path.basename(ZIP))) {
      await page.evaluate(([name, data]) => window.modModLoadController.addModIndexDB(name, data), [path.basename(ZIP), b64]);
      await page.waitForTimeout(600);
    }
    await page.reload({ waitUntil: "domcontentloaded", timeout: 120000 });
  }
  await page.waitForFunction(() => document.documentElement.dataset.mlNative === "on", null, { timeout: 120000 });
  await page.waitForTimeout(800);

  const base = await page.evaluate(() => {
    const root = document.getElementById("ml-root");
    const style = root && getComputedStyle(root);
    const neoOrb = document.getElementById("neo-manager-orb");
    const neoPanel = document.getElementById("MyConfig");
    const tabs = root ? root.querySelectorAll(".ml-tab").length : 0;
    return {
      gameVersion: window.DoLVersion || document.querySelector('meta[name="dol-version"]')?.content || "",
      tabs,
      rootPointerEvents: style && style.pointerEvents,
      rootZ: style && style.zIndex,
      neoOrb: neoOrb ? (() => { const r =neoOrb.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height, z: getComputedStyle(neoOrb).zIndex }; })() : null,
      neoPanelZ: neoPanel ? getComputedStyle(neoPanel).zIndex : null,
    };
  });
  if (!base.tabs) throw new Error("灯台未注入：#ml-root 无页签");
  if (base.rootPointerEvents !== "none") throw new Error("#ml-root 不应拦截点击: " + base.rootPointerEvents);

  await page.keyboard.press("Alt+KeyL");
  await page.waitForSelector("#ml-root .ml-panel", { state: "visible", timeout: 10000 });
  await page.waitForTimeout(500);
  const mobile = await page.evaluate(() => {
    const root = document.getElementById("ml-root");
    const sheet = root.dataset.sheet === "1";
    const panel = root.querySelector(".ml-panel");
    const foot = root.querySelector(".ml-foot");
    const orb = document.getElementById("neo-manager-orb");
    const g = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; };
    const a = g(panel), b = g(foot), c = g(orb);
    return {
      sheet, reserve: getComputedStyle(root).getPropertyValue("--ml-foreign-orb").trim(),
      panelPadBottom: panel ? getComputedStyle(panel).paddingBottom : "",
      panel: a, foot: b, orb: c,
      footOverlapOrb: !!(b && c && b.left < c.right && b.right > c.left && b.top < c.bottom && b.bottom > c.top),
    };
  });
  if (!mobile.sheet) throw new Error("390×844 下应为抽屉布局");
  if (base.neoOrb && mobile.reserve === "0px") throw new Error("手机抽屉未为 Neo 悬浮球预留空间");
  if (mobile.footOverlapOrb) throw new Error("抽屉底栏仍与 Neo 悬浮球相交");

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  await page.keyboard.press("Alt+KeyL");
  await page.waitForSelector("#ml-root .ml-panel", { state: "visible", timeout: 10000 });
  await page.waitForTimeout(400);
  const desktop = await page.evaluate(() => {
    const root = document.getElementById("ml-root");
    const panel = root.querySelector(".ml-panel");
    const g = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; };
    return {
      sheet: root.dataset.sheet === "1", reserve: getComputedStyle(root).getPropertyValue("--ml-foreign-orb").trim(),
      flag: root.dataset.mlForeignOrb || null, panel: g(panel), pad: panel ? getComputedStyle(panel).paddingBottom : "",
    };
  });
  if (desktop.sheet) throw new Error("1280×900 不应是抽屉");
  if (desktop.reserve !== "0px" || desktop.flag) throw new Error("桌面不应为悬浮球留白: " + desktop.reserve);

  const report = { game: path.basename(GAME), zip: path.basename(ZIP), base, mobile, desktop };
  console.log(JSON.stringify(report, null, 2));
  console.log("LOADER-NEO SMOKE PASS");
  await ctx.close();
})().catch((e) => { console.error("LOADER-NEO SMOKE FAIL:", e.message); process.exit(1); });
