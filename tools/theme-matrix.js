#!/usr/bin/env node
/* 灯台 MapleLantern — 主题矩阵视觉基线
 *
 * 9 套主题 × 「设置」「此刻」两页，390×844、DPR1、Chromium 真渲染。
 * 用途：后续 token 化 / 对比度调整前跑 --check，避免只靠肉眼漏掉回归。
 *
 * 用法：
 *   node tools/theme-matrix.js --update   # 重拍并覆盖基线（有意的视觉改动才执行）
 *   node tools/theme-matrix.js --check    # 与基线逐像素对比（默认）
 *   node tools/theme-matrix.js --check --out /tmp/ml-theme-current  # 同时保留新截图
 *
 * 基线以 WebP(q85) 存放，体积约 0.4MB；编码、解码与像素对比都在
 * Playwright Chromium 的 canvas 内完成，只依赖 Playwright，不引入 sharp/pixelmatch。
 * 差异判据与 pixelmatch 同口径（YIQ 加权色差，threshold 0.12），单图差异像素
 * 占比阈值 0.3%，足以吸收有损压缩噪声，同时能抓到布局/配色变化。
 */
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const BASELINE = path.join(ROOT, "tests", "visual-baseline", "theme-matrix");
const VIEWPORT = Object.freeze({ width: 390, height: 844 });
const PAGES = Object.freeze(["settings", "now"]);
const MAX_DIFF_RATIO = 0.003; // 0.3%
const YIQ_THRESHOLD = 0.12;
const WEBP_QUALITY = 0.85;

function loadPlaywright() {
  const candidates = [
    process.env.ML_PLAYWRIGHT,
    "/opt/vm/preinstall/npm-global/lib/node_modules/playwright",
    "playwright"
  ].filter(Boolean);
  for (const c of candidates) {
    try { return require(c); } catch (e) { /* 换下一个 */ }
  }
  throw new Error("找不到 playwright：设 ML_PLAYWRIGHT 指向其安装目录");
}

function chromiumPath() {
  const p = process.env.ML_CHROMIUM || "/usr/local/bin/chromium";
  return fs.existsSync(p) ? p : undefined;
}

function fileHash(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 16);
}

async function capture() {
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({ executablePath: chromiumPath(), args: ["--allow-file-access-from-files"] });
  const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1, locale: "zh-CN" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("file://" + path.join(ROOT, "prototype", "index.html") + "?open=1&lang=zh");
  await page.waitForSelector("#ml-root");
  await page.waitForTimeout(500);
  await page.addStyleTag({
    content: "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}"
  });
  await page.click('.ml-tab[data-tab="settings"]');
  await page.waitForTimeout(250);
  const themes = await page.evaluate(() =>
    Array.from(document.querySelectorAll(".ml-theme-tile")).map((n) => n.getAttribute("data-theme-preview"))
  );
  if (!themes.length) { throw new Error("设置页未找到主题卡"); }

  const shots = {};
  const metrics = {};
  for (const theme of themes) {
    await page.click('.ml-tab[data-tab="settings"]');
    await page.waitForTimeout(100);
    await page.click('.ml-theme-tile[data-theme-preview="' + theme + '"]');
    await page.waitForTimeout(140);
    shots[theme + "-settings.png"] = await page.screenshot({ type: "png" });
    await page.click('.ml-tab[data-tab="now"]');
    await page.waitForTimeout(140);
    shots[theme + "-now.png"] = await page.screenshot({ type: "png" });
    metrics[theme] = await page.evaluate(() => {
      const root = document.querySelector("#ml-root");
      const panel = root && root.querySelector(".ml-panel");
      return {
        theme: root && root.getAttribute("data-theme"),
        panelW: panel ? Math.round(panel.getBoundingClientRect().width) : 0,
        pageScrollW: document.documentElement.scrollWidth,
        viewportW: innerWidth
      };
    });
  }
  return { browser, page, themes, shots, metrics, errors };
}

async function encodeWebp(page, pngBuffer) {
  const b64 = pngBuffer.toString("base64");
  const webpB64 = await page.evaluate(async ({ b64, quality }) => {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("PNG decode failed"));
      i.src = "data:image/png;base64," + b64;
    });
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0);
    return c.toDataURL("image/webp", quality).split(",")[1];
  }, { b64, quality: WEBP_QUALITY });
  return Buffer.from(webpB64, "base64");
}

async function compareImages(page, baseWebpBuffer, curPngBuffer) {
  return await page.evaluate(async ({ a, b, threshold }) => {
    const load = (src) => new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("image decode failed"));
      i.src = src;
    });
    const [ia, ib] = await Promise.all([
      load("data:image/webp;base64," + a),
      load("data:image/png;base64," + b)
    ]);
    if (ia.naturalWidth !== ib.naturalWidth || ia.naturalHeight !== ib.naturalHeight) {
      return { sizeMismatch: true, aw: ia.naturalWidth, ah: ia.naturalHeight, bw: ib.naturalWidth, bh: ib.naturalHeight };
    }
    const w = ia.naturalWidth, h = ia.naturalHeight;
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(ia, 0, 0);
    const da = ctx.getImageData(0, 0, w, h).data;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(ib, 0, 0);
    const db = ctx.getImageData(0, 0, w, h).data;
    const maxDelta = 35215 * threshold * threshold;
    let diff = 0;
    for (let i = 0; i < da.length; i += 4) {
      const r1 = da[i] / 255, g1 = da[i + 1] / 255, b1 = da[i + 2] / 255;
      const r2 = db[i] / 255, g2 = db[i + 1] / 255, b2 = db[i + 2] / 255;
      const y1 = 0.29889531 * r1 + 0.58662247 * g1 + 0.11448223 * b1;
      const y2 = 0.29889531 * r2 + 0.58662247 * g2 + 0.11448223 * b2;
      const i1 = 0.59597799 * r1 - 0.27417610 * g1 - 0.32180189 * b1;
      const i2 = 0.59597799 * r2 - 0.27417610 * g2 - 0.32180189 * b2;
      const q1 = 0.21147017 * r1 - 0.52261711 * g1 + 0.31114694 * b1;
      const q2 = 0.21147017 * r2 - 0.52261711 * g2 + 0.31114694 * b2;
      const dy = y1 - y2, di = i1 - i2, dq = q1 - q2;
      const delta = 0.5053 * dy * dy + 0.299 * di * di + 0.1957 * dq * dq;
      if (delta > maxDelta) diff++;
    }
    return { sizeMismatch: false, width: w, height: h, diff, ratio: diff / (w * h) };
  }, { a: baseWebpBuffer.toString("base64"), b: curPngBuffer.toString("base64"), threshold: YIQ_THRESHOLD });
}

function checkMetrics(manifest, current) {
  if (JSON.stringify(manifest.themes) !== JSON.stringify(current.themes)) {
    return "主题顺序不一致：基线 " + manifest.themes.join(",") + " / 当前 " + current.themes.join(",");
  }
  if (current.errors.length) { return "页面报错：" + current.errors.join(" | "); }
  for (const theme of current.themes) {
    const a = manifest.metrics && manifest.metrics[theme];
    const b = current.metrics[theme];
    if (!a || !b) { return theme + " 缺少几何指标"; }
    if (a.theme !== b.theme) { return theme + " 根主题不一致：" + a.theme + " / " + b.theme; }
    if (a.panelW !== b.panelW) { return theme + " 面板宽度变化：" + a.panelW + " → " + b.panelW; }
    if (a.pageScrollW !== b.pageScrollW || b.pageScrollW !== VIEWPORT.width) {
      return theme + " 页面横向溢出：" + b.pageScrollW + "（视口 " + VIEWPORT.width + "）";
    }
  }
  return null;
}

(async () => {
  const args = process.argv.slice(2);
  const update = args.includes("--update");
  const check = args.includes("--check") || !update;
  const outIdx = args.indexOf("--out");
  const outDir = outIdx >= 0 ? args[outIdx + 1] : null;
  if (!update && !check) {
    console.error("用法：node tools/theme-matrix.js --update | --check [--out <dir>]");
    process.exit(2);
  }

  const current = await capture();
  try {
    if (outDir) {
      fs.mkdirSync(outDir, { recursive: true });
      for (const [name, buf] of Object.entries(current.shots)) {
        fs.writeFileSync(path.join(outDir, name), buf);
      }
      fs.writeFileSync(path.join(outDir, "metrics.json"), JSON.stringify({ themes: current.themes, metrics: current.metrics }, null, 2) + "\n");
    }

    if (update) {
      fs.mkdirSync(BASELINE, { recursive: true });
      for (const [name, buf] of Object.entries(current.shots)) {
        const webp = await encodeWebp(current.page, buf);
        fs.writeFileSync(path.join(BASELINE, name.replace(/\.png$/, ".webp")), webp);
      }
      const manifest = {
        generatedAt: new Date().toISOString().slice(0, 10),
        viewport: VIEWPORT,
        dpr: 1,
        pages: PAGES,
        themes: current.themes,
        metrics: current.metrics,
        images: Object.keys(current.shots).sort().map((name) => ({
          file: name.replace(/\.png$/, ".webp"),
          hash: fileHash(path.join(BASELINE, name.replace(/\.png$/, ".webp")))
        }))
      };
      fs.writeFileSync(path.join(BASELINE, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
      console.log("THEME MATRIX BASELINE UPDATED：" + current.themes.length + " themes / " + Object.keys(current.shots).length + " shots -> " + path.relative(ROOT, BASELINE));
      return;
    }

    const manifestPath = path.join(BASELINE, "manifest.json");
    if (!fs.existsSync(manifestPath)) {
      console.error("缺主题矩阵基线：" + manifestPath + "（先跑 --update）");
      process.exitCode = 1;
      return;
    }
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    const metricErr = checkMetrics(manifest, current);
    if (metricErr) {
      console.error("THEME MATRIX FAIL：" + metricErr);
      process.exitCode = 1;
      return;
    }
    let failed = 0;
    for (const name of Object.keys(current.shots).sort()) {
      const baseFile = path.join(BASELINE, name.replace(/\.png$/, ".webp"));
      if (!fs.existsSync(baseFile)) {
        console.error("缺基线图：" + name.replace(/\.png$/, ".webp"));
        failed++;
        continue;
      }
      const cmp = await compareImages(current.page, fs.readFileSync(baseFile), current.shots[name]);
      if (cmp.sizeMismatch) {
        console.error("尺寸不一致：" + name + " " + cmp.aw + "x" + cmp.ah + " / " + cmp.bw + "x" + cmp.bh);
        failed++;
        continue;
      }
      console.log((cmp.ratio <= MAX_DIFF_RATIO ? "ok   " : "DIFF ") + name.padEnd(24) + " " + (cmp.ratio * 100).toFixed(3) + "% (" + cmp.diff + " px)");
      if (cmp.ratio > MAX_DIFF_RATIO) { failed++; }
    }
    if (failed) {
      console.error("THEME MATRIX FAIL：" + failed + " 张截图超过 " + (MAX_DIFF_RATIO * 100) + "% 差异阈值");
      process.exitCode = 1;
      return;
    }
    console.log("THEME MATRIX PASS：" + current.themes.length + " themes / " + Object.keys(current.shots).length + " shots");
  } finally {
    await current.browser.close();
  }
})();