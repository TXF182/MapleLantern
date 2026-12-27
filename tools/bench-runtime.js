#!/usr/bin/env node
/* 灯台 MapleLantern — 运行时耗时门禁
 *
 * 用法：node tools/bench-runtime.js [--check] [--opt 200] [--runs 5]
 * 判据：首帧分段 total、单段最大、200 选项换页 p50/p95、长任务次数与最大值。
 * 说明：数值来自 Chromium 真渲染（prototype 页，mock 了 SugarCube），不是 jsdom。
 *       跨机器绝对耗时会有差异，所以阈值按「本机基线 × 2」留了余量；
 *       --check 只在超过阈值时非零退出，同时始终打印实际值便于对比历史。
 */
"use strict";
const path = require("path");
const fs = require("fs");

const ROOT = path.join(__dirname, "..");
const BUDGET = Object.freeze({
  bootTotalMs: 60,      // 模组自身首帧（八段之和）；实测 25.7，留 2 倍余量
  bootStepMs: 30,       // 任一单段；实测 chrome/layout 各 8~12
  stepP50Ms: 8,         // 普通页面（6 个选项）刷新一次的纯渲染耗时 p50（实测 0.5，留 ~16 倍余量）
  optP95Ms: 60,         // 200 选项连续换页 p95；实测 33
  longTaskMaxMs: 250,   // 宿主最长的单次长任务（含游戏自身）；实测 80
  longTaskCount: 6,     // 首帧前后允许的长任务次数
  decoOpenMs: 80,       // 切到布景页的模组纯渲染耗时（lastRenderMs）；实测 ~20-30
  galleryOpenMs: 240,   // 图库 122 项打开（点击到构建完成同步耗时）；实测 ~80-135
  galleryScrollMs: 20,  // 12 步滚动强制布局；依赖 content-visibility，实测 ~1（关掉 30-43）
  passageLongMs: 200    // 120 段长 passage 刷新（passageend 到两帧）；实测 ~30-105
});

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

(async () => {
  const args = process.argv.slice(2);
  const check = args.includes("--check");
  const opt = Number((args[args.indexOf("--opt") + 1] || "").trim()) || 200;
  const runs = Number((args[args.indexOf("--runs") + 1] || "").trim()) || 5;

  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({ executablePath: chromiumPath(), args: ["--allow-file-access-from-files"] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "zh-CN" });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  await page.goto("file://" + path.join(ROOT, "prototype", "index.html") + "?open=1&lang=zh");
  await page.waitForSelector("#ml-root");
  await page.waitForTimeout(800);

  const boot = await page.evaluate(() => (window.MapleLantern && window.MapleLantern.perf ? window.MapleLantern.perf() : null));
  if (!boot || !boot.boot) {
    console.error("拿不到首帧分段：确认 render.js 暴露了 MapleLantern.perf()");
    await browser.close();
    process.exit(2);
  }

  /* 冷启动那两发含 JIT 与首次样式计算，量的是引擎而不是模组；先各跑两轮预热丢掉。 */
  const warm = [];
  const samples = [];
  for (let i = 0; i < runs + 2; i++) {
    const ms = await page.evaluate(async (N) => {
      const host = document.getElementById("passages");
      const wrap = host.querySelector(".passage") || host;
      wrap.innerHTML = "";
      const ul = document.createElement("ul");
      for (let k = 0; k < N; k++) {
        const li = document.createElement("li");
        li.innerHTML = '<a class="link-internal" href="#">去上历史课 ' + k + "</a>";
        ul.appendChild(li);
      }
      wrap.appendChild(ul);
      const t0 = performance.now();
      document.dispatchEvent(new Event("passageend"));
      await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      return Math.round(performance.now() - t0);
    }, opt);
    if (i < 2) { warm.push(ms); } else { samples.push(ms); }
  }
  const sorted = [...samples].sort((a, b) => a - b);
  const p50 = sorted[Math.floor(sorted.length / 2)];
  const p95 = sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)];
  /* 普通页面走一步：6 个选项、连续刷新，取模组自己记的 lastRenderMs（纯渲染耗时）。
     不用墙钟——wall clock 里含 rAF 等待（两帧就是 33ms），量到的是帧率不是模组开销。 */
  const stepSamples = [];
  await page.evaluate(() => {
    const host = document.getElementById("passages");
    const wrap = host.querySelector(".passage") || host;
    wrap.innerHTML = "";
    const ul = document.createElement("ul");
    for (let k = 0; k < 6; k++) {
      const li = document.createElement("li");
      li.innerHTML = '<a class="link-internal" href="#">走到走廊尽头 ' + k + "</a>";
      ul.appendChild(li);
    }
    wrap.appendChild(ul);
  });
  for (let i = 0; i < 26; i++) {
    const ms = await page.evaluate(async () => {
      document.dispatchEvent(new Event("passageend"));
      await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      const p = window.MapleLantern.perf ? window.MapleLantern.perf() : null;
      return p && typeof p.lastRenderMs === "number" ? p.lastRenderMs : null;
    });
    if (i >= 2 && typeof ms === "number") { stepSamples.push(ms); }
  }
  const stepSorted = [...stepSamples].sort((a, b) => a - b);
  const stepP50 = stepSorted.length ? stepSorted[Math.floor(stepSorted.length / 2)] : -1;

  function p95Of(list) {
    const sorted = [...list].sort((a, b) => a - b);
    return sorted.length ? sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)] : -1;
  }

  /* 长任务次数沿用启动+opt/step 阶段的口径；后面额外重场景会各自产生长任务，
     单独看 max（全阶段）即可，不再把次数门槛放宽。 */
  const ltBoot = await page.evaluate(() => (window.MapleLantern.perf ? window.MapleLantern.perf().longTasks : { n: 0, max: 0 }));

  /* 真实重场景：切布景页 → 打开 122 项图库 → 连续滚动 12 步；
     再跑 120 段长 passage。冷启动两轮丢弃，和上面 opt 口径一致。 */
  const decoOpenSamples = [];
  const galleryOpenSamples = [];
  const galleryScrollSamples = [];
  const passageLongSamples = [];
  for (let i = 0; i < runs + 2; i++) {
    const r = await page.evaluate(async () => {
      const raf2 = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      const click = (t) => document.querySelector('#ml-panel .ml-tab[data-tab="' + t + '"]').click();
      click("now");
      await raf2();
      click("deco");
      await raf2();
      const perf = window.MapleLantern.perf ? window.MapleLantern.perf() : null;
      const decoRender = perf && typeof perf.lastRenderMs === "number" ? perf.lastRenderMs : -1;
      const btn = document.querySelector("[data-deco-select-image]");
      if (!btn) return { error: "布景页缺 [data-deco-select-image]" };
      const t0 = performance.now();
      btn.click();
      const openMs = Math.round(performance.now() - t0);
      await raf2();
      const picks = document.querySelectorAll(".ml-deco-pick");
      const grid = document.querySelector(".ml-deco-picker-grid");
      const pick = picks[0];
      if (picks.length !== 122 || !grid || !pick) {
        return { error: "图库条目数异常：" + picks.length };
      }
      const cv = getComputedStyle(pick).contentVisibility;
      if (cv !== "auto") return { error: "图库 content-visibility 未生效：" + cv };
      const s0 = performance.now();
      for (let k = 0; k < 12; k++) {
        grid.scrollTop = Math.round((grid.scrollHeight - grid.clientHeight) * k / 11);
        void grid.offsetHeight;
      }
      const scrollMs = Math.round(performance.now() - s0);
      grid.scrollTop = 0;
      return { decoRender, openMs, scrollMs };
    });
    if (r.error) {
      console.error("bench-runtime 场景异常：" + r.error);
      await browser.close();
      process.exit(2);
    }
    if (i >= 2) {
      decoOpenSamples.push(r.decoRender);
      galleryOpenSamples.push(r.openMs);
      galleryScrollSamples.push(r.scrollMs);
    }
  }
  for (let i = 0; i < runs + 2; i++) {
    const ms = await page.evaluate(async () => {
      const host = document.getElementById("passages");
      const wrap = host.querySelector(".passage") || host;
      wrap.innerHTML = "";
      for (let k = 0; k < 120; k++) {
        const p = document.createElement("p");
        p.textContent = "走廊尽头的灯亮着一盏，你听见楼下有人在收拾餐具，声音隔着地板传上来，模糊而遥远。窗外的天色还没有完全亮起来，空气里有一点潮气。".repeat(2);
        wrap.appendChild(p);
      }
      const t0 = performance.now();
      document.dispatchEvent(new Event("passageend"));
      await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
      return Math.round(performance.now() - t0);
    });
    if (i >= 2) passageLongSamples.push(ms);
  }
  const decoOpenP95 = p95Of(decoOpenSamples);
  const galleryOpenP95 = p95Of(galleryOpenSamples);
  const galleryScrollP95 = p95Of(galleryScrollSamples);
  const passageLongP95 = p95Of(passageLongSamples);

  const lt = await page.evaluate(() => (window.MapleLantern.perf ? window.MapleLantern.perf().longTasks : { n: 0, max: 0 }));
  const stepMax = Object.keys(boot.boot)
    .filter((k) => k !== "total")
    .reduce((a, k) => Math.max(a, boot.boot[k]), 0);

  const rows = [
    ["boot.total", boot.boot.total, BUDGET.bootTotalMs],
    ["boot.stepMax", stepMax, BUDGET.bootStepMs],
    ["step.p50", stepP50, BUDGET.stepP50Ms],
    ["opt" + opt + ".p50", p50, null],
    ["opt" + opt + ".p95", p95, BUDGET.optP95Ms],
    ["longTask.count", ltBoot.n, BUDGET.longTaskCount],
    ["longTask.max", lt.max, BUDGET.longTaskMaxMs],
    ["deco.open.p95", decoOpenP95, BUDGET.decoOpenMs],
    ["gallery.open.p95", galleryOpenP95, BUDGET.galleryOpenMs],
    ["gallery.scroll.p95", galleryScrollP95, BUDGET.galleryScrollMs],
    ["passage.long.p95", passageLongP95, BUDGET.passageLongMs]
  ];
  const fails = [];
  rows.forEach(([k, v, limit]) => {
    const over = limit !== null && v > limit;
    const left = limit !== null ? " 余 " + String(limit - v).padStart(6) : "";
    console.log(`${over ? "OVER" : "ok  "} ${String(k).padEnd(18)} ${String(v).padStart(6)}${limit !== null ? " / " + limit : ""}${left}`);
    if (over) { fails.push(k + "=" + v + " > " + limit); }
  });
  Object.keys(boot.boot).filter((k) => k !== "total").forEach((k) => {
    const v = boot.boot[k];
    const over = v > BUDGET.bootStepMs;
    console.log(`${over ? "OVER" : "ok  "} boot.${String(k).padEnd(14)} ${String(v).padStart(6)} / ${BUDGET.bootStepMs} 余 ${String(BUDGET.bootStepMs - v).padStart(6)}`);
  });
  console.log("boot steps", JSON.stringify(boot.boot));
  console.log("samples", JSON.stringify(samples), "warmup", JSON.stringify(warm));
  console.log("stepSamples", JSON.stringify(stepSamples.slice(0, 12)) + " …");
  console.log("decoSamples", JSON.stringify({ open: decoOpenSamples, gallery: galleryOpenSamples, scroll: galleryScrollSamples, passage: passageLongSamples }));
  if (pageErrors.length) { console.log("pageerror", JSON.stringify(pageErrors)); }

  await browser.close();
  if (check && (fails.length || pageErrors.length)) {
    console.error("RUNTIME BUDGET FAIL: " + fails.concat(pageErrors).join("; "));
    process.exit(1);
  }
  console.log(check ? "RUNTIME BUDGET PASS" : "RUNTIME BUDGET INFO");
})().catch((e) => { console.error("bench-runtime 失败：" + (e && e.message)); process.exit(2); });
