/* 灯台 MapleLantern — 首帧分段与长任务账（2.1.1 运行时门禁的基础观测） */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./env.js");

const STEPS = ["settings", "root", "chrome", "apply", "layout", "passage", "bind", "native"];

test("首帧分段：八段都有数，total 等于各段之和", () => {
  const { w } = createEnv();
  const perf = w.MapleLantern.perf();
  assert.ok(perf.boot, "缺首帧分段");
  STEPS.forEach((k) => {
    assert.equal(typeof perf.boot[k], "number", "缺分段 " + k);
    assert.ok(perf.boot[k] >= 0, "分段 " + k + " 不能为负");
  });
  const sum = STEPS.reduce((a, k) => a + perf.boot[k], 0);
  assert.ok(Math.abs(perf.boot.total - sum) < 0.5, "total 应等于各段之和：total=" + perf.boot.total + " sum=" + sum);
});

test("长任务账：按次累加、只记最大值", () => {
  const { w } = createEnv();
  const lt0 = w.MapleLantern.perf().longTasks;
  assert.equal(lt0.n, 0);
  assert.equal(lt0.max, 0);
  w.MapleLantern._recordLongTask(72.4);
  w.MapleLantern._recordLongTask(163.9);
  w.MapleLantern._recordLongTask(35);
  const lt = w.MapleLantern.perf().longTasks;
  assert.equal(lt.n, 3, "三次调用都要计数");
  assert.equal(lt.max, 164, "只保留最大（163.9 四舍五入到 164）");
});

test("长任务账：非法输入不污染最大值", () => {
  const { w } = createEnv();
  w.MapleLantern._recordLongTask(null);
  w.MapleLantern._recordLongTask(undefined);
  w.MapleLantern._recordLongTask(NaN);
  const lt = w.MapleLantern.perf().longTasks;
  assert.equal(lt.n, 3, "每次都要计数");
  assert.equal(lt.max, 0, "NaN/null 不能把最大值冲成 NaN 或负数");
});

test("系统页：性能面板显示启动分段与长任务，清零后两行一并归零", () => {
  const { w } = createEnv({ seed: { v: 1, lang: "zh", motion: false } });
  w.MapleLantern.open();
  w.document.querySelector('[data-tab="system"]').click();
  const perf = w.document.querySelector("#ml-panel [data-ml-perf]");
  assert.ok(perf, "缺性能面板");
  const text = perf.textContent;
  assert.match(text, /启动分段/, "面板应有启动分段行");
  assert.match(text, /长任务/, "面板应有长任务行");

  const reset = perf.querySelector(".ml-btn");
  reset.click();
  assert.equal(w.MapleLantern.perf().boot, null, "清零后启动分段应清空");
  const lt1 = w.MapleLantern.perf().longTasks;
  assert.equal(lt1.n, 0, "清零后长任务次数应归零");
  assert.equal(lt1.max, 0, "清零后长任务最长耗时应归零");
});

test("门禁脚本：阈值常量齐全，防止静默改成宽松值", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const src = fs.readFileSync(path.join(__dirname, "..", "tools", "bench-runtime.js"), "utf8");
  ["bootTotalMs", "bootStepMs", "stepP50Ms", "optP95Ms", "longTaskMaxMs", "longTaskCount", "decoOpenMs", "galleryOpenMs", "galleryScrollMs", "passageLongMs"].forEach((k) => {
    assert.match(src, new RegExp(k + ":\\s*\\d+"), "缺阈值 " + k);
  });
  /* 阈值只许收紧不许放宽：这里锁住上限，改大就要同时改这条断言并说明原因。 */
  const pick = (k) => Number((src.match(new RegExp(k + ":\\s*(\\d+)")) || [])[1]);
  assert.ok(pick("bootTotalMs") <= 60, "首帧阈值被放宽了");
  assert.ok(pick("stepP50Ms") <= 8, "单步阈值被放宽了");
  assert.ok(pick("optP95Ms") <= 60, "200 选项 p95 阈值被放宽了");
  assert.ok(pick("decoOpenMs") <= 80, "布景页打开阈值被放宽了");
  assert.ok(pick("galleryOpenMs") <= 240, "122 项图库打开阈值被放宽了");
  assert.ok(pick("galleryScrollMs") <= 20, "图库滚动布局阈值被放宽了");
  assert.ok(pick("passageLongMs") <= 200, "长 passage 阈值被放宽了");
});
