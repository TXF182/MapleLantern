/* 灯台 MapleLantern — 合同测试：CSS 反制 / 动效判据 / 触控下限 / boot.json / 打包前置 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SRC = path.join(__dirname, "..", "src");
const PACK = path.join(__dirname, "..", "imagepack");
const packBoot = JSON.parse(fs.readFileSync(path.join(PACK, "boot.json"), "utf8"));
const coreModule = require(path.join(SRC, "core.js"));
const css = fs.readFileSync(path.join(SRC, "style.css"), "utf8");
const fx = fs.readFileSync(path.join(SRC, "effects.css"), "utf8");
const index = fs.readFileSync(path.join(SRC, "render.js"), "utf8");
const native = fs.readFileSync(path.join(SRC, "maplelantern-native.js"), "utf8");
const nativeCss = fs.readFileSync(path.join(SRC, "maplelantern-native.css"), "utf8");
const customCss = fs.readFileSync(path.join(SRC, "custom.css"), "utf8");
const core = fs.readFileSync(path.join(SRC, "core.js"), "utf8");
const boot = JSON.parse(fs.readFileSync(path.join(SRC, "boot.json"), "utf8"));
const dossierCore = fs.readFileSync(path.join(SRC, "dossier-core.js"), "utf8");
const decoCore = fs.readFileSync(path.join(SRC, "deco-core.js"), "utf8");
const dossierPanel = fs.readFileSync(path.join(SRC, "dossier-panel.js"), "utf8");
const dossierAssets = fs.readFileSync(path.join(SRC, "dossier-assets.js"), "utf8");
const html = fs.readFileSync(path.join(__dirname, "..", "prototype", "index.html"), "utf8");
const ornamentsCss = fs.readFileSync(path.join(SRC, "ornaments.css"), "utf8");
const decoCss = fs.readFileSync(path.join(SRC, "deco.css"), "utf8");
const decoPanel = fs.readFileSync(path.join(SRC, "deco-panel.js"), "utf8");

const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
/* 第三方 cheat overlay 的排除前导：CheatExtended 落在 #customOverlayContent 内，
   带 #cheat_extended_options / #CE_settingsDiv / .CEtab；MapleBirchCE 则是 #mce-root。
   1.7.10 起只认直接子元素——后代式 :has() 会让浮层里任意一个 CE 残留节点废掉全部主题规则。 */
const FOREIGN_GUARD = ":not\\(\\[data-mln-ce-content=\"1\"\\]\\):not\\(:has\\(>(?:#cheat_extended_options,)?#CE_settingsDiv,>\\.CEtab,>\\.CEbuttonBar,>\\.CEDISPLAY,>#mce-root\\)\\)";

test("boot.json：身份、版本、四个必填列表与文件存在性", () => {
  assert.equal(boot.name, "MapleLantern");
  /* 测试不再硬编码版本号：六源一致由 tools/version-check.js 守门，这里锁格式与跨源相等 */
  assert.match(boot.version, /^\d+\.\d+\.\d+$/);
  /* 版本双源必须一致：boot.json 与 dossier-core.js 的 VERSION 任一漏改，
     玩家侧看到的就是「包是新的、行为是旧的」 */
  assert.equal(dossierCore.match(/var VERSION = "([^"]+)"/)[1], boot.version);
  /* deco-core 与图库包也是版本源；只改 boot 会让布景诊断/图库依赖停在旧值 */
  assert.equal(decoCore.match(/var VERSION = "([^"]+)"/)[1], boot.version);
  const mlDep = packBoot.dependenceInfo.find((d) => d.modName === "MapleLantern");
  assert.equal(mlDep.version, ">=1.9.10", "图库包依赖下限同步 1.9.10");
  assert.match(boot.nickName, /灯台/);
  for (const key of ["scriptFileList", "styleFileList", "tweeFileList", "imgFileList"]) {
    assert.ok(Array.isArray(boot[key]), key + " 必须是数组");
  }
  assert.deepEqual(boot.scriptFileList,
    ["core.js", "ui-kit.js", "deco-core.js", "maplelantern-native.js", "render.js",
     "dossier-core.js", "dossier-assets.js", "dossier-theme.js", "dossier-panel.js", "custom.js", "deco-panel.js"],
    "core 必须先于 native/render；ui-kit 是纯语义层，紧随 core；布景核心只依赖 core，布景工作台收尾；自定义按 core→assets→theme→panel→custom 顺序跟在后面");
  assert.deepEqual(boot.scriptFileList_inject_early, ["compat-preload.js"],
    "MEE 兼容层必须在所有普通脚本之前注入");
  assert.deepEqual(boot.styleFileList, ["style.css", "ui-kit.css", "maplelantern-native.css", "effects.css", "custom.css", "deco.css", "ornaments.css"], "ui-kit 语义层紧跟基础样式；effects 负责 keyframes；custom.css 收尾；ornaments.css 负责主题边饰，放最后；布景样式在它之前");
  for (const list of [boot.scriptFileList, boot.scriptFileList_inject_early, boot.styleFileList, boot.additionFile || []]) {
    for (const f of list) {
      assert.ok(fs.existsSync(path.join(SRC, f)), f + " 不在包内");
    }
  }
});

test("boot.json：GameVersion 区间、Host 区间、不硬依赖 DoLGameUI", () => {
  const deps = boot.dependenceInfo;
  const gv = deps.find((d) => d.modName === "GameVersion");
  /* ModLoader Neo 的 InfiniteSemVer 只按 `&&` 拆同一区间的上下界，不认空格；
     写成 `>=a <b` 会被当成单条 >= 解析，0.5.12.13 反而被判不满足。 */
  assert.equal(gv.version, ">=0.5.12.13 && <0.5.15.0");
  assert.match(gv.version, /\s&&\s/, "版本区间必须用 && 连接，兼容 ModLoader Neo");
  assert.doesNotMatch(gv.version, />=[\d.]+\s+<[\d.]+/, "上下界之间不能用空格连接");
  const host = deps.find((d) => d.modName === "StoneFreeHost");
  assert.equal(host, undefined, "独立界面不应硬依赖宿主");
  assert.equal(deps.find((d) => d.modName === "DoLGameUI"), undefined);
  assert.ok(deps.find((d) => d.modName === "ModLoader"));
  /* 灯台本体不带图；83 背景 + 83 前景由独立图库包经 ImageLoaderAddon 注册。
     只写 imgFileList 不会进 imgLookupTable，实机表现就是 getImage 恒 undefined。
     两个包分开安装、分开更新，本体不再替图库兜底。 */
  assert.deepEqual(boot.imgFileList, [], "灯台本体不应打包布景图");
  assert.equal(packBoot.name, "MapleLantern-ImagePack");
  assert.equal(packBoot.version, "2.0.1", "图库包：121 背景换新画风 + school 前景重画贴边");
  const addon = (packBoot.addonPlugin || []).find((a) => a.modName === "ModLoader DoL ImageLoaderHook" && a.addonName === "ImageLoaderAddon");
  assert.ok(addon, "图库包缺少 ImageLoaderAddon 声明");
  assert.equal(addon.modVersion, "^2.3.0");
  assert.ok(Array.isArray(addon.params), "ImageLoaderAddon params 必须是数组");
  const ilh = packBoot.dependenceInfo.find((d) => d.modName === "ModLoader DoL ImageLoaderHook");
  assert.ok(ilh, "图库包缺少 ImageLoaderHook 依赖声明");
  assert.equal(ilh.version, "^2.3.0");
  const imgRels = packBoot.imgFileList;
  assert.equal(imgRels.length, 242, "图库包应包含 121 张背景 + 121 张前景");
  assert.equal(imgRels.filter((r) => r.startsWith("img/decorations/ml/background1/")).length, 121, "背景应 121 张");
  assert.equal(imgRels.filter((r) => r.startsWith("img/decorations/ml/foreground1/")).length, 121, "前景应 121 张");
  for (const rel of imgRels) {
    assert.ok(fs.existsSync(path.join(PACK, rel)), rel + " 不在图库包内");
  }
});

test("宿主反制：七类按钮逐条封回，且都是双 ID + 条件前导", () => {
  const rules = strip(css).match(/html\[data-dgu-buttons-scaled\]\s+#ml-root#ml-root\s+\.ml-[a-z-]+/g) || [];
  assert.equal(rules.length, 7, "应为 orb/icon/tab/seg/btn/switch/slider 七条");
  for (const cls of ["orb", "icon", "tab", "seg-btn", "btn", "switch", "slider"]) {
    assert.ok(rules.some((r) => r.endsWith(".ml-" + cls)), "缺少 .ml-" + cls);
  }
  assert.match(css, /#ml-root#ml-root .ml-tab \{[^}]*padding/m);
  assert.match(css, /#ml-root#ml-root .ml-orb \{[^}]*min-height: 56px/m);
  /* 未装主 UI 时零匹配：每条都必须有 html[data-*] 前导 */
  assert.ok(!/#ml-root#ml-root/.test(css.replace(/html\[data-dgu-buttons-scaled\] #ml-root#ml-root/g, "")));
});

test("动效：三条零 JS 判据同时存在（系统 / 宿主午夜 / 自有开关）", () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /html\[data-dol-midnight\]:not\(\[data-dgu-visualMotion\]\) #ml-root/);
  assert.match(css, /#ml-root\[data-motion="off"\]/);
  assert.match(css, /animation: none !important/);
  assert.match(css, /transition: none !important/);
});

test("触控：七类主要操作区都有 44px 下限", () => {
  const floor = strip(css).match(/#ml-root (\.ml-(?:orb|tab|btn|seg-btn|icon|switch|slider)),?/g) || [];
  for (const cls of ["orb", "tab", "btn", "seg-btn", "icon", "switch", "slider"]) {
    assert.ok(floor.some((s) => s.includes(".ml-" + cls)), "触控下限块缺少 .ml-" + cls);
  }
  assert.match(css.slice(css.indexOf("触控下限")), /min-height: 44px/);
});

test("样式作用域：所有 .ml-* 选择器都在 #ml-root 之下", () => {
  for (const [name, sheet] of [["style.css", css], ["deco.css", decoCss]]) {
    const selectors = strip(sheet).match(/[^{}]+(?=\{)/g) || [];
    for (const raw of selectors) {
      const sel = raw.trim();
      if (!sel || sel.startsWith("@") || /^\d+%$/.test(sel) || /^(from|to)$/.test(sel)) { continue; }
      /* 原生选项入口挂在 #customOverlayContent 内，天生不在 #ml-root 之下；
         只允许这一组前缀例外。 */
      if (sel.startsWith(".ml-native-entry")) { continue; }
      if (sel.includes(".ml-") && !sel.includes("#ml-root")) {
        assert.fail(name + " 未作用域的选择器: " + sel);
      }
    }
  }
});

test("布景重试按钮：hidden 必须压过 .ml-btn 的 inline-flex", () => {
  assert.match(decoCss, /#ml-root\s+\[data-deco-pack-retry\]\[hidden\]\s*\{\s*display:\s*none\s*;?\s*\}/,
    "图库 ready/partial 由 hidden 属性控制，CSS 必须补 display:none，否则按钮仍可见");
});

test("字号全部走 calc(px * --dgu-font-scale * --ml-scale)", () => {
  for (const [name, sheet] of [["style.css", css], ["deco.css", decoCss]]) {
    for (const line of strip(sheet).split("\n")) {
      if (line.includes("font-size:") && !line.includes("var(--ml-scale")) {
        assert.fail(name + " 未跟随字号的声明: " + line.trim());
      }
    }
  }
});

test("说明类多行文本行高跟随行距倍率 --ml-leading", () => {
  const desc = ["ml-note", "ml-theme-desc-text", "ml-coach-text", "ml-compat-action"];
  const rules = strip(css).split("}");
  for (const sel of desc) {
    const hit = rules.filter((r) => r.includes("." + sel));
    assert.ok(hit.length >= 1, "缺规则: ." + sel);
    for (const r of hit) {
      if (/line-height\s*:/.test(r)) {
        assert.match(r, /line-height\s*:[^;]*var\(--ml-leading,\s*1\)/,
          "." + sel + " 行高必须跟随行距倍率，不能写死");
      }
    }
  }
});

test("主题纹理：9 套主题都有独立背景变量，面板/正文/卡片三层落点", () => {
  for (const theme of ["amber", "cyberpunk", "jade", "star", "fog", "school", "paper", "grass"]) {
    assert.match(css, new RegExp('data-theme="' + theme + '"'), "缺少面板主题块: " + theme);
    /* 琥珀是原生层默认根变量，不另写 [data-ml-theme="amber"] 块。 */
    assert.match(nativeCss, theme === "amber"
      ? /html\[data-ml-native="on"\]\s*\{/
      : new RegExp('data-ml-theme="' + theme + '"'), "缺少原生主题块: " + theme);
  }
  assert.match(css, /--ml-tex-panel:/);
  assert.match(css, /--ml-tex-body:/);
  assert.match(css, /--ml-tex-card:/);
  assert.match(css, /background-image: var\(--ml-tex-panel\)/);
  assert.match(css, /#ml-root \.ml-body\s*\{[^}]*background-image:\s*var\(--ml-tex-body\)/s);
  assert.match(css, /#ml-root \.ml-stat,[\s\S]*?\.ml-slot,[\s\S]*?\.ml-quick\s*\{[^}]*background-image:\s*var\(--ml-tex-card\)/s);
  assert.match(css, /#ml-root\[data-theme="star"\]\s*\{[\s\S]*?--ml-mark-face:/s,
    "紫夜主题块必须定义自己的标记渐变 token");
  assert.match(css, /#ml-root\[data-theme="star"\]\s*\{[\s\S]*?--ml-panel-shadow:[^;]*inset 0 0 40px/s,
    "紫夜主题块必须保留 40px 面板内光 token");
  assert.match(css, /#ml-root \.ml-mark\s*\{[^}]*background:\s*var\(--ml-mark-face\)/s,
    "标记规则必须消费主题 token");
  assert.match(css, /#ml-root \.ml-panel\s*\{[^}]*box-shadow:\s*var\(--ml-panel-shadow\)/s,
    "面板规则必须消费主题阴影 token");
  assert.match(nativeCss, /#customOverlayTitle/);
  assert.match(nativeCss, /#ui-dialog-titlebar/);
});

test("按压反馈：CSS 按压/涟漪 + JS 指针入口 + 减少动效兜底", () => {
  assert.match(css, /\.ml-press-ring\s*\{[^}]*z-index:\s*1/s);
  assert.match(fx, /@keyframes ml-press-ripple\s*\{[\s\S]*?scale\(3\.4\)/);
  assert.match(fx, /@keyframes ml-press-ripple/);
  assert.match(css, /:active,[\s\S]*?\.ml-is-pressed/s);
  assert.match(css, /prefers-reduced-motion: reduce\)[\s\S]*?\.ml-press-ring\s*\{\s*animation:\s*none/s);
  assert.match(index, /PRESS_SELECTOR/);
  assert.match(index, /onPressFx/);
  assert.match(index, /ml-press-ring/);
  assert.match(css, /#ml-root \.ml-fx-layer\s*\{[\s\S]*?position:\s*fixed/s);
  assert.match(index, /els\.fxLayer/);
  assert.match(index, /layer\.appendChild\(ring\)/);
  assert.doesNotMatch(index, /node\.appendChild\(ring\)/);
  /* 效果层在 body 内，DoL 的 body.zoom 会把 left/top 再乘一次；必须走实测缩放 */
  assert.match(index, /fxVisualScale/);
  assert.match(index, /layer\.offsetWidth/);
  assert.match(index, /\/ scale;/);
  assert.match(index, /doc\.addEventListener\("pointerdown", onPressFx, true\)/);
  assert.match(index, /doc\.removeEventListener\("pointerdown", onPressFx, true\)/);
  assert.match(nativeCss, /--mln-overlay-texture:/);
  assert.match(nativeCss, /--mln-bar-texture:/);
  assert.match(nativeCss, /background-image:\s*var\(--mln-overlay-texture\)/);
});

test("增强：卡片内缘光、表盘外环、双层涟漪与更长清理窗口", () => {
  assert.match(css, /--ml-stat-accent-shadow:[^;]*inset 0 0 26px -8px/s,
    "强调卡内缘光必须保留在主题 token 里");
  assert.match(css, /#ml-root \.ml-stat\.is-accent\s*\{[^}]*box-shadow:\s*var\(--ml-stat-accent-shadow\)/s,
    "强调卡规则必须消费内缘光 token");
  assert.match(css, /#ml-root \.ml-ring::after/);
  assert.match(css, /0 0 0 1px var\(--ml-press-ripple\),[\s\S]*?0 0 26px var\(--ml-press-glow\)/);
  assert.match(css, /\.ml-head\s*\{[^}]*background-image:/s);
  assert.match(index, /520\);/);
  assert.match(nativeCss, /scale\(\.972\)/);
  assert.match(nativeCss, /rgb\(190 255 240 \/ 6%\)/);
  assert.match(nativeCss, /#customOverlayTitle\s*\{[\s\S]*?background-image:\s*linear-gradient\(180deg,\s*var\(--mln-glow\)/s);
});

test("三套主题动效：环境光、侧栏光带、页签淡入、环形呼吸与三层关断", () => {
  for (const theme of ["fog", "school", "paper"]) {
    assert.match(css, new RegExp('#ml-root\\[data-theme="' + theme + '"\\][\\s\\S]{0,320}--ml-ambient-a'), "缺少面板环境光变量: " + theme);
    assert.match(nativeCss, new RegExp('data-ml-theme="' + theme + '"\\][\\s\\S]{0,420}--mln-bar-ambient'), "缺少原生侧栏光带变量: " + theme);
  }
  assert.match(fx, /@keyframes ml-panel-ambient\s*\{/);
  assert.match(css, /#ml-root\[data-theme="fog"\] \.ml-panel::after,[\s\S]*?animation:\s*ml-panel-ambient/s);
  assert.match(fx, /@keyframes ml-pane-in\s*\{/);
  assert.match(css, /#ml-root \.ml-pane\s*\{[^}]*animation:\s*ml-pane-in/s);
  assert.match(fx, /@keyframes ml-ring-breathe\s*\{/);
  /* 侧栏光带的 background-image / background-size、mln-bar-drift 关键帧由 tests/perf-layer.test.js 逐主题锁，
     这里不再重复断言，只留三套主题变量落点与关断开关。 */
  /* 1.7.8：mln-bar-drift 改的是 background-position，但 #ui-bar#ui-bar 的 background
     简写带 !important 把它锁成 0% 0%，动画从未生效（实测 4s 内计算值恒定）。
     声明已从主题规则删除，这里反向锁住，防止死代码回来。 */
  assert.doesNotMatch(nativeCss, /\[data-ml-theme="fog"\] #ui-bar#ui-bar,[\s\S]{0,500}?animation:\s*mln-bar-drift/s,
    "#ui-bar 不得再挂 mln-bar-drift：它被 background !important 压制，不会产生任何视觉效果");
  assert.match(nativeCss, /\[data-ml-motion="off"\] #ui-bar#ui-bar,[\s\S]*?animation:\s*none !important/s);
  assert.match(nativeCss, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?#ui-bar#ui-bar,[\s\S]*?animation:\s*none !important/s);
});

test("桌面 380 / 320 / 390：7 个页签等分，不得把最后一页裁出面板", () => {
  const tabBase = strip(css).match(/#ml-root \.ml-tab \{[^}]*\}/)[0];
  assert.match(tabBase, /flex:\s*1 1 0/);
  assert.match(tabBase, /min-width:\s*0/);
  assert.match(tabBase, /padding:\s*0 2px/);
  assert.match(tabBase, /gap:\s*2px/);
  assert.doesNotMatch(tabBase, /min-width:\s*54px/);
  assert.match(css, /#ml-root \.ml-tab-label \{[^}]*font-size:\s*calc\(11px/s);
  assert.match(css, /@media \(max-width:\s*430px\)[\s\S]*?\.ml-tabs\s*\{[^}]*padding:\s*0 6px/s);
  assert.match(css, /#ml-root \.ml-tab-glint\s*\{[^}]*position:\s*absolute[^}]*pointer-events:\s*none/s);
  assert.ok(!/#ml-root \.ml-tab\[aria-selected="true"\]::after/.test(css), "旧的分段下划线应已移除");
});

test("v1.1 性能/精美：通透度变量、dvh、滚动containment、passage 单飞", () => {
  assert.match(css, /--ml-surface-alpha:/);
  assert.match(css, /--ml-blur:/);
  assert.match(css, /backdrop-filter: blur\(var\(--ml-blur\)\)/);
  assert.match(css, /\[data-glass="0"\][\s\S]*?backdrop-filter: none/);
  assert.match(css, /84dvh/);
  assert.match(css, /contain: layout paint style/);
  assert.match(css, /contain: layout style/);
  assert.match(index, /passagePending/);
  assert.match(index, /requestAnimationFrame\(run\)/);
  assert.match(core, /glass: 60/);
  assert.match(css, /data-blur="off"/);
  assert.match(index, /state\.tab !== "settings"/);
  assert.match(index, /setSetting\("theme", v, false\)/);
});

test("原生样式：左轨保持 32px，字号提升且每格有左侧色条", () => {
  assert.match(nativeCss, /#mobileStats\s*\{[^}]*width:\s*32px[^}]*box-sizing:\s*border-box/s);
  assert.match(nativeCss, /#mobileStats \.stat\s*\{[^}]*border-left:\s*2px solid currentColor/s);
  assert.match(nativeCss, /#mobileStats \.stat\s*\{[^}]*font-size:\s*12\.5px/s);
  assert.match(nativeCss, /#mobileStats \.stat\.time\s*\{[^}]*min-height:\s*60px/s);
  assert.match(nativeCss, /#mobileStats \.stat::before\s*\{[^}]*linear-gradient\(90deg/s);
});

test("1.9.13 手机反馈：时钟缩放复位、状态读数不压条", () => {
  assert.match(nativeCss,
    /data-ml-chip="time"\] \.clockContainer \{[^}]*flex:\s*0 0 auto[^}]*transform:\s*none !important/s,
    "原版 .clockContainer 的 scale(1.3) 会让 15.6px 的钟面在 58px 格子里左溢被裁，必须复位");
  assert.match(nativeCss,
    /#statmeters > div\[id\$="caption"\] \{[^}]*grid-template-columns:\s*minmax\(54px, max-content\) minmax\(0, 1fr\) max-content !important/s,
    "状态行要有第三列放读数，条宽让位而不是被读数盖住");
  assert.match(nativeCss,
    /\[data-ml-opt-meter-value="1"\] #statmeters > div\[id\$="caption"\]::after \{[^}]*grid-column:\s*3[^}]*position:\s*static/s,
    "读数必须是 grid 项，绝对定位会压到进度条上");
});

test("1.9.14 手机反馈：额外状态行不压字、选项卡跟随字号", () => {
  assert.match(nativeCss,
    /#statmeters > div:not\(\[id\$="caption"\]\):has\(\.meter, \.rightMeter\) \{[^}]*grid-template-columns:\s*minmax\(54px, max-content\) minmax\(0, 1fr\) !important/s,
    "汉化/模组插的额外状态行（自带条、无读数）也要按卡片排版");
  assert.match(nativeCss,
    /#statmeters > div:not\(\[id\$="caption"\]\):has\(\.meter, \.rightMeter\) > div:first-child \{[^}]*max-width:\s*46vw[^}]*text-overflow:\s*ellipsis/s,
    "标签列按内容宽，超长时省略，不能溢到条上");
  assert.match(nativeCss,
    /#statmeters > div\[id\$="caption"\]::after \{[^}]*padding-left:\s*4px/s,
    "读数与条之间留 4px，满条时数字不贴条");
  assert.match(nativeCss,
    /\[data-ml-opt-options="1"\][\s\S]{0,900}font-size:\s*calc\(14px \* var\(--mlc-font-scale, 1\)\)/s,
    "选项卡字号必须跟随正文字号滑杆，60% 时不能再是 14px");
});

test("1.9.15 宽屏状态卡：右侧只留滚动条位，不留 32px 空带", () => {
  assert.match(nativeCss,
    /#statmeters \{[\s\S]{0,500}width:\s*calc\(100% - 10px\) !important;[\s\S]{0,120}max-width:\s*calc\(100% - 10px\) !important/s,
    "宽屏卡片只预留 8px 滚动条 + 2px 呼吸，不能再用 32px 把右缘推离滚动条");
  assert.match(nativeCss,
    /@media \(max-width:\s*632px\)[\s\S]{0,3600}#statmeters\s*\{[^}]*width:\s*100% !important/s,
    "手机断点仍走 100% 宽，不能被 10px 预留回退");
});

test("1.9.16 手机反馈：选项卡/战斗字号、三行状态标签、CE 步进器", () => {
  assert.match(nativeCss,
    /a\.macro-link\[data-ml-option="1"\] \{[\s\S]{0,900}min-height:\s*calc\(19px \+ 25px \* var\(--mlc-font-scale, 1\)\)[\s\S]{0,260}padding:\s*calc\(3px \+ 6px \* var\(--mlc-font-scale, 1\)\)/s,
    "正文选项卡卡片高度/内边距必须跟字号滑杆缩放，60% 不能再留 44px 高盒");
  assert.match(nativeCss,
    /\.ml-option-group \{[\s\S]{0,500}min-height:\s*calc\(19px \+ 25px \* var\(--mlc-font-scale, 1\)\)[\s\S]{0,220}padding:\s*0 calc\(6px \+ 6px \* var\(--mlc-font-scale, 1\)\)/s,
    "成组选项卡的卡片本体也要随字号缩，不能只缩内层文字");
  assert.match(customCss,
    /\.ml-option-group > a\.link-internal:not\(\.macro-link\) \{[\s\S]{0,400}min-height:\s*calc\(19px \+ 25px \* var\(--mlc-font-scale, 1\)\) !important/s,
    "底纹模式的分组选项行同样要跟随字号滑杆");
  assert.match(nativeCss,
    /#listContainer \[data-ml-radio-grid="1"\] label\[data-ml-radio-row="1"\] \{[\s\S]{0,420}min-height:\s*calc\(19px \+ 25px \* var\(--mlc-font-scale, 1\)\) !important[\s\S]{0,160}font-size:\s*calc\(13px \* var\(--mlc-font-scale, 1\)\)/s,
    "战斗动作标签字号与触控高度都必须跟随滑杆，不能固定 13px/44px");
  assert.match(nativeCss,
    /#replaceAction > a \{[\s\S]{0,500}font-size:\s*calc\(12\.5px \* var\(--mlc-font-scale, 1\)\) !important/s,
    "切换行动胶囊的字号也要跟随，不能只改动作标签");
  assert.match(nativeCss,
    /#statmeters > div\[id\$="caption"\]:not\(#drunkcaption\):not\(#druggedcaption\):not\(#hallucinogencaption\) > div:first-child > span/s,
    "隐藏描述句的规则只能命中七个主状态行，不能再把醉酒/药物/致幻整行抹掉");
  assert.match(nativeCss,
    /#statmeters > :is\(#drunkcaption,#druggedcaption,#hallucinogencaption\) > div:first-child > span \{[\s\S]{0,200}display:\s*inline !important/s,
    "三行没有裸文本标签，必须显式放回 span 里的本地化状态句");
  assert.match(nativeCss,
    /:is\(#customOverlay #cheat_extended_options ~ \*,#customOverlay #CE_settingsDiv,#customOverlay #mce-root,#mce-root\) \.numberStepper,[\s\S]{0,1100}min-height:\s*32px !important/s,
    "CE 1.20.6 的 .numberStepper 必须恢复 32px 原版几何，不能被通用 44px 触控规则撑高");
  assert.match(nativeCss,
    /#passages \.passage > :not\(#phone-wrapper\) button,[\s\S]{0,120}min-height:\s*44px/s,
    "修复 CE 步进器不能反手删掉正文按钮的 44px 触控下限");
});

test("原生样式：顶栏两行网格，开关跨行、金额/时间在上、日期整行在下", () => {
  assert.match(nativeCss,
    /#stats#stats \.centered-elements\s*\{[^}]*grid-template-columns:\s*32px minmax\(0, 1fr\) 64px !important/s,
    "顶栏必须是 开关 / 金额 / 时间 三列，日期用整行");
  assert.match(nativeCss,
    /#stats#stats \.centered-elements\s*\{[^}]*grid-template-rows:\s*32px 32px !important/s);
  assert.match(nativeCss,
    /#stats#stats \.centered-elements\s*\{[^}]*grid-template-areas:\s*"toggle money time"\s*"toggle day day" !important/s,
    "原版式阅读顺序：开关跨两行，金额+时间在上，日期在下");
  assert.match(nativeCss,
    /@media \(max-width:\s*632px\)[\s\S]{0,500}#stats#stats \.centered-elements\s*\{[^}]*grid-template-columns:\s*28px minmax\(0, 1fr\) 58px !important/s,
    "632px 窄屏只保留三列，第 4 列 44px 会留下无法解释的空白");
  assert.match(nativeCss,
    /data-ml-chip="money"\] \.true\s*\{[^}]*white-space:\s*nowrap[^}]*overflow-wrap:\s*normal[^}]*word-break:\s*keep-all/s,
    "金额必须单行；overflow-wrap:anywhere 会把 £9,474.99 拆成多行");
  assert.match(nativeCss,
    /data-ml-chip="day"\]\s*\{[^}]*flex-direction:\s*row[^}]*white-space:\s*nowrap/s,
    "日期格必须横排单行，原 flex-column 会把图标与星期日压成两行");
  assert.match(nativeCss,
    /data-ml-chip="time"\]\s*\{[^}]*flex-direction:\s*row[^}]*align-items:\s*center[^}]*justify-content:\s*center/s,
    "时间格图标与 09:06 必须同排居中，原版就是时钟在左、时间在右");
  assert.match(nativeCss,
    /@media \(max-width:\s*632px\)[\s\S]{0,3600}data-ml-chip="day"\] img\s*\{[^}]*display:\s*block !important[^}]*width:\s*12px/s,
    "日期整行有 169px，日历图标应保留而不是让位");
  assert.match(nativeCss,
    /@media \(max-width:\s*632px\)[\s\S]{0,3600}data-ml-chip="time"\] \.clockContainer img\s*\{[^}]*display:\s*block !important[^}]*width:\s*13px/s,
    "58px 时间格足够放 13px 时钟图标，不应再隐藏");
  assert.match(nativeCss, /body\.has-images #storyCaptionDiv\s*\{[^}]*top:\s*var\(--ml-caption-top, 192px\)/s);
  assert.match(nativeCss, /body\.has-images #storyCaptionDiv\s*\{[^}]*left:\s*0 !important[^}]*width:\s*100% !important/s,
    "侧栏内层必须 left:0 + 100% 宽，left:24 会让 #ui-bar scrollWidth 超出 24px");
  assert.match(nativeCss, /#saves-list-container \.savesListRow\s*\{[^}]*max-height:\s*none !important/s);
  assert.match(nativeCss, /:is\(#saves-list-container,#savesListContainer\) \.savesListRow\[data-ml-save-empty="1"\]\s*\{[^}]*padding:/s);
  assert.match(nativeCss, new RegExp("#customOverlayContent" + FOREIGN_GUARD + " \\.saveMenuButton\\s*\\{[^}]*background:\\s*var\\(--mln-surface-2\\) !important", "s"));
  assert.match(nativeCss, new RegExp("#customOverlayContent" + FOREIGN_GUARD + " \\.saveMenuButton\\s*\\{[^}]*background:\\s*var\\(--mln-surface-2\\) !important", "s"));
  assert.match(nativeCss, new RegExp("#customOverlayContent" + FOREIGN_GUARD + " \\.saveButton input,[\\s\\S]{0,400}?background:\\s*var\\(--mln-surface-2\\) !important", "s"));
});

test("1.1.27 窄屏数值：状态条轨道回宽、时间/星期不换行、选项文字不再两字一行", () => {
  assert.match(nativeCss,
    /@media \(max-width:\s*632px\)[\s\S]{0,3600}#statmeters\s*\{[^}]*width:\s*100% !important[^}]*max-width:\s*100% !important/s,
    "632px 窄屏下状态卡必须占满 #stats 内容宽，不能停在 184px");
  assert.match(nativeCss,
    /@media \(max-width:\s*632px\)[\s\S]{0,3600}#statmeters > div\[id\$="caption"\]\s*\{[^}]*grid-template-columns:\s*minmax\(46px, max-content\) minmax\(0, 1fr\) max-content !important[^}]*padding:\s*7px 8px 7px 0 !important/s,
    "读数改成第三列 max-content 后，窄屏不再靠固定 70px 右留白猜宽度");
  assert.match(nativeCss,
    /@media \(max-width:\s*632px\)[\s\S]{0,3600}data-ml-chip="time"\] \.clockContainer img\s*\{[^}]*display:\s*block !important[^}]*width:\s*13px/s,
    "58px 时间格容得下 13px 图标 + 09:06，图标应保留");
  assert.match(nativeCss,
    /@media screen and \(max-width:\s*632px\)[\s\S]{0,3600}\.ml-option-group\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\)[^}]*gap:\s*5px[^}]*padding:\s*0 8px/s,
    "窄屏默认单列：:has 不可用时链接仍占满整行");
  assert.match(nativeCss,
    /\.ml-option-group:has\(> img\.icon, > \.icon-container, > \.icon, > \.ml-option-icon\)\s*\{[^}]*grid-template-columns:\s*20px minmax\(0, 1fr\)/s,
    "只有组内确实有图标时才分出 20px 图标列");
  assert.match(nativeCss,
    /\.ml-option-group > \.icon-container,[\s\S]{0,260}width:\s*20px !important[\s\S]{0,160}min-width:\s*20px !important/s,
    "icon-container 包装层必须一起收窄，否则 28px 会压进文字列");
  assert.doesNotMatch(strip(native.slice(native.indexOf("function markCaptionAnchor"), native.indexOf("function markStats"))),
    /getBoundingClientRect/,
    "正文锚点不能再用视觉坐标 ÷ zoom 反推，必须直接吃 #img 布局高");
});

test("1.2.0：立绘与侧栏保持 1.1.22 游戏原生几何，不再重写画布", () => {
  const clean = strip(nativeCss);
  assert.doesNotMatch(clean, /body\.has-images #img\s*\{/,
    "不得覆盖 #img 的 left/width/height：原生 216×192、left:64 是 1.1.22 的正常画布");
  assert.doesNotMatch(clean, /#img > canvas\s*\{/,
    "不得覆盖 #img canvas：原生 256×256、left:-32，缩放会让人物与背景错位");
  assert.doesNotMatch(clean, /#ui-bar#ui-bar\s*\{[^}]*\bwidth\s*:/s,
    "不得改 #ui-bar 宽度：原生 17.5em=280，压到 216 会把画布挤进窄栏");
  assert.match(clean, /#stats\s*\{[^}]*width:\s*100% !important/s,
    "金额卡必须填满原生 280 侧栏，不能停在 248");
});

test("1.5.11 反馈：四格容器换主题同色系底，不再露出原版深色 #stats 底", () => {
  const clean = strip(nativeCss);
  assert.match(clean,
    /\[data-ml-opt-stats="1"\] #stats\s*\{[^}]*background:\s*var\(--mln-bg\) !important/s,
    "四格模式 #stats 容器必须换成主题底色（对齐侧栏底），否则原版 background-color: var(--850) 会露出黑色块");
  assert.match(clean,
    /\[data-ml-opt-stats="1"\] #stats\s*\{[^}]*border-color:\s*var\(--mln-border\) !important/s,
    "原版上下 2px --150 分隔线在浅色卡面上要换成主题描边");
});

test("1.3.1：窄屏展开侧栏不再把 #story 挤成两字列", () => {
  const clean = strip(nativeCss);
  assert.doesNotMatch(clean,
    /@media[^{]*max-width:\s*632px[^{]*\{[\s\S]*?#ui-bar:not\(\.stowed\) ~ #story[\s\S]*?margin-left:\s*17\.5em/s,
    "不得在窄屏把 #story 左边距改成 17.5em：360 级视口只剩两个字宽");
  assert.match(clean,
    /@media[^{]*max-width:\s*560px[^{]*\{[\s\S]*?html\[data-ml-native="on"\]\[data-ml-sidebar-open="1"\] #story\s*\{[^}]*visibility:\s*hidden !important/s,
    "560px 以下（与面板抽屉同阈值）侧栏实际展开时必须走抽屉语义，隐藏正文而不是压窄正文");
  assert.match(clean,
    /html\[data-ml-native="on"\]\[data-ml-sidebar-open="1"\] #story\s*\{[^}]*pointer-events:\s*none !important/s,
    "抽屉状态下隐藏正文需同时断掉指针事件");
  assert.match(clean,
    /html\[data-ml-native="on"\]\[data-ml-sidebar-open="1"\] #customOverlayContainer\s*\{[^}]*visibility:\s*visible !important[^}]*pointer-events:\s*auto !important/s,
    "侧栏展开时若原生弹层容器落在 #story 子树内，必须显式恢复可见与可点，不能把作弊层一起隐藏");
  assert.match(clean,
    /@media\s*\(max-width:\s*899px\)\s*\{[\s\S]{0,900}html\[data-ml-native="on"\] #customOverlay:not\(\[data-mln-ce="1"\]\)\s*\{[^}]*left:\s*0 !important[^}]*right:\s*0 !important/s,
    "容器已全视口，<=899px 必须把普通弹层原版 -17.6em 的左移封回 0；CE 单独保留原版左移");
  assert.match(native, /function syncSidebar\(\)[\s\S]{0,260}getBoundingClientRect\(\)/,
    "侧栏开合必须读真实几何，不能只按 .stowed class 判断");
  assert.match(native, /setAttribute\("data-ml-sidebar-open"/,
    "侧栏实际可见时才挂 data-ml-sidebar-open");
  assert.doesNotMatch(native, /closest\("#ui-bar-toggle, #ui-bar-history, #ui-bar"\)/,
    "侧栏内部普通点击不得触发抽屉状态重算，否则点金额/时间条会把正文隐藏");
  assert.match(native, /if \(t\.closest && t\.closest\("#ui-bar-toggle"\)\)/,
    "只有真实开合按钮可以触发抽屉状态同步");
});

test("1.3.1：手机抽屉安全边、横屏宽度与 320 紧凑尺寸", () => {
  assert.match(css,
    /#ml-root\[data-sheet="1"\] \.ml-panel \{[\s\S]{0,200}left:\s*max\(var\(--ml-safe-l\),\s*8px\)[\s\S]{0,120}right:\s*max\(var\(--ml-safe-r\),\s*8px\)/s,
    "抽屉必须留 8px 安全边，不能压到刘海/圆角边缘");
  assert.match(css,
    /@media \(orientation:\s*landscape\) and \(max-height:\s*520px\)[\s\S]{0,500}#ml-root\[data-sheet="1"\] \.ml-panel \{[\s\S]{0,260}width:\s*min\(560px,\s*calc\(100vw - 16px\)\)/s,
    "844×390 横屏抽屉应收成居中 560px，不能拉成整屏横条");
  assert.match(css,
    /@media \(max-width:\s*360px\)[\s\S]{0,1800}#ml-root\[data-sheet="1"\] \.ml-ring \{[\s\S]{0,80}width:\s*88px; height:\s*88px/s,
    "320 级小屏圆环收到 88px，给金额卡/状态卡让出高度");
  assert.match(css,
    /@media \(max-width:\s*360px\)[\s\S]{0,1200}#ml-root\[data-sheet="1"\] \.ml-body \{[\s\S]{0,60}padding:\s*12px 12px 16px/s,
    "320 级小屏正文内边距收到 12px");
});

test("1.3.1：原生菜单打开时灯台浮卡必须退场", () => {
  assert.match(native, /function nativeLayerVisible\(overlay\)[\s\S]*?classList\.contains\("hidden"\)[\s\S]*?getBoundingClientRect/s,
    "原生层可见性必须同时看 hidden/display/几何，不能只看 class");
  assert.match(native,
    /if \(visible && !state\.overlayVisible\)[\s\S]{0,300}MapleLantern\.close\(\)/s,
    "原生层由隐藏变可见时必须关闭灯台浮卡，避免叠加");
  assert.match(native, /state\.overlayVisible = nativeLayerVisible\(overlay\)/,
    "观察器初始化必须记录当前可见态，不能把首次可见误判成跳变");
  assert.match(native,
    /function ensureOverlayFinder\(\)[\s\S]{0,600}observe\(doc\.documentElement,\s*\{\s*childList:\s*true,\s*subtree:\s*true\s*\}\)/s,
    "SugarCube 替换 #customOverlay 后必须按当前节点重挂，观察器要挂在稳定的 documentElement 上");
  assert.match(native,
    /data-ml-entry[\s\S]{0,400}nativeLayerVisible\(ov\)[\s\S]{0,200}MapleLantern\.close\(\)/s,
    "点击打开原生菜单时必须按实际几何补关一次；从灯台入口反开浮卡时跳过");
});

test("第三方 cheat overlay：内容区让位 CE，面板材质与配色全部交还原版", () => {
  assert.match(nativeCss, new RegExp("#customOverlayContent" + FOREIGN_GUARD + " \\{", "s"));
  assert.doesNotMatch(nativeCss, /#customOverlay #cheat_extended_options[\s\S]{0,500}background-color:\s*rgba\(23, 28, 34, \.76\) !important/s,
    "CE 页签条不得再套灯台底色");
  assert.doesNotMatch(nativeCss, /#customOverlay #cheat_extended_options[\s\S]{0,500}background-image:\s*var\(--mln-overlay-texture\) !important/s,
    "CE 页签条不得再套灯台纹理");
  assert.doesNotMatch(nativeCss, /#customOverlay \.dol-shadow[\s\S]{0,300}background-color:\s*rgba\(18, 22, 27, \.58\) !important/s,
    "CE 遮罩不得再套灯台底色");
  assert.doesNotMatch(nativeCss, /#customOverlay \.dol-shadow[\s\S]{0,300}background-image:\s*var\(--mln-overlay-texture\) !important/s,
    "CE 遮罩不得再套灯台纹理");
  assert.match(nativeCss, /#cheat_extended_options ~ \* \.settingsGrid[\s\S]{0,300}grid-template-columns:\s*minmax\(0,\s*1fr\) !important/s);
  assert.match(nativeCss, /#customOverlay \.CEtab[\s\S]{0,300}flex-wrap:\s*nowrap !important/s);
  assert.match(nativeCss, /#customOverlay #cheat_extended_options[^{]*\{[\s\S]{0,200}display:\s*flex !important/s,
    "1.20.4 的 grid 页签必须改回 flex 才能单行");
  assert.match(nativeCss, /data-mln-ce-page="teleport"/, "传送页需要独立标记，不能误伤其它页");
  assert.doesNotMatch(nativeCss, /#customOverlay:has\(#cheat_extended_options/,
    "CE 关键规则不得依赖 :has()");
});

test("1.4.11：属性卡只换皮不改原生排版，所有 characteristic 列表不得被 grid 覆盖", () => {
  const charStart = nativeCss.indexOf(".characteristic-box-list {");
  const relationStart = nativeCss.indexOf(".relation-box-list {", charStart);
  assert.ok(charStart > -1 && relationStart > charStart, "属性卡规则区必须存在");
  const relationPrefix = nativeCss.lastIndexOf("html[data-ml-native", relationStart);
  const charBlock = nativeCss.slice(nativeCss.lastIndexOf("html[data-ml-native", charStart), relationPrefix);
  assert.equal((charBlock.match(/html\[data-ml-native="on"\] #customOverlayContent/g) || []).length, 0,
    "属性卡皮肤必须全部挂在 data-ml-opt-overlay 上，关闭开关才能回原版卡片");
  assert.match(nativeCss, /\[data-ml-opt-overlay="1"\][^{]*\.characteristic-box-list[\s\S]{0,180}display:\s*flex[\s\S]{0,120}flex-wrap:\s*wrap/s,
    "通用属性卡列表必须保留原生 flex 换行，皮肤不得改布局");
  assert.doesNotMatch(charBlock, /grid-template-columns|display:\s*grid/,
    "属性卡规则区不得再出现 grid，否则属性/技能/成绩页会被同一套覆盖改坏");
  assert.match(nativeCss, /#sex-diagram \.characteristic-box-list \{[\s\S]{0,260}display:\s*flex[\s\S]{0,260}flex-flow:\s*column nowrap[\s\S]{0,120}width:\s*50%/s,
    "#sex-diagram 必须还原原版左右 50% 双列，不能继承通用列表布局");
  assert.match(nativeCss, /#sex-diagram \.characteristic-box-list > \.sex-diagram-box \{[\s\S]{0,160}display:\s*flex[\s\S]{0,120}width:\s*100%/s,
    "左右列的每个 sex-diagram-box 必须撑满列宽");
  assert.match(nativeCss, /@media \(max-width: 450px\)[\s\S]{0,320}#sex-diagram \.characteristic-box-list[\s\S]{0,80}width:\s*100%/s,
    "窄屏必须回到原版单列双卡布局，不能留 50% 半宽列");
  const relationRule = nativeCss.slice(relationStart, nativeCss.indexOf("}", relationStart));
  assert.doesNotMatch(relationRule, /display:|grid-template-columns|flex-direction/,
    "社交页 .relation-box-list 也必须保留原生 grid/flex 列数，皮肤不得压成单列");
  assert.doesNotMatch(nativeCss, /#global-recognition[\s\S]{0,100}display:\s*grid/,
    "#global-recognition 必须保留原版 flex-wrap，不能再写死两列");
});

test("1.4.12：CE 设置页恢复桌面双列，且不得外溢到原生 Options", () => {
  assert.match(nativeCss,
    /:is\(#customOverlay #cheat_extended_options ~ \*,#customOverlay #CE_settingsDiv\) \.settingsGrid[\s\S]{0,500}grid-template-columns:\s*repeat\(auto-fit,\s*minmax\(48\.5%,\s*1fr\)\) !important/s,
    "CE 桌面格子必须回到原版 48.5% 双列，不能再按 520px 退成手机单列");
  assert.match(nativeCss,
    /:is\(#customOverlay #cheat_extended_options ~ \*,#customOverlay #CE_settingsDiv\) \.settingsGrid[\s\S]{0,500}align-items:\s*stretch !important/s,
    "同一行选项卡必须等高拉伸，不能按内容高度各自起排造成错位");
  assert.match(nativeCss,
    /:is\(#customOverlay #cheat_extended_options ~ \*,#customOverlay #CE_settingsDiv\) \.numberStepperContainer[\s\S]{0,260}max-width:\s*100% !important[\s\S]{0,260}flex-wrap:\s*wrap !important/s,
    "stepper 容器必须收回格子宽度，并允许箭头组换行而不是横向压到邻格");
  assert.match(nativeCss,
    /:is\(#customOverlay #cheat_extended_options ~ \*,#customOverlay #CE_settingsDiv\) \.numberStepper[\s\S]{0,300}flex:\s*0 0 28px !important[\s\S]{0,220}margin:\s*0 !important[\s\S]{0,120}padding:\s*0 !important/s,
    "六枚箭头必须固定 28px 且不吃外距，否则会撑破半宽格子");
  const stepper28 = nativeCss.indexOf("flex: 0 0 28px !important");
  const desktopGate = nativeCss.lastIndexOf("@media (min-width: 900px)", stepper28);
  assert.ok(stepper28 > -1 && desktopGate > -1 && stepper28 - desktopGate < 1200,
    "28px 紧凑箭头必须收进桌面媒体查询，手机端保留 34px 触控区");
  assert.ok(nativeCss.indexOf("@media (max-width: 899px)") > stepper28,
    "28px 规则不得落进手机媒体块");
  assert.match(nativeCss,
    /:is\(#customOverlay #cheat_extended_options ~ \*,#customOverlay #CE_settingsDiv\) \.settingsGrid > \*[\s\S]{0,220}overflow:\s*visible !important/s,
    "选项卡不能再被 overflow:hidden 裁掉 tooltip/焦点框");
  assert.match(nativeCss,
    /:is\(#customOverlay #cheat_extended_options ~ \*,#customOverlay #CE_settingsDiv\) \.titlePercentage[\s\S]{0,200}flex:\s*1 1 60px !important/s,
    "中央数值区必须允许收缩并省略长数值，不得把两侧箭头挤出去");
  const settingsSelectorStart = nativeCss.indexOf(":is(#customOverlay #cheat_extended_options ~ *,#customOverlay #CE_settingsDiv) .settingsGrid");
  assert.ok(settingsSelectorStart > -1, "必须能定位 CE settingsGrid 规则");
  assert.doesNotMatch(nativeCss.slice(settingsSelectorStart, settingsSelectorStart + 900), /#customOverlayContent/,
    "CE settingsGrid 规则不得再挂 #customOverlayContent，否则原生 Options 也被压成单列");
});

test("1.7.6：CE 通用按钮规则排除 numberStepper，避免手机端箭头错位", () => {
  const padIdx = nativeCss.indexOf("padding: 3px 7px !important");
  assert.ok(padIdx > -1, "必须能定位 CE 通用按钮 padding 规则");
  const block = nativeCss.slice(Math.max(0, padIdx - 420), padIdx + 20);
  assert.match(block, /button:not\(\.numberStepper\)/,
    "通用按钮规则必须用 :not(.numberStepper) 排除箭头按钮，把尺寸/内边距交还原版");
  assert.doesNotMatch(block, /#CE_settingsDiv button\s*,/,
    "CE 通用按钮选择器不得再裸命中 numberStepper");
});

test("CE 步进器 doubleIcon：bar+chevron 按字号缩放贴合并上抬对齐，清除残留分隔符", () => {
  const ce = ":is(#customOverlay #cheat_extended_options ~ *,#customOverlay #CE_settingsDiv)";
  assert.match(nativeCss,
    new RegExp(`${ce.replace(/[()~*]/g, "\\$&")} \\.doubleIcon span:not\\(:first-child\\)[\\s\\S]{0,120}margin-left:\\s*calc\\(-1em - 5px\\) !important`, "s"),
    "doubleIcon 第二枚图标必须按字号缩放 margin-left，消除 bar 与 chevron 的空隙");
  assert.match(nativeCss,
    new RegExp(`${ce.replace(/[()~*]/g, "\\$&")} \\.fa-icon\\.fa-bar::before[\\s\\S]{0,160}transform:\\s*translateY\\(-0\\.82em\\) rotate\\(90deg\\) scaleX\\(1\\.17\\) translateX\\(1\\.55px\\) !important`, "s"),
    "bar 图标必须在原版旋转几何基础上上抬 0.82em，对齐 chevron");
  assert.match(nativeCss,
    new RegExp(`${ce.replace(/[()~*]/g, "\\$&")} \\.fa-icon\\.fa-bar \\{[\\s\\S]{0,80}margin-bottom:\\s*0 !important`, "s"),
    "bar 的 1px margin-bottom 微调必须清掉，避免叠加进上抬量");
});

test("1.1.18：CE 面板不写 inline 布局，关闭时标记与样式都还原", () => {
  assert.match(native, /function rememberCeStyle/,
    "打开 CE 前必须记录 #customOverlay / #customOverlayContent 的原始 inline style");
  assert.match(native, /function restoreCeStyle/,
    "CE 关闭、隐藏或被主菜单复用时必须整体还原");
  assert.match(native, /removeAttribute\("style"\)/,
    "原始没有 style 的宿主要移除整个 style 属性，不能留空壳");
  assert.match(native, /removeProperty\(CE_LAYOUT_PROPS\[p\]\)/,
    "即使 CE 自己写过 width:auto，关闭时也要清掉布局属性");
  assert.match(native, /function isCePanelActive/,
    "必须能判断 CE 面板是否活跃");
  assert.match(native, /overlay\.querySelector\("#cheat_extended_options/,
    "页签容器缺失时也要按弹层内的 CE 节点识别，属性才设得上");
  assert.match(native, /function hasExtendedCheatTabs/,
    "原版作弊页的第三方页签必须单独识别，不能只按当前内容节点判归属");
  assert.match(native, /tabCount > 5/,
    "超过五个页签的区分仍需保留，但只能作为 CE 曾出现后的粘滞证据");
  assert.match(native, /label === "close"/,
    "移动端 closeButtonMobile 的 Close 按钮不能算作第六个页签");
  assert.match(native, /data-mln-ce-seen/,
    "仅追加模组/生育扩展页签时不能判成 CE 面板，CE 归属只能由真实 CE 节点触发");
  assert.doesNotMatch(native, /if \(hasExtendedCheatTabs\(overlay\)\) \{ return true; \}/,
    "不得仅凭多出来的原版页签把整页当成 CE 面板");
  assert.match(native, /if \(!active\)[\s\S]{0,140}restoreCeStyle/,
    "watchOverlay 发现 CE 不活跃时要立刻还原，不能直接 return");
  assert.doesNotMatch(native, /imp\(overlay, "width", "calc\(100vw - "/,
    "CE 面板宽度与排版交还原版，不得写 inline 宽度");
  assert.doesNotMatch(native, /var ceGap = overlay\.getAttribute/,
    "不得再按 CE/普通弹层分流宽度");
});

test("1.1.15：正文图标按钮不得被 background 简写清空图标", () => {
  const baseStart = nativeCss.indexOf(
    'html[data-ml-native="on"] #passages .passage > :not(#phone-wrapper) button,'
  );
  assert.ok(baseStart >= 0, "必须能定位正文按钮基础规则");
  const base = nativeCss.slice(baseStart, nativeCss.indexOf("}", baseStart) + 1);
  assert.match(base, /background-color:\s*var\(--mln-surface-2\)/,
    "正文按钮必须用 background-color 设底色");
  assert.doesNotMatch(base, /background\s*:\s*var/,
    "background 简写会同时清掉 background-image/size/position，图标按钮会变成空框");
  const hoverStart = nativeCss.indexOf(
    'html[data-ml-native="on"] #passages .passage > :not(#phone-wrapper) button:hover,'
  );
  assert.ok(hoverStart >= 0, "必须能定位正文按钮 hover 规则");
  const hover = nativeCss.slice(hoverStart, nativeCss.indexOf("}", hoverStart) + 1);
  assert.match(hover, /background-color:\s*var\(--mln-surface-3\)/);
  assert.doesNotMatch(hover, /background\s*:\s*var/,
    "hover 也不能用简写，否则按下/悬停时图标再次消失");
});

test("1.1.16/1.1.17：正文按钮规则不得接管原生弹层，紧凑 settingsGrid 恢复原版几何", () => {
  const scoped = (nativeCss.match(/#passages \.passage > :not\(#phone-wrapper\) button/g) || []).length;
  assert.ok(scoped >= 6, "基础/hover/active/focus-visible 与赛博朋克两条都必须收在非手机正文内");
  assert.doesNotMatch(nativeCss, /#passages \.passage button\s*\{/,
    "不能再有裸 .passage button 规则：DolSmartPhone 的 #phone-wrapper 是 .passage 直接子级");
  assert.doesNotMatch(nativeCss, /#passages button\s*\{/,
    "不能再有裸 #passages button 规则：customOverlayContainer 就在 PassageFooter 里；正文规则必须收在 .passage");
  assert.match(nativeCss,
    /\.settingsGrid button[\s\S]{0,220}min-height:\s*32px !important/s,
    "枯木逢春/原版作弊页的紧凑按钮不能被 44px 触控规则撑高");
  assert.match(nativeCss,
    /\.settingsGrid \.numberStepper[\s\S]{0,320}padding:\s*0 !important/s,
    "numberStepper 箭头必须恢复原版 32px 紧凑内边距");
  assert.match(nativeCss,
    /\.settingsGrid \.numberStepper[\s\S]{0,320}width:\s*32px !important/s,
    "numberStepper 箭头宽度必须封回 32px");
  assert.match(nativeCss,
    /#customOverlayContainer button:active\s*\{[\s\S]{0,160}transform:\s*none !important/s,
    "弹层按钮按下不得缩放：触摸边缘点击会因缩小被判为移出而丢 click");
});

test("1.1.12：移动端背景锚定视口，长页底部不再露出渐变截止段", () => {
  assert.match(nativeCss,
    /@media \(max-width: 899px\)[\s\S]*?html\[data-ml-native="on"\]\s*\{[\s\S]*?background-attachment:\s*fixed !important/s,
    "根背景必须 fixed，否则滚动到长页末尾会只剩纯色");
  assert.doesNotMatch(nativeCss, /background-attachment:\s*scroll !important/,
    "scroll 会让根元素绘制区止于视口，产生截断");
  assert.match(nativeCss, /background-color:\s*var\(--mln-bg\) !important/s,
    "fixed 被旧 WebView 忽略时仍要有底色兜底");
  assert.match(native, /selectedLabel\.indexOf\("传送"\) >= 0/);
  assert.match(native, /setAttribute\("data-mln-ce-page", "teleport"\)/);
  assert.match(native, /function findCeSelectedTab/);
  assert.doesNotMatch(native, /data-mln-ce-loc-row/,
    "传送页地点列表交还原版，不得再插入包装行");
  assert.doesNotMatch(nativeCss, /data-mln-ce-loc-row="1"/,
    "CSS 也不得残留地点行样式");
  assert.doesNotMatch(native, /imp\(loc, "flex-direction", "column"\)/,
    "不得再把地点列表改成纵向 flex");
});

test("普通弹层：主题页纹理与半透明材质透出，不只是纯色底", () => {
  assert.match(nativeCss, /background-color:\s*color-mix\(in srgb,\s*var\(--mln-bg\) 58%,\s*transparent\)/);
  assert.match(nativeCss, /background-image:\s*var\(--mln-overlay-texture\),\s*var\(--mln-page-texture\)/);
  assert.match(nativeCss, /background-color:\s*color-mix\(in srgb,\s*var\(--mln-surface\) 62%,\s*transparent\)/);
  assert.match(nativeCss, /#customOverlayContent[\s\S]{0,300}background-image:\s*var\(--mln-page-texture\),\s*var\(--mln-surface-texture\)/);
  /* 旧 WebView 不支持 :has()/color-mix() 时的 rgba + 页纹理兜底。 */
  assert.match(nativeCss, /#customOverlay:not\(\[data-mln-ce="1"\]\):not\(\[data-overlay="modloader"\]\)\s*\{[\s\S]{0,200}background-color:\s*rgba\(16, 14, 10, \.58\)/);
});

test("赛博朋克主题：默认调色板、双 CSS 入口与设置项齐全，旧主题仍保留", () => {
  assert.match(core, /theme: "cyberpunk"/);
  assert.match(core, /cyberpunk:\s*\{/);
  assert.match(index, /C\.THEME_META\.map/, "主题设置项必须由 THEME_META 生成");
  assert.ok(coreModule.THEME_META.some((meta) => meta.id === "cyberpunk"), "赛博朋克必须在主题元数据里");
  assert.match(css, /#ml-root\[data-theme="cyberpunk"\][\s\S]*--ml-accent:\s*#5B8DEF/);
  assert.match(css, /赛博朋克主题装饰/);
  assert.match(nativeCss, /data-ml-theme="cyberpunk"\]\s*\{[\s\S]*--mln-accent:\s*#5B8DEF/);
  assert.match(nativeCss, /赛博朋克主题装饰/);
  assert.match(nativeCss, /data-ml-theme="cyberpunk"\] #customOverlay:not\(\[data-mln-ce="1"\]\):not\(:has\(>#CE_settingsDiv[\s\S]{0,400}background-color:\s*color-mix\(in srgb,\s*#07111F 58%,\s*transparent\)/s);
  assert.match(nativeCss, /data-ml-theme="cyberpunk"\] #customOverlayContent:not\(\[data-mln-ce-content="1"\]\):not\(:has\(>#CE_settingsDiv[\s\S]{0,400}background-color:\s*color-mix\(in srgb,\s*#091524 62%,\s*transparent\)/s);
  for (const old of ["amber", "jade", "grass", "star"]) {
    assert.ok(core.includes("theme." + old), "旧主题 " + old + " 不应被删除");
  }
});

test("新增主题：雾港/旧校舍/纸灯 的调色板、双语文案、设置项与双 CSS 入口齐全", () => {
  for (const name of ["fog", "school", "paper"]) {
    assert.match(core, new RegExp(name + ":\\s*\\{"), "缺少调色板: " + name);
    assert.match(core, new RegExp('"theme\\.' + name + '"'), "缺少中文主题名: " + name);
    assert.ok(coreModule.THEME_META.some((meta) => meta.id === name), "缺少主题元数据: " + name);
    assert.match(css, new RegExp('#ml-root\\[data-theme="' + name + '"\\]'), "缺少面板主题块: " + name);
    assert.match(nativeCss, new RegExp('data-ml-theme="' + name + '"\\]\\s*\\{'), "缺少原生主题块: " + name);
  }
  assert.equal((core.match(/theme\.fog/g) || []).length >= 2, true, "中英文都要有雾港");
  assert.equal((core.match(/theme\.school/g) || []).length >= 2, true, "中英文都要有旧校舍");
  assert.equal((core.match(/theme\.paper/g) || []).length >= 2, true, "中英文都要有纸灯");
  assert.match(nativeCss, /data-ml-theme="paper"\] #mobileStats \.stat\.red\s*\{[^}]*#9E2F25/s);
  assert.match(nativeCss, /data-ml-theme="paper"\] #passages \.passage > :not\(#phone-wrapper\) \.gold\s*\{[^}]*#6F5210/s);
  assert.match(css, /data-ml-theme="paper"\]\s*\{[^}]*--mln-paper-goods-ink:\s*#E8DFD2/s,
    "纸灯浅色主题必须为深底商品卡定义浅字 token");
  assert.match(css, /data-ml-theme="paper"\] #passages \.passage \.ConveniencestoreGoodsClass > div\s*\{[^}]*color:\s*var\(--mln-paper-goods-ink\)/s,
    "纸灯浅色主题下，原版优化便利店的深底商品卡必须恢复浅字，不能继承深墨正文色");
  assert.doesNotMatch(css, /data-ml-theme="paper"\] #passages \.passage :is\([^)]*traitList \.trait/s,
    "纸灯下不得把 .traitList .trait 统一写浅字：基础游戏特质卡只有边框没有背景，浅底浅字会看不清");
  assert.match(css, /data-ml-theme="paper"\] #passages \.passage \.ConveniencestoreGoodsClass > div \.black\s*\{[^}]*color:\s*var\(--mln-paper-goods-ink\)/s,
    "便利店深色卡内的 .black 说明文字也必须回到浅字");
  assert.match(css, /:not\(\[data-ml-theme="paper"\]\) #customOverlayContent \.black\s*\{[^}]*var\(--mln-text\)/s,
    "非纸灯主题下，第三方浮窗里的 .black 说明文字必须改成当前主题正文色，避免黑底黑字");
  assert.match(css, /data-ml-theme="paper"\] #passages \.passage \.ConveniencestoreGoodsClass > div \.gold\s*\{[^}]*var\(--gold/s,
    "深色卡片内的 .gold 语义色必须回到原生亮色，不能被纸灯深金覆盖");
  assert.match(nativeCss, /data-ml-theme="paper"\] #passages \.passage > :not\(#phone-wrapper\) \.teal\s*\{[^}]*#0E5F5F/s);
  assert.match(nativeCss, /data-ml-theme="paper"\] #startCaption \.gold\s*\{[^}]*#6F5210/s);
  assert.match(nativeCss, /data-ml-theme="paper"\] #startCaption \.link-external\s*\{[^}]*#2C4F85/s);
  assert.match(nativeCss, /data-ml-theme="paper"\] #ui-bar a\.link-external\s*\{[^}]*#2C4F85/s);
  assert.match(nativeCss, /data-ml-theme="paper"\] #menu a\s*\{[^}]*var\(--mln-text\)/s);
  assert.match(nativeCss, /data-ml-theme="paper"\] #ui-bar \.macro-button\s*\{[^}]*background:\s*var\(--mln-surface-2\)/s);
  assert.ok(nativeCss.includes('.gold { color: #6F5210; }'));
  assert.ok(nativeCss.includes('.linkBlue { color: #2C4F85; }'));
  assert.ok(nativeCss.includes('a.link-external { color: #2C4F85; }'));
  assert.ok(nativeCss.includes('#customOverlay:not([data-mln-ce="1"]):not([data-overlay="modloader"]):not(:has('));
  assert.match(nativeCss, /data-ml-theme="fog"\] #history-backward/);
  assert.match(nativeCss, /data-ml-theme="school"\] #history-backward/);
  assert.match(nativeCss, /data-ml-theme="fog"\] #passages \.passage > :not\(#phone-wrapper\) \.red\s*\{[^}]*#E39A8A/s);
  assert.match(nativeCss, /data-ml-theme="school"\] #passages \.passage > :not\(#phone-wrapper\) \.red\s*\{[^}]*#D9917F/s);
  assert.match(nativeCss, /data-ml-theme="fog"\] #gameVersionDisplay/);
  assert.match(nativeCss, /data-ml-theme="school"\] #gameVersionDisplay/);
  assert.match(nativeCss, /data-ml-theme="paper"\] #gameVersionDisplay/);
  assert.match(index, /"ml-seg--themes"/);
  assert.match(css, /\.ml-seg--themes\s*\{[^}]*grid-template-columns:\s*repeat\(3/s);
});

test("主题预览卡：9 套场景、当前选中态与切换过场", () => {
  assert.match(index, /ml-theme-tile/);
  assert.match(index, /ml-theme-scene/);
  assert.match(index, /data-theme-preview/);
  assert.match(index, /ml-theme-wash/);
  for (const theme of coreModule.THEMES) {
    const meta = coreModule.themeMeta(theme);
    assert.equal(meta.preview, theme, theme + " 预览 id 必须与主题 id 对齐");
    assert.match(css, new RegExp('data-theme-preview="' + meta.preview + '"'), theme + " 缺少专属场景");
  }
  assert.match(css, /\.ml-theme-tile\[aria-checked="true"\]/);
  assert.match(css, /--ml-pv-accent/);
  assert.match(css, /\.ml-theme-wash\s*\{[^}]*z-index:\s*0/s);
  assert.match(fx, /@keyframes ml-theme-wash/);
  assert.match(fx, /\.ml-theme-wash\.is-on[^}]*animation/);
  assert.match(fx, /prefers-reduced-motion[\s\S]*ml-theme-wash/);
});

test("render.js：apiVersion 守卫、无定时轮询、销毁解绑齐全", () => {
  assert.match(index, /apiVersion !== 1/);
  assert.ok(!/setInterval/.test(index), "不允许常驻轮询");
  for (const ev of ["passageend", "resize", "keydown", "pointerdown"]) {
    assert.ok(index.includes(ev), "缺少 " + ev + " 监听");
  }
  assert.ok(/removeEventListener/.test(index));
  assert.ok(/removeChild/.test(index));
  assert.match(index, /window\.MapleLanternDecoPanel[\s\S]{0,200}destroy/);
  assert.equal((index.match(/window\.MapleLantern = \{/g) || []).length, 1);
});

test("只读：代码里没有对 State.variables 的赋值表达式", () => {
  const bad = /State\.variables\s*[\.\[]\s*[A-Za-z_$][\w$]*\s*[+\-*/]?=([^=]|$)/g;
  assert.equal((index.match(bad) || []).length, 0, "出现 State.variables 写入");
  assert.ok(!/State\.variables\s*=(?!=)/.test(index));
});

test("层叠：z-index 89900 低于 SugarCube 浮层（100000）", () => {
  assert.match(css, /z-index: 89900/);
  assert.ok(89900 < 100000 && 89900 > 10000);
});

test("原型：先 CSS 后脚本，core 先于 render", () => {
  const link = html.indexOf("../src/style.css");
  const fxLink = html.indexOf("../src/effects.css");
  const c = html.indexOf("../src/core.js");
  const i = html.indexOf("../src/render.js");
  assert.ok(link > 0 && fxLink > link && c > fxLink && i > c, "加载顺序必须是 css -> effects -> core -> render");
});

test("体积预算：UI 包源码应远小于 1MB", () => {
  for (const f of ["core.js", "maplelantern-native.js", "render.js", "style.css", "maplelantern-native.css", "effects.css", "boot.json"]) {
    const size = fs.statSync(path.join(SRC, f)).size;
    /* 1.4.20：原生层新增手机窄屏安全网格与 numberStepper 还原，CSS 从约 204KB
       增至约 207KB；上限随实现上调到 220KB，仍远低于 1MB。
       1.5.14：衣柜衣物行卡化（图标归位 + 行内 body + 动作按钮隔离），CSS 从 236KB
       增至 239KB；上限随实现上调到 244KB，仍远低于 1MB。
       1.6.5：商店分页容器换行 + 按钮禁竖排 + 高权重重置，CSS 增至约 245KB；
       上限随实现上调到 252KB，仍远低于 1MB。
       1.7.6：CE 通用按钮排除 numberStepper（修手机端箭头错位），增至约 252.1KB；
       上限随实现上调到 253KB，仍远低于 1MB。
       1.7.8：删掉从未生效的侧栏漂移动画声明（被 background !important 压死）。
       此时 253KB 只剩 1B 余量，任何注释都会破，故上调到 256KB 留出可读的注释空间。
       1.7.9：商店 .filters-div/.options-div 与颜色弹窗此前完全没被接管，补主题底、
       控件底与配色按钮，CSS 增至约 255.4KB；256KB 只剩 593B，故上调到 288KB。
       1.8.11：新增战斗动作两列与超市头部排除，LF 约 283KB、Windows CRLF 约
       289KB，已越过 288KB；上调到 292KB，CRLF 口径仍留 3KB 余量。
       1.8.12：超市顶栏单行重建（媒体查询）+ 卡片规则改认 data-ml-option，
       LF 约 286.0KB、Windows CRLF 约 292.4KB —— 292KB 门禁被 CRLF 口径顶破，
       上调到 296KB，CRLF 仍留 3.6KB 余量。
       1.9.0：作弊面板接主题（底色/标题条/按钮/页签），CRLF 增至 303.3KB，
       越过 296KB；上调到 300KB，仍远低于 1MB，且给后续注释留 3.9KB。
       1.9.14：额外状态行兼容（:has 选择器 + 标签省略 + 读数间距），CRLF 增至
       300.9KB，300KB 门禁被顶破 899B；上调到 304KB，仍留 3.2KB 注释空间。
       1.9.16：四类手机反馈修复（选项卡/战斗几何随字号、三行状态标签、CE
       步进器还原），CRLF 增至 304.5KB，越过 304KB；上调到 306KB。
       2.0.0：0.5.14 适配（筛选下拉/面板/搜索/分页、衣柜分类页签/固定行/衣物套、
       衣物行菜单占位），CRLF 约 323KB；上调到 324KB，仍远低于 1MB。
       2.0.1：作弊面板转化页修复（grid 节卡、动作竖线保留、numberStepper
       字号/对比度/左分隔线恢复），CRLF 增至约 327.6KB；上调到 330KB，仍远低于 1MB。
       2.0.4：选项加成提示卡、战斗继续主按钮/悬浮拖动与移动端面板兜底，
       CRLF 增至约 335KB；上调到 336KB，仍远低于 1MB。
       2.0.5：悬浮继续按钮默认收紧宽度并加宽高滑杆，CRLF 小幅增长；
       上调到 340KB，仍远低于 1MB。
       2.0.6：日常快捷按钮 + 共用拖拽/尺寸/关闭角标，CRLF 增至约 348KB；
       上调到 352KB，仍远低于 1MB。 */
    assert.ok(size < 352 * 1024, f + " 过大: " + size);
  }
  assert.ok(core.length > 1000 && index.length > 1000 && native.length > 1000);
});


test("1.1.22：第三方联动只读摘要 + 独立设置入口", () => {
  assert.match(index, /function renderBridge\(/);
  assert.match(index, /data-ml-bridge/);
  assert.match(index, /function openThirdParty\(/);
  assert.match(css, /#ml-root \.ml-btn\.ml-bridge-open \{/);
  assert.match(css, /min-height: 44px;/);
  assert.doesNotMatch(index, /State\.variables\s*\.\s*Dynamicest|State\.variables\s*\.\s*foreground_image1\s*=/, "只能读第三方状态，不能写");
});

test("1.1.21：弹层容器的层级必须低于 Dynamicest 浮动提醒", () => {
  const blocks = [...nativeCss.matchAll(/html\[data-ml-native="on"\] #customOverlayContainer[^{]*\{[^}]*\}/g)].map((m) => m[0]);
  const block = blocks.find((b) => /z-index:\s*1000\b/.test(b));
  assert.ok(block, "必须存在 #customOverlayContainer 的 1000 层级规则");
  assert.match(block, /z-index:\s*1000\b/,
    "弹层容器不能高于 Dynamicest 的 #display-dynamicest（1001），否则提醒会被全屏遮罩盖住");
  assert.doesNotMatch(block, /z-index:\s*1200\b/);
  assert.match(nativeCss, /z-index:\s*1201/,
    "弹层内容自身仍要在容器内保持在遮罩之上");
});

test("原生样式：所有规则都以原生开启/让位属性为前导，且不动 #ml-root", () => {
  const selectors = strip(nativeCss).match(/[^{}]+(?=\{)/g) || [];
  for (const raw of selectors) {
    const sel = raw.trim();
    if (!sel || sel.startsWith("@") || /^\d+%$/.test(sel) || /^(from|to)$/.test(sel)) { continue; }
    assert.ok(/^html\[data-ml-native="(on|off)"\]/.test(sel), "未作用域的原生选择器: " + sel);
    assert.ok(!sel.includes("#ml-root"), "原生层不应命中浮卡: " + sel);
  }
  assert.match(nativeCss, /#statmeters > div\[id\$="caption"\]::after/);
  assert.match(nativeCss, /content: attr\(data-ml-readout\)/);
  assert.match(nativeCss, /a\.link-internal\.macro-link/);
  assert.match(nativeCss, /\.settingsToggleItem/);
  assert.match(nativeCss, /appearance: none !important/);
  assert.match(nativeCss, /@media \(prefers-reduced-motion: reduce\)/);
});

test("第三方美化页：入口不再被跳过，默认不套原生层，设置页有启用开关", () => {
  assert.ok(!native.includes("if (thirdPartyOverlay(overlay)) { return; }"),
    "入口插入不得再被第三方检测直接拦住");
  assert.match(native, /thirdPartyNative/);
  assert.match(native, /data-ml-thirdparty/);
  assert.match(nativeCss, /html\[data-ml-native="off"\] \.ml-native-entry/,
    "原生层关闭时入口必须有可用的基础样式");
  assert.match(core, /thirdPartyNative: false/);
  assert.match(core, /"settings\.thirdPartyNative"/);
  assert.match(index, /switchControl\("thirdPartyNative"/);
});

test("原生脚本：只读标记、无轮询、恒按开关挂载与幂等入口", () => {
  assert.match(native, /data-ml-native/);
  assert.match(native, /data-ml-stat-card/);
  assert.match(native, /data-ml-value/);
  assert.match(native, /data-ml-entry/);
  assert.match(native, /fitSidebarLabels/);
  assert.match(native, /data-ml-label/);
  assert.match(native, /apiVersion !== 1/);
  assert.ok(!/setInterval/.test(native), "原生层不允许常驻轮询");
  assert.match(native, /requestAnimationFrame/);
  assert.match(native, /passageend/);
  assert.ok(native.includes('data-ml-entry="panel"'));
  assert.ok(native.includes("querySelector"));
  assert.ok(!/State\.variables\s*[.\[]\s*[A-Za-z_$][\w$]*\s*[+\-*/]?=([^=]|$)/g.test(native));
});

test("1.1.8：正文选项按压、图标同卡、六主题整页背景与宿主不再关层", () => {  assert.ok(index.includes('.ml-option-group,a.link-internal.macro-link[data-ml-option=\\"1\\"]'),
    "正文选项必须进入 PRESS_SELECTOR");
  assert.match(index, /mln-press-ring/);
  assert.match(index, /mln-is-pressed/);
  assert.match(nativeCss, /\.ml-option-group > img\.icon/);
  assert.match(nativeCss, /grid-template-columns: 28px minmax\(0, 1fr\)/);
  assert.match(nativeCss, /\.mln-press-ring/);
  assert.match(fx, /@keyframes mln-press-ripple/);
  assert.match(nativeCss, /html\[data-ml-native="on"\] body\s*\{[\s\S]*?background-color: transparent !important/);
  assert.match(nativeCss, /html\[data-ml-native="on"\]\s*\{[\s\S]*?background-image:\s*radial-gradient\(132% 92% at 50% -14%[\s\S]*?var\(--mln-page-texture\) !important/);
  assert.match(nativeCss, /background-attachment: fixed/);
  /* 1.3.5：星空页底从 87 层压到 ≤9 层，逐点星层交给天空层的平铺星尘。 */
  const starBlock = nativeCss.match(/html\[data-ml-native="on"\]\[data-ml-theme="star"\]\s*\{([\s\S]*?)\n\}/);
  assert.ok(starBlock, "星空主题变量块缺失");
  const pageStart = starBlock[1].indexOf("--mln-page-texture:");
  assert.ok(pageStart >= 0, "星空主题必须有 page texture");
  const pageTexture = starBlock[1].slice(pageStart);
  assert.ok((pageTexture.match(/gradient\(/g) || []).length <= 9,
    "星空 page texture 必须压到 9 层以内");
  assert.ok(!/radial-gradient\(3\.2px 3\.2px at 33% 15%/.test(pageTexture),
    "旧的 78 颗逐点星层必须移除");
  assert.match(nativeCss, /br:has\(\+ a\.macro-link\)/);
  assert.ok(native.includes("var on = state.settings.native !== false;"),
    "检测到 DoLGameUI 不能把本包原生层整层关掉");
  assert.ok(!native.includes("state.settings.native !== false && !state.host"));
});

test("1.1.9：Android 真实 DOM 兜底——晚替换链接重组、CE 不超视口、无 :has/color-mix 也能生效", () => {
  /* 选项：链接类名不保真、链接晚于图标重建时仍要回到同一张卡。 */
  assert.match(native, /a\.link-internal\.macro-link, a\.macro-link, a\.link-internal/);
  assert.match(native, /function repairGroups\(/);
  assert.match(native, /MutationObserver/);
  /* 1.1.11：补扫由固定 10 拍改为“连续两拍无变化即停”，晚到节点由 observer 兜底。
     1.5.3 性能收口：长页分批渲染只处理新增节点，稳定页直接早退。 */
  assert.match(native, /function scopedLinks\(/);
  assert.match(native, /state\.packStable && !dirty/);
  assert.match(native, /state\.stableTicks < 2/);
  assert.match(native, /img\.icon, \.icon, \.icon-container, br/);
  /* CE：不依赖 :has() 的实体规则 + 视口硬约束 + 箭头回缩。 */
  assert.match(nativeCss, /#customOverlay #cheat_extended_options/);
  assert.doesNotMatch(nativeCss, /#customOverlay:has\(#cheat_extended_options/,
    "CE 关键规则不得依赖 :has()（Android WebView 可能整条丢弃）");
  assert.match(nativeCss, /max-width: calc\(100vw - 16px\) !important/);
  assert.match(nativeCss, /grid-template-columns: minmax\(0, 1fr\) !important/);
  assert.doesNotMatch(native, /data-mln-ce-two-level/,
    "页签是否两行交还原版，不再写两层页签标记");
  assert.doesNotMatch(native, /var tabOverflow = tabs\.scrollWidth/,
    "页签不再由灯台横向滚动接管");
  assert.match(native, /normalizeCheatLayout/);
  assert.doesNotMatch(native, /imp\(btn, "width", "34px"\)/,
    "箭头按钮的固定宽交还原版，灯台不再写 inline 尺寸");
  /* CE 面板是点开 OPTIONS 后异步挂载的，必须单独观察 #customOverlay；否则
     data-mln-ce 属性设不上，CSS 让位规则全部失效。 */
  assert.match(native, /function watchOverlay\(/);
  assert.match(native, /overlayObserver/);
  assert.match(native, /CE-close-btn/);
  assert.match(native, /\.CE-close-btn,\s*\.customOverlayClose/,
    "关闭兜底必须同时识别 CE 与原版关闭键");
  assert.doesNotMatch(native, /setImp\(closeBtn, "right", "32px"\)/,
    "关闭按钮的尺寸与位置交还原版，不再写 inline");
  assert.doesNotMatch(native, /setImp\(closeBtn, "width", "44px"\)/,
    "触控区不再放大到 44px");
  assert.match(native, /addEventListener\("click", onCeCloseClick, false\)/,
    "关闭兜底必须走冒泡，保证原生 onclick 先执行");
  assert.doesNotMatch(native, /function ceCloseButton\(ev\)/,
    "不得再按坐标接管关闭键");
  assert.doesNotMatch(native, /function closeCePanel/,
    "不得再用灯台关闭链路替换原生/CE handler");
  assert.doesNotMatch(nativeCss, /#customOverlayTitle \.CE-close-btn[\s\S]{0,420}right: 32px !important/,
    "CSS 兜底也不得再改关闭按钮位置，交给原版 right:12px");
  assert.match(nativeCss, /#story\[data-mln-ce-open="1"\][\s\S]{0,160}z-index: 90005 !important/,
    "CE 打开时必须把 #story 抬到 #ui-bar 与 #ml-root 之上");
  assert.match(nativeCss, /#story\[data-mln-ce-open="1"\][\s\S]{0,500}filter: none !important/,
    "gateBlur 的 filter 会给 #story 造 containing block，CE 打开时必须摘掉");
  assert.match(nativeCss, /#story\[data-mln-ce-open="1"\][\s\S]{0,500}transform: none !important/,
    "任何 transform 同样会把 fixed 容器锁回 #story");
  assert.match(nativeCss, /#customOverlay\[data-mln-ce="1"\]\s*\{[\s\S]{0,260}left: 8px !important/,
    "CE 面板四边各留 8px：盖住侧栏又不越过视口");
  assert.match(nativeCss, /#customOverlayContainer\[data-mln-ce-host="1"\]\s*\{[\s\S]{0,120}position: fixed !important/,
    "CE 容器必须回到全视口 fixed，才能按视口铺满");
  /* 图标与链接被拆散时，还要能从图标向后接回最近链接，并持续补扫数秒。 */
  assert.match(native, /function adoptOrphanIcons\(/);
  assert.match(native, /state\.sweep/);
  /* 状态条与传送列表都可能是 grid：靠“纯箭头按钮”区分，避免把状态条压成一列。 */
  assert.doesNotMatch(native, /arrowButton/,
    "箭头按钮识别随 inline 改写一起移除，按钮几何交还原版");
  /* 选项卡片间距收紧到 3px，避免“图标卡外 + 空行”撑出的大段间隔。 */
  assert.match(nativeCss,
    /min-height:\s*calc\(19px \+ 25px \* var\(--mlc-font-scale, 1\)\);[\s\S]{0,120}margin:\s*calc\(1px \+ 2px \* var\(--mlc-font-scale, 1\)\) 0 !important/,
    "1.9.16 起分组卡片的纵向外边距跟随字号滑杆，不再固定 3px");
  /* color-mix 前必须有 rgba 兜底，旧 WebView 才不是一整块实色。 */
  assert.match(nativeCss, /background-color: rgba\(23, 20, 14, \.62\);\s*\n\s*background-color: color-mix/);
  assert.match(nativeCss, /--mln-halo: rgba\(232, 194, 122, \.28\)/);
});

test("CE 页签与关闭按钮不再被灯台 inline 改写", () => {
  /* 页签尺寸、两行/一行、横向滚动全部交还原版；关闭按钮也不再标记/接管。 */
  assert.doesNotMatch(native, /setAttribute\("data-mln-tab", "1"\)/,
    "页签不再由灯台标记并改写尺寸");
  assert.doesNotMatch(native, /setAttribute\("data-mln-close", "1"\)/,
    "关闭按钮交还原版/CE 自己，不得再打灯台标记");
  assert.doesNotMatch(native, /getAttribute\("data-mln-tab"\) \|\| btn\.getAttribute/,
    "内容按钮循环不再需要页签跳过逻辑");
  /* 组前后空 <p> 必须双向清理且不得删掉含图标的段落（与 CE 无关，保留）。 */
  assert.match(native, /var after = wrap\.nextSibling/);
  assert.match(native, /querySelector\("img\.icon, \.icon-container, a\.link-internal, a\.macro-link"\)/);
});

test("CE 普通按钮与箭头按钮全部交还原版", () => {
  /* 灯台不再对 CE 内容区任何按钮写 inline 字号/内边距/最小高/固定宽，
     全部由 CE 与原版 CSS 决定。 */
  assert.doesNotMatch(native, /imp\(btn, "min-height", "32px"\)/,
    "普通按钮不得再被统一强制 32px 最小高");
  assert.doesNotMatch(native, /imp\(btn, "padding", "3px 7px"\)/,
    "普通按钮不得再被强制 3px 7px 内边距");
  assert.doesNotMatch(native, /imp\(btn, "font-size", "13px"\)/,
    "普通按钮不得再被强制 13px 字号");
  assert.doesNotMatch(native, /imp\(btn, "width", "34px"\)/,
    "纯箭头按钮的 34px 固定宽也交还原版");
});

test("1.3.8：孩子详情沿用原版正文色，不再继承主题的青蓝", () => {
  assert.match(
    nativeCss,
    /html\[data-ml-native="on"\] #passages \.passage \.childDetails\s*\{[^}]*color:\s*var\(--100,\s*#eee\)/,
    "childDetails 必须恢复原版 --100 正文色"
  );
  assert.doesNotMatch(
    nativeCss,
    /html\[data-ml-native="on"\] #passages \.passage \.childDetails\s*\{[^}]*var\(--mln-text\)/,
    "childDetails 不得再被主题正文色接管"
  );
});

test("1.3.7：手机面板滚动期间摘掉 backdrop-filter，停止 160ms 后恢复", () => {
  assert.match(css, /@media \(max-width: 899px\)\s*\{[\s\S]{0,900}?#ml-root \.ml-panel\[data-scrolling="1"\][\s\S]{0,400}?backdrop-filter:\s*none !important/,
    "手机端必须有滚动期间关闭面板模糊的规则");
  assert.match(index, /function markPanelScrolling\(\)/,
    "render.js 必须集中处理面板滚动状态");
  assert.match(index, /addEventListener\("scroll", markPanelScrolling, \{ passive: true \}\)/,
    "面板与页面滚动监听必须 passive");
  assert.match(index, /data-scrolling/);
  assert.match(index, /setTimeout\(function \(\) \{[\s\S]{0,140}?removeAttribute\("data-scrolling"\)/,
    "停止滚动后必须恢复模糊");
  assert.match(index, /panelBody\.removeEventListener\("scroll", markPanelScrolling\)/,
    "销毁时必须解绑面板 body 的滚动监听（监听挂在面板 body，不是 doc.body）");
  assert.match(index, /window\.removeEventListener\("scroll", markPanelScrolling\)/,
    "销毁时必须解绑 window 滚动监听");
});

test("effects.css：动效令牌/keyframes/工具类独立分区，组件文件不再内联 keyframes", () => {
  for (const name of ["ml-breathe", "ml-hairline", "ml-panel-ambient",
    "ml-pane-in", "ml-ring-breathe", "ml-press-ripple", "mln-bar-drift",
    "mln-overlay-in", "mln-stat-row-in", "mln-press-ripple",
    "ml-ambient-drift", "ml-dust-drift", "ml-scan-sweep", "ml-star-twinkle",
    "ml-fog-band", "ml-paper-fiber", "ml-ink-ripple", "ml-static-flicker", "ml-ember-pulse", "ml-fog-breathe", "ml-star-meteor", "ml-head-sweep"]) {
    assert.match(fx, new RegExp("@keyframes " + name + "\\s*\\{"), name + " 必须在 effects.css");
  }
  assert.doesNotMatch(css, /@keyframes\s+(ml|mln)-/, "style.css 不应再内联动效 keyframes");
  assert.doesNotMatch(nativeCss, /@keyframes\s+(ml|mln)-/, "native.css 不应再内联动效 keyframes");
  assert.match(fx, /--ml-fx-dur-pane:/);
  assert.match(fx, /--ml-fx-dur-ripple:/);
  assert.match(fx, /--ml-fx-ease-out:/);
  for (const cls of ["ml-fx-pane", "ml-fx-hairline", "ml-fx-breathe", "ml-fx-drift"]) {
    assert.match(fx, new RegExp("#ml-root \\." + cls), cls + " 必须作为可复用工具类存在");
  }
});

test("主题环境层：9 主题独立粒子参数、8 颗粒子、天空层、中央留空与三层关断", () => {
  for (const theme of ["auto", "cyberpunk", "amber", "jade", "star", "fog", "school", "paper", "grass"]) {
    assert.match(fx, new RegExp('#ml-root\\[data-theme="' + theme + '"\\][\\s\\S]{0,180}--ml-fx-ambient-a'),
      "缺少环境粒子变量: " + theme);
  }
  assert.match(fx, /#ml-root \.ml-ambient\s*\{[^}]*z-index:\s*0[^}]*pointer-events:\s*none[^}]*contain:\s*layout paint style/s,
    "环境层必须在 root 底层、不可点击且开启 containment");
  assert.match(fx, /#ml-root \.ml-ambient__wisp:nth-child\(8\)/,
    "桌面必须保留 8 颗粒子锚点");
  assert.match(fx, /#ml-root \.ml-ambient__veil\s*\{[^}]*pointer-events:\s*none[^}]*animation:\s*ml-veil-flow/s,
    "整幅慢流层必须存在、不可点击且只跑 transform 动画");
  assert.match(fx, /@keyframes ml-veil-flow\s*\{/, "慢流层必须有 keyframes");
  assert.match(fx, /#ml-root \.ml-ambient__sky\s*\{[^}]*z-index:\s*0[^}]*pointer-events:\s*none[^}]*opacity:\s*var\(--ml-sky-opacity/s,
    "天空层必须在 root 底层、不可点击且可独立调亮");
  assert.match(fx, /#ml-root \.ml-ambient__sky::before[\s\S]*?animation:\s*ml-sky-glow/s,
    "天空层必须有会漂移的天光底");
  assert.match(fx, /#ml-root \.ml-ambient__sky::after[\s\S]*?animation:\s*ml-sky-ribbon/s,
    "天空层必须有第二条极光/光带，不能只靠静态渐变");
  assert.match(fx, /@keyframes ml-sky-glow\s*\{/, "天光底必须有 keyframes");
  assert.match(fx, /@keyframes ml-sky-ribbon\s*\{/, "极光带必须有 keyframes");
  for (const theme of ["auto", "cyberpunk", "amber", "jade", "star", "fog", "school", "paper", "grass"]) {
    assert.match(fx, new RegExp('#ml-root\\[data-theme="' + theme + '"\\][\\s\\S]{0,620}--ml-sky-a'),
      "缺少主题天空变量: " + theme);
  }
  const starVar = fx.match(/--ml-sky-stars:\s*([\s\S]*?);/);
  assert.ok(starVar && (starVar[1].match(/radial-gradient/g) || []).length >= 10,
    "星空主题必须有一层独立星点，且不少于 10 颗");
  for (const phase of ["dawn", "day", "dusk", "night"]) {
    assert.match(fx, new RegExp('#ml-root\\[data-theme="auto"\\]\\[data-phase="' + phase + '"\\][\\s\\S]{0,260}--ml-sky-a'),
      "auto 的天空色必须跟随游戏时段: " + phase);
  }
  for (const theme of ["auto", "cyberpunk", "amber", "jade", "star", "fog", "school", "paper", "grass"]) {
    assert.match(fx, new RegExp('#ml-root\\[data-theme="' + theme + '"\\][\\s\\S]{0,520}--ml-veil-a'),
      "缺少主题慢流变量: " + theme);
  }
  assert.match(fx, /#ml-root\[data-theme="auto"\][\s\S]{0,600}--ml-fx-ambient-opacity:\s*\.(?:7|8|9)/,
    "auto 主题必须提亮到 0.7 以上，默认主题不能看不见");
  assert.match(fx, /#ml-root\[data-theme="fog"\][\s\S]{0,600}--ml-fx-ambient-opacity:\s*1;/,
    "雾港必须是最强的 1.0 环境层");
  for (const phase of ["dawn", "day", "dusk", "night"]) {
    assert.match(fx, new RegExp('#ml-root\\[data-theme="auto"\\]\\[data-phase="' + phase + '"\\]'),
      "auto 必须按游戏时段换环境色: " + phase);
  }
  assert.match(fx, /#ml-root\[data-theme="auto"\] \.ml-ambient::after/,
    "auto 必须有一条会移动的天光带，不能只靠静态渐变");
  assert.match(fx, /#ml-root\[data-theme="auto"\] \.ml-ambient::before[\s\S]{0,520}var\(--ml-sky-a/,
    "auto 地平光必须吃 data-phase 天空变量，夜里不能留固定暖橙");
  assert.match(fx, /#ml-root\[data-theme="auto"\] \.ml-ambient::after[\s\S]{0,900}var\(--ml-sky-c/,
    "auto 天光带必须吃 data-phase 天空变量，白天/夜晚要换色");
  assert.match(fx, /@keyframes ml-sky-band\s*\{/, "天光带必须有 keyframes");
  assert.match(index, /els\.root\.setAttribute\("data-phase", phase\)/,
    "render 必须把游戏时段挂到根节点，否则 CSS 分时段配色永远不生效");
  assert.match(fx, /animation:\s*ml-star-meteor 12s/, "流星频率必须提升到 12s 一级");
  assert.match(fx, /@media \(max-width:\s*600px\)[\s\S]*?\.ml-ambient__wisp:nth-child\(n \+ 3\)\s*\{[^}]*display:\s*none/s,
    "≤600px 必须减到 2 颗，避免手机 GPU 过载");
  assert.match(fx, /#ml-root\[data-motion="off"\] \.ml-ambient[\s\S]*?display:\s*none !important/s,
    "玩家关动效时环境层必须整层隐藏，不能留下静态雾团");
  assert.match(fx, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.ml-ambient\s*\{[^}]*display:\s*none !important/s,
    "系统减少动态时环境层必须整层隐藏");
  assert.match(fx, /html\[data-dol-midnight\]:not\(\[data-dgu-visualMotion\]\) #ml-root \.ml-ambient/,
    "宿主关闭动效时环境层必须跟随关断");
  assert.match(fx, /#ml-root\[data-open="1"\] \.ml-ambient\s*\{[^}]*calc\(var\(--ml-fx-ambient-opacity[^}]*\.55\)/s,
    "面板打开时环境层必须降亮到 55%，把注意力收回面板");
  assert.match(fx, /#ml-root\[data-theme="star"\] \.ml-ambient::after/, "星空必须有低频流星层");
  assert.match(fx, /@keyframes ml-star-meteor/, "流星必须有 keyframes");
  assert.match(fx, /#ml-root \.ml-head::after/, "面板标题栏必须有一次性扫光层");
  assert.match(fx, /@keyframes ml-head-sweep/, "面板扫光必须有 keyframes");
  assert.match(css, /#ml-root\[data-open="1"\] \.ml-head::after[\s\S]*?animation:\s*ml-head-sweep/s,
    "面板打开时必须触发一次性扫光");
  assert.match(fx, /html\[data-ml-motion="off"\] #ml-root \.ml-head::after[\s\S]*?animation:\s*none !important/s,
    "宿主关闭动效时扫光必须关断");
  assert.match(fx, /#ml-root\[data-theme="fog"\] \.ml-ambient::after/, "雾港必须有第二层呼吸雾带");
  assert.match(fx, /@keyframes ml-fog-breathe/, "雾港呼吸雾带必须有 keyframes");
  assert.match(index, /"ml-ambient"/);
  assert.match(index, /"ml-ambient__wisp"/);
  assert.match(index, /"ml-ambient__veil"/);
  assert.match(index, /jitterAmbient\(ambient\)[\s\S]{0,180}"ml-ambient__veil"/,
    "慢流层必须在粒子抖动之后追加，不能改变 1~8 号粒子的锚点");
  assert.match(index, /jitterAmbient\(ambient\)[\s\S]{0,320}"ml-ambient__veil"[\s\S]{0,240}"ml-ambient__sky"/,
    "天空层必须在慢流层之后追加，不能改变 1~8 号粒子与 veil 的顺序");
  assert.match(index, /jitterAmbient\(ambient\)/, "每次挂载必须做一次边缘随机抖动，避免雾团固定不动");
  assert.match(index, /--ml-wisp-delay/, "随机抖动必须写入粒子相位变量");
  assert.match(index, /els\.ambient\.hidden = !state\.settings\.motion/,
    "动效关闭时环境层必须从渲染树移除");
});

test("1.3.5：手机端降载、星空页底瘦身与 CE 模糊下调", () => {
  assert.match(fx, /--ml-sky-dust:[\s\S]{0,320}repeat/s,
    "星空星尘必须走平铺层，不能逐颗铺几十层");
  assert.match(fx, /#ml-root \.ml-ambient__sky\s*\{[^}]*background:\s*var\(--ml-sky-dust, none\)/s,
    "天空层必须消费平铺星尘变量");
  assert.match(fx, /@media \(max-width:\s*600px\)[\s\S]*?#ml-root \.ml-ambient,\s*\n?\s*#ml-root \.ml-ambient \*[\s\S]{0,180}animation:\s*none/s,
    "手机端环境层必须整体静态，不能留持续重绘");
  assert.match(fx, /@media \(max-width:\s*600px\)[\s\S]*?data-open="1"\] \.ml-ambient\s*\{[^}]*display:\s*none/s,
    "手机端面板打开时必须停止绘制环境层");
  assert.match(fx, /@media \(max-width:\s*600px\)[\s\S]*?\.ml-ambient__wisp:nth-child\(n \+ 3\)/s,
    "手机端只留 2 颗粒子");
  assert.match(fx, /@media \(max-width:\s*600px\)[\s\S]*?\.ml-ambient__veil\s*\{[^}]*display:\s*none/s,
    "手机端必须隐藏整幅 veil 层，天空层保留静态星场");
  assert.match(fx, /@media \(max-width:\s*600px\)[\s\S]*?\.ml-ambient::before[\s\S]{0,80}?\.ml-ambient::after\s*\{[^}]*display:\s*none/s,
    "手机端必须隐藏环境层两条主题光带伪元素");
  assert.match(nativeCss, /#customOverlay \.dol-shadow[\s\S]{0,400}backdrop-filter:\s*blur\(6px\)/,
    "CE 面板模糊必须从 10px 收到 6px");
  assert.match(index, /innerWidth\s*<=\s*899[\s\S]{0,120}Math\.min\(blur,\s*12\)/,
    "手机/平板端面板模糊必须封顶 12px");
});

test("effects.css：组件引用的 keyframes/token 全部有定义，且原生 CSS 仍在原型加载链中", () => {
  const cleanFx = strip(fx);
  const keyframes = new Set(Array.from(cleanFx.matchAll(/@keyframes\s+([\w-]+)/g), (m) => m[1]));
  const tokens = new Set(Array.from(cleanFx.matchAll(/(--ml-fx-[\w-]+)\s*:/g), (m) => m[1]));
  for (const file of [strip(css), strip(nativeCss)]) {
    for (const m of file.matchAll(/animation:\s*([\w-]+)/g)) {
      if (m[1] === "none" || m[1] === "var") continue;
      assert.ok(keyframes.has(m[1]), "组件引用了未定义的 keyframe: " + m[1]);
    }
    for (const m of file.matchAll(/var\((--ml-fx-[\w-]+)/g)) {
      assert.ok(tokens.has(m[1]), "组件引用了未定义的动效 token: " + m[1]);
    }
  }
  const nativeLink = html.indexOf("../src/maplelantern-native.css");
  const fxLink = html.indexOf("../src/effects.css");
  assert.ok(nativeLink > 0 && fxLink > nativeLink, "原生 CSS 必须先于 effects.css 加载");
});

test("游戏缩放：原生全屏与面板宽高都消费本地视口变量", () => {
  assert.match(nativeCss, /#customOverlayContainer[^{]*\{[\s\S]{0,400}width:\s*100%\s*!important/s,
    "fixed 弹层容器只吃包含块宽度；100vw 在被缩放祖先里会横向溢出，桌面实测右缘多 320px");
  assert.doesNotMatch(nativeCss, /#customOverlayContainer[^{]*\{[\s\S]{0,400}width:\s*100vw\s*!important/s,
    "容器不得再用 100vw：包含块是 #story 而不是视口");
  assert.match(nativeCss, /#customOverlayContainer[^{]*\{[\s\S]{0,450}height:\s*var\(--ml-vh,\s*100vh\)\s*!important/s,
    "容器高度同理，不能只用 100dvh");
  assert.match(nativeCss, /height:\s*calc\(var\(--ml-vh,\s*100vh\) - 96px\)\s*!important/,
    "原生弹层面板必须按本地视口显式算高，不能用 top+bottom 让缩放祖先把它拉出屏幕");
  assert.match(nativeCss, /bottom:\s*auto\s*!important/,
    "弹层面板底边不得参与定位，否则包含块被内容撑高时会整体下坠");
  assert.ok(nativeCss.includes("calc(var(--ml-vw, 100vw) - 48px)"),
    "原生弹层宽度必须按本地视口收口");
  assert.match(css, /#ml-root \.ml-panel \{[\s\S]{0,260}max-width:\s*calc\(var\(--ml-vw,\s*100vw\) - 32px\)/s,
    "浮动面板在 120% 以上必须收住宽度");
  assert.match(css, /#ml-root \.ml-panel \{[\s\S]{0,300}height:\s*min\(620px,\s*calc\(var\(--ml-vh,\s*100vh\) \* \.7\)\)/s,
    "面板高度按本地视口取 70%，低缩放档不会只剩半屏");
  assert.match(css, /#ml-root\[data-sheet="1"\] \.ml-panel \{[\s\S]{0,220}max-height:\s*calc\(var\(--ml-vh,\s*100vh\) \* \.84\)/s,
    "手机抽屉按本地视口取 84%");
});

test("流体动效：球心原点 / 回弹令牌 / 凝光层 / 后台暂停 / 速度自适应都在链上", () => {
  /* 空间连续：scale 原点是变量，默认仍回到底部中心 */
  assert.match(css, /transform-origin:\s*var\(--ml-origin-x,\s*50%\)\s*var\(--ml-origin-y,\s*100%\)/,
    "面板 transform-origin 必须消费球心变量");
  assert.match(index, /syncPanelOrigin\(\);/, "打开面板必须换算一次原点");
  assert.match(index, /C\.panelOrigin\(box, orb\)/, "原点换算必须走 core 纯函数");
  /* 柔性反馈：按压释放走弹簧曲线，按下单独用短时长 */
  assert.match(fx, /--ml-fx-ease-spring:\s*cubic-bezier\(\.34,\s*1\.56,\s*\.64,\s*1\)/,
    "必须定义过冲回弹曲线");
  assert.match(css, /transition:\s*transform\s+var\(--ml-fx-dur-press[\s\S]{0,80}var\(--ml-fx-ease-spring/s,
    "按钮释放必须使用回弹曲线");
  assert.match(css, /:active,[\s\S]{0,120}\.ml-is-pressed[\s\S]{0,120}transition-duration:\s*\.09s/s,
    "按下必须用更短的时长，不能回弹到按下状态");
  /* 凝光：只换背景附加层，且坐标来自指针变量 */
  assert.match(css, /--ml-panel-sheen:\s*radial-gradient\([^;]*var\(--ml-light-x/s,
    "凝光径向渐变必须收进面板附加层 token");
  assert.match(css, /#ml-root \.ml-panel\[data-light="1"\]\s*\{[^}]*background-image:\s*var\(--ml-panel-sheen\),\s*var\(--ml-tex-panel\)/s,
    "凝光必须是面板背景的附加层");
  assert.match(index, /setAttribute\("data-light", "1"\)/, "指针移动必须点亮凝光");
  assert.match(index, /pointerType === "touch"[\s\S]{0,40}return;/, "触摸端不得启用凝光");
  /* 后台预算 */
  assert.match(css, /#ml-root\[data-paused="1"\][\s\S]{0,200}animation-play-state:\s*paused/s,
    "后台必须暂停动画");
  assert.match(index, /visibilitychange/, "必须监听页面可见性");
  /* 速度自适应与球拖拽 */
  assert.match(css, /transition:\s*opacity \.2s ease, transform var\(--ml-sheet-dur/s,
    "面板位移必须可被 sheet 时长覆盖");
  assert.match(index, /--ml-sheet-dur/, "sheet 释放必须写入速度时长");
  assert.match(index, /function rubber\(/, "球拖拽必须有边缘橡皮筋");
  assert.match(index, /translate3d\(/, "球拖拽必须用 transform 跟手，不逐帧写 left/top");
  assert.match(index, /function closePanel\(reason\)[\s\S]{0,400}syncPanelOrigin\(\)/,
    "关闭前必须按当前高度重算原点");
  assert.match(index, /if \(state\.open\) \{[\s\S]{0,80}syncPanelOrigin\(\)/,
    "resize 后必须重算原点");
  assert.match(css, /#ml-root \.ml-orb \{[\s\S]{0,400}touch-action:\s*none/s,
    "球必须 touch-action:none，否则触摸拖拽被页面滚动掐断");
  assert.match(css, /#ml-root\[data-dragging="1"\] \.ml-orb \{[\s\S]{0,120}will-change:\s*transform/s,
    "拖拽期必须提升为合成层");
});

test("作弊页 numberStepper：原版 32×32 几何不得被灯台 inline 改写", () => {
  /* CE 内容区完全交还原版：灯台不再遍历按钮/子元素写 inline 几何，
     所以 numberStepper 也不需要入口跳过。CSS 兜底规则仍然保留。 */
  assert.doesNotMatch(native, /classList\.contains\("numberStepper"\)/,
    "灯台不再需要跳过 numberStepper —— 它已不写任何 inline 几何");
  assert.doesNotMatch(native, /numberStepperGroup/,
    "子按钮兜底同样移除");
  /* CSS 兜底：非 CE overlay 的所有 numberStepper，而不只是 .settingsGrid。 */
  assert.match(nativeCss, /#customOverlayContent[^}]{0,260}\.numberStepper,\s*[\r\n]+html\[data-ml-native="on"\][^}]{0,260}\.numberStepper:disabled/s,
    "numberStepper 几何规则必须覆盖非 settingsGrid 路径");
  const stepper = nativeCss.match(/\.numberStepper,\r?\n[\s\S]{0,900}?height:\s*32px\s*!important/);
  assert.ok(stepper, "numberStepper 规则块必须存在，且含 32px 高度");
  assert.match(nativeCss, /\.numberStepper,\r?\n[\s\S]{0,900}?padding:\s*0\s*!important/);
  assert.match(nativeCss, /\.numberStepper,\r?\n[\s\S]{0,900}?background-color:\s*transparent\s*!important/);
  assert.match(nativeCss, /\.numberStepper,\r?\n[\s\S]{0,900}?border:\s*0\s*!important/);
  assert.match(nativeCss, /\.numberStepper,\r?\n[\s\S]{0,900}?border-left:\s*1px solid var\(--400/,
    "组内步进按钮必须保留原版左分隔线（首枚由 :first-child 去掉）");
  assert.match(nativeCss, /\.numberStepper,\r?\n[\s\S]{0,900}?color:\s*var\(--000,\s*#eee\)\s*!important/,
    "步进箭头必须取深色条上的亮色，不能继承暗色正文色");
  assert.match(nativeCss, /\.numberStepper,\r?\n[\s\S]{0,900}?font-size:\s*14px\s*!important/,
    "步进按钮字号固定 14px，避免双图标 -12px 负边距粘连");
  assert.match(nativeCss, /\.numberStepper:hover \{[\s\S]{0,180}background-color:\s*rgb\(255 255 255 \/ 8%\)/,
    "hover 不得把箭头按钮涂回卡片底色；保留左分隔线");
});

test("纸灯：左轨时间数字与顶部时钟统一为墨色", () => {
  assert.ok(!/\[data-ml-opt-rail-skin="1"\]\[data-ml-theme="paper"\] #mobileStats \.stat\.time/.test(nativeCss),
    "纸灯时间墨色不得依赖左轨皮肤开关（默认为关，会导致仍用原版浅字）");
  assert.match(nativeCss,
    /\[data-ml-theme="paper"\] #mobileStats \.stat\.time,[\s\S]{0,180}\.stat\.time \.vertical \{[\s\S]{0,180}color:\s*#33291F\s*!important/s,
    "纸灯左轨时间块必须用深墨色");
  assert.match(nativeCss,
    /\[data-ml-theme="paper"\] #mobileStats \.stat\.time \.vertical \{[\s\S]{0,80}color:\s*#261E16/s,
    "纸灯竖排日期必须比正文更深");
  assert.match(nativeCss,
    /\[data-ml-theme="paper"\] #stats \.clockContainer \{[\s\S]{0,120}color:\s*#261E16\s*!important/s,
    "纸灯顶部时钟必须用墨色");
});

test("关闭顶部四格时：手机窄屏仍把金额/时间/日期排进 3×2 网格", () => {
  assert.match(nativeCss,
    /:not\(\[data-ml-opt-stats="1"\]\) #stats#stats \.centered-elements \{[\s\S]{0,360}grid-template-areas:\s*"toggle money time" "toggle day day"/s,
    "关闭四格时也必须给窄屏安全网格");
  assert.match(nativeCss,
    /:not\(\[data-ml-opt-stats="1"\]\) #stats#stats \.clockContainer \{[\s\S]{0,200}transform:\s*none\s*!important/s,
    "时间胶囊必须取消 scale(1.3)，否则会盖到金额上");
  assert.match(nativeCss,
    /:not\(\[data-ml-opt-stats="1"\]\) #stats#stats \.centered-elements > div\[data-ml-chip="money"\]/s,
    "金额格必须显式落在 money 区域");
});

test("B1 正文不再挂入场动画：mln-passage-in / ml-tabline 死 keyframes 已清除", () => {
  assert.doesNotMatch(fx, /@keyframes (mln-passage-in|ml-tabline)\s*\{/);
  assert.doesNotMatch(css + nativeCss, /(mln-passage-in|ml-tabline)/);
});

test("D1 原生按压只缩放不下沉，按压层不被相邻卡片盖住", () => {
  const clean = strip(nativeCss);
  const activeBlocks = Array.from(clean.matchAll(/([^{}]*:active[^{}]*)\{([^{}]*)\}/g));
  assert.ok(activeBlocks.length > 0, "必须存在按压规则");
  for (const [, selector, body] of activeBlocks) {
    assert.doesNotMatch(body, /translateY\(/, "按压规则不得下沉: " + selector.trim());
  }
  assert.match(clean, /\.ml-option-group:active\s*\{[^}]*transform:\s*scale\(\.985\)/s,
    "选项卡片按压必须保留轻微缩放");
  assert.match(clean, /a\.macro-link:active\s*\{[^}]*transform:\s*scale\(\.96\)/s,
    "单行选项按压必须保留轻微缩放");
  assert.match(clean, /\.mln-press-host\s*\{[^}]*z-index:\s*2/s,
    "按压宿主必须抬高，涟漪/阴影不能被下一张卡盖住");
});

test("D2 所有 CSS 的 :active 都不得产生非零 translateY", () => {
  const files = [["style.css", css], ["maplelantern-native.css", nativeCss], ["effects.css", fx], ["custom.css", customCss]];
  for (const [name, source] of files) {
    const clean = strip(source);
    for (const [, selector, body] of clean.matchAll(/([^{}]*:active[^{}]*)\{([^{}]*)\}/g)) {
      for (const [, value] of body.matchAll(/translateY\(([^)]*)\)/g)) {
        assert.match(value.trim(), /^0(?:px|%)?$/, `${name} 的按压规则出现非零下沉: ${selector.trim()} → ${value}`);
      }
    }
  }
});

test("外观自定义：默认关闭按钮底纹时不得给正文内部链接铺底", () => {
  const clean = strip(customCss);
  const rule = clean.match(/html\[data-mlc="on"\](?:\[data-mlc-btn="on"\])? #passages \.passage a\.link-internal:not\(\.macro-link\)\s*\{([^}]*)\}/s);
  assert.ok(rule, "必须存在正文内部链接的自定义样式块");
  assert.match(rule[0], /\[data-mlc-btn="on"\]/, "按钮底纹必须由 data-mlc-btn 门控；默认 btnOn=false 时不能覆盖原链接");
});

test("按压/减少动态效果：普通按钮组不依赖 :is(:has)，第三方 CE 排除单独兜底", () => {
  const clean = strip(nativeCss);
  assert.ok(!clean.includes("html[data-ml-native=\"on\"] :is(#customOverlayContent"),
    "按压规则不得整条依赖 :is(:has)；旧 WebView 会连 #passages 分支一起丢弃");
  assert.match(clean, /html\[data-ml-native="on"\] #passages \.passage > :not\(#phone-wrapper\) button,\s*\nhtml\[data-ml-native="on"\] #passages \.passage > button,/,
    "普通按钮组必须平铺保留，且排除手机壳");
  assert.match(clean, /html\[data-ml-native="on"\] #customOverlayContent:not\(\[data-mln-ce-content="1"\]\):not\(:has\(/,
    "CE 排除组必须单独成组，失效时只让 CE 分支缺席");
});

test("D3 选择器列表不得平铺成员与 :has 成员混排（含 @media / @supports 内部）", () => {
  const clean = strip(nativeCss);
  const splitTop = (s) => {
    const parts = []; let depth = 0, start = 0;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === "(") depth++;
      else if (ch === ")") depth = Math.max(0, depth - 1);
      else if (ch === "," && depth === 0) { parts.push(s.slice(start, i)); start = i + 1; }
    }
    parts.push(s.slice(start));
    return parts;
  };
  const mixed = [];
  /* 旧实现遇到 @media 直接 continue，整个 600px 降级块成了盲区。
     这里递归进入所有 at-rule 的块体，逐层检查选择器列表。 */
  const inspect = (s) => {
    let i = 0;
    while (i < s.length) {
      while (i < s.length && /\s/.test(s[i])) i++;
      if (i >= s.length) break;
      if (s.startsWith("/*", i)) { const e = s.indexOf("*/", i + 2); i = e < 0 ? s.length : e + 2; continue; }
      let j = i, paren = 0;
      while (j < s.length) {
        const c = s[j];
        if (c === "(") paren++;
        else if (c === ")") paren = Math.max(0, paren - 1);
        else if (paren === 0 && (c === "{" || c === ";" || c === "}")) break;
        j++;
      }
      if (j >= s.length) break;
      if (s[j] === ";") { i = j + 1; continue; }
      if (s[j] === "}") { i = j + 1; continue; }
      const sel = s.slice(i, j).trim();
      let k = j + 1, depth = 1, q = null;
      while (k < s.length && depth > 0) {
        const c = s[k];
        if (q) { if (c === "\\") k++; else if (c === q) q = null; }
        else { if (c === "\"" || c === "'") q = c; else if (c === "{") depth++; else if (c === "}") depth--; }
        k++;
      }
      i = k;
      if (sel.startsWith("@")) {
        inspect(s.slice(j + 1, Math.max(j + 1, k - 1)));
        continue;
      }
      const parts = splitTop(sel);
      const has = parts.filter((p) => p.includes(":has("));
      const plain = parts.filter((p) => !p.includes(":has("));
      if (has.length && plain.length) mixed.push(sel.slice(0, 160));
    }
  };
  inspect(clean);
  assert.equal(mixed.length, 0, "混排列表必须拆净，否则旧 WebView 把平铺按压/表格规则整条丢弃: " + mixed.slice(0, 3).join(" ||| "));
});

test("D4 额外状态行 attr 兜底：JS 打标 + CSS attr 双轨 + 销毁清标", () => {
  assert.match(native, /data-mln-meter-row/, "第三方额外状态行必须打 attr 标记");
  assert.match(native, /removeAttribute\("data-mln-meter-row"\)/, "销毁时必须清掉该标记");
  const attrRules = (nativeCss.match(/\[data-mln-meter-row\]/g) || []).length;
  assert.ok(attrRules >= 5, "attr 兜底规则应覆盖行/首列/条/条填充/窄屏，实际 " + attrRules);
});

test("A2 桥接入口查询支持 button / input / a / div.div-link", () => {
  assert.match(index, /querySelectorAll\("button,input\[type=button\],a,div\.div-link"\)/,
    "第三方把入口改成 <a>，或原版用 DoL 常见的 div.div-link 时仍应能定位");
});

test("A3 启动锚点必须认 DoL 真实的 storyCaptionDiv", () => {
  assert.match(core, /#storyCaptionDiv/, "storyCaption 锚点必须含 storyCaptionDiv，否则该锚点在 DoL 里永远为 0");
  const block = core.match(/CANARY_SELECTORS = \[([\s\S]*?)\n  \];/);
  assert.ok(block, "CANARY_SELECTORS 必须存在");
  assert.equal((block[1].match(/required:\s*true/g) || []).length, 2, "必需锚点必须仍是 2 个（#passages / #ui-bar）");
});

test("A4 系统页每次重算锚点，不复用挂载期快照", () => {
  assert.doesNotMatch(index, /state\.canary \|\| C\.selectorCanary/,
    "系统页若复用挂载期快照，首屏渲染前采样会永远停在 2/7");
  assert.match(index, /var canary = C\.selectorCanary\(doc\);/);
});

test("A5 商店筛选面板与颜色按钮跟随主题底色", () => {
  assert.match(nativeCss, /\.filters-div,\s*\nhtml\[data-ml-native="on"\] \.options-div \{[^}]*background:\s*var\(--mln-surface\) !important/s,
    "原版 .filters-div / .options-div 是固定 --850 深底，必须被主题接管");
  assert.match(nativeCss, /\.colour-button \{[^}]*background-color:\s*transparent !important/s,
    "颜色按钮必须透出父级色块，不能主题底色盖成黑块");
});

test("A6 找游戏 Options 时必须跳过 CE 面板自己的设置入口", () => {
  assert.match(index, /skipCe && n\.closest && n\.closest\("#cheat_extended_options,#CE_settingsDiv,\.CEtab,\.CEbuttonBar,\.CEDISPLAY,#mce-root"\)/,
    "CE 面板里也有叫「设置」的页签，不跳过会把玩家丢进 CE 设置再报“没找到入口”");
  assert.match(index, /findButton\(scoped\[i\], \/\^\(选项\|Options\|设置\|Settings\)\$\/i, true, true\)/,
    "三个原生根的查询必须带上 skipCe 标记");
});

test("A7 颜色弹窗浮层与筛选面板输入控件也被接管", () => {
  assert.match(nativeCss, /#customOverlayContent:has\(\.colour-options-div\)/,
    "CE 排除规则会让含配色条的浮层整块让位，必须单独补主题底");
  assert.match(nativeCss, /\.filters-div input:not\(\[type="range"\]\):not\(\[type="checkbox"\]\):not\(\[type="radio"\]\)/,
    "筛选面板里的输入框也要跟随主题，否则浅色面板里会留一排深色框");
});

test("A8 CE 让位只认直接子元素，任意层级出现 CE 节点不得整块失效", () => {
  /* 旧写法 :not(:has(CE…)) 是后代式：浮层里任意深度出现一个 CE 残留节点，
     整块主题规则全部失效，Options 整页退回原版 --850 深底 + gold 标题。
     现在只认直接子元素，CE 面板本身仍照原样让位。 */
  const legacy = nativeCss.match(/:has\((?!>)[^)]*#cheat_extended_options/g) || [];
  assert.equal(legacy.length, 0,
    `后代式 :has(CE…) 会让浮层里任意一个 CE 残留节点废掉全部主题规则（${legacy.length} 条），Options 整页回退原版 --850/gold`);
  const directWithCheat = nativeCss.match(/:not\(:has\(>#cheat_extended_options,/g) || [];
  const directNoCheat = nativeCss.match(/:not\(:has\(>#CE_settingsDiv,/g) || [];
  const direct = directWithCheat.length + directNoCheat.length;
  assert.ok(direct >= 300,
    `直接子元素的 CE 让位规则应覆盖全部主题块，实际只有 ${direct} 条（含 cheat ${directWithCheat.length} / 含 CE_settingsDiv ${directNoCheat.length}）`);
});

test("A9 Options 分类标题与下拉框必须被主题接管", () => {
  assert.match(nativeCss, /\)\) \.settingsHeader \{[^}]*background:\s*var\(--mln-surface-2\)/s,
    "Options 分类标题（含「转化」）必须用主题底，否则退回原版 --850 深底 + gold 金字");
  assert.match(nativeCss, /\)\) \.settingsHeader \{[^}]*color:\s*var\(--mln-accent\) !important/s,
    "分类标题文字必须跟随主题强调色，否则金字在浅色主题下几乎看不见");
  assert.match(nativeCss, /\)\) select \{[^}]*background:\s*var\(--mln-surface-3\)/s,
    "「默认」这类下拉框必须跟随主题，否则浅色主题下几乎看不见");
});

test("A10 身心数值不得超过两位小数", () => {
  /* DoL 的 stress / trauma 是 0–2000 量表，内部除法会留下 26.000000000000018 这类浮点尾巴；
     直接 String(value) 会把整条尾巴喂进面板，「此刻」页身心速览的数字被挤成乱码。 */
  assert.match(index, /val\.textContent = C\.numText\(v\.value\);/,
    "「此刻」页身心速览必须走数值格式化");
  assert.match(index, /small\.textContent = "\/" \+ C\.numText\(v\.max\)/,
    "「身心」页的上限同样要格式化");
  assert.doesNotMatch(index, /String\(Math\.round\(v\.value\)\)/,
    "不得再用裸 Math.round 显示身心值，否则两页精度不一致");
  const nt = coreModule.numText;
  assert.equal(typeof nt, "function", "C.numText 必须导出");
  assert.equal(nt(26.000000000000018), "26", "浮点尾巴必须归整");
  assert.equal(nt(13.40625), "13.41", "最多两位小数");
  assert.equal(nt(13.4), "13.4", "尾随零要收敛");
  assert.equal(nt(1000), "1000", "整数原样");
  assert.equal(nt(0), "0");
  assert.equal(nt(null), "—", "读不到值时要给出占位符");
});

test("A11 商店线稿图标必须在浅色主题下反相", () => {
  /* DoL 的商店图标是纯白 PNG（img/ui/clothes/categories/*.png，30×30），
     原版靠 .category-tab:hover/active 的 filter:invert() 在深色底上显示。
     灯台把底换成 --mln-surface-2 后没跟着反相，浅色主题下白线全部消失。 */
  const LIGHT = ':is\\(\\[data-ml-theme="paper"\\], \\[data-ml-theme="grass"\\]\\)';
  const rule = nativeCss.match(new RegExp(LIGHT + "[^{]*#clothingShop-div > img\\.icon[^{]*\\{[^}]*\\}", "s"));
  assert.ok(rule, "缺浅色主题下的商店首层图标反相规则；白线 PNG 会直接消失在浅米底上");
  assert.match(rule[0], /filter:\s*brightness\(0\)/, "反相必须用 brightness(0)，不能只改尺寸");
  assert.match(rule[0], /opacity\(/, "必须给半透明档位，纯黑在白底上过硬");

  const tabs = nativeCss.match(new RegExp(LIGHT + "[^{]*#shopCategories \\.category-tab > img[^{]*\\{[^}]*\\}", "s"));
  assert.ok(tabs, "缺分类页签图标的反相规则");

  const active = nativeCss.match(new RegExp(LIGHT + "[^{]*#shopCategories \\.category-tab\\.active > img[^{]*\\{[^}]*\\}", "s"));
  assert.ok(active, "选中态必须单独加深，否则分不出当前分类");
  const base = Number((tabs[0].match(/opacity\(([\d.]+)\)/) || [0, 0])[1]);
  const on = Number((active[0].match(/opacity\(([\d.]+)\)/) || [0, 0])[1]);
  assert.ok(on > base, "选中态不透明度必须高于默认态");
});

test("A12 商店三枚浮层按钮的 hover 不得回退原版深块", () => {
  const hover = nativeCss.match(/[^{]*\.filters-button:hover[^{]*\{[^}]*\}/s);
  assert.ok(hover, "缺筛选按钮 hover 规则");
  assert.match(hover[0], /background-color:\s*var\(--mln-surface-3\)/, "hover 必须用主题面，不能留原版 --850 深块");
  assert.match(hover[0], /\.shop-legend-button\.active/, "图例按钮的选中态必须一并接管");

  const icon = nativeCss.match(/:is\(\[data-ml-theme="paper"\], \[data-ml-theme="grass"\]\)[^{]*\.filters-button > img[^{]*\{[^}]*\}/s);
  assert.ok(icon, "三枚按钮内的线稿图标同样要反相");
});

test("A13 正文下拉框必须接管配色", () => {
  /* DoL 的 <<listbox>> 生成原生 <select>，只带 color:var(--100)（原版浅色）。
     灯台此前只在 #customOverlayContent / #ui-dialog-body 接管，
     正文里的「每页数量」「行动集」仍是浅色字压在浅底上。 */
  const sel = nativeCss.match(/html\[data-ml-native="on"\] #passages \.passage select\s*\{[^}]*\}/s);
  assert.ok(sel, "缺正文 select 的主题接管；每页数量与设置页下拉会继续看不清");
  assert.match(sel[0], /color:\s*var\(--mln-text\)/, "select 文字必须用主题前景色");
  assert.match(sel[0], /background:\s*var\(--mln-surface-2\)/, "select 必须配主题底，否则浅字仍压浅底");

  const opt = nativeCss.match(/html\[data-ml-native="on"\] #passages \.passage select > option\s*\{[^}]*\}/s);
  assert.ok(opt, "展开后的 option 也要接管，否则下拉列表还是原版深色");
});

test("A14 超市 / 厨房 / 集市面板必须换掉原版深灰底", () => {
  /* 原版 .food_ui 是 background:var(--850) 的整块深灰，内部搜索条/数量条用 --800，
     输入框用 --750。灯台从未接管，浅色主题下整块黑底 + 深色商品名 = 看不见。 */
  const panel = nativeCss.match(/html\[data-ml-native="on"\] \.food_ui\s*\{[^}]*\}/s);
  assert.ok(panel, "缺 .food_ui 主题接管");
  assert.match(panel[0], /background-color:\s*var\(--mln-surface-2\)/, "面板底必须换成主题面");
  assert.match(panel[0], /color:\s*var\(--mln-text\)/, "面板文字必须换成主题前景色，否则商品名消失");

  /* 1.8.12 起 #search 有两块规则（主题配色 + 顶栏单行布局），这里只认带底板
     配色的那一块，别被后面的布局块抢先匹配。 */
  const bar = [...nativeCss.matchAll(/[^{}]*\.food_ui #search[^{}]*\{[^}]*\}/g)]
    .map((m) => m[0])
    .filter((b) => /background-color:\s*var\(--mln-surface-3\)/.test(b))[0];
  assert.ok(bar, "搜索条必须单独接管，原版带 !important 的 --800");
  assert.match(bar, /background-color:\s*var\(--mln-surface-3\)/, "搜索条底要盖过原版 !important");

  const stepper = nativeCss.match(/[^{]*\.food_ui \.numberStepperGroup[^{]*\{[^}]*\}/s);
  assert.ok(stepper, "数量条 .numberStepperGroup 是 --800，必须一并接管");
  assert.match(stepper[0], /\.numberStepper:disabled/, "禁用态原版用 --550/--850，也要覆盖");
});

test("生命周期与兼容层静态契约：监听摘除、data URL、ctx 空、文件框复用", () => {
  assert.match(dossierPanel, /var onDocClick = function/, "dossier-panel 必须保存 click 监听引用");
  assert.match(dossierPanel, /var onResize = function/, "dossier-panel 必须保存 resize 监听引用");
  assert.match(dossierPanel, /removeEventListener\("click", onDocClick, true\)/, "destroy 必须摘 click");
  assert.match(dossierPanel, /removeEventListener\("resize", onResize/, "destroy 必须摘 resize");
  assert.match(dossierPanel, /var filePicker = null/, "文件框必须复用，不能每次点击新建");
  assert.match(dossierPanel, /function panelOpen\(\)/, "注入/重绘必须能判断面板是否真的打开");
  assert.match(dossierPanel, /if \(!panelOpen\(\)\) \{ return; \}/, "面板关闭时 inject 必须直接返回");
  assert.match(dossierPanel, /loaded\[kind\] = true;/, "图片读取成功后才置 loaded，失败可有限重试");
  assert.match(dossierAssets, /readAsDataURL/, "CSP 只允许 self/data，解码回退必须用 data: URL");
  assert.doesNotMatch(dossierAssets, /createObjectURL/, "不得再创建 blob: URL");
  assert.match(dossierAssets, /if \(!ctx\)/, "2d context 为空必须明确拒绝");
});


test("日志 carry 列表：卡片内边距不得让悬挂图标越出边框", () => {
  const carry = nativeCss.match(/html\[data-ml-native="on"\][^{]*ul\.journal\.carry\s*\{[^}]*\}/s);
  assert.ok(carry, "缺 journal.carry 作用域修正；原版 padding-left:40px/text-indent:-35px 会被卡片 padding 覆盖，图标左移出框");
  assert.match(carry[0], /padding-left:\s*40px/, "carry 必须保留原版 40px 悬挂缩进");
  assert.match(carry[0], /text-indent:\s*-35px/, "carry 必须保留原版 -35px 悬挂缩进");
  const li = nativeCss.match(/html\[data-ml-native="on"\][^{]*ul\.journal\.carry li\s*\{[^}]*\}/s);
  assert.ok(li, "carry 的 li 必须单独复位 margin-left，否则图标仍被二次右移");
  assert.match(li[0], /margin-left:\s*0/, "carry 的 li 不得沿用通用 li 的 10px 左边距");
});

test("商店：分类格不被选项卡片打包，分页链接不继承整宽卡片", () => {
  assert.match(native, /link\.closest\([^)]*#shopCategories[^)]*\)[\s\S]{0,40}continue/,
    "商店分类链接必须跳过正文选项打包，否则 category-tab 会被搬空");
  assert.match(native, /closest\([^)]*#shopCategories[^)]*\)[\s\S]{0,40}continue/,
    "孤儿图标收养也必须跳过商店分类栏");
  const catImg = nativeCss.match(/#shopCategories \.category-tab > img \{[\s\S]{0,260}?transform:\s*none\s*!important/);
  assert.ok(catImg, "分类图标必须复位原版 skewX，否则图标仍是斜的");
  /* 1.6.5：分页重置必须带上 data-ml-opt-options 与 .link-internal/.macro-link，
     否则权重低于正文卡片规则（:not(#phone-wrapper) 贡献了一个 ID），
     按钮文字会被压进 0 宽容器逐字竖排。 */
  const pag = nativeCss.match(/#shop-pagination a\.link-internal\.macro-link[\s\S]{0,700}?min-height:\s*0\s*!important[\s\S]{0,220}?border:\s*0\s*!important/);
  assert.ok(pag, "分页链接必须清掉 44px 整宽卡片外观");
  assert.match(nativeCss, /#shop-pagination \.page > a\.link-internal[\s\S]{0,160}width:\s*100%\s*!important/s,
    "圆点内链接必须填满 .page，不能撑成 27×44");
  assert.match(nativeCss, /@media screen and \(max-width: 577px\) \{[\s\S]{0,300}#shop-pagination \.btn-pagination > a\.link-internal\.macro-link[\s\S]{0,320}display:\s*none\s*!important/s,
    "窄屏必须保留原版“隐藏 Previous/Next 文字、只显示箭头”的行为");
});

test("衣物选项：配件叠加图标必须与主图标同格，防飘出卡片", () => {
  assert.match(native, /function accessoryShells\([\s\S]{0,520}?spanIcon/,
    "打包时必须识别夹在图标与链接之间的 spanIcon 叠加壳");
  assert.match(native, /data-ml-option-icon/, "图标格要有标记，关闭原生卡片时才可拆壳还原");
  assert.match(nativeCss, /\.ml-option-group > \.ml-option-icon \{[\s\S]{0,260}?position:\s*relative\s*!important/,
    "图标格必须是定位容器，配件叠加壳才有参照");
  assert.match(nativeCss, /\.ml-option-icon > \.spanIcon \{[\s\S]{0,240}?position:\s*absolute\s*!important/,
    "配件壳必须贴在图标格内，不能留在卡外");
  assert.match(nativeCss, /\.ml-option-icon \.accIcon \{[\s\S]{0,260}?object-fit:\s*contain/,
    "配件图必须缩放到图标格，不得按原尺寸外溢");
  assert.match(nativeCss, /@media screen and \(max-width:\s*632px\)[\s\S]{0,1200}?\.ml-option-group:has\([^)]*\.ml-option-icon[^)]*\)\s*\{\s*grid-template-columns:\s*20px/,
    "窄屏图标列判断必须也认 .ml-option-icon，否则图标被挤到文字上方（选项卡变两行）");
  assert.match(nativeCss, /@media screen and \(max-width:\s*632px\)[\s\S]{0,2200}?\.ml-option-group > \.ml-option-icon\s*\{\s*width:\s*20px\s*!important/,
    "窄屏图标格要跟 > img.icon 同步缩到 20px");
});

/* ============================ 1.5.1：绿茵 / 边饰 / 石墨移除 ============================ */

test("绿茵主题：调色板、双语、设置项、双 CSS 入口与青绿描边", () => {
  assert.match(core, /grass: \{[\s\S]{0,340}?bg: "#E6F2E2"[\s\S]{0,300}?accent: "#236A5D"[\s\S]{0,160}?danger: "#AE3A28"/,
    "绿茵调色板必须齐全（bg/accent/danger 三端都在）");
  assert.match(core, /"theme\.grass": "绿茵"/);
  assert.match(core, /"theme\.grass": "Meadow"/);
  assert.ok(coreModule.THEME_META.some((meta) => meta.id === "grass"), "设置页必须有绿茵主题元数据");
  assert.match(css, /#ml-root\[data-theme="grass"\][\s\S]{0,560}?--ml-line: rgba\(35, 106, 93, \.24\)/,
    "组件边缘必须是青绿描边（--ml-line）");
  assert.match(css, /#ml-root\[data-theme="grass"\][\s\S]{0,760}?--ml-line-strong: rgba\(35, 106, 93, \.46\)/);
  assert.match(nativeCss, /data-ml-theme="grass"\] \{[\s\S]{0,460}?--mln-border: rgb\(35 106 93 \/ 32%\)/,
    "原生层同样要青绿边框，不能只改面板");
  assert.match(nativeCss, /data-ml-theme="grass"\] #passages \.passage > :not\(#phone-wrapper\) \.gold \{ color: #6F5210; \}/,
    "浅底上原版金色数值必须换深墨，否则对比度不足");
  assert.match(nativeCss, /data-ml-theme="grass"\][\s\S]{0,2600}?rgb\(220 238 219 \/ 45%\) 28px 56px/, "割草条纹必须落在正文背景纹理里");
});

test("石墨主题已移除：源码零残留，旧设置值回落默认主题", () => {
  const sources = { core, index, css, fx, nativeCss, ornamentsCss };
  for (const [name, text] of Object.entries(sources)) {
    assert.ok(!/graphite/.test(strip(text)), name + " 仍残留 graphite");
  }
  assert.doesNotMatch(core, /theme\.graphite/, "文案键不许留");
  assert.deepEqual(coreModule.THEMES, ["auto", "cyberpunk", "amber", "jade", "star", "fog", "school", "paper", "grass"],
    "主题清单必须是 auto + 7 套深色/浅色 + 绿茵（由 THEME_META 生成，不再手写第二份）");
  const parsed = coreModule.sanitizeSettings({ theme: "graphite" });
  assert.equal(parsed.value.theme, "cyberpunk", "旧档里的石墨必须回落默认主题");
  assert.equal(parsed.repaired, true, "回落必须打 repaired 标记，供一次性提示");
});

test("主题边饰：8 套图案、仅原生层+开关生效、不可点击、auto 无图案、无动画、小屏收敛", () => {
  assert.equal(boot.styleFileList[boot.styleFileList.length - 1], "ornaments.css");
  for (const theme of ["cyberpunk", "amber", "jade", "star", "fog", "school", "paper", "grass"]) {
    assert.match(ornamentsCss, new RegExp('data-ml-theme="' + theme + '"\\][\\s\\S]{0,120}?--mln-orn-frame: url\\("data:image/svg\\+xml'),
      theme + " 缺边饰图案");
  }
  assert.match(ornamentsCss, /html \{\s*--mln-orn-frame: none;/, "未知/未选主题必须回落 none，不能挂残图");
  assert.match(ornamentsCss, /#passages::before \{[\s\S]{0,360}?pointer-events: none[\s\S]{0,200}?border-image-source: var\(--mln-orn-frame\)/,
    "装饰层必须不可点击，且走 border-image（#passages 背景被原生层 !important 清空）");
  assert.match(ornamentsCss, /border-image-slice: 24 24 24 24/, "边框层必须九宫格切片，避免整图拉伸变形");
  assert.match(ornamentsCss, /#passages \.passage \{[\s\S]{0,160}?padding-inline: var\(--mln-orn-pad\)/, "边饰必须补偿正文内缩");
  assert.match(ornamentsCss, /#passages \.passage h1::after[\s\S]{0,260}?background: var\(--mln-orn-title\)/, "标题枝必须由 var 驱动");
  assert.doesNotMatch(ornamentsCss, /@keyframes/, "静态边饰不许引入动画");
  assert.doesNotMatch(ornamentsCss, /:has\(/, "边饰不得引入 :has，旧 WebView 会整条丢弃");
  assert.match(ornamentsCss, /@media \(max-width: 600px\)[\s\S]{0,260}?--mln-orn-thick: 8px/);
  assert.match(ornamentsCss, /@media \(max-width: 420px\)[\s\S]{0,320}?border-image-source: none/, "≤420 只留标题枝，省性能");
  assert.match(ornamentsCss, /html\[data-ml-orn="1"\]\[data-ml-native="on"\] #passages::before/,
    "边饰必须同时受原生层开关与边饰开关约束");
  assert.match(index, /setAttribute\("data-ml-orn", state\.settings\.ornament \? "1" : "0"\)/, "render 必须同步边饰属性");
  assert.match(index, /switchControl\("ornament"/, "设置页必须有边饰总开关");
});


test("正文文字色：只作用于正文层，设置入口与落值链路齐全", () => {
  assert.match(nativeCss, /\[data-ml-text="custom"\] #passages,[\s\S]{0,1200}?color: var\(--mln-text-custom\) !important/,
    "自定义文字色必须走专用变量，不能改写 --mln-text 本身");
  const block = nativeCss.match(/\/\* 正文自定义文字色[\s\S]{0,1200}?\n\}/);
  assert.ok(block, "缺自定义文字色规则块");
  assert.match(block[0], /#passages \.passage > h1[\s\S]{0,700}?h4/, "标题必须跟随自定义文字色");
  assert.ok(!/button|input|\.ml-stat/.test(block[0]), "自定义色不得波及选项按钮、输入框或状态读数");
  assert.match(native, /setAttribute\("data-ml-text", "custom"\)/);
  assert.match(native, /--mln-text-custom/);
  assert.match(index, /settings\.textColor/);
  assert.match(index, /C\.textColorChoices/);
  assert.match(index, /C\.textColorFor/);
  assert.match(css, /#ml-root \.ml-color-dot \{/, "缺色点样式");
  assert.match(css, /width: 44px;[\s\S]{0,120}?height: 44px;/, "色点触控目标必须 44px");
});

test("商店分页：按钮文字不竖排、圆点换行、窄屏隐藏文字", () => {
  /* 1.6.5：卡片规则带 :not(#phone-wrapper)，权重 2-4-2，把分页按钮压进 0 宽
     容器后中文逐字竖排。重置必须写明不换行，且选择器权重足够。 */
  const pag = nativeCss.match(/\/\* 分页：[\s\S]*?@media screen and \(max-width: 577px\)[\s\S]{0,900}?\n\}/);
  assert.ok(pag, "缺商店分页规则块");
  const block = pag[0];
  assert.match(block, /#shop-pagination a\.link-internal\.macro-link[\s\S]{0,1600}?white-space: nowrap !important/,
    "分页按钮必须 white-space: nowrap，否则窄容器里逐字竖排");
  assert.match(block, /overflow-wrap: normal !important/);
  assert.match(block, /#shop-pagination \{[\s\S]{0,220}?flex-wrap: wrap/, "分页容器必须允许换行");
  assert.match(block, /#shop-pagination \.btn-pagination \{[\s\S]{0,120}?flex: 0 0 auto/,
    "前后按钮不能被圆点挤扁");
  assert.match(block, /#shop-pagination \.shop-pages \{[\s\S]{0,260}?flex-wrap: wrap/, "圆点必须能换行");
  assert.match(block, /@media screen and \(max-width: 577px\)[\s\S]{0,400}?#shop-pagination \.btn-pagination > a\.link-internal\.macro-link[\s\S]{0,200}?display: none !important/,
    "窄屏必须继续只留箭头，且权重压过卡片规则");
});

test("商店页打包：blocked 子树外的选项仍然进卡", () => {
  assert.match(native, /function packIconOptions\(root, scoped, blocked\)/, "pack 必须接受冻结子树参数");
  assert.match(native, /blocked\.contains && blocked\.contains\(node\)/, "冻结判定必须按子树 contains");
  assert.match(native, /packIconOptions\(passages, dirty, shopPage\)/, "商店页必须对容器外选项继续打包");
  assert.match(native, /if \(outside\) \{[\s\S]{0,160}?packIconOptions\(passages, dirty, shopPage\)/,
    "容器外没有链接时必须保持零 pack");
});

test("滤镜 1.6.5：天气参数化、雪雾混合、强度滑杆与过渡都必须在包里", () => {
  assert.match(decoCore, /function filterWeather\(weather\)/, "天气必须统一走一次归一化，避免字段缺就炸");
  assert.match(decoCore, /current\.darkenFactor\.sky/, "未知天气要读原版 darkenFactor.sky 推算亮度");
  assert.match(decoCore, /w\.precipitation === "snow"[\s\S]{0,120}?blend: "screen"/,
    "雪天必须用 screen 冷白，不能 multiply 压黑");
  assert.match(decoCore, /function filterVeil\(w\)[\s\S]{0,400}?Math\.max\(0, w\.fog - 0\.4\)[\s\S]{0,160}?Math\.min\(0\.12, alpha\)/,
    "雾必须按浓度阈值出 veil，默认低雾不参与");
  assert.match(decoCore, /function filterStrength\(vars\)[\s\S]{0,200}?decoFilterStrength/,
    "强度必须从存档变量读并归一到 0–1");
  assert.match(decoCore, /blend === "screen" \? "screen" : "multiply"[\s\S]{0,600}?veil/,
    "渲染步要同时支持 screen 染色与第二遍 veil");
  assert.match(decoCore, /function mixOverlay\(from, to, t\)/, "过渡必须有纯函数插值，便于测试");
  assert.match(decoCore, /prefers-reduced-motion: reduce/, "减少动效偏好必须跳过过渡");
  assert.match(decoPanel, /"data-deco-filter-strength": "1"/, "地点滤镜页必须有强度滑杆");
  assert.match(decoPanel, /filterStrength: "滤镜强度"/);
  assert.match(decoPanel, /filterStrength: "Filter strength"/);
  assert.match(decoCss, /\.ml-deco-range-row \{[\s\S]{0,160}?grid-template-columns: auto minmax\(0, 1fr\) auto/,
    "滑杆要有标签 + 轨道 + 读数三列布局");
  assert.match(decoCss, /\.ml-deco-range-row \{[\s\S]{0,200}?min-height: 44px/,
    "滑杆行必须保留 44px 触控高度");
  assert.match(decoCss, /\.ml-deco-range \{[\s\S]{0,100}?height: 44px/,
    "滑杆本体也要撑满触控高度");
});



test("CE 手机端：容器全视口、面板四边 8px，普通弹层几何不得套到 CE", () => {
  /* 原版 @media <=870px 的 .customOverlay{left:-17.6em} 是给「侧栏并排占
     280px」写的；本包窄屏是抽屉、容器不再让出 280px，所以要反过来把容器
     拉回全视口、面板四边各留 8px，让面板从视口左缘起画。 */
  assert.match(nativeCss, /#customOverlay:not\(\[data-mln-ce="1"\]\)[\s\S]{0,700}?left: 0 !important/,
    "普通弹层的 left:0 必须排除 CE");
  assert.match(nativeCss, /#customOverlay\[data-mln-ce="1"\]\s*\{[\s\S]{0,260}?left: 8px !important/,
    "CE 面板左右各留 8px，从视口左缘起画");
  assert.match(nativeCss, /#customOverlay\[data-mln-ce="1"\]\s*\{[\s\S]{0,260}?right: 8px !important/,
    "CE 面板右侧必须收回 8px，不能溢出视口");
  assert.match(nativeCss, /#customOverlayContainer\[data-mln-ce-host="1"\]\s*\{[\s\S]{0,160}?position: fixed !important/,
    "CE 容器必须全视口 fixed，面板才按视口铺满");
});

test("A15 战斗界面的「切换到…行动」必须按原版结构接管，不能只认 macro-link", () => {
  /* DoL 的 replaceActionLink 是手写 <a onclick>，不带 link-internal / macro-link，
     玩家点过切换后整排退回原版蓝字。只能按 #replaceAction 结构接管。 */
  const clean = strip(nativeCss);
  assert.match(clean,
    /\[data-ml-native="on"\] #passages \.passage #replaceAction\s*\{[^}]*display:\s*flex !important[^}]*color:\s*transparent/s,
    "切换栏必须收成 flex，并用整块透明吃掉原版的「|」分隔符");
  assert.match(clean,
    /#replaceAction > a\s*\{[^}]*border-radius:\s*999px !important[^}]*background:\s*var\(--mln-surface-2\) !important/s,
    "切换链接必须变成主题胶囊，不能留原版蓝字");
  assert.match(clean,
    /#replaceAction > a\s*\{[^}]*color:\s*var\(--mln-text\) !important/s,
    "胶囊文字要取回主题前景色");
  assert.match(clean,
    /#replaceAction > br\s*\{\s*display:\s*none !important/,
    "原版换行 <br> 要在 flex 里隐掉，否则胶囊被撑成两行");
});

test("A16 战斗行动容器必须收成单列，卡片不能被原版 flex row wrap 挤塌", () => {
  const clean = strip(nativeCss);
  assert.match(clean,
    /\[data-ml-native="on"\] #passages \.passage #listContainer\s*\{[^}]*flex-flow:\s*column nowrap !important/s,
    "#listContainer 原版是 flex row wrap，卡片全宽会互相挤塌");
  assert.match(clean,
    /#listContainer > \.Control\s*\{[^}]*width:\s*100% !important/s,
    "每个部位容器必须独占一行");
  assert.match(clean,
    /#listContainer > \.Control > span\s*\{[\s\S]{0,200}?opacity:\s*\.82/s,
    "部位说明当分组标题，要和卡片同列排布");
});

test("A17 窄屏抽屉展开时正文让位要等侧栏滑入结束", () => {
  const clean = strip(nativeCss);
  assert.match(clean,
    /@media[^{]*max-width:\s*560px[^{]*\{[\s\S]*?\[data-ml-sidebar-open="1"\] #story\s*\{[^}]*visibility 0s linear \.2s/s,
    "可见性切换必须延迟 200ms，等原版 0.2s 的侧栏滑入结束，不能一开就白屏");
  assert.match(clean,
    /\[data-ml-native="on"\] #story\s*\{\s*transition:\s*margin-left \.2s ease-in, visibility 0s linear 0s/,
    "收起方向必须零延迟恢复正文");
});

test("A18 syncSidebar 不能在开合过渡里每拍重读几何", () => {
  assert.match(native,
    /function syncSidebar\(\)[\s\S]{0,200}?getBoundingClientRect[\s\S]{0,600}?state\.sidebarOpen/,
    "展开态必须命中缓存，几何只在首次判定/收起后重新展开时才量");
  assert.match(native,
    /getAttribute\("data-ml-sidebar-open"\) !== want/,
    "同值不能重复写属性，否则每次都触发样式失效");
  assert.match(native,
    /bar\.classList\.contains\("stowed"\)[\s\S]{0,400}?cs\.display !== "none"/,
    "class 只是快速否定，宿主 display:none 收起仍必须能识别");
});

test("A19 原版弹层 ✖ 交还原生关闭，hidden 必须压过灯台 flex", () => {
  /* 1.7.0 的关闭正常：原版 .customOverlayClose 的 inline closeOverlay() 自己跑。
     1.7.7 起灯台在 capture 阶段截断并 stopPropagation，才出现「点 ✖ 没反应」；
     1.8.4 撤回接管，只在冒泡后异步兜底。 */
  const closefn = native.slice(native.indexOf("function onCeCloseClick"), native.indexOf("function installCeCloseGuard"));
  /* 1.9.11：关闭意图从「只认关闭键」扩到「关闭键 + 面板外暗区」，
     两者统一由 isCloseIntent 判定，仍不拦事件、仍只做下一拍确认。 */
  assert.match(closefn, /isCloseIntent/);
  assert.match(native, /function isBackdropCloseTarget\(ev\)/,
    "面板外暗区（#customOverlayContainer 的 onclick=closeOverlay）必须算关闭意图");
  assert.match(native, /function isCloseIntent\(ev\)[\s\S]{0,120}?ceCloseTarget/,
    "关闭键判定仍要走 ceCloseTarget，不得绕过");
  assert.match(closefn, /scheduleCeCloseSettle/, "必须等原生 handler 先跑完，再检查是否关掉");
  assert.doesNotMatch(closefn, /ev\.preventDefault|ev\.stopPropagation/,
    "关闭兜底不得拦截原生事件");
  assert.match(native, /function scheduleCeCloseSettle\(\)[\s\S]{0,260}?setTimeout/,
    "关闭确认必须延后到下一拍，不能抢在原生 handler 前收层");
  assert.match(native, /function installCeCloseGuard\(/,
    "关闭兜底仍要安装，但只做冒泡观察");
  assert.match(native, /function isOriginalCheatOverlay\(/,
    "必须识别原版 titleCheats 结构，不能把整页当成 CE 面板");
  assert.match(native, /isOriginalCheatOverlay\(overlay\)\)\s*\{\s*return false/,
    "纯原版作弊页必须走灯台样式");
  assert.match(native,
    /return !overlay\.querySelector\("#cheat_extended_options, #CE_settingsDiv, \.CEtab, \.CEbuttonBar, \.CEDISPLAY, #mce-root"\)/,
    "一旦嵌 CE 节点就不得再算原版页，CE 的底色/纹理/边框/按钮/页签必须保持原版");
  assert.match(native, /addEventListener\("pointerdown", onCePointerCapture, true\)/,
    "capture 只补 T.tab 与清残留标记，不碰关闭键");
  assert.match(native, /window\.addEventListener\("click", onCeCloseSignal, true\)/,
    "window 捕获必须先记关闭意图，防 document 层被 stopImmediatePropagation 截断");
  assert.match(native, /window\.addEventListener\("pointerup", onCeCloseRelease, true\)/,
    "click 被 WebView 吞掉时，pointerup 仍须留一条兜底");
  assert.match(native, /window\.addEventListener\("touchend", onCeCloseRelease, true\)/,
    "旧 WebView 无 PointerEvent 时，touchend 仍须留一条兜底");
  assert.match(native, /function scheduleCeCloseSettle\(\)[\s\S]{0,260}?setTimeout/,
    "关闭意图只能延后确认，不能抢在原生 handler 前收层");
  /* 灯台用 display:flex !important 接管弹层外形，原版 .hidden{display:none} 特异性不够，
     overlay 会带着 hidden 类继续可见 → JS 判「已关」、玩家看到「点 X 没反应」。 */
  assert.match(nativeCss,
    /\[data-ml-native="on"\] #customOverlayContainer\.hidden[\s\S]{0,160}?display:\s*none !important/,
    "容器 hidden 必须钉成 display:none !important");
  assert.match(nativeCss,
    /\[data-ml-native="on"\] #customOverlay\.hidden[\s\S]{0,120}?display:\s*none !important/,
    "overlay hidden 必须钉成 display:none !important");
  /* 原版 ✖ 是 absolute/right:12px、包含块是 .customOverlay（标题层没有 relative）。
     CE 面板必须整条躲开灯台的标题规则，否则 relative + overflow:hidden 会把 ✖ 拖走。 */
  assert.doesNotMatch(nativeCss,
    /\[data-ml-opt-overlay="1"\] #customOverlay\[data-mln-ce="1"\] #customOverlayTitle/,
    "CE 面板的标题层不得被灯台标题规则命中");
  assert.match(nativeCss,
    /\[data-ml-opt-overlay="1"\] #customOverlay:not\(\[data-mln-ce="1"\]\) #customOverlayTitle \{[^}]*position:\s*relative/,
    "灯台自己的弹层标题层仍保留 relative");
});

test("1.9.8 + 2.0.2：作弊面板纵向 flex，内容区独占滚动，不再让页签/内容嵌套滚动", () => {
  const nativeCss = fs.readFileSync(path.join(SRC, "maplelantern-native.css"), "utf8");
  const overlayBlock = nativeCss.match(/html\[data-ml-native="on"\] #customOverlay\[data-mln-cheat="1"\][\s\S]{0,520}?\}/);
  assert.ok(overlayBlock, "缺少作弊面板高度兜底规则");
  assert.match(overlayBlock[0], /display:\s*flex !important/, "面板必须是纵向 flex 容器");
  assert.match(overlayBlock[0], /flex-direction:\s*column !important/, "面板必须是纵向 flex 容器");
  assert.match(overlayBlock[0], /max-height: calc\(var\(--ml-vh, 100vh\) - 20px\) !important/);
  assert.match(overlayBlock[0], /overflow:\s*hidden !important/);
  const scrollBlock = nativeCss.match(/html\[data-ml-native="on"\] #customOverlay\[data-mln-cheat="1"\] #customOverlayContent[\s\S]{0,560}?\}/);
  assert.ok(scrollBlock, "缺少内容区滚动规则");
  assert.match(scrollBlock[0], /flex:\s*1 1 0 !important/, "内容区必须吃满标题之后的剩余高度");
  assert.match(scrollBlock[0], /min-height:\s*0 !important/, "内容区必须允许收缩才能滚动");
  assert.match(scrollBlock[0], /height:\s*auto !important/, "内容区高度不能沿用原版 calc(100% - 60px)");
  assert.match(scrollBlock[0], /overflow-y:\s*auto !important/);
  assert.doesNotMatch(scrollBlock[0], /#cheat_extended_options|\.CEDISPLAY/,
    "页签条与 CE 中间容器不得再设纵向滚动，避免嵌套滚动截断");
  const contentRule = nativeCss.slice(nativeCss.indexOf("html[data-ml-native=\"on\"] #customOverlay[data-mln-cheat=\"1\"] #customOverlayContent"), nativeCss.indexOf("/* ===", nativeCss.indexOf("html[data-ml-native=\"on\"] #customOverlay[data-mln-cheat=\"1\"] #customOverlayContent")));
  assert.doesNotMatch(contentRule, /#cheat_extended_options\s*[,{][\s\S]{0,200}overflow-y:\s*auto/,
    "CE 页签条不能自己纵向滚动");
});

test("2026-12-19 反馈：页面背景层必须压在原版负 z 内容之下（恩典条 .meter 等）", () => {
  const clean = strip(customCss);
  const block = (clean.match(/html\[data-mlc="on"\] #mlc-bg\s*\{[^}]*\}/) || [""])[0];
  assert.ok(block, "缺少 #mlc-bg 背景层规则");
  const z = Number((block.match(/z-index:\s*(-?\d+)/) || [])[1]);
  /* 原版最低负 z 是 -100（.layer-behind）；状态条 .meter / .rightMeter 是 -10。
     背景层停在 -1 会把它们整条盖没：开页面背景后神殿恩典条消失。 */
  assert.ok(z <= -101, "#mlc-bg 的 z-index 必须低于原版全部负 z 内容（当前 " + z + "）");
  const zs = [...clean.matchAll(/z-index:\s*(-\d+)/g)].map((m) => Number(m[1]));
  assert.deepEqual(zs, [z], "#mlc-bg 是灯台唯一的负 z 层，不得再新增其他负层");
});

/* ---- 2.1.0 窄屏边界：280px 下的速览、差分与预设都要能读全 ---- */
test("窄屏 280px：速览改两列、预设两列、身心行标签独占一行", () => {
  const css = fs.readFileSync(path.join(__dirname, "..", "src", "style.css"), "utf8");
  const i = css.indexOf("@media (max-width: 300px)");
  assert.ok(i >= 0, "缺少 280px 媒体查询");
  const block = css.slice(i, css.indexOf("\n}", i));
  assert.match(block, /\.ml-quick-grid\s*\{[^}]*repeat\(2, minmax\(0, 1fr\)\)/, "280 下速览应两列，避免标签被省略号截断");
  assert.match(block, /\.ml-presets\s*\{[^}]*repeat\(2, minmax\(0, 1fr\)\)/, "280 下预设应两列");
  assert.match(block, /\.ml-vrow-k\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/, "280 下身心行标签应独占一行");
});

/* 2026-12-21 巡检：触摸端两个实测不足 44px 的控件。
   「看趋势」是 14px 高的文字链，视觉不撑大（会挤高差分条），用透明 ::after 外扩热区；
   视觉预设按钮 38px，触摸端抬到 44px —— 这条必须写在基础规则之后，否则被同特异性覆盖。 */
test("触控热区：文字链用 ::after 外扩，预设按钮触摸端 44px", () => {
  assert.match(css, /\.ml-delta-go::after\s*\{[\s\S]{0,120}?inset:\s*-15px -8px;/, "缺「看趋势」的热区外扩");
  assert.match(css, /\.ml-delta-go\s*\{[^}]*position:\s*relative/, "热区外扩需要 position:relative 作为定位基准");
  const base = css.indexOf("#ml-root .ml-preset {");
  const coarse = css.indexOf("#ml-root .ml-preset { min-height: 44px; }");
  assert.ok(base > 0, "缺 .ml-preset 基础规则");
  assert.ok(coarse > base, "预设按钮的触摸端规则必须写在基础规则之后（同特异性后写者胜）");
});

/* 2026-12-23 趋势图读数：游标层不能吞触摸滚动，也不拦截点击。 */
test("趋势图读数：整条命中区 + 游标 + touch-action 保留纵向滚动", () => {
  assert.match(css, /\.ml-spark\s*\{[^}]*cursor:\s*crosshair/, "曲线应提示可查看读数");
  assert.match(css, /\.ml-spark\s*\{[^}]*touch-action:\s*pan-y/, "曲线读数不能锁死纵向滚动");
  assert.match(css, /\.ml-spark-hit\s*\{[^}]*fill:\s*transparent/, "缺整条曲线命中区");
  assert.match(css, /\.ml-spark-cursor-line\s*\{[^}]*pointer-events:\s*none/, "游标线不能拦截指针");
  assert.match(css, /\.ml-spark-cursor\s*\{[^}]*pointer-events:\s*none/, "游标点不能拦截指针");
});

/* 2026-12-23 图库长列表：121 项选择器用 content-visibility 跳过视口外渲染。 */
test("图库长列表：卡片启用 content-visibility，并带固有尺寸占位", () => {
  assert.match(decoCss, /\.ml-deco-pick\s*\{[^}]*content-visibility:\s*auto/, "图库卡片应跳过视口外渲染");
  assert.match(decoCss, /\.ml-deco-pick\s*\{[^}]*contain-intrinsic-size:\s*[^;]*84px/, "需给占位高度避免滚动条跳动");
});

/* 2026-12-23 趋势曲线语义色：疲惫/疼痛不再写死，浅色主题单独加深到 4.5:1。 */
test("趋势曲线语义色：疲惫/疼痛走 token，纸灯/绿茵满足对比度", () => {
  assert.match(css, /--ml-tired:\s*#7FA8D8/, "基础疲惫色 token 缺失");
  assert.match(css, /--ml-pain:\s*#C98A6A/, "基础疼痛色 token 缺失");
  assert.match(css, /--ml-tired:\s*#2E6CA8/, "浅色主题疲惫色 token 缺失");
  assert.match(css, /--ml-pain:\s*#9A4B2A/, "浅色主题疼痛色 token 缺失");
  assert.match(css, /data-key="tiredness"[^{}]*\.ml-spark-line\s*\{[^}]*stroke:\s*var\(--ml-tired\)/, "疲惫曲线应引用 token");
  assert.match(css, /data-key="pain"[^{}]*\.ml-spark-line\s*\{[^}]*stroke:\s*var\(--ml-pain\)/, "疼痛曲线应引用 token");
  [["#F7F1E5", "纸灯"], ["#E6F2E2", "绿茵"]].forEach(([bg, name]) => {
    assert.ok(coreModule.contrast("#2E6CA8", bg) >= 4.5, name + "疲惫曲线对比度不足");
    assert.ok(coreModule.contrast("#9A4B2A", bg) >= 4.5, name + "疼痛曲线对比度不足");
  });
});

/* 2026-12-23 迭代：状态条走合成层，140% 字号换行，标题栏裁掉扫光溢出。 */
test("状态条动画：宿主条与面板自绘条都用 transform: scaleX，不再过渡 width", () => {
  assert.match(nativeCss, /#statmeters :is\(\.meter, \.rightMeter\) > div \{[\s\S]{0,420}width:\s*100% !important;[\s\S]{0,240}transform:\s*scaleX\(var\(--ml-meter-pct, 0\)\)[\s\S]{0,120}transition:\s*transform 180ms ease/s);
  assert.doesNotMatch(nativeCss, /transition:\s*width\s+180ms/, "宿主状态条不应再过渡 width");
  assert.match(css, /\.ml-bar-fill \{[\s\S]{0,280}transform:\s*scaleX\(var\(--ml-bar-scale, 0\)\)[\s\S]{0,120}transition:\s*transform \.22s ease/s);
  assert.doesNotMatch(css, /transition:\s*width\s+\.22s/, "自绘条不应再过渡 width");
});

test("140% 字号：状态值与着装槽位允许换行，标题栏裁掉扫光伪元素溢出", () => {
  assert.match(css, /\.ml-head \{[^}]*overflow:\s*hidden/, "标题栏需裁掉 ::after 扫光造成的横向 scrollWidth");
  assert.match(css, /\.ml-stat-v \{[^}]*white-space:\s*normal;[^}]*overflow-wrap:\s*anywhere/s, "状态值应换行而不是省略号截断");
  assert.match(css, /\.ml-slot-v \{[^}]*white-space:\s*normal;[^}]*overflow-wrap:\s*anywhere/s, "着装槽位名应换行而不是省略号截断");
});
