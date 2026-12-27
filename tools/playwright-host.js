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

/* 按候选依次 require，返回 playwright 模块；都失败则抛错并提示设 ML_PLAYWRIGHT。 */
function loadPlaywright() {
  const candidates = [
    process.env.ML_PLAYWRIGHT,
    "/opt/vm/preinstall/npm-global/lib/node_modules/playwright",
    "playwright-core",
    "playwright"
  ].filter(Boolean);
  for (const c of candidates) {
    try { return require(c); } catch (e) { /* 换下一个 */ }
  }
  throw new Error("找不到 playwright：设 ML_PLAYWRIGHT 指向其安装目录或包名");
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

module.exports = { loadPlaywright, resolveExecutable, WINDOWS_EDGE, LINUX_CHROMIUM };
