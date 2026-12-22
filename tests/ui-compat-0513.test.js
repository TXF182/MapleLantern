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
const nativeJs = fs.readFileSync(path.join(SRC, "maplelantern-native.js"), "utf8");
const nativeCss = fs.readFileSync(path.join(SRC, "maplelantern-native.css"), "utf8");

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





