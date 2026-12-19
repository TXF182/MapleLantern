/* MapleLantern — 0.5.14（Quietus）原生 UI 兼容契约
 * 覆盖：版本门禁 / 新衣柜筛选与衣物套 / 新服装店筛选、搜索、分页 /
 * 衣柜分类页签 / 新衣物行菜单 / 商店分类在局部脏树下的识别。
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
const decoPanel = fs.readFileSync(path.join(SRC, "deco-panel.js"), "utf8");
const nativeCss = fs.readFileSync(path.join(SRC, "maplelantern-native.css"), "utf8");
const nativeJs = fs.readFileSync(path.join(SRC, "maplelantern-native.js"), "utf8");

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

const tick = (w, ms = 120) => new Promise((r) => w.setTimeout(r, ms));

test("0.5.14 适配版本：六源同步 2.0.4，图库保持 1.9.11，GameVersion 覆盖 0.5.12.13–0.5.14.x", () => {
  assert.equal(boot.version, "2.0.4");
  assert.match(core, /var VERSION = "2\.0\.4"/);
  assert.match(dossier, /var VERSION = "2\.0\.4"/);
  assert.match(deco, /var VERSION = "2\.0\.4"/);
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  assert.equal(pkg.version, "2.0.4");
  const lock = JSON.parse(fs.readFileSync(path.join(ROOT, "package-lock.json"), "utf8"));
  assert.equal(lock.version, "2.0.4");
  assert.equal(lock.packages[""].version, "2.0.4");
  assert.equal(packBoot.version, "1.9.11", "图库包不改图只升本体，保持 1.9.11");

  const gv = boot.dependenceInfo.find((d) => d.modName === "GameVersion");
  assert.equal(gv.version, GAME_RANGE);
  const packGv = packBoot.dependenceInfo.find((d) => d.modName === "GameVersion");
  assert.equal(packGv.version, GAME_RANGE);

  assert.ok(satisfiesGameRange("0.5.12.13"));
  assert.ok(satisfiesGameRange("0.5.13.8"));
  assert.ok(satisfiesGameRange("0.5.14.0"));
  assert.ok(satisfiesGameRange("0.5.14.4"));
  assert.equal(satisfiesGameRange("0.5.15.0"), false);

  assert.match(decoPanel, /GameVersion 0\.5\.14\.x|GameVersion 0\.5\.12\.13–0\.5\.14\.x/, "图库提示需更新到 0.5.14.x");
  assert.doesNotMatch(decoPanel, /GameVersion 0\.5\.13\.x/, "图库提示不得停留在 0.5.13.x");
});

test("0.5.14 衣柜：消息空壳隐藏，分类页签、固定行与衣物套网格接主题", () => {
  assert.match(nativeCss, /#wardrobeMessage:empty,\s*html\[data-ml-native="on"\] #passages \.passage #wardrobeMessage\[data-ml-empty="1"\]\s*\{[^}]*display:\s*none\s*!important/s,
    "0.5.14 用 #wardrobeMessage 替代 #wardrobewear，空消息（含纯空白）必须隐藏");
  assert.match(nativeCss, /\.wardrobeTabsBlock \.shop-category-tabs \.category-tab\s*\{[^}]*width:\s*44px\s*!important/s,
    "衣柜里的 .shop-category-tabs 分类页签未被 #shopCategories 规则覆盖");
  assert.match(nativeCss, /#wardrobeFixedRows \.wardrobeItem\.wardrobe-action\s*\{[^}]*width:\s*100%\s*!important/s,
    "衣柜固定行动作必须整行，避免 200px 行卡两枚并排溢出");
  assert.match(nativeCss, /#clothingSetGrid \.clothingSetCell\s*\{[^}]*var\(--mln-surface\)/s,
    "0.5.14 衣物套网格未接主题底色");
  assert.match(nativeCss, /#clothingSetGrid \.clothingSetCell > button\s*\{[^}]*min-height:/s,
    "衣物套单元格按钮需重置 44px 整宽卡片高度");
  assert.match(nativeCss, /#listoutfits #outfitName\s*\{[^}]*var\(--mln-surface-2\)/s,
    "衣物套命名输入框未接主题");
  assert.match(nativeCss, /\.warmth-indicator\s*\{[^}]*width:\s*18px\s*!important/s,
    "0.5.14 暖度指示图改为 .warmth-indicator，原 #warmthIndicator 规则不再命中");
  assert.match(nativeCss, /\.warmth-indicator-arrow\s*\{[^}]*bottom:\s*auto\s*!important/s,
    "0.5.14 新暖度预览箭头 bottom:32px 会被 16px 容器裁掉");
});

test("0.5.14 衣柜衣物行：菜单占位与按钮主题化", () => {
  assert.match(nativeCss, /\[data-ml-ward-has-menu="1"\]\s*\{[^}]*padding-right:\s*34px\s*!important/s,
    "带 ⋯ 菜单的衣物行必须为绝对定位按钮留出右侧内边距");
  assert.match(nativeCss, /\.wardrobeMenuButton > a[^{]*\{[^}]*min-height:\s*0\s*!important/s,
    "菜单链接不能继承正文 44px 卡片");
  assert.match(nativeJs, /data-ml-ward-has-menu/, "packWardrobeRows 需写入菜单标记");
});

test("0.5.14 商店筛选 / 搜索 / 分页：details 下拉不被 overflow 裁掉且接主题", () => {
  const drop = nativeCss.match(/details\.clothingFilterDropdown\s*\{[^}]*\}/s);
  assert.ok(drop, "缺少 details.clothingFilterDropdown 重置");
  assert.match(drop[0], /overflow:\s*visible\s*!important/, "details 通用规则 overflow:hidden 会裁掉筛选菜单");
  assert.match(nativeCss, /\.clothingFilterMenu\s*\{[^}]*var\(--mln-surface\)/s, "筛选下拉菜单未接主题");
  assert.match(nativeCss, /\.clothingFilterPanel\s*\{[^}]*var\(--mln-surface\)/s, "筛选面板未接主题");
  assert.match(nativeCss, /\.clothingFilterPanelButton,\s*\n?[^\{]*\.clothingFilterClearButton\s*\{[^}]*var\(--mln-surface-2\)/s,
    "筛选/清空按钮未接主题");
  assert.match(nativeCss, /\.clothingSearchInput[^{]*\{[^}]*var\(--mln-surface-2\)/s, "搜索框未接主题");
  assert.match(nativeCss, /\.clothingPagerButton\s*\{[^}]*var\(--mln-surface-2\)/s, "新分页按钮未接主题");
  assert.doesNotMatch(drop[0], /:has\(/, "新规则不依赖 :has");
});

test("0.5.14：新筛选菜单 radio 不得被 markRadioRows 误标成设置单选卡", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<div id="hairContainer"><details class="clothingFilterDropdown"><summary>Filters</summary>' +
    '<div class="clothingFilterMenu"><label id="hair-filter-label"><input type="radio" name="hair-filter">Natural</label></div>' +
    '</details></div>' +
    '<div id="shopFilterPanel" class="clothingFilterPanel"><label id="shop-filter-label"><input type="radio" name="shop-filter">Trait</label></div>';
  w.MapleLanternNative.refresh();
  await tick(w, 160);
  assert.equal(w.document.getElementById("hair-filter-label").hasAttribute("data-ml-radio-row"), false,
    "发型筛选下拉的 radio label 不能变 44px 单选卡");
  assert.equal(w.document.getElementById("shop-filter-label").hasAttribute("data-ml-radio-row"), false,
    "商店筛选面板的 radio label 不能变 44px 单选卡");
});

test("0.5.14：换 passage 的局部脏树为祖先节点时仍能配对商店分类图与链接", async () => {
  const { w } = createEnv();
  await tick(w);
  const passages = w.document.getElementById("passages");
  passages.innerHTML =
    '<div class="passage"><div id="clothingShop-div">' +
    '<img class="icon" src="all.png"><a class="link-internal macro-link">View All</a><br><br>' +
    '<img class="icon" src="upper.png"><a class="link-internal macro-link">View Tops</a><br>' +
    '</div></div>';
  await tick(w, 260);
  const list = passages.querySelector("#clothingShop-div .ml-shop-cat-list");
  assert.ok(list, "0.5.14 服装店首层应生成分类网格容器");
  assert.equal(list.querySelectorAll(".ml-shop-cat").length, 2, "两对图标 + 链接都要包进 .ml-shop-cat");
  assert.equal(list.querySelectorAll(".ml-shop-cat > img.icon").length, 2);
  assert.equal(list.querySelectorAll(".ml-shop-cat > a.macro-link").length, 2);
});

test("0.5.14：新 wardrobeItem 行把 ⋯ 菜单收进 .ml-ward-body 并保留勾选框", async () => {
  const { w } = createEnv();
  await tick(w);
  const p = w.document.querySelector("#passages .passage");
  p.innerHTML =
    '<div id="wardrobe"><div id="wardrobeMessage">                    </div><div id="wardrobeItems"><div class="wardrobeItem wardrobe-action no-numberify">' +
    '<input type="checkbox" class="wardrobeTick" data-slot="upper" data-index="0">' +
    '<span class="icon-container"><img class="icon" src="shirt.png"></span>' +
    '<a class="link-internal macro-link">School shirt</a>' +
    '<div class="wardrobeItemStats"><span class="wardrobeStat">6</span></div>' +
    '<span class="noDivider wardrobeMenuButton"><a class="link-internal macro-link">⋯</a></span>' +
    '</div></div></div>';
  w.MapleLanternNative.refresh();
  await tick(w, 160);
  const row = p.querySelector("#wardrobeItems .wardrobeItem");
  assert.equal(row.getAttribute("data-ml-ward-item"), "1");
  assert.equal(row.getAttribute("data-ml-ward-has-menu"), "1");
  assert.ok(row.querySelector(".ml-ward-icon img.icon"), "主图标必须留在 .ml-ward-icon");
  assert.ok(row.querySelector(".ml-ward-body .wardrobeMenuButton"), "菜单按钮随正文收进 .ml-ward-body");
  assert.ok(row.querySelector(".ml-ward-body .wardrobeItemStats"), "新属性行保留在 .ml-ward-body");
  assert.equal(row.querySelector(".wardrobeTick").parentNode, row, "勾选框留在行根层供多选切换");
  assert.equal(p.querySelector("#wardrobeMessage").getAttribute("data-ml-empty"), "1", "纯空白衣柜消息需写空标记供 CSS 隐藏");
});
