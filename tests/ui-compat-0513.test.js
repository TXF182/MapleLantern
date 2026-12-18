/* 灯台 MapleLantern — 0.5.13 原生 UI 兼容契约
 * 这一轮只扩大游戏版本门禁并接管 0.5.13 新增控件：
 * - 全局滚动条（0.5.13 的 * 规则）
 * - 农业下拉（details / summary）
 * - 森林与荒原单选组（radiogroup 生成的 label > input[type=radio]）
 * - 肤色滑杆（.skinToneRange）
 * 不改 7 页签，不重建原生 DOM。
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { createEnv } = require("./env.js");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src");
const PACK = path.join(ROOT, "imagepack");
const boot = JSON.parse(fs.readFileSync(path.join(SRC, "boot.json"), "utf8"));
const packBoot = JSON.parse(fs.readFileSync(path.join(PACK, "boot.json"), "utf8"));
const core = fs.readFileSync(path.join(SRC, "core.js"), "utf8");
const dossier = fs.readFileSync(path.join(SRC, "dossier-core.js"), "utf8");
const deco = fs.readFileSync(path.join(SRC, "deco-core.js"), "utf8");
const nativeJs = fs.readFileSync(path.join(SRC, "maplelantern-native.js"), "utf8");
const nativeCss = fs.readFileSync(path.join(SRC, "maplelantern-native.css"), "utf8");

const GAME_RANGE = ">=0.5.12.13 && <0.5.15.0";

function satisfiesGameRange(version) {
  const nums = version.split(".").map(Number);
  const lo = [0, 5, 12, 13];
  const hi = [0, 5, 15, 0];
  const cmp = (a, b) => {
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      if ((a[i] || 0) !== (b[i] || 0)) { return (a[i] || 0) - (b[i] || 0); }
    }
    return 0;
  };
  return cmp(nums, lo) >= 0 && cmp(nums, hi) < 0;
}

test("0.5.13/0.5.14 适配版本：六源同步 2.0.1，图库 1.9.11，GameVersion 覆盖 0.5.12.13–0.5.14.x", () => {
  assert.equal(boot.version, "2.0.1");
  assert.match(core, /var VERSION = "2\.0\.1"/);
  assert.match(dossier, /var VERSION = "2\.0\.1"/);
  assert.match(deco, /var VERSION = "2\.0\.1"/);
  assert.equal(packBoot.version, "1.9.11", "图库包 = 1.9.9 画质 + 饱和度 0.92");
  assert.match(fs.readFileSync(path.join(PACK, "README.md"), "utf8"), /MapleLantern-ImagePack 1\.9\.11/);

  const gv = boot.dependenceInfo.find((d) => d.modName === "GameVersion");
  assert.ok(gv, "缺少 GameVersion 依赖");
  assert.equal(gv.version, GAME_RANGE);
  assert.match(gv.version, /\s&&\s/, "ModLoader Neo 只识别 && 连接的上下界");
  const packGv = packBoot.dependenceInfo.find((d) => d.modName === "GameVersion");
  assert.equal(packGv.version, GAME_RANGE, "图库包同样要放行 0.5.13.x");
  const ml = packBoot.dependenceInfo.find((d) => d.modName === "MapleLantern");
  assert.equal(ml.version, ">=1.9.10", "图库包依赖带 pixelated 补丁的本体 1.9.10");

  assert.ok(satisfiesGameRange("0.5.12.13"), "旧版 0.5.12.13 仍需放行，避免升级后旧端掉包");
  assert.ok(satisfiesGameRange("0.5.13.7"), "0.5.13.7 本地官方包必须放行");
  assert.ok(satisfiesGameRange("0.5.13.8"), "官方当前 0.5.13.8 必须放行");
  assert.ok(satisfiesGameRange("0.5.14.0"), "0.5.14.0 必须放行");
  assert.ok(satisfiesGameRange("0.5.14.4"), "0.5.14.4 本地官方包必须放行");
  assert.equal(satisfiesGameRange("0.5.15.0"), false, "不得误放行 0.5.15.x");
});

test("0.5.13 滚动条：按灯台主题重着色，且不进入手机岛", () => {
  assert.match(nativeCss, /scrollbar-color:\s*var\(--mln-border-strong\)\s+transparent/,
    "缺少 0.5.13 全局滚动条的主题覆盖");
  assert.match(nativeCss, /::-webkit-scrollbar-thumb\s*\{[^}]*var\(--mln-border-strong\)/s,
    "缺少 WebKit 滚动条滑块主题色");
  assert.match(nativeCss, /#passages .passage > :not\(#phone-wrapper\)/,
    "滚动条规则必须排除 DolSmartPhone 的 #phone-wrapper 子树");
  assert.match(nativeCss, /#passages .passage > #phone-wrapper \{[^}]*scrollbar-color:\s*auto/s,
    "手机根必须显式回退 scrollbar-color，不能靠父级 :not() 阻断继承");
  assert.doesNotMatch(nativeCss, /html\[data-ml-native="on"\]\s+\*\s*\{[^}]*scrollbar-color/s,
    "不得用全局 * 覆盖第三方手机岛滚动条");
});

test("0.5.13 农业下拉 / 单选组 / 肤色滑杆：控件命中且保持 44px", () => {
  assert.match(nativeCss, /#passages .passage details \{/,
    "缺少 0.5.13 农业 details.journal 下拉的正文命中规则");
  assert.match(nativeCss, /summary[^}]*min-height:\s*44px/s, "下拉标题必须保留 44px 触控区");
  assert.match(nativeCss, /label\[data-ml-radio-row="1"\]/, "缺少单选组 label 命中标记");
  assert.match(nativeCss, /label\[data-ml-radio-row="1"\][^}]*min-height:\s*44px/s,
    "单选行必须保留 44px 触控区");
  assert.match(nativeCss, /label\[data-ml-radio-row="1"\] > span:first-child\s*\{[^}]*white-space:\s*nowrap/s,
    "长说明卡片里的选项名不得被 flex 挤成竖排");
  assert.match(nativeCss, /\.skinToneRange[^}]*border-color:\s*var\(--mln-border-strong\)/s,
    "肤色滑杆未接主题边框");
  assert.match(nativeCss, /\.skinToneRange input\[type="range"\]::-webkit-slider-thumb/, "缺少肤色滑杆滑块主题");
  assert.doesNotMatch(nativeCss, /label:has\(/, "单选行不得依赖 :has，旧 WebView 会整条判无效");
});

test("单选组标记由原生 JS 写入，不重建 DOM，不碰手机岛", () => {
  assert.match(nativeJs, /function markRadioRows\(/, "缺少 markRadioRows");
  assert.match(nativeJs, /data-ml-radio-row/, "缺少单选行标记写入");
  assert.match(nativeJs, /markRadioRows\(passages, dirty\)/, "markPassages 未调用单选行标记");
  assert.match(nativeJs, /#phone-wrapper/, "单选行标记必须排除手机岛");
  assert.doesNotMatch(nativeJs, /markRadioRows[\s\S]{0,700}appendChild/, "单选行标记不得重建 DOM");
});

test("DOM：只有 passage 内 label > input[type=radio] 被标记，手机岛跳过", async () => {
  const { w } = createEnv();
  await new Promise((r) => w.setTimeout(r, 30));
  const p = w.document.querySelector("#passages .passage");
  assert.ok(p, "测试环境缺少 #passages .passage");
  p.innerHTML =
    '<label id="travel-forest"><input type="radio" name="travel" checked>森林</label>' +
    '<label id="travel-wasteland"><span><input type="radio" name="travel">荒原</span></label>' +
    '<label id="travel-plain">只是文字</label>' +
    '<div id="phone-wrapper"><label id="phone-radio"><input type="radio" name="phone">手机岛</label></div>';
  w.MapleLanternNative.refresh();
  await new Promise((r) => w.setTimeout(r, 80));

  assert.equal(w.document.getElementById("travel-forest").getAttribute("data-ml-radio-row"), "1");
  assert.equal(w.document.getElementById("travel-wasteland").getAttribute("data-ml-radio-row"), "1");
  assert.equal(w.document.getElementById("travel-plain").hasAttribute("data-ml-radio-row"), false,
    "没有 radio 的 label 不应被误标");
  assert.equal(w.document.getElementById("phone-radio").hasAttribute("data-ml-radio-row"), false,
    "手机岛 label 不能进入原生单选皮肤");
});





