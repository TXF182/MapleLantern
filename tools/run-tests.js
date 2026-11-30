/* 跨平台测试入口：npm 不会可靠展开 glob，Node 20/22 对目录参数也不一致。
 * 这里显式枚举 tests/*.test.js，再交给 node --test，保证 Windows/macOS/Linux 同一结果。
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const dir = path.join(__dirname, "..", "tests");
const files = fs.readdirSync(dir)
  .filter((name) => name.endsWith(".test.js"))
  .sort()
  .map((name) => path.join(dir, name));

if (!files.length) {
  console.error("No tests/*.test.js found");
  process.exit(1);
}

const result = spawnSync(process.execPath, ["--test", ...files], { stdio: "inherit" });
process.exit(result.status === null ? 1 : result.status);
