/* MapleLantern — ModLoader Neo GameVersion 依赖真机探针
 *
 * 用法：node tools\neo-dep-probe.js [主包] [图库包]
 * 默认读取 dist 下当前版本双包；使用隔离 Edge profile，真实走导入页 → file:// IndexedDB → 游戏。
 * 判据：DependenceChecker.checkGameVersion("0.5.12.13") 返回 true，
 *       且控制台没有针对 MapleLantern / MapleLantern-ImagePack 的 not satisfies。
 */
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const { chromium } = require("C:/Users/27352/Doubao/chats/2026-10-19/new-chat/DoL-Project/tools/moli-cdp/node_modules/playwright-core");

const ROOT = path.join(__dirname, "..");
const PROJECT = path.join(ROOT, "..");
const GAME = path.join(PROJECT, "game", "Degrees of Lewdity.html");
const IMPORT = path.join(PROJECT, "game", "mce-mod-import.html");
const MAIN_ZIP = process.argv[2] || path.join(ROOT, "dist", "MapleLantern-1.7.0.mod.zip");
const IMAGE_ZIP = process.argv[3] || path.join(ROOT, "dist", "MapleLantern-ImagePack-1.7.0.mod.zip");
const PROFILE = path.join(os.tmpdir(), "lantern-neo-dep-" + Date.now());
const EDGES = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe"
];
const EDGE = EDGES.find((p) => fs.existsSync(p));

function fileUrl(p) { return "file:///" + p.replace(/\\/g, "/").replace(/#/g, "%23"); }

(async () => {
  if (!EDGE) throw new Error("找不到 msedge.exe");
  for (const p of [MAIN_ZIP, IMAGE_ZIP]) if (!fs.existsSync(p)) throw new Error("找不到包: " + p);

  const ctx = await chromium.launchPersistentContext(PROFILE, {
    executablePath: EDGE,
    headless: true,
    viewport: { width: 390, height: 844 },
    args: ["--disable-gpu", "--no-first-run", "--allow-file-access-from-files"]
  });
  const pageErrors = [];
  const consoleLines = [];
  ctx.on("page", (p) => {
    p.on("pageerror", (e) => pageErrors.push(e.message));
    p.on("console", (m) => {
      const text = m.text();
      if (/DependenceChecker|MapleLantern|GameOriginalImagePack/.test(text)) consoleLines.push(m.type() + ": " + text);
    });
  });

  try {
    const imp = await ctx.newPage();
    await imp.goto(fileUrl(IMPORT), { waitUntil: "load", timeout: 60000 });
    await imp.waitForFunction(() => document.querySelector("#current") &&
      !document.querySelector("#current").textContent.includes("读取中"), null, { timeout: 30000 });
    await imp.setInputFiles("#files", [MAIN_ZIP, IMAGE_ZIP]);
    await imp.click("#btnImport");
    await imp.waitForFunction(() => document.querySelector("#log").textContent.includes("完成。"), null, { timeout: 60000 });

    const page = await ctx.newPage();
    page.on("pageerror", (e) => pageErrors.push(e.message));
    page.on("console", (m) => {
      const text = m.text();
      if (/DependenceChecker|MapleLantern|GameOriginalImagePack/.test(text)) consoleLines.push(m.type() + ": " + text);
    });
    await page.goto(fileUrl(GAME), { waitUntil: "domcontentloaded", timeout: 180000 });
    await page.waitForFunction(() => window.modSC2DataManager &&
      window.modSC2DataManager.getDependenceChecker &&
      window.modSC2DataManager.getModLoader, null, { timeout: 120000 });
    await page.waitForTimeout(4000);

    const info = await page.evaluate(() => {
      const mgr = window.modSC2DataManager;
      const mods = (mgr.getModLoader().getModCacheOneArray() || []).map((x) => ({
        name: x.mod && x.mod.bootJson ? x.mod.bootJson.name : null,
        version: x.mod && x.mod.bootJson ? x.mod.bootJson.version : null
      }));
      const gv = mods.find((m) => m.name === "MapleLantern");
      const ip = mods.find((m) => m.name === "MapleLantern-ImagePack");
      return {
        gameVersionCheck: mgr.getDependenceChecker().checkGameVersion("0.5.12.13"),
        mods,
        mapleLantern: gv || null,
        imagePack: ip || null,
        lanternMounted: !!(window.MapleLantern && window.MapleLantern.__mounted)
      };
    });

    const depErrors = consoleLines.filter((l) => /not satisfies/.test(l) &&
      /MapleLantern/.test(l));
    const result = {
      ok: info.gameVersionCheck === true && depErrors.length === 0 &&
        !!info.mapleLantern && !!info.imagePack,
      main: path.basename(MAIN_ZIP),
      image: path.basename(IMAGE_ZIP),
      gameVersionCheck: info.gameVersionCheck,
      mapleLantern: info.mapleLantern,
      imagePack: info.imagePack,
      depErrors,
      pageErrors
    };
    console.log(JSON.stringify(result, null, 2));
    if (!result.ok) process.exitCode = 1;
  } finally {
    await ctx.close();
  }
})().catch((e) => {
  console.error(e && e.stack || e);
  process.exitCode = 1;
});

