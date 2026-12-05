#!/usr/bin/env node
/**
 * 原版作弊面板（#customOverlay[data-overlay="cheats"] + 六页签）布局探针
 *
 * 为什么要有这个探针：
 *   面板 DOM 由游戏内建的 <<cheats-*>> 部件生成，真实结构是
 *   「.settingsGrid > .settingsToggleItem > span.gold + <br> +（图标 + 链接 + <br>）×N」，
 *   而 #customOverlayContainer 被渲染在 #passages > .passage 里面 ——
 *   灯台所有 `#passages .passage …` 规则都会命中面板内容。
 *   之前几轮只按“合成的简化 DOM + jsdom”自测，真实级联没被覆盖，
 *   于是出现「单测通过、真机错乱」。
 *
 * 本探针做三件事（纯读，不改源码）：
 *   1. 从真实游戏 HTML 抽取全部 <style>，作为级联底；
 *   2. 用部件源码里的真实结构复刻三个页面（传送 / 身体 / 寄生虫）；
 *   3. 在灯台 CSS 关闭 / 打开两种状态下测几何，并列出「灯台哪些规则命中了面板节点」。
 *
 * 运行：node tests\cheat_panel_probe.mjs
 *      GAME_HTML=<路径> 可覆盖游戏 HTML 位置。
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { chromium } = require(path.join(root, "..", "tools", "moli-cdp", "node_modules", "playwright-core"));

const edgeCandidates = [
  path.join(process.env["ProgramFiles(x86)"] || "", "Microsoft/Edge/Application/msedge.exe"),
  path.join(process.env.ProgramFiles || "", "Microsoft/Edge/Application/msedge.exe"),
  path.join(process.env.LOCALAPPDATA || "", "Microsoft/Edge/Application/msedge.exe")
];
const edge = edgeCandidates.find((p) => p && fs.existsSync(p));
if (!edge) {
  console.error("FAIL 找不到 Microsoft Edge，无法跑布局探针");
  process.exit(2);
}

const gameHtml =
  process.env.GAME_HTML ||
  path.resolve(root, "..", "game", "Degrees of Lewdity.html");
if (!fs.existsSync(gameHtml)) {
  console.error(`FAIL 找不到游戏 HTML：${gameHtml}（用 GAME_HTML 指定）`);
  process.exit(2);
}

/* ---------- 1. 抽取游戏全部 <style> 作为级联底 ---------- */
const raw = fs.readFileSync(gameHtml, "utf8");
const styles = [];
const re = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
let m;
while ((m = re.exec(raw))) styles.push(m[1]);
const gameCss = styles.join("\n");

const tmp = path.join(os.tmpdir(), "ml-cheat-panel-probe");
fs.mkdirSync(tmp, { recursive: true });
const cssPath = path.join(tmp, "game-styles.css");
fs.writeFileSync(cssPath, gameCss, "utf8");

const ICON =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30"><rect width="30" height="30" fill="#c9a24a"/></svg>'
  );

const icon = () => `<span class="icon-container"><img class="icon" src="${ICON}"></span>`;
const loc = (name) => `${icon()}<a class="link-internal macro-link" data-passage="${name}">${name}</a><br>`;
const opt = (name, cls) => `<span class="${cls}"><a class="link-internal macro-link">${name}</a></span>`;

/* ---------- 2. 按部件源码复刻面板 ---------- */
const teleportPage = `
<div class="settingsGrid">
  <div class="settingsHeader options">传送</div>
  <div class="settingsToggleItemWide"><b>从非大地图的地方传送可能导致 bug。</b></div>
  <div class="settingsToggleItem">
    <span class="gold">城镇地点</span>
    <br>
    ${["孤儿院", "购物中心", "舞蹈教室", "警察局", "警察局后台办公室", "水疗中心", "神殿", "救济厨房", "脱衣舞俱乐部", "医院", "垃圾场"].map(loc).join("")}
  </div>
  <div class="settingsToggleItem">
    <span class="gold">镇外</span>
    <br>
    ${["森林", "湖", "农场路", "农场"].map(loc).join("")}
  </div>
  <div class="settingsToggleItem">
    <span class="gold">城镇街道</span>
    <br>
    ${["住宅区", "商业街", "码头"].map(loc).join("")}
  </div>
</div>`;

const bodyPage = `
<div class="settingsGrid">
  <div class="settingsHeader options">状态</div>
  <div class="settingsToggleItem">
    <span class="gold">身体</span>
    <br>
    生殖器：${opt("小穴", "goldLink")} | 这些设置可以在访问衣橱时更改。
    <br>
    <br>
    体型：
    <br>
    <span id="statsBodyType">${opt("男性化", "goldLink")}|${opt("女性化", "unselected")}|${opt("中性化", "unselected")}</span>
    <br>
    <br>
    体型大小：
    <br>
    <span id="statsBodySize">${opt("娇小", "unselected")}|${opt("小巧", "unselected")}|${opt("中等", "goldLink")}|${opt("大体型", "unselected")}</span>
    <br>
    <br>
    身形：
    <br>
    <span id="statsBodyShape">${opt("经典", "goldLink")}|${opt("瘦长", "unselected")}|${opt("曲线", "unselected")}</span>
  </div>
</div>`;

const parasitePage = `
<div class="settingsGrid">
  <div class="settingsHeader options">寄生虫</div>
  <div class="settingsToggleItem">
    乳头：
    <br>
    <span id="cheatsParasiteNipples">${opt("无", "unselected")}|${opt("海胆", "goldLink")}|${opt("史莱姆", "unselected")}</span>
    <br>
    阴茎：
    <br>
    <span id="cheatsParasitePenis">${opt("无", "unselected")}|${opt("海胆", "goldLink")}|${opt("史莱姆", "unselected")}</span>
    <br>
    臀部：
    <br>
    <span id="cheatsParasiteButt">${opt("无", "unselected")}|${opt("海胆", "unselected")}|${opt("史莱姆", "goldLink")}|${opt("蛆虫", "unselected")}</span>
  </div>
</div>`;

const srcFile = (name) => pathToFileURL(path.join(root, "src", name)).href;
/* 真机链路：核心 + UI kit + 装饰层 + 原生层，顺序与 loader 一致。 */
const modScripts = ["core.js", "ui-kit.js", "deco-core.js", "render.js", "deco-panel.js", "maplelantern-native.js"]
  .map((f) => `<script src="${srcFile(f)}"></script>`)
  .join("\n");

/* mount=false：只挂 CSS，用来对比原版基线；
   mount=true ：把灯台 JS 也挂上，走真实的 normalizeCheatLayout（这才是真机路径）。 */
const buildPage = (mount) => `<!doctype html>
<html lang="zh-CN"${mount ? "" : ' data-ml-native="on" data-ml-theme="cyberpunk" data-ml-opt-overlay="1" data-ml-opt-options="1"'}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="${pathToFileURL(cssPath).href}">
<link rel="stylesheet" id="lamp" href="${pathToFileURL(path.join(root, "src", "maplelantern-native.css")).href}">
</head>
<body>
<div id="story"><div id="passages"><div class="passage" id="probe-passage">
  <div id="customOverlayContainer" class="customOverlayContainer">
    <div id="customOverlay" class="customOverlay" data-overlay="cheats">
      <div id="customOverlayTitle">
        <span>作弊</span>
        <div id="overlayTabs">
          <button>状态</button><button>外观</button><button>NPC</button><button>传送</button><button>其它</button><button>模组作弊</button>
          <button class="customOverlayClose">✕</button>
        </div>
      </div>
      <div id="customOverlayContent"></div>
    </div>
  </div>
</div></div></div>
<script>
window.PAGES = {
  teleport: ${JSON.stringify(teleportPage)},
  body: ${JSON.stringify(bodyPage)},
  parasite: ${JSON.stringify(parasitePage)}
};
window.useLamp = (on) => {
  const l = document.getElementById("lamp");
  l.disabled = !on;
  const rootEl = document.documentElement;
  if (on) { rootEl.setAttribute("data-ml-native", "on"); }
  else { rootEl.removeAttribute("data-ml-native"); }
};
window.PAGE_TAB = { teleport: "传送", body: "状态", parasite: "状态" };
window.showPage = (name) => {
  const c = document.getElementById("customOverlayContent");
  c.innerHTML = window.PAGES[name];
  /* 原版页签用 tab-selected 标当前页，灯台靠它判断是不是传送页。 */
  const want = window.PAGE_TAB[name] || "状态";
  for (const b of document.querySelectorAll("#overlayTabs button")) {
    b.classList.toggle("tab-selected", b.textContent.trim() === want);
  }
  return c.children.length;
};
const rect = (e) => {
  if (!e) return null;
  const b = e.getBoundingClientRect();
  return { l: +b.left.toFixed(1), t: +b.top.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) };
};
/* 灯台样式表里命中该节点的选择器 */
window.lampHits = (el) => {
  const out = [];
  for (const sheet of document.styleSheets) {
    if (!sheet.href || !/maplelantern-native\\.css/.test(sheet.href)) continue;
    let rules;
    try { rules = sheet.cssRules; } catch (e) { continue; }
    const walk = (list) => {
      for (const r of list) {
        if (r.cssRules && !r.selectorText) { walk(r.cssRules); continue; }
        if (!r.selectorText) continue;
        for (const sel of r.selectorText.split(",")) {
          const s = sel.trim();
          if (!s) continue;
          try { if (el.matches(s)) { out.push(s); break; } } catch (e) { /* 伪类/新语法忽略 */ }
        }
      }
    };
    walk(rules);
  }
  return out;
};
window.measure = (name, opts = {}) => {
  const content = document.getElementById("customOverlayContent");
  const res = {
    vw: innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    content: rect(content),
    /* 「看得见的分隔竖线」只指夹在成组选项之间的那种；原版散文里的
   「生殖器：小穴 | 这些设置…」属于原文，不算泄漏，所以要求同容器内 ≥2 个链接。 */
    pipes: [...content.querySelectorAll("*")].some((n) => {
      if (n.querySelectorAll("a").length < 2) return false;
      return [...n.childNodes].some((c) => {
        if (c.nodeType !== 3) return false;
        const t = c.nodeValue || "";
        /* 只算“纯分隔符”文本（/^[\s|·]+$/）；散文里的 | 是原文 */
        if (!/^[\s|·]+$/.test(t) || !/[|·]/.test(t)) return false;
        const host = c.parentElement;
        return !host || getComputedStyle(host).display !== "none";
      });
    })
  };
  if (name === "teleport") {
    const item = content.querySelector(".settingsToggleItem");
    const links = [...content.querySelectorAll(".settingsToggleItem a")];
    const locs = [...content.querySelectorAll(".mln-ce-loc")];
    res.item = rect(item);
    res.linkCount = links.length;
    res.locCount = locs.length;
    res.links = links.map((a) => ({ ...rect(a), text: a.textContent.trim() }));
    res.cols = new Set(links.map((a) => Math.round(a.getBoundingClientRect().left))).size;
    res.firstIcon = rect(content.querySelector(".settingsToggleItem .icon-container"));
    res.iconInLink = locs.length > 0 && locs.every((c) => !!c.querySelector("img.icon, .icon-container"));
    /* 套娃深度：从 .settingsToggleItem 到最深一个带边框的自然后代 */
    let depth = 0;
    if (item) { depth = Math.max(0, ...[...item.querySelectorAll("div")].map((d) => {
      let n = 0, p = d;
      while (p && p !== item) { n++; p = p.parentElement; }
      return n;
    }), 0); }
    res.divDepth = depth;
    res.hits = window.lampHits(links[0] || content);
  } else {
    const group = content.querySelector("[id^=statsBody], #cheatsParasiteNipples");
    const anchors = group ? [...group.querySelectorAll("a")] : [];
    res.group = rect(group);
    res.anchors = anchors.map((a) => ({ ...rect(a), text: a.textContent.trim() }));
    res.cols = new Set(anchors.map((a) => Math.round(a.getBoundingClientRect().left))).size;
    res.hits = window.lampHits(anchors[0] || content);
  }
  return res;
};
</script>
${mount ? modScripts : ""}
</body></html>`;

const pagePath = path.join(tmp, "cheat-panel.html");
fs.writeFileSync(pagePath, buildPage(false), "utf8");
const pageUrl = pathToFileURL(pagePath).href;
const modPath = path.join(tmp, "cheat-panel-mod.html");
fs.writeFileSync(modPath, buildPage(true), "utf8");
const modUrl = pathToFileURL(modPath).href;

const browser = await chromium.launch({
  executablePath: edge,
  headless: true,
  args: ["--no-sandbox", "--allow-file-access-from-files"]
});

const shots = path.join(root, "tests", "shots");
fs.mkdirSync(shots, { recursive: true });

let failed = 0;
try {
  for (const width of [393, 360]) {
    for (const pageName of ["teleport", "body", "parasite"]) {
      for (const lampOn of [false, true]) {
        const page = await browser.newPage({
          viewport: { width, height: 852 },
          deviceScaleFactor: 2,
          isMobile: true,
          hasTouch: true
        });
        await page.goto(lampOn ? modUrl : pageUrl);
        await page.evaluate(
          ([n, on]) => { window.useLamp(on); window.showPage(n); },
          [pageName, lampOn]
        );
        /* 灯台走 MutationObserver + 120ms 防抖，等它把内容区排完再量。 */
        await page.waitForTimeout(lampOn ? 320 : 60);
        const r = await page.evaluate((n) => window.measure(n), pageName);
        const tag = `${width}-${pageName}-${lampOn ? "lamp" : "vanilla"}`;
        await page.screenshot({ path: path.join(shots, `cheat-${tag}.png`), fullPage: false });
        await page.close();

        const brief = {
          tag,
          pipes: r.pipes,
          cols: r.cols,
          hits: r.hits
        };
        if (pageName === "teleport") {
          brief.links = r.links.map((l) => `${l.text}:w${l.w}`);
          brief.iconInLink = r.iconInLink;
          brief.divDepth = r.divDepth;
        } else {
          brief.anchors = r.anchors.map((a) => `${a.text}:w${a.w}`);
        }
        console.log(JSON.stringify(brief, null, 1));
      }
    }
  }

  /* 断言：只对「灯台开启」的结果做门禁，期望 = 两列 + 无竖线 + 不铺满整行 */
  for (const width of [393, 360]) {
    for (const pageName of ["teleport", "body", "parasite"]) {
      const page = await browser.newPage({
        viewport: { width, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true
      });
      await page.goto(modUrl);
      await page.evaluate((n) => { window.useLamp(true); window.showPage(n); }, pageName);
      await page.waitForTimeout(320);
      const r = await page.evaluate((n) => window.measure(n), pageName);
      const errs = [];
      if (r.pipes) errs.push("仍能看到 | 分隔符");
      if (r.scrollWidth > width + 1) errs.push(`横向溢出 ${r.scrollWidth} > ${width}`);
      if (r.cols !== 2) errs.push(`不是两列（左缘档数=${r.cols}）`);
      if (pageName === "teleport") {
        if (r.locCount !== r.linkCount) errs.push(`地点卡 ${r.locCount} != 链接 ${r.linkCount}`);
        if (!r.iconInLink) errs.push("图标没有进入地点卡");
        if (r.divDepth > 2) errs.push(`出现套娃容器（div 深度 ${r.divDepth}）`);
        const narrow = r.links.filter((l) => l.w < 40);
        if (narrow.length) errs.push(`地点卡被压窄：${narrow.map((l) => `${l.text}=${l.w}`).join(",")}`);
      } else {
        const full = r.anchors.filter((a) => a.w > r.content.w - 40);
        if (full.length) errs.push(`选项仍是整行大按钮：${full.map((a) => a.text).join(",")}`);
      }
      if (errs.length) {
        failed++;
        console.error(`FAIL ${width}px ${pageName}: ${errs.join("; ")}`);
      } else {
        console.log(`PASS ${width}px ${pageName}`);
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
}

if (failed) {
  console.error(`FAIL ${failed} 项`);
  process.exit(1);
}
console.log("PASS 全部门禁：面板两列、无竖线、图标在卡内、无套娃");