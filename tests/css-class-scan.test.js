/* 灯台 MapleLantern — CSS 未引用 class 扫描门禁
   口径：tools/check-css-classes.js 默认只报警不 FAIL（退出码 0）；--check 模式有未匹配
   class 即非零退出；基线白名单可解析；当前未匹配清单必须为空（新引入的死 class 需先复核再入基线）。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { execFileSync, spawnSync } = require("child_process");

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

test("--check 模式：当前无未匹配 class 时退出 0（有死 class 时该模式非零退出）", () => {
  const res = spawnSync(process.execPath,
    [path.join(ROOT, "tools", "check-css-classes.js"), "--check"],
    { cwd: ROOT, encoding: "utf8" });
  assert.equal(res.status, 0, "--check 下当前应通过；实际输出：\n" + (res.stdout || "") + (res.stderr || ""));
  assert.match(res.stdout, /CSS class scan:/);
});
