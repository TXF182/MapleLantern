/* 跨平台测试入口：npm 不会可靠展开 glob，Node 20/22 对目录参数也不一致。
 * 显式枚举 tests/*.test.js，分批交给 node --test：每批独立子进程，避免
 * 全量一次性加载导致内存峰值过高；断言口径不变，任一用例失败即整体失败。
 * 批大小可用 ML_TEST_BATCH 调整（默认 10）；子进程超时可用 ML_TEST_TIMEOUT_MS
 * 调整（毫秒，默认不设超时）。spawn 启动失败（ENOENT 等）会打印 error.message。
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

const batchSize = Math.max(1, parseInt(process.env.ML_TEST_BATCH || "10", 10) || 10);
const timeoutMs = Number(process.env.ML_TEST_TIMEOUT_MS || 0) || undefined;
const batches = [];
for (let i = 0; i < files.length; i += batchSize) {
  batches.push(files.slice(i, i + batchSize));
}

let failed = 0;
batches.forEach((batch, idx) => {
  console.log(`\n=== 测试批 ${idx + 1}/${batches.length}（${batch.length} 个文件）===`);
  const result = spawnSync(process.execPath, ["--test", ...batch], { stdio: "inherit", timeout: timeoutMs });
  if (result.error) {
    console.error(`测试批 ${idx + 1} 子进程启动失败：${result.error.message}`);
  }
  const code = result.status === null ? 1 : result.status;
  if (code !== 0) { failed++; }
});

if (failed) {
  console.error(`\n${failed}/${batches.length} 个测试批失败`);
  process.exit(1);
}
console.log(`\n全部 ${batches.length} 个测试批通过（${files.length} 个文件）`);
process.exit(0);
