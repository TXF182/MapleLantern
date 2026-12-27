/* 灯台 MapleLantern — CSS 未引用 class 扫描门禁（只报警不 FAIL）
   口径：tools/check-css-classes.js 退出码恒为 0；基线白名单可解析；
   当前未匹配清单必须为空（新引入的死 class 需先复核再入基线）。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");

test("CSS class 扫描可运行，基线白名单可解析，当前无未匹配 class", () => {
  const out = execFileSync(process.execPath,
    [path.join(ROOT, "tools", "check-css-classes.js"), "--json"],
    { cwd: ROOT, encoding: "utf8" });
  assert.match(out, /CSS class scan:/);

  const start = out.indexOf("{");
  const report = JSON.parse(out.slice(start));
  assert.ok(Array.isArray(report.unused));
  assert.deepEqual(report.unused, [], "未匹配 class 需复核；宿主/第三方覆写列入 css-class-baseline.json");

  const baseline = JSON.parse(fs.readFileSync(
    path.join(ROOT, "tools", "css-class-baseline.json"), "utf8"));
  assert.ok(Array.isArray(baseline.whitelist));
});
