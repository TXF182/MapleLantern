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
 *   2. 用部件源码里的真实结构复刻四个页面（传送 / 身体 / 寄生虫 / 转化），
 *      转化页额外量 8 行逐一换行、动作竖线保留、numberStepper 几何与对比度；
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

/* ---------- 1. 抽取游戏全部 <style> 作为级联底 ----------
   不能写 /<style\b[^>]*>/：0.5.14.4 的 JS 字符串里有 `<style|<link/i`，
   会把一段脚本当样式吞进去，后面的原版 CSS 解析直接失效，探针的原版基线
   退化成浏览器默认样式（Times New Roman / display:block）。只抽真实
   style 标签（0.5.14.4 共 55 个，id 都以 style- 开头）。 */
const raw = fs.readFileSync(gameHtml, "utf8");
const styles = [];
const re = /<style id="style-[^"]*"[^>]*>([\s\S]*?)<\/style>/gi;
let m;
while ((m = re.exec(raw))) styles.push(m[1]);
if (styles.length < 20) {
  console.error(`FAIL 游戏 <style> 抽取异常：只拿到 ${styles.length} 块，拒绝用坏基线跑探针`);
  process.exit(2);
}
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
    <span class="gold">镇内</span><br>
    ${["孤儿院", "购物中心", "舞蹈教室", "警察局", "警察局后台办公室", "水疗中心", "神殿", "救济厨房", "脱衣舞俱乐部", "医院", "垃圾场", "学校", "咖啡馆", "图书馆", "商店", "公寓"].map(loc).join("")}
    <hr>
    <span class="gold">镇外</span><br>
    ${["森林", "湖", "农场路", "农田", "鹰塔"].map(loc).join("")}
  </div>
  <div class="settingsToggleItem">
    <span class="gold">城镇街道</span><br>
    ${["宅邸街", "多瑙河街", "倒钩街", "狼街", "康努达塔街", "南丁格尔街", "牛津街", "丰收街", "梅尔街", "商业街", "商业街小巷", "工业区小巷", "住宅区小巷"].map(loc).join("")}
    <hr>
    <span class="gold">地下</span><br>
    ${["住宅区排水系统", "商业区排水系统", "工业区排水系统", "排海出口", "住宅区旧下水道", "商业区旧下水道", "工业区旧下水道"].map(loc).join("")}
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

/* 0.5.14.4 的 <<cheats-transform>>：两组 .settingsToggleItem。第一组每个转化
   以「图标 + 名称 + 设置/清除链接 + | + <br>」逐行排；第二组 8 个 <<numberStepper>>，
   手机 360px 下 .hideable 两端双箭头隐藏，可见 4 枚按钮。完整复刻真实结构，
   才能量到「清除链接后的 <br> 被正文规则隐藏」「步进器 32px 按钮被 44px 通用按钮
   规则撑坏」「双图标 -12px 负边距粘连」这些真机级联问题。 */
const TF_ICON =
  "data:image/svg+xml;utf8," +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30"><rect width="30" height="30" fill="#c9a24a"/></svg>');
const tfIcon = `<span class="icon-container"><img class="icon" src="${TF_ICON}"></span>`;
const tfTypes = ["天使", "堕天使", "恶魔", "狼", "猫", "牛奶", "鸟", "狐狸"];
const tfStepper = (name) => `
<div class="numberStepperContainer">
  <div class="titleRow">${tfIcon}${name}</div>
  <div class="numberStepperGroup">
    <button class="numberStepper doubleIcon hideable"><span class="fa-icon fa-left"></span><span class="fa-icon fa-left"></span></button>
    <button class="numberStepper doubleIcon"><span class="fa-icon fa-bar"></span><span class="fa-icon fa-left"></span></button>
    <button class="numberStepper"><span class="fa-icon fa-left"></span></button>
    <div class="titlePercentage"><span class="red percentage">100</span></div>
    <button class="numberStepper"><span class="fa-icon fa-right"></span></button>
    <button class="numberStepper doubleIcon hideable"><span class="fa-icon fa-right"></span><span class="fa-icon fa-right"></span></button>
    <button class="numberStepper doubleIcon"><span class="fa-icon fa-right"></span><span class="fa-icon fa-bar"></span></button>
  </div>
</div>`;
const transformPage = `
<div class="settingsGrid">
  <div class="settingsHeader options">转化</div>
  <div class="settingsToggleItem" data-probe="tf-types">
    <span class="gold">转化种类</span><br>
    <span class="description">你同一时间只能拥有一个动物转化与一个神圣转化。</span><br>
    ${tfTypes.map((name) => `${tfIcon}${name}：<a class="link-internal macro-link">设置</a> | <a class="link-internal macro-link">清除</a><br>`).join("")}
  </div>
  <div class="settingsToggleItem" data-probe="tf-points">
    <span class="gold">转化点数</span><br>
    <span class="description">天使和猫转化需要50点完全转化，其他需要30点。堕天使需要30点得到宽恕。</span><br>
    ${tfTypes.map((name) => tfStepper(name)).join("")}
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
          <button>状态</button><button>外观</button><button>NPC</button><button>传送</button><button>其它</button><button>模组作弊</button><button>生育扩展作弊</button>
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
  parasite: ${JSON.stringify(parasitePage)},
  transform: ${JSON.stringify(transformPage)}
};
window.useLamp = (on, theme) => {
  const l = document.getElementById("lamp");
  l.disabled = !on;
  const rootEl = document.documentElement;
  if (on) { rootEl.setAttribute("data-ml-native", "on"); }
  else { rootEl.removeAttribute("data-ml-native"); }
  if (theme) { rootEl.setAttribute("data-ml-theme", theme); }
};
window.PAGE_TAB = { teleport: "传送", body: "状态", parasite: "状态", transform: "状态" };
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
  return { l: +b.left.toFixed(1), t: +b.top.toFixed(1), r: +b.right.toFixed(1), b: +b.bottom.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) };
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
  const pipeNodes = [];
  for (const n of content.querySelectorAll("*")) {
    if (n.querySelectorAll("a").length < 2) continue;
    for (const c of n.childNodes) {
      if (c.nodeType !== 3) continue;
      const t = c.nodeValue || "";
      /* 只算“纯分隔符”文本（/^[\s|·]+$/）；散文里的 | 是原文 */
      if (!/^[\\s|·]+$/.test(t) || !/[|·]/.test(t)) continue;
      const host = c.parentElement;
      if (host && getComputedStyle(host).display !== "none") pipeNodes.push(c);
    }
  }
  const res = {
    vw: innerWidth,
    ceAttr: document.getElementById("customOverlay").getAttribute("data-mln-ce"),
    ceContent: content.getAttribute("data-mln-ce-content"),
    hostInBody: document.getElementById("customOverlayContainer").parentElement === document.body,
    fontSize: getComputedStyle(content).fontSize,
    scrollWidth: document.documentElement.scrollWidth,
    contentOverflowX: content.scrollWidth > content.clientWidth + 1,
    content: rect(content),
    /* 「看得见的分隔竖线」只指夹在成组选项之间的那种；原版散文里的
   「生殖器：小穴 | 这些设置…」属于原文，不算泄漏，所以要求同容器内 ≥2 个链接。 */
    pipes: pipeNodes.length > 0,
    pipeCount: pipeNodes.length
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
    const grids = [...content.querySelectorAll(".mln-ce-locs")];
    res.grids = grids.map((g) => ({
      count: g.querySelectorAll(".mln-ce-loc").length,
      first: (g.querySelector(".mln-ce-loc a") || {}).textContent || ""
    }));
    res.headings = [...content.querySelectorAll(".settingsToggleItem > span.gold")].map((h) => {
      let next = h.nextElementSibling;
      while (next && next.matches("br")) { next = next.nextElementSibling; }
      return { label: h.textContent.trim(), hasGrid: !!(next && next.matches(".mln-ce-locs")) };
    });
    /* 滚到底后最后一个地点必须出现在内容区可视范围内。 */
    content.scrollTop = content.scrollHeight;
    const contentRect = content.getBoundingClientRect();
    const scrollable = content.scrollHeight > content.clientHeight + 1;
    const lastBottom = links.length ? links[links.length - 1].getBoundingClientRect().bottom : 0;
    res.scroll = {
      scrollable,
      scrollTop: Math.round(content.scrollTop),
      maxScroll: Math.max(0, Math.round(content.scrollHeight - content.clientHeight)),
      lastBottom: +lastBottom.toFixed(1),
      contentBottom: +contentRect.bottom.toFixed(1),
      lastReachable: scrollable && lastBottom <= contentRect.bottom + 1
    };
    /* 套娃深度：从 .settingsToggleItem 到最深一个带边框的自然后代 */
    let depth = 0;
    if (item) { depth = Math.max(0, ...[...item.querySelectorAll("div")].map((d) => {
      let n = 0, p = d;
      while (p && p !== item) { n++; p = p.parentElement; }
      return n;
    }), 0); }
    res.divDepth = depth;
    res.hits = window.lampHits(links[0] || content);
  } else if (name === "transform") {
    const pointsItem = content.querySelector('[data-probe="tf-points"]');
    const typesItem = content.querySelector('[data-probe="tf-types"]');
    const grid = content.querySelector(".settingsGrid");
    const items = [...content.querySelectorAll(".settingsToggleItem")];
    const styleOf = (e) => getComputedStyle(e);
    const rgb = (s) => {
      const mm = String(s).match(/rgba?\\(([^)]+)\\)/);
      if (!mm) return null;
      const p = mm[1].split(/[,\\s\\/]+/).map(parseFloat);
      return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
    };
    const lum = (c) => {
      const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
    };
    const over = (fg, bg) => ({
      r: fg.r * fg.a + bg.r * (1 - fg.a),
      g: fg.g * fg.a + bg.g * (1 - fg.a),
      b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1
    });
    const contrast = (a, b) => {
      const la = lum(a), lb = lum(b);
      return +(((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)).toFixed(2));
    };
    const pack = (e) => {
      const cs = styleOf(e);
      return {
        w: rect(e).w, h: rect(e).h,
        borderTop: parseFloat(cs.borderTopWidth) || 0,
        borderColor: cs.borderTopColor,
        borderTransparent: /rgba\\([^)]*,\\s*0\\)\\s*$/.test(cs.borderTopColor),
        paddingLeft: parseFloat(cs.paddingLeft) || 0,
        paddingRight: parseFloat(cs.paddingRight) || 0,
        radius: parseFloat(cs.borderTopLeftRadius) || 0,
        overflowX: e.scrollWidth > e.clientWidth + 1
      };
    };
    res.gridDisplay = styleOf(grid).display;
    res.cards = items.map(pack);
    const icons = [...typesItem.querySelectorAll(".icon-container")].map((e) => rect(e));
    res.tfIcons = icons.length;
    res.tfRows = new Set(icons.map((i) => Math.round(i.t))).size;
    const tfLinks = [...typesItem.querySelectorAll("a")];
    res.tfLinkCount = tfLinks.length;
    res.tfLinksWrapped = tfLinks.filter((a) => a.getClientRects().length !== 1).length;
    res.tfLinksTooTall = tfLinks.filter((a) => a.getBoundingClientRect().height > 36).length;
    res.tfSingleLine = res.tfLinksWrapped === 0 && res.tfLinksTooTall === 0;
    res.tfSample = tfLinks.slice(0, 2).map((a) => ({ text: a.textContent.trim(), ...rect(a) }));
    const rows = [...pointsItem.querySelectorAll(".numberStepperContainer")].map((c) =>
      [...c.querySelectorAll("button.numberStepper")].filter((b) => b.getBoundingClientRect().width > 0)
    );
    const contRects = [...pointsItem.querySelectorAll(".numberStepperContainer")].map((c) => rect(c));
    const btnStats = [];
    for (const b of rows.flat()) {
      const cs = styleOf(b);
      const br = rect(b);
      const group = b.closest(".numberStepperGroup");
      const gcs = styleOf(group);
      const gbg = rgb(gcs.backgroundColor) || { r: 0, g: 0, b: 0, a: 1 };
      const bbg = rgb(cs.backgroundColor) || { r: 0, g: 0, b: 0, a: 0 };
      const bg = over(bbg, gbg);
      const fg = rgb(cs.color) || { r: 0, g: 0, b: 0, a: 1 };
      const spans = [...b.children].filter((s) => s.classList.contains("fa-icon")).map((s) => {
        const sr = rect(s);
        return { cls: s.className, ...sr, font: parseFloat(styleOf(s).fontSize) || parseFloat(cs.fontSize) };
      });
      let overlapRatio = null, centerDelta = null;
      if (spans.length === 2) {
        const ov = Math.max(0, Math.min(spans[0].r, spans[1].r) - Math.max(spans[0].l, spans[1].l));
        overlapRatio = +(ov / spans[0].w).toFixed(3);
        const uL = Math.min(spans[0].l, spans[1].l), uR = Math.max(spans[0].r, spans[1].r);
        centerDelta = +Math.abs((uL + uR) / 2 - (br.l + br.r) / 2).toFixed(2);
      }
      btnStats.push({
        w: br.w, h: br.h,
        pad: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map((v) => parseFloat(v) || 0),
        radius: parseFloat(cs.borderTopLeftRadius) || 0,
        font: parseFloat(cs.fontSize) || 0,
        fontWeight: cs.fontWeight,
        color: cs.color,
        bg: cs.backgroundColor,
        contrast: contrast(fg, bg),
        borderLeft: parseFloat(cs.borderLeftWidth) || 0,
        isFirst: b.matches(":first-child"),
        spanCount: spans.length,
        spanFont: spans.length ? Math.min(...spans.map((s) => s.font)) : null,
        spanMinH: spans.length ? Math.min(...spans.map((s) => s.h)) : null,
        overlapRatio, centerDelta,
        spans: spans.map((s) => ({ cls: s.cls, w: s.w, h: s.h }))
      });
    }
    const doubles = btnStats.filter((b) => b.spanCount === 2);
    const firstBadBorder = btnStats.filter((b) => !b.isFirst && b.borderLeft < 0.5).length;
    res.stepper = {
      containers: contRects.length,
      groups: pointsItem.querySelectorAll(".numberStepperGroup").length,
      titleRowsVisible: [...pointsItem.querySelectorAll(".titleRow")].filter((e) => e.getBoundingClientRect().height > 0).length,
      buttonCount: btnStats.length,
      perRowVisible: rows.map((r) => r.length),
      rowOverlap: contRects.some((c, i) => i > 0 && c.t < contRects[i - 1].b - 0.5),
      widths: [...new Set(btnStats.map((b) => b.w))],
      heights: [...new Set(btnStats.map((b) => b.h))],
      badPadding: btnStats.filter((b) => b.pad.some((v) => v > 0)).length,
      nonZeroRadius: btnStats.filter((b) => b.radius > 0).length,
      minFont: Math.min(...btnStats.map((b) => b.font)),
      minSpanFont: Math.min(...btnStats.filter((b) => b.spanFont != null).map((b) => b.spanFont)),
      minContrast: Math.min(...btnStats.map((b) => b.contrast)),
      minSpanH: Math.min(...btnStats.filter((b) => b.spanMinH != null).map((b) => b.spanMinH)),
      doubles: doubles.length,
      maxOverlapRatio: doubles.length ? Math.max(...doubles.map((b) => b.overlapRatio)) : null,
      maxCenterDelta: doubles.length ? Math.max(...doubles.map((b) => b.centerDelta)) : null,
      missingLeftBorder: firstBadBorder,
      sample: btnStats.filter((b) => b.spanCount === 2).slice(0, 1),
      singleSample: btnStats.filter((b) => b.spanCount === 1).slice(0, 1)
    };
    res.hits = window.lampHits(tfLinks[0] || content);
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

/* 440 = 用户截图 880 物理像素 / DPR2；320 = 880 / DPR2.75（安卓常见窄屏，
   用户截图里步进器只剩 4 枚按钮就是这一档）；.settingsGrid 在 440 会从两列
   塌成单列，320 还要再挤一档，两处都是门禁此前没覆盖过的版式。 */
const WIDTHS = [440, 393, 360, 320];
let failed = 0;
try {
  for (const width of WIDTHS) {
    for (const pageName of ["teleport", "body", "parasite", "transform"]) {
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
          pipeCount: r.pipeCount,
          cols: r.cols,
          hits: r.hits
        };
        if (pageName === "teleport") {
          brief.links = r.links.map((l) => `${l.text}:w${l.w}`);
          brief.iconInLink = r.iconInLink;
          brief.divDepth = r.divDepth;
        } else if (pageName === "transform") {
          brief.gridDisplay = r.gridDisplay;
          brief.fontSize = r.fontSize;
          brief.tf = { icons: r.tfIcons, rows: r.tfRows, links: r.tfLinkCount, wrapped: r.tfLinksWrapped };
          brief.cards = r.cards.map((c) => `w${c.w}/${c.h}/b${c.borderTop}${c.borderTransparent ? "透明" : ""}/p${c.paddingLeft}/r${c.radius}`);
          brief.stepper = {
            ...r.stepper,
            sample: undefined,
            singleSample: undefined
          };
        } else {
          brief.anchors = r.anchors.map((a) => `${a.text}:w${a.w}`);
        }
        console.log(JSON.stringify(brief, null, 1));

        /* 原版基线自检：CSS 抽取/解析坏掉时这里会立刻暴露，避免拿坏基线判灯台。 */
        if (!lampOn && pageName === "transform") {
          const baseErrs = [];
          if (!(parseFloat(r.fontSize) >= 14.8 && parseFloat(r.fontSize) <= 15.3)) {
            baseErrs.push(`原版基线字号=${r.fontSize}（应在 14.8–15.3px，可能 CSS 没加载）`);
          }
          if (r.gridDisplay !== "grid") baseErrs.push(`原版基线 .settingsGrid display=${r.gridDisplay}（应为 grid）`);
          if (r.tfRows !== 8) baseErrs.push(`原版基线转化行=${r.tfRows}（应为 8）`);
          if (r.pipeCount < 8) baseErrs.push(`原版基线动作竖线=${r.pipeCount}（应为 8）`);
          if (baseErrs.length) {
            failed++;
            console.error(`FAIL ${width}px 原版基线: ${baseErrs.join("; ")}`);
          } else {
            console.log(`PASS ${width}px 原版基线（真实 CSS 15px / grid / 8 行 / 8 竖线）`);
          }
        }
        if (lampOn && r.ceAttr) {
          failed++;
          console.error(`FAIL ${width}px ${pageName}: 原版 7 页签面板被误判成 CE（data-mln-ce=${r.ceAttr}）`);
        }
        if (lampOn && !r.hostInBody) {
          failed++;
          console.error(`FAIL ${width}px ${pageName}: 非 CE 面板容器没有抬到 body`);
        }
      }
    }
  }

  /* 断言：只对「灯台开启」的结果做门禁，期望 = 两列 + 无竖线 + 不铺满整行 */
  for (const width of WIDTHS) {
    for (const pageName of ["teleport", "body", "parasite", "transform"]) {
      const page = await browser.newPage({
        viewport: { width, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true
      });
      await page.goto(modUrl);
      await page.evaluate((n) => { window.useLamp(true); window.showPage(n); }, pageName);
      await page.waitForTimeout(320);
      const r = await page.evaluate((n) => window.measure(n), pageName);
      const errs = [];
      if (r.scrollWidth > width + 1) errs.push(`横向溢出 ${r.scrollWidth} > ${width}`);
      if (pageName === "teleport") {
        if (r.pipes) errs.push("仍能看到 | 分隔符");
        if (r.cols !== 2) errs.push(`不是两列（左缘档数=${r.cols}）`);
        if (r.locCount !== r.linkCount) errs.push(`地点卡 ${r.locCount} != 链接 ${r.linkCount}`);
        if (!r.iconInLink) errs.push("图标没有进入地点卡");
        if (r.divDepth > 2) errs.push(`出现套娃容器（div 深度 ${r.divDepth}）`);
        if (r.grids.length !== 4) errs.push(`传送页应切成 4 个分类网格，实际 ${r.grids.length}`);
        else if (r.grids.map((g) => g.count).join(",") !== "16,5,13,7") {
          errs.push(`分类网格点数不对：${r.grids.map((g) => g.count).join(",")}`);
        }
        if (r.headings.length !== 4 || r.headings.some((h) => !h.hasGrid)) {
          errs.push(`分类标题后缺少对应网格：${r.headings.map((h) => h.label + ":" + h.hasGrid).join(",")}`);
        }
        if (!r.scroll.scrollable) errs.push("传送页内容区不能滚动");
        if (!r.scroll.lastReachable) {
          errs.push(`滚到底后最后一个地点仍不可见（bottom=${r.scroll.lastBottom} > content=${r.scroll.contentBottom}）`);
        }
        const narrow = r.links.filter((l) => l.w < 40);
        if (narrow.length) errs.push(`地点卡被压窄：${narrow.map((l) => `${l.text}=${l.w}`).join(",")}`);
      } else if (pageName === "transform") {
        if (r.contentOverflowX) errs.push("内容区横向溢出");
        if (r.gridDisplay !== "grid") errs.push(`.settingsGrid display=${r.gridDisplay}（应为 grid）`);
        if (r.tfIcons !== 8) errs.push(`转化图标=${r.tfIcons}（应为 8）`);
        if (r.tfRows !== 8) errs.push(`转化种类应逐行 8 行，实际 ${r.tfRows} 行（<br> 被隐藏或被并排）`);
        if (r.pipeCount < 8) errs.push(`设置/清除之间的竖线可见数=${r.pipeCount}（应为 8）`);
        if (!r.tfSingleLine) {
          errs.push(`转化动作链接被折行：wrapped=${r.tfLinksWrapped} tooTall=${r.tfLinksTooTall}`);
        }
        for (const c of r.cards) {
          if (c.borderTop < 1 || c.borderTransparent) errs.push(`分节卡片缺可见边框（${c.borderTop}px ${c.borderColor}）`);
          if (c.overflowX) errs.push("分节卡片横向溢出");
        }
        const st = r.stepper;
        if (st.containers !== 8) errs.push(`numberStepper 容器=${st.containers}（应为 8）`);
        if (st.groups !== 8) errs.push(`numberStepperGroup=${st.groups}（应为 8）`);
        if (st.titleRowsVisible !== 8) errs.push(`步进器标题行可见=${st.titleRowsVisible}（应为 8）`);
        if (!st.perRowVisible.length || new Set(st.perRowVisible).size !== 1 || st.perRowVisible[0] < 4) {
          errs.push(`每行可见步进按钮异常：${st.perRowVisible.join(",")}`);
        }
        if (st.rowOverlap) errs.push("步进器上下行重叠");
        if (st.widths.some((w) => Math.abs(w - 32) > 0.6)) errs.push(`步进按钮宽异常：${st.widths.join(",")}`);
        if (st.heights.some((h) => Math.abs(h - 32) > 0.6)) errs.push(`步进按钮高异常：${st.heights.join(",")}`);
        if (st.badPadding) errs.push(`${st.badPadding} 个步进按钮带内边距（应 0）`);
        if (st.nonZeroRadius) errs.push(`${st.nonZeroRadius} 个步进按钮圆角未清零`);
        if (st.minFont < 13.5) errs.push(`步进按钮字号过小：${st.minFont}px`);
        if (st.minSpanFont < 13.5) errs.push(`步进图标字号过小：${st.minSpanFont}px`);
        if (st.minContrast < 4.5) errs.push(`步进箭头与底色对比度不足：${st.minContrast}:1（需 ≥4.5）`);
        if (st.minSpanH < 16) errs.push(`步进图标行盒过矮：${st.minSpanH}px（需 ≥16）`);
        if (st.doubles < 8) errs.push(`双图标按钮仅 ${st.doubles} 个`);
        if (st.maxOverlapRatio == null || st.maxOverlapRatio > 0.68) {
          errs.push(`双箭头粘连：重叠比=${st.maxOverlapRatio}（需 ≤0.68）`);
        }
        if (st.maxCenterDelta == null || st.maxCenterDelta > 1.5) {
          errs.push(`双箭头偏离按钮中心：${st.maxCenterDelta}px`);
        }
        if (st.missingLeftBorder) errs.push(`${st.missingLeftBorder} 个步进按钮缺少左分隔线`);
      } else {
        if (r.pipes) errs.push("仍能看到 | 分隔符");
        if (r.cols !== 2) errs.push(`不是两列（左缘档数=${r.cols}）`);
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
/* 纸灯（亮色）主题：用户截图里的实际主题。配色全走 --mln-* 变量，
     必须单独量一遍对比度/边框/节卡，避免暗色主题全绿、亮色主题暗字糊底。 */
  for (const width of WIDTHS) {
    const page = await browser.newPage({
      viewport: { width, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true
    });
    await page.goto(modUrl);
    await page.evaluate(() => { window.useLamp(true, "paper"); window.showPage("transform"); });
    await page.waitForTimeout(320);
    const r = await page.evaluate(() => window.measure("transform"));
    await page.screenshot({ path: path.join(shots, `cheat-${width}-transform-paper.png`), fullPage: false });
    const errs = [];
    const st = r.stepper;
    if (r.ceAttr) errs.push(`被误判成 CE（data-mln-ce=${r.ceAttr}）`);
    if (!r.hostInBody) errs.push("容器没有抬到 body");
    if (r.scrollWidth > width + 1 || r.contentOverflowX) errs.push(`横向溢出 ${r.scrollWidth} > ${width}`);
    if (r.gridDisplay !== "grid") errs.push(`.settingsGrid display=${r.gridDisplay}`);
    if (r.tfRows !== 8) errs.push(`转化种类行数=${r.tfRows}`);
    if (r.pipeCount < 8) errs.push(`动作竖线可见数=${r.pipeCount}`);
    if (!r.tfSingleLine) errs.push("转化动作链接被折行");
    for (const c of r.cards) {
      if (c.borderTop < 1 || c.borderTransparent) errs.push(`节卡缺可见边框（${c.borderTop}px ${c.borderColor}）`);
    }
    if (st.widths.some((w) => Math.abs(w - 32) > 0.6)) errs.push(`步进按钮宽异常：${st.widths.join(",")}`);
    if (st.heights.some((h) => Math.abs(h - 32) > 0.6)) errs.push(`步进按钮高异常：${st.heights.join(",")}`);
    if (st.minFont < 13.5 || st.minSpanFont < 13.5) errs.push(`步进字号过小：${st.minFont}/${st.minSpanFont}`);
    if (st.minSpanH < 16) errs.push(`步进图标行盒过矮：${st.minSpanH}`);
    if (st.minContrast < 4.5) errs.push(`步进箭头对比度不足：${st.minContrast}:1`);
    if (st.maxOverlapRatio == null || st.maxOverlapRatio > 0.68) errs.push(`双箭头粘连：${st.maxOverlapRatio}`);
    if (st.maxCenterDelta == null || st.maxCenterDelta > 1.5) errs.push(`双箭头偏离中心：${st.maxCenterDelta}`);
    if (st.missingLeftBorder) errs.push(`${st.missingLeftBorder} 个按钮缺左分隔线`);
    if (errs.length) {
      failed++;
      console.error(`FAIL ${width}px paper transform: ${errs.join("; ")}`);
    } else {
      console.log(`PASS ${width}px paper transform（纸灯亮色：对比度 ${st.minContrast}:1 / 深墨字节卡）`);
    }
    await page.close();
  }
} finally {
  await browser.close();
}

if (failed) {
  console.error(`FAIL ${failed} 项`);
  process.exit(1);
}
console.log("PASS 全部门禁：面板两列、无竖线、图标在卡内、无套娃；转化页 8 行/动作竖线/步进器几何与对比度");