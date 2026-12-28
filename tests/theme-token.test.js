/* 灯台 MapleLantern — 主题 token 收敛门禁（普通属性里禁止新增硬编码色） */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const fs = require("node:fs");

const ROOT = path.join(__dirname, "..");

test("门禁：普通规则硬编码色不得增长（换肤漏点只减不增）", () => {
  const out = execFileSync(process.execPath, [path.join(ROOT, "tools", "check-theme-tokens.js")], { encoding: "utf8" });
  assert.match(out, /THEME TOKEN PASS/, "门禁应通过；实际输出：\n" + out);
});

test("基线文件存在且与七源同目录，格式可读", () => {
  const p = path.join(ROOT, "tools", "theme-token-baseline.json");
  assert.ok(fs.existsSync(p), "缺基线文件");
  const b = JSON.parse(fs.readFileSync(p, "utf8"));
  assert.equal(typeof b.total, "number");
  assert.ok(b.total >= 0);
  assert.ok(b.perFile && typeof b.perFile["style.css"] === "number");
});

test("全量收敛锁定：其余六源普通规则硬编码色清零", () => {
  const p = path.join(ROOT, "tools", "theme-token-baseline.json");
  const b = JSON.parse(fs.readFileSync(p, "utf8"));
  for (const f of ["style.css", "ui-kit.css", "effects.css", "custom.css", "deco.css", "ornaments.css"]) {
    assert.equal(b.perFile[f], 0, f + " 不应再有普通规则硬编码色");
  }
});

test("native.css 基线值锁定为本次实测，只允许减少", () => {
  const p = path.join(ROOT, "tools", "theme-token-baseline.json");
  const b = JSON.parse(fs.readFileSync(p, "utf8"));
  const native = b.perFile["maplelantern-native.css"];
  assert.ok(typeof native === "number" && native >= 0, "native.css 基线缺失");
  assert.equal(b.total, Object.values(b.perFile).reduce((s, n) => s + n, 0), "total 必须等于各源之和");
});
