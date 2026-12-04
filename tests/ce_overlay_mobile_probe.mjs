#!/usr/bin/env node
/**
 * CE 1.20.5 手机端 overlay 几何探针（Edge headless，真实 CSS 级联）
 *
 * 运行：node tests\ce_overlay_mobile_probe.mjs
 * 判据：CE 面板左 0 / 右 vw-8（1.7.6 起从视口左缘铺满，盖住左侧栏）；
 *       内容区不被压成窄栏；numberStepper 保持 32×32；文档无横向溢出。
 *
 * 说明：页面只复刻 DoL 0.5.13 原版 overlay 几何与 CE 1.20.5 面板结构，
 *       样式表直接引用 src/maplelantern-native.css，用于验证级联结果，
 *       不替代真机游戏内验收。
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("../../tools/moli-cdp/node_modules/playwright-core");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cssUrl = pathToFileURL(path.join(root, "src", "maplelantern-native.css")).href;
const edgeCandidates = [
  path.join(process.env["ProgramFiles(x86)"] || "", "Microsoft/Edge/Application/msedge.exe"),
  path.join(process.env.ProgramFiles || "", "Microsoft/Edge/Application/msedge.exe"),
  path.join(process.env.LOCALAPPDATA || "", "Microsoft/Edge/Application/msedge.exe")
];
const edge = edgeCandidates.find((p) => p && fs.existsSync(p));
if (!edge) {
  console.error("FAIL 找不到 Microsoft Edge，无法跑几何探针");
  process.exit(2);
}

const html = `<!doctype html><html lang="zh-CN" data-ml-native="on" data-ml-theme="cyberpunk" data-ml-opt-overlay="1"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
html,body{margin:0;padding:0;background:#080a0e;color:#e8eef6;font-family:system-ui,sans-serif}
/* DoL 0.5.13 原版 overlay 几何（modules/css/base.css） */
.customOverlayContainer{position:fixed;z-index:999;top:0;right:0;width:-webkit-calc(100% - 17.6em);width:calc(100% - 17.6em);height:100%;pointer-events:all;backdrop-filter:blur(3px)}
.customOverlay{display:block;position:absolute;z-index:1000;top:10px;right:10px;bottom:10px;left:10px;width:auto;max-width:1000px;height:auto;line-height:1.5em;text-align:left}
#customOverlayContent{position:relative;padding:.5rem;margin:.5rem;margin-top:0;z-index:0;border:1px solid #555;border-top:0;background-color:#171b21;overflow-y:scroll;height:calc(100% - 60px)}
#customOverlayTitle{display:flex;flex-wrap:wrap;align-items:center;padding:.5rem;padding-bottom:0}
@media only screen and (max-width:870px){.customOverlay{left:-17.6em}}
/* CE 1.20.5 中与几何相关的结构样式 */
.CEtab{display:flex;flex-wrap:nowrap;overflow-x:auto;gap:2px;padding:1px;border:1px solid #ccc;border-radius:5px;background:rgba(68,68,68,.8)}
.CEtab button{flex:0 1 auto;padding:4px 8px;font-size:.85rem;border-radius:5px;white-space:nowrap;border:1px solid #d8b04a;background:#222;color:#fff}
.numberStepperContainer{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:0;border:1px solid #777;border-radius:10px;overflow:hidden;width:446px;max-width:100%;margin-bottom:5px}
.numberStepperGroup{background-color:#20252d;display:flex;flex-wrap:nowrap;justify-content:center;align-items:stretch;width:100%}
.numberStepper,.numberStepper:disabled{background-color:#20252d;padding:0;border:none;border-left:1px solid #555;box-sizing:border-box;width:32px;min-width:32px;max-width:32px;height:32px}
.titlePercentage{display:flex;align-items:center;justify-content:center;padding:0 5px;border-left:1px solid #555;white-space:nowrap;flex-grow:1}
.settingsGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(48.5%,1fr));gap:14px;margin:10px}
</style>
<link rel="stylesheet" href="${cssUrl}">
</head><body>
<div id="passages"><div id="customOverlayContainer" class="customOverlayContainer" data-mln-ce-host="1">
<div id="customOverlay" class="customOverlay" data-mln-ce="1">
<div id="customOverlayTitle"><span>模组作弊</span>
<div id="cheat_extended_options" class="CEtab"><button>常用面板</button><button>战斗</button><button>身体</button><button>言灵集</button><button>空间节点</button><button>快捷面板</button></div>
</div>
<div id="customOverlayContent" data-mln-ce-content="1"><div id="CE_settingsDiv" class="no-numberify"><div class="settingsGrid">
<div><div class="numberStepperContainer"><div class="numberStepperGroup"><button class="numberStepper">‹‹</button><button class="numberStepper">‹</button><div class="titlePercentage">0</div><button class="numberStepper">›</button><button class="numberStepper">››</button></div></div></div>
<div><div class="numberStepperContainer"><div class="numberStepperGroup"><button class="numberStepper">‹‹</button><button class="numberStepper">‹</button><div class="titlePercentage">0</div><button class="numberStepper">›</button><button class="numberStepper">››</button></div></div></div>
</div></div></div></div></div></div>
<script>
window.measure = () => {
  const r = (e) => { const b = e.getBoundingClientRect(); return { l: +b.left.toFixed(1), r: +b.right.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; };
  const title = document.getElementById("customOverlayTitle");
  const tabBtn = document.querySelector("#cheat_extended_options button");
  return {
    vw: innerWidth,
    overlay: r(document.getElementById("customOverlay")),
    content: r(document.getElementById("customOverlayContent")),
    tabs: r(document.getElementById("cheat_extended_options")),
    steps: [...document.querySelectorAll(".numberStepper")].map(r),
    titlePos: getComputedStyle(title).position,
    titlePR: getComputedStyle(title).paddingRight,
    tabBtnMinH: getComputedStyle(tabBtn).minHeight,
    tabBtnRadius: getComputedStyle(tabBtn).borderRadius,
    overlayBgImg: getComputedStyle(document.getElementById("customOverlay")).backgroundImage,
    contentBgImg: getComputedStyle(document.getElementById("customOverlayContent")).backgroundImage,
    tabBarBgImg: getComputedStyle(document.getElementById("cheat_extended_options")).backgroundImage,
    scrollWidth: document.documentElement.scrollWidth
  };
};
</script>
</body></html>`;

const tmp = path.join(os.tmpdir(), "ml-ce-mobile-probe");
fs.mkdirSync(tmp, { recursive: true });
const pagePath = path.join(tmp, "probe.html");
fs.writeFileSync(pagePath, html, "utf8");
const pageUrl = pathToFileURL(pagePath).href;

const near = (a, b, tol = 1) => Math.abs(a - b) <= tol;

const browser = await chromium.launch({
  executablePath: edge,
  headless: true,
  args: ["--no-sandbox", "--allow-file-access-from-files"]
});

let failed = 0;
try {
  for (const width of [360, 390, 516]) {
    const page = await browser.newPage({
      viewport: { width, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true
    });
    await page.goto(pageUrl);
    const m = await page.evaluate(() => window.measure());
    await page.close();

    const errors = [];
    if (!near(m.overlay.l, 8)) errors.push(`overlay.left=${m.overlay.l} != 8`);
    if (!near(m.overlay.r, width - 8)) errors.push(`overlay.right=${m.overlay.r} != ${width - 8}`);
    if (m.content.w < width - 50) errors.push(`content.width=${m.content.w} 被压成窄栏`);
    if (m.scrollWidth > width) errors.push(`scrollWidth=${m.scrollWidth} > ${width}`);
    if (m.titlePos !== "static") errors.push(`title.position=${m.titlePos} 被灯台接管`);
    if (m.titlePR === "88px") errors.push("title.paddingRight=88px 仍为 44px 关闭键预留");
    if (m.tabBtnMinH === "40px") errors.push("tab 按钮仍是灯台 40px 胶囊");
    if (m.tabBtnRadius === "999px") errors.push("tab 按钮仍是灯台胶囊圆角");
    if (m.overlayBgImg !== "none") errors.push(`overlay 仍带灯台背景纹理: ${m.overlayBgImg}`);
    if (m.contentBgImg !== "none") errors.push(`content 仍带灯台背景纹理: ${m.contentBgImg}`);
    if (m.tabBarBgImg !== "none") errors.push(`CE 页签条仍带灯台背景纹理: ${m.tabBarBgImg}`);
    for (const s of m.steps) {
      if (!near(s.w, 32) || !near(s.h, 32)) errors.push(`numberStepper=${s.w}x${s.h} != 32x32`);
    }

    if (errors.length) {
      failed++;
      console.error(`FAIL ${width}px: ${errors.join("; ")}`);
      console.error(JSON.stringify(m));
    } else {
      console.log(`PASS ${width}px overlay ${m.overlay.l}..${m.overlay.r} content ${m.content.w} tabs ${m.tabs.w} steps 32x32`);
    }
  }
} finally {
  await browser.close();
}

if (failed) {
  console.error(`FAIL ${failed}/3 档视口`);
  process.exit(1);
}
console.log("PASS 3/3 档视口：CE 手机端面板贴满视口，内容区与步进器未被压缩");
