/* 灯台 MapleLantern — 审查条目回归断言（工具链 / CI / 打包脚本 / 测试基建）
 * 口径：以静态源码断言锁住本轮修复的口径；浏览器降级用例用「playwright 回退可加载、
 * 但浏览器可执行文件指向不存在路径」的方式确定性触发 SKIP 分支。
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

test("CI：接入 bench-runtime 与 theme-matrix 两道浏览器门禁，Node 矩阵 + npm 缓存", () => {
  const ci = read(".github/workflows/ci.yml");
  assert.match(ci, /bench-runtime\.js/);
  assert.match(ci, /theme-matrix\.js/);
  assert.match(ci, /--allow-missing-browser/);
  assert.match(ci, /node-version:\s*\[20,\s*22\]/);
  assert.match(ci, /cache:\s*npm/);
});

test("两道浏览器门禁复用 playwright-host 并支持 --allow-missing-browser 降级", () => {
  for (const f of ["tools/bench-runtime.js", "tools/theme-matrix.js"]) {
    const src = read(f);
    assert.match(src, /require\("\.\/playwright-host"\)/, f + " 应复用 playwright-host");
    assert.match(src, /--allow-missing-browser/, f + " 应支持 --allow-missing-browser");
  }
  const host = read("tools/playwright-host.js");
  assert.match(host, /openBrowser/);
  assert.match(host, /tryLoadPlaywright/);
});

test("浏览器降级：ML_CHROMIUM 指向不存在可执行文件 + --allow-missing-browser 时 SKIP 且 exit 0", () => {
  for (const f of ["tools/bench-runtime.js", "tools/theme-matrix.js"]) {
    const res = spawnSync(process.execPath, [path.join(ROOT, f), "--check", "--allow-missing-browser"], {
      cwd: ROOT,
      encoding: "utf8",
      env: { ...process.env, ML_PLAYWRIGHT: "/nonexistent/playwright", ML_CHROMIUM: "/nonexistent/chromium" }
    });
    assert.equal(res.status, 0, f + " 缺浏览器应 SKIP exit 0；输出：\n" + (res.stdout || "") + (res.stderr || ""));
    assert.match((res.stdout || "") + (res.stderr || ""), /SKIP：/, f + " 应打印 SKIP 原因行");
  }
});

test("主题 token 门禁：扫描清单纳入 native.css，主题作用域选择器色值视为合法", () => {
  const src = read("tools/check-theme-tokens.js");
  assert.match(src, /maplelantern-native\.css/);
  assert.match(src, /THEME_SCOPE/);
  const base = JSON.parse(read("tools/theme-token-baseline.json"));
  for (const f of ["style.css", "ui-kit.css", "effects.css", "custom.css", "deco.css", "ornaments.css"]) {
    assert.equal(base.perFile[f], 0, f + " 应为 0");
  }
  assert.ok(typeof base.perFile["maplelantern-native.css"] === "number");
  assert.equal(base.total, Object.values(base.perFile).reduce((s, n) => s + n, 0));
});

test("版本门禁：主 README 图库版本与 imagepack/boot.json 交叉核对", () => {
  const src = read("tools/version-check.js");
  assert.match(src, /图库包当前版本/);
  const pack = JSON.parse(read("imagepack/boot.json"));
  const readme = read("README.md");
  assert.ok(readme.includes("图库包当前版本：**" + pack.version + "**"));
});

test("CSS class 扫描：--check 模式存在未匹配 class 时非零退出", () => {
  const src = read("tools/check-css-classes.js");
  assert.match(src, /--check/);
  assert.match(src, /process\.exit\(1\)/);
});

test("run-tests：透传 spawn 启动失败信息，支持 ML_TEST_TIMEOUT_MS 超时", () => {
  const src = read("tools/run-tests.js");
  assert.match(src, /result\.error/);
  assert.match(src, /ML_TEST_TIMEOUT_MS/);
});

test("cheat-panel：settle 超时未稳定抛错，节拍常量化", () => {
  const src = read("tests/cheat-panel.test.js");
  assert.match(src, /SETTLE_TIMEOUT_MS/);
  assert.match(src, /SETTLE_TICK_MS/);
  assert.match(src, /SETTLE_STABLE_ROUNDS/);
  assert.match(src, /settle 超时/);
});

test("env.js：缺省使用仓库锁定的 jsdom，不再自动复用其他仓库副本", () => {
  const src = read("tests/env.js");
  assert.doesNotMatch(src, /LOCAL_JSDOM/);
  assert.match(src, /require\(JSDOM_PATH\)/);
});

test("modhub 测试标注为纯规约自检，不绑定仓库源码", () => {
  const src = read("tests/modhub-companion.test.js");
  assert.match(src, /纯规则，不绑定本包源码/);
  assert.doesNotMatch(src, /modhub-market\.js 的/);
});

test("打包脚本：git 走 PATH 解析，不再写死单台机器 Git 安装路径为主路径", () => {
  for (const f of ["pack.ps1", "pack-image.ps1", "tools/verify.ps1"]) {
    const src = read(f);
    assert.match(src, /Get-Command git/, f + " 应优先 PATH 解析 git");
  }
});

test("图库打包：按 boot.imgFileList 白名单，显式排除 _draft/", () => {
  const ps1 = read("pack-image.ps1");
  assert.match(ps1, /imgFileList/);
  assert.match(ps1, /_draft/);
  const js = read("tools/pack-imagepack.js");
  assert.match(js, /additionFile/);
  assert.match(js, /_draft/);
  assert.doesNotMatch(js, /function walk/);
});

test("图库 zip：external_attr 与 pack.py 口径对齐（0o600 << 16，create_system=3）", () => {
  const src = read("tools/pack-imagepack.js");
  assert.match(src, /0o600 << 16/);
  assert.match(src, /CREATE_SYSTEM = 3/);
});

test("卫生配置：.gitignore 忽略 .pytest_cache；package.json 声明 engines 与门禁脚本", () => {
  const gi = read(".gitignore");
  assert.match(gi, /\.pytest_cache\//);
  const pkg = JSON.parse(read("package.json"));
  assert.ok(pkg.engines && />=20/.test(pkg.engines.node));
  assert.ok(pkg.scripts["check:all"]);
  assert.ok(pkg.scripts["check:runtime"]);
  assert.ok(pkg.scripts["check:matrix"]);
  assert.ok(pkg.devDependencies && !pkg.devDependencies.playwright);
});
