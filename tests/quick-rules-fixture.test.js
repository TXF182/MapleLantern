/* 灯台 MapleLantern — 日常快速按钮关键词基线夹具
   不依赖外部 ModI18N 产物：用 tests/fixtures/i18n.sample.json 覆盖
   core.QUICK_NEXT_RULES 全部默认关键词，校验 check-quick-rules 解析命中。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { execFileSync } = require("child_process");
const C = require("../src/core.js");

const ROOT = path.join(__dirname, "..");
const FIX = path.join(__dirname, "fixtures", "i18n.sample.json");

test("全部默认关键词在样本 i18n 夹具上命中（退出码 0）", () => {
  const out = execFileSync(process.execPath,
    [path.join(ROOT, "tools", "check-quick-rules.js"), FIX],
    { cwd: ROOT, encoding: "utf8" });
  for (const kw of C.QUICK_NEXT_RULES) {
    assert.match(out, new RegExp("PASS\\s+" + kw), "关键词应在样本中命中: " + kw);
  }
});
