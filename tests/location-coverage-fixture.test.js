/* 灯台 MapleLantern — 布景地点覆盖基线夹具
   不依赖外部游戏单文件 HTML：用 tests/fixtures/game.sample.html 覆盖
   setup.addlocation 链 / $location / <<location>> / $bus / tw-passagedata 解析点，
   图库键与 PASSAGE_MAP 取仓库内真实产物。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const FIX = path.join(__dirname, "fixtures", "game.sample.html");

function runCoverage() {
  const out = execFileSync(process.execPath,
    [path.join(ROOT, "tools", "location-coverage.js")],
    { cwd: ROOT, encoding: "utf8", env: { ...process.env, ML_GAME: FIX } });
  const start = out.indexOf("{");
  const end = out.lastIndexOf("}");
  return JSON.parse(out.slice(start, end + 1));
}

test("样本 HTML 的地点表 / 赋值 / 公交取值被正确解析", () => {
  const report = runCoverage();
  assert.equal(report.addLocations, 4, "样本注册 4 个地点");
  assert.equal(report.busValues, 1, "$bus to 取值应被统计");
  assert.ok(report.macroValues >= 1, "<<location>> 宏应被统计");
  assert.ok(report.locationsWithAssignments >= 2, "有 $location 赋值的地点应被统计");
});

test("地点沿 visual/同名/父链解析，样本 4 个地点全部落到图键", () => {
  const report = runCoverage();
  const resolved = report.direct + report.visual + report.parent;
  assert.equal(resolved, report.addLocations, "样本地点不应有解析不到图链的");
  assert.equal(report.noImageReachable, 0);
});
