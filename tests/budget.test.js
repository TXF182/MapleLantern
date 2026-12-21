/* 灯台 MapleLantern — 启动负载预算门禁（与 tools/bench-budget.js 同口径） */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src");

test("启动负载：按 boot.json 统计的 gzip 总量与单文件都在预算内", () => {
  const out = execFileSync(process.execPath, [path.join(ROOT, "tools", "bench-budget.js"), "--check"], {
    cwd: ROOT, encoding: "utf8"
  });
  assert.match(out, /BUDGET PASS/);
  assert.doesNotMatch(out, /BUDGET FAIL/);

  /* 预算覆盖完整性：boot 里列出的文件必须都存在且非空，否则统计会漏 */
  const boot = JSON.parse(fs.readFileSync(path.join(SRC, "boot.json"), "utf8"));
  boot.scriptFileList.concat(boot.scriptFileList_inject_early || [], boot.styleFileList).forEach((file) => {
    const p = path.join(SRC, file);
    assert.ok(fs.existsSync(p), "boot.json 指向了不存在的文件: " + file);
    assert.ok(zlib.gzipSync(fs.readFileSync(p), { level: 9 }).length > 0, file + " 为空");
  });
});

test("启动负载：新增文件必须同时出现在 boot.json，否则玩家拿不到", () => {
  const boot = JSON.parse(fs.readFileSync(path.join(SRC, "boot.json"), "utf8"));
  /* inject_early 也是真实加载链（compat-preload.js 走这条） */
  const listed = new Set(boot.scriptFileList.concat(boot.scriptFileList_inject_early || [], boot.styleFileList));
  const srcFiles = fs.readdirSync(SRC).filter((f) => /\.(js|css)$/.test(f));
  const orphans = srcFiles.filter((f) => !listed.has(f));
  assert.deepEqual(orphans, [], "src 下存在未被 boot.json 引用的文件: " + orphans.join(", "));
});
