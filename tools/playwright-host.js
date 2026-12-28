/* 灯台 MapleLantern — 探针/门禁共用的 Playwright 与浏览器路径解析。
 *
 * 解耦目的：原来各探针硬编码 Windows 下的 playwright-core 与 msedge 绝对路径，
 * Linux / CI 无法直接跑。这里统一按「环境变量 → 跨端候选 → 自带浏览器」解析，
 * 保留 Windows 既有路径兜底，跨端同一入口。
 *
 * 环境变量：
 *   ML_PLAYWRIGHT   playwright / playwright-core 安装目录或包名
 *   ML_CHROMIUM     浏览器可执行路径（chromium / edge 均可）
 *   ML_EDGE         仅 Windows 下显式指定 msedge.exe
 */
"use strict";
const fs = require("fs");

const CANDIDATES = [
  process.env.ML_PLAYWRIGHT,
  "/opt/vm/preinstall/npm-global/lib/node_modules/playwright",
  "playwright-core",
  "playwright"
].filter(Boolean);

/* 按候选依次 require；都失败返回 null（不抛错），供调用方决定严格失败还是优雅跳过。 */
function tryLoadPlaywright() {
  for (const c of CANDIDATES) {
    try { return require(c); } catch (e) { /* 换下一个 */ }
  }
  return null;
}

/* 按候选依次 require，返回 playwright 模块；都失败则抛错并提示设 ML_PLAYWRIGHT。 */
function loadPlaywright() {
  const pw = tryLoadPlaywright();
  if (!pw) throw new Error("找不到 playwright：设 ML_PLAYWRIGHT 指向其安装目录或包名，或 npm i -D playwright");
  return pw;
}

const WINDOWS_EDGE = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe"
];
const LINUX_CHROMIUM = [
  "/usr/local/bin/chromium",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/usr/bin/google-chrome"
];

/* 解析浏览器可执行路径：环境变量优先，再按平台候选；都不存在返回 undefined，
 * 交由 playwright 使用其自带浏览器。 */
function resolveExecutable() {
  if (process.env.ML_CHROMIUM) return process.env.ML_CHROMIUM;
  if (process.env.ML_EDGE && fs.existsSync(process.env.ML_EDGE)) return process.env.ML_EDGE;
  const list = process.platform === "win32" ? WINDOWS_EDGE : LINUX_CHROMIUM;
  const hit = list.find((p) => fs.existsSync(p));
  return hit || undefined;
}

/* 启动浏览器。allowMissingBrowser 为 true 时，缺 playwright / 浏览器不可用只打印
   SKIP 原因并返回 null；默认（严格模式）缺依赖直接抛错，由门禁非零退出。
   入参：label 用于 SKIP 行前缀；launchArgs 透传给 chromium.launch。 */
async function openBrowser({ label, allowMissingBrowser, launchArgs }) {
  const pw = tryLoadPlaywright();
  if (!pw) {
    const msg = "找不到 playwright（设 ML_PLAYWRIGHT 指向其安装目录，或 npm i -D playwright）";
    if (allowMissingBrowser) {
      console.log((label || "BROWSER") + " SKIP：" + msg);
      return null;
    }
    throw new Error(msg);
  }
  const executablePath = resolveExecutable();
  try {
    return await pw.chromium.launch({
      executablePath,
      args: launchArgs || ["--allow-file-access-from-files"]
    });
  } catch (e) {
    const msg = "Chromium 启动失败（缺浏览器：" + (e && e.message ? e.message : e) +
      "；可设 ML_CHROMIUM 指向可执行文件，或 npx playwright install chromium）";
    if (allowMissingBrowser) {
      console.log((label || "BROWSER") + " SKIP：" + msg);
      return null;
    }
    throw new Error(msg);
  }
}

module.exports = {
  loadPlaywright, tryLoadPlaywright, resolveExecutable, openBrowser,
  WINDOWS_EDGE, LINUX_CHROMIUM
};
