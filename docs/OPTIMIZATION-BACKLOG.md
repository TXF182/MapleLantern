# MapleLantern 优化清单（2026-12-24 核查更新）

基线：**2.1.2**（含 2026-12-23/24 五轮迭代与交付复核，已随 2.1.2 发布；图库保持 2.0.0）。
核对原则：只把「代码已落地 + 有门禁/测试可复查」的项打勾；旧清单里已完成但描述残留的项一并纠正。

## 0. 本轮核查结果

核查命令与实测（Linux / Chromium）：

- `node tools/version-check.js` → PASS 2.1.1（六源 + 图库依赖 + 文档）。
- `node tools/check-theme-tokens.js` → PASS，普通规则硬编码色 **0**（第四轮由 273 全部清零；六源全 0，基线已同步）。
- `node tools/theme-matrix.js --check` → PASS，9 主题 × 2 页（设置 / 此刻）共 **18 张** 390×844 截图与基线逐像素比对通过。
- `node tools/bench-budget.js --check` → PASS，启动负载 **314,755 B**（js 211,629 / css 103,126）。
- `node tools/bench-runtime.js --check --runs 7` → PASS：boot.total 31.2ms / opt200.p95 32ms / longTask.max 176ms / gallery.open.p95 107ms / passage.long.p95 71ms。
- 全量 `node tools/run-tests.js` → **627/627 PASS**（51 文件，403.5s，fail 0 / cancelled 0 / skipped 0）。
- Chromium 390×844 真渲染：9 主题设置页与此刻页面板宽度、页面横向滚动宽度一致；主题矩阵脚本 pageerror 0。
- Chromium 280×844 实测：主题说明区 `.ml-theme-meta` 宽 238px、右缘 259px 落在面板右缘 272px 内，撤销按钮 43×32 不越界，页面 `scrollWidth=280`；焦点停在纸灯卡、鼠标掠过翡翠再移开，根主题从 `jade` 正确回到 `paper`。

旧清单状态纠正：原清单头部仍写 2.0.8，且把「运行时耗时门禁 / 不透明模式 / 时段主题 / 趋势悬浮读数」留在未做或半做状态；实际前三项已在 2.1.0 落地，本轮补齐最后一项。原「主题卡片微缩预览」与「拆 CSS/JS」已有结论（已有预览 / 不拆），不再重复立项。

## 1.4 第五轮迭代（2.1.1 后，主题可访问性与说明预览）

按用户「除了新增主题，其他全做了」执行：不新增第 10 套主题、不删除既有主题；版本仍 2.1.1，未打包、未发布。

- [x] **8 套主题三层表面对比度修复**
  - `src/core.js` 的 `PALETTES` 与 `src/style.css` 各主题块、`src/maplelantern-native.css` 同步修色：`cyberpunk` faint `#7F98B8`；`amber` faint `#9D917C`；`jade` faint `#8BB6AA` / jade `#A8E86A` / danger `#F08B86`；`star` faint `#A594B9` / rose `#E6A56A` / danger `#EE7F8C`；`fog` faint `#92ABA5` / accent 冷雾蓝 `#9DC4DA` / accentInk `#0B1A1C` / rose `#D69A70` / danger `#EE7388`；`school` 绿黑板底 `bg #101A14` / `bgSoft #17251D` / `bgRaise #203126`、文字 `#E8EEDF` / `#A6B8A9` / `#889E90`、粉笔灰绿 accent `#AFC29A` / accentInk `#141A0D` / jade `#7FB0FF` / rose `#D99A86` / danger `#F2788A`；`paper` faint `#695B4E` / jade `#2D627E` / rose `#9A5525`；`grass` faint `#4C6555` / jade `#1F5E8A`。
  - 原生四层表面同步并修正 `--mln-surface-3`（amber `#221C13` / jade `#173D34` / fog `#18353A` / school `#223227`），避免最深层表面文字跌破 AA。
  - 全部 8 套主题在 `bg / bgSoft / bgRaise` 上 `text / muted / faint / accent / jade / rose / danger` 均 ≥ 4.5:1（最低 `paper rose on bgSoft 4.55:1`）；原生 4 层表面同口径校验通过。
- [x] **主题区分度**
  - `fog` 强调色由琥珀金改为冷雾蓝 `#9DC4DA`，与 `amber` 强调色 ΔE 57.8、与 `jade` ΔE 30.5；`school` 改为绿黑板 + 粉笔灰绿，与 `amber` 强调色 ΔE 29.7、整套色板平均 ΔE 18.5。
  - 主题矩阵测试新增语义色两两 ΔE ≥ 18 护栏（`accent/jade/rose/danger` 两两），实测最低 21.2。
- [x] **`auto` 改名「跟随游戏」并校验宿主强调色**
  - 显示名由「自动」改为「跟随游戏 / Follow Game」，避免与「主题跟随时段」混淆；`auto` 预览卡中心字形 `A` → `↻`；`reset.theme` 改「主题回跟随游戏 / Theme back to Follow Game」。
  - `src/core.js` 新增 `cssColorToHex`（`#RGB` / `#RRGGBB` / `rgb()` / `rgba()`；alpha<1 与命名色返回 null）与 `hostAccentColor`：宿主强调色需同时对 `bg / bgSoft / bgRaise / accentInk` ≥ 4.5:1，否则回退赛博蓝 `#5B8DEF`。
  - `src/render.js` 新增 `hostTokenValue`（依次读 `documentElement`、`body` 计算样式）与 `applyThemeSurface`：仅 `auto` 写入校验后的 `--ml-accent`，`CSS.supports` 支持时写 `color-mix` 到 `--ml-accent-soft`，继续转发 `radius / cardRadius`；换到固定主题时清掉内联覆盖。
- [x] **色弱非颜色线索与语义角色 token**
  - 根块新增 `--ml-success / --ml-arousal / --ml-trauma / --ml-focus` 角色别名，原生根块同步 `--mln-*`；快捷状态点、趋势线 stroke、趋势标题/提醒、vdelta/delta-chip 改消费别名。
  - `[data-cb="1"]` 扩展：趋势线按 key 区分虚线型（stress `5 2`、trauma `1 3`、tiredness `6 2 1 2`、arousal `2 2`、pain `8 3`）；快捷状态点按语义改形状（方形/三角/菱形/胶囊/空心圈）；趋势提醒边框改虚线。
- [x] **主题说明与预览 / 撤销体验**
  - `THEME_META` 9 项均带 `descKey`，中英文各补一句描述；新增 `settings.themeHint`、`theme.previewing`、`theme.undo`、`theme.undoHint`。
  - 设置页主题网格下方新增 `.ml-theme-meta`：显示名称、说明、预览标记与撤销按钮；鼠标 `pointerenter/pointerleave`、键盘 `focus/blur` 临时预览主题且不写设置，触屏不触发；点击落盘后显示「撤销」，撤销恢复原主题与 `themeMode`（含跟时段模式）；鼠标离开时若焦点仍在主题组内则回到焦点卡预览、否则回已保存主题；`themeMode=phase` 时悬停基准主题卡也预览该主题，点当前基准主题强制固定并提示。
  - 设置页主题列表改用 `C.THEME_META.map(...)`；`tests/env.js` 新增 `hostCss` 钩子，在挂载前注入宿主变量，供 DOM 测试真实走完「校验→采用/回退」。
- [x] **测试与基线**
  - `tests/core.test.js` 三层表面对比度 + 宿主色解析/校验/回退（30/30）。
  - `tests/theme-matrix.test.js` 8/8：文案/descKey、三层对比、语义色 ΔE 与雾港/旧校舍区分度、`style.css` 与原生块落值同步、原生四层表面 AA、18 张视觉基线。
  - `tests/dom.test.js` 76/76：新增主题说明/悬停/聚焦预览不落盘、触屏忽略、撤销与时段模式撤销、宿主强调色采用/回退/换固定主题清理内联覆盖，以及 2026-12-24 复核补充的「切换模式清旧撤销」与「跟时段点新主题自动固定/模式控件同步/提示」两条回归；保留全部既有断言。
  - `tests/contract.test.js` 109/109；`tests/theme-token.test.js` 与 `tests/theme-matrix.test.js`、`tests/core.test.js` 定向 41/41。
  - `node tools/theme-matrix.js --update` 重建 18 张 WebP 基线后 `--check` → **PASS（9 主题 / 18 张，全部 0.000%）**；`node tools/check-theme-tokens.js` → PASS 普通规则硬编码色 **0**。
  - 全量 `node tools/run-tests.js` → **627/627 PASS**（51 文件，403.5s）；`node tools/bench-budget.js --check` → PASS **314,755 B**；`node tools/bench-runtime.js --check --runs 7` → PASS。
- [x] **2026-12-24 交付复核修补**
  - 手动切换「主题跟随时段（固定/跟时段）」时清除上一步主题切换的撤销快照，旧撤销按钮不再可见，也不会把后来选的模式一起回滚。
  - 跟时段模式下点新主题：走 `setSetting` 统一路径自动固定并提示关闭时段跟随；点当前基准主题仍显式固定 + 提示；主题卡点击与撤销后调用 `syncModeControl()` 同步模式分段控件选中态。
  - `tests/dom.test.js` 新增两条回归（76/76 PASS）；全量 627/627 PASS；18 张主题矩阵基线 0.000% 不变；token 硬编码色 0。

## 1.3 第四轮迭代（2.1.1 后，style.css 全量 token 化）

- [x] **`style.css` 273 处普通规则硬编码色清零**
  - 新增基础语义 token：`--ml-cool`、`--ml-bar-*`、`--ml-scrim-bg`、`--ml-toast-*`、`--ml-panel-border/shadow/sheen`、`--ml-card-shadow`、`--ml-btn-shadow`、`--ml-seg-checked-*`、`--ml-stat-accent-*`、`--ml-mark-face/shadow`、`--ml-orb-*`、`--ml-ring-*`、`--ml-chip-night-*` / `--ml-chip-dusk-*`、`--ml-color-dot/wheel/ink` 等，普通规则统一改为 `var()`。
  - 主题块补齐覆写：`amber / cyberpunk+auto / jade / grass / star / paper` 定义自己的面板描边/阴影、标记、卡片阴影、分段选中与灯珠变量；赛博块把装饰高亮/条纹/按钮/火焰/状态条收进 `--ml-cy-*`、`--ml-panel-stripe*` 等局部 token。
  - 删除重复主题覆写规则（`grass / paper / amber / jade / star / cyberpunk` 的 `.ml-mark`、`.ml-panel`、强调卡阴影、分段选中、orb 等规则块），基础规则统一消费 token，减少级联与体积。
  - 修复赛博抽屉模式优先级：补回 `#ml-root:is([data-theme="cyberpunk"], [data-theme="auto"]) .ml-panel { background-color: var(--ml-panel-bg); background-image: var(--ml-tex-panel); }`，避免抽屉顶部渐变错误覆盖主题纹理。
  - 预览与原生层同步：9 个 `[data-theme-preview] .ml-theme-scene` 背景移入局部 `--ml-pv-scene-bg`；auto 卡中心 A 用 `--ml-pv-auto-*`；原生纸灯便利店商品字色收进 `--mln-paper-goods-*`；原生入口收进 `--mln-entry-*`；orb 四相位火焰、chip、toast、coach、scrim、sheet、switch、slider、color-dot、按压态、滚动条、凝光层等零散硬编码色全部 token 化。
  - 门禁与测试：`tools/theme-token-baseline.json` 更新为 `total: 0`（六源全 0）；`tests/theme-token.test.js` 改为全量收敛锁定；`tests/contract.test.js` 4 条旧字面量断言改守 token 语义（紫夜 `--ml-mark-face` / `--ml-panel-shadow`、强调卡 `--ml-stat-accent-shadow`、纸灯 `--mln-paper-goods-ink`、凝光 `--ml-panel-sheen`）。
- [x] **视觉一致性复核**
  - `node tools/theme-matrix.js --check` → **PASS（9 主题 / 18 张，全部 0.000% 差异）**。
  - 全 DOM 计算样式对比（9 主题 × 设置/此刻两页，全部元素与伪元素 25 个属性，改前临时备份，验证后已删）：**0 差异**。
  - 合成状态对比（9 主题 × 实底/抽屉/色盲/原生 × 悬浮球 4 相位，32 个关键选择器，180 状态）：修复赛博抽屉优先级后 **0 差异**。

## 1.2 第三轮迭代（2.1.1 后，主题 token 第一批 + 主题矩阵视觉基线）

- [x] **非 style 三个 CSS 文件硬编码色清零（69 处）**
  - `custom.css` 7 处：按钮三段高光 / 舞台卡片高光收进 `--mlc-btn-sheen`、`--mlc-card-sheen`（`html[data-mlc="on"]` 根块）。
  - `effects.css` 61 处：遮罩 `#000` 统一 `--ml-mask-ink`；9 主题环境光伪层的背景渐变（`auto/cyberpunk/amber/jade/star/fog/school/paper`）收进各自作用域的 `--ml-fx-layer-bg`；去掉 `auto` 天光里已有主题兜底的 `var(--ml-sky-*, rgba(...))` 颜色 fallback。
  - `deco.css` 1 处：去掉 `.ml-deco-external` 在 `color-mix` 前重复的静态 `rgba(198,138,46,.12)` fallback（保留宽兼容的 `color-mix` 正式值）。
  - 基线 342 → **273**，剩余 273 处全部在 `style.css`。
- [x] **主题矩阵视觉基线**
  新增 `tools/theme-matrix.js`：9 主题 × 「设置」「此刻」两页，390×844、DPR1、Chromium 真渲染；基线为 `tests/visual-baseline/theme-matrix/`（18 张 WebP + `manifest.json`，约 480 KB）。`--check` 在 Chromium canvas 内做与 pixelmatch 同口径的 YIQ 像素差（threshold 0.12、单图差异阈值 0.3%）并校验主题顺序 / 面板宽度 / 页面无横向溢出 / pageerror；`--update` 仅在有意改视觉后执行。
- [x] **测试锁定**
  `tests/theme-token.test.js` 增加第一批收敛断言（effects/custom/deco 为 0、总量 ≤273 且等于 style 剩余）；`tests/theme-matrix.test.js` 校验 18 张基线、清单哈希、指标与工具使用像素差对比。

## 1. 2026-12-23 第二轮迭代（本轮）

- [x] **状态条改合成层动画（宿主条 + 面板自绘条）**
  宿主 `#statmeters :is(.meter,.rightMeter) > div` 保持 inline `width` 不动（`readPercent` 与读数仍读它），CSS 改为 `width:100% + transform: scaleX(var(--ml-meter-pct)) + transform-origin:left center`，`transition` 只留 `transform 180ms`；`syncMeterFills()` 在每次 `markStatmeters()` 把宿主宽度换算成三位小数比例，第三方追加的额外状态行一并同步。面板自绘 `.ml-bar-fill` 同步改走 `--ml-bar-scale` + `scaleX`，`transition: transform .22s`。Chromium 390×844 实测 70% → `--ml-meter-pct:0.700`、`matrix(0.7,0,0,1,0,0)`、条宽 32/46≈0.70，改成 25% 后 0.250；`transition-property` 仅 `transform`。
- [x] **图库 122 项打开减负**
  旧实现每张缩略图各建一只 `IntersectionObserver`（打开图库同步创建 122 只）且每项各挂 click 闭包。改为共享一只观察器（进入视口 `unobserve`，搜索重建时 `pruneThumbObserver()` 摘掉已删除节点）、网格级 click 事件委托、`DocumentFragment` 一次插入。新增/更新测试锁定「122 项共 1 只观察器、触发单张只拉 1 张图」。
- [x] **140% 字号与 320 边界走查**
  `.ml-stat-v` / `.ml-slot-v` 由 nowrap 省略号改为正常换行 + `overflow-wrap:anywhere`（大号金额 `.is-accent` 仍保持 nowrap）；`.ml-head` 加 `overflow:hidden` 裁掉打开扫光 `::after` 造成的横向 `scrollWidth`。Playwright 390×844 与 320×700、`scale=140` 逐 7 个页签实测：无可见元素越界/无省略号截断（`badCount=0`），面板 `scrollWidth == clientWidth`（372/302），此前点击页签后为 818/372、664/302；长地点名与长衣物名确认折成两行。
- [x] **运行时门禁加真实重场景**
  `tools/bench-runtime.js` 增加 `deco.open.p95`（切布景页模组纯渲染，≤80）、`gallery.open.p95`（打开 122 项图库同步耗时，≤240）、`gallery.scroll.p95`（12 步强制布局，≤20；关掉 content-visibility 对照为 30–43ms）、`passage.long.p95`（120 段 passage 刷新，≤200）；冷启动两轮丢弃，`longTask.count` 沿用首帧+opt 阶段口径、`longTask.max` 覆盖全阶段。`tests/runtime.test.js` 同步锁住新阈值上限。

## 1.1 第一轮落地（2026-12-23 优化轮）

- [x] **趋势曲线交互读数**（补齐旧清单「悬浮读数仍待补」）
  `render.js` 的 `sparkline()` 增加整条命中区、竖向游标线与游标点；`pointermove`（鼠标）与 `pointerdown`（触摸）按最近点显示「状态名 数值% · 第 x/n 次换页」，`pointerleave/pointercancel` 恢复底部说明。触摸端 `touch-action: pan-y`，不让读数手势锁死纵向滚动；曲线颜色保留语义线，游标不拦截指针。新文案 `trend.hint` / `trend.readout` 中英对齐。
- [x] **图库长列表跳过视口外渲染**
  `.ml-deco-pick` 加 `content-visibility: auto` + `contain-intrinsic-size: 88px 84px`（121+ 项选择器滚动时按占位高度补位；旧 WebView 忽略该属性）。Chromium 实测 `contentVisibility=auto`、网格可滚动。
- [x] **疲惫/疼痛曲线色 token 化 + 浅色主题对比度修复**
  原 `#7FA8D8 / #C98A6A` 在纸灯/绿茵底色上只有约 2.1–2.5:1，线稿发虚。新增 `--ml-tired` / `--ml-pain`：深色主题沿用原值，纸灯/绿茵改为 `#2E6CA8 / #9A4B2A`（对底色 4.75:1 以上）。token 基线 346 → **342**（style.css 277 → 273）。

## 2. 已落地（2.1.1 及前序，复核后不再列为待办）

- [x] 设置项单一真源：`OPTION_SWITCHES` / `OPT_ATTRS` / `optionDefault()` / `optionEnabled()` 派生 DEFAULTS、净化、开关页与根属性。
- [x] 视觉预设四组、动效三档（静默/克制/完整）、系统减少动效一致性、高对比与色弱辅助。
- [x] 「此刻」本步变化条（覆盖意志力）、身心行内浮签、阈值一次脉冲 + `!` 符号 + `aria-live`。
- [x] 趋势图阈值虚线、峰谷读数、当前点；本轮补上悬停/轻点读数。
- [x] 系统页本地性能面板（applies/writes/saved/sweeps/packs/ceNorm/lastRender/启动分段/长任务，可清零）。
- [x] 运行时耗时门禁 `tools/bench-runtime.js --check` 与启动负载预算 `tools/bench-budget.js --check`。
- [x] 实底模式（`data-ml-solid`，不透明 + 去模糊/纹理）、主题跟随时段（`themeMode: fixed|phase`，默认 fixed）。
- [x] 280px 窄屏边界、触摸端 44px 热区（预设按钮、看趋势透明外扩）。
- [x] 布局读取缓存（`beginLayoutFrame/endLayoutFrame`）与 `step.p50` 单步渲染指标。
- [x] 主题 token 门禁 `tools/check-theme-tokens.js`（基线 342 → 273 → **0**，只许减不许增）。
- [x] 测试清理：`tests/helpers.js` 收敛 26 文件重复 helper，删除 20 个旧探针/夹具，版本断言统一到 `tools/version-check.js`。

## 3. 待办清单（按优先级）

### P1 · 视觉一致性 / 性能底座

- [x] **主题 token 化第一批（非 style 三文件，69 处）**（2026-12-23 第三轮落地：`custom/effects/deco` 清零，基线 342→273；见 §1.2）
- [x] **主题全量 token 化（style.css 余 273 处）**（2026-12-23 第四轮落地：六源普通规则硬编码色清零，基线 273→0；视觉矩阵 18 张 0.000%、全 DOM 与 180 合成状态计算样式 0 差异；见 §1.3）
- [x] **状态条改合成层动画**（2026-12-23 第二轮落地：宿主条 `--ml-meter-pct`、自绘条 `--ml-bar-scale`，`transition` 仅 `transform`；见 §1）
- [x] **140% 字号全页走查**（2026-12-23 第二轮落地：390×844 + 320×700 逐页签 `badCount=0`；见 §1）
- [x] **主题矩阵视觉基线**
  2026-12-23 第三轮落地：`tools/theme-matrix.js` + 18 张 WebP 基线 + `manifest.json` + 单元测试；见 §1.2。
- [x] **长列表 / 大页扫描运行时门禁扩展**（2026-12-23 第二轮落地：`deco.open / gallery.open / gallery.scroll / passage.long` 四项预算；见 §1）

### P2 · 体验候选池（已核查：当前源码未实现，立项前先复核）

以下来自 2026-12-23 功能盘点，按「直观 / 精美 / 性能」排序，均不碰游戏存档：

- [ ] **「历程」长线记录**：按天快照 + 金钱变化 + 阈值事件时间线，支持导出 JSON。现状只有最近 72 点 × 5 项本地趋势，无按天聚合。
- [ ] **阅读辅助**：长剧情页内查找、阅读进度条、回到顶部/底部、专注阅读（临时收起悬浮球）。现状无页内查找与阅读进度 UI。
- [ ] **一键反馈包**：系统页导出脱敏诊断包（版本/主题/视口/开关/第三方适配命中/最近错误 + 可选截图），区别于现有「复制诊断」文本。
- [ ] **状态解读卡**：点任意状态行查看含义、阈值后果与当前档位，和现有阈值/趋势联动。
- [ ] **主题工作室**：在现有自定义外观之上支持命名保存多套配色方案与分享码导入导出；依赖 P1 的 token 化继续推进。
- [ ] **布景预载与转场**：按地点链空闲预载下一场景图，切场景淡入/交叉淡化；扩展天气联动滤镜。
- [ ] **快捷栏升级**：从单一「继续」关键词扩展为多个可固定快捷动作，支持拖拽收纳；注意不挡正文选项。
- [ ] **兼容安全模式**：检测到第三方弹层冲突时一键切到兼容配置（关原生层、保留灯台面板），附自检说明。

## 3.A 布景图库（ImagePack）画风与素材优化清单（2026-12-26 核查）

基线：图库 **2.0.1**，121 背景 + 121 前景，全部 512×256 RGBA、双帧逐像素一致；背景二值 alpha、统一平涂画风、全彩不限色，前景保留软 alpha。121 背景已按统一画风重画、school 前景重画贴边并打包 2.0.1。

### 3.A.0 本轮取证方法与实测现状（可复查）

- 工具：Python 3 + Pillow/Numpy，遍历 `imagepack/img/decorations/ml/{background1,foreground1}/*.png`，读尺寸/模式/alpha 直方图/双帧差/唯一色数/饱和度/明度/文件体积；规格门禁走既有 `validate_background.py` / `validate_foreground.py`。
- 实测现状：
  - 规格：242 张全部 512×256 RGBA；背景 121 张双帧最大通道差 **0**、alpha 全部二值（无中间灰雾）；前景 121 张双帧差 **0**、中央人物带 `x=86..237` 不透明像素 **0**，软 alpha 只落在左右装饰带。
  - 画风离散度：背景唯一色数 14,007–35,848（中位 26,888），饱和度均值 0.139（0.035–0.345），明度均值 68（17–121）；暖室内/亮户外偏饱和明快，矿洞/夜街/刑场偏暗低饱和，整体已是一套「软像素手绘插画」，但来源批次不同，明暗与颗粒密度有参差。
  - 体积：背景均值约 102 KB/张（79–123），前景均值约 16 KB/张（3–34）；整包约 14.07 MB（未量化）。
  - 参考图：用户给的 9 场景插画拼图（书房/水族餐厅/圆桌晚宴/庭院树/电视墙/舞台木偶/天文台/蓝窗温室/车库红车），偏**干净平涂 + 明确单一光源 + 大块面配色 + 中心主体构图**，线条细、材质平滑、元素成组；风险是部分偏写实、人物剪纸感强、个别画面元素过密、宽屏裁切后主体可能变小。
- 外部参考（仅作方法借鉴，不复刻其内容）：Pixel Art School SPECC（故事/情绪/焦点/平衡）、Blasphemous 调色板经验（近白不用纯白、前景比背景推对比、人物剪影须在实景上测过）、Comfy Engine 大气透视（远景更接近天空色、降饱和、减内部对比）、Clip Studio 明度分层、Seele VN 背景指南（对话场景背景要简化细节、光照连续性、必须在目标分辨率/移动端实测）、Madwomb VN 教程（背景须在色相/明度/饱和度/细节层次上与人物拉开对比，前中后景分层）。

### 3.A.1 P0 · 不破坏既有口径的事实核对与门禁补强

- [ ] **画风离散度量化基线**：新增工具脚本输出每图「唯一色数 / 饱和度 / 明度 / 边缘密度 / 中央带忙度」一张矩阵表，先沉淀 2.0.0 现状基线（数值只报警、不 FAIL），作为后续任何重绘/调色前后对照；避免再凭单图肉眼判断「变糊/变块」。
- [ ] **中央人物带可读性复核（叠剪影实测）**：对 121 张背景逐张叠代表人物剪影，跑既有中央带边缘密度/反差门禁；标出忙度超阈值的图，优先只改中央带（压暗反差、降纹理），不动两侧场景。
- [ ] **光照方向与家族色板登记**：按暖室内 / 冷森林 / 砖城镇 / 石教堂 / 矿洞 / 工业 / 幻想 / 夜街 8 个家族，登记主色/阴影色/高光色与主光向；跨图同一家族明度、色温、颗粒密度对齐表，作为出图与复核依据。
- [ ] **移动端小图复核**：在 216×192 可见区与手机缩略图尺寸下复查，元素过密的场景（电视墙类、大屏多窗类）保留单一主视觉，砍掉缩小后不可辨的细碎装饰。

### 3.A.2 P1 · 向参考画风靠拢的素材优化（分批，先样板后批量）

- [ ] **风格样板对照板**：选 3–5 张代表图（暖室内 / 户外 / 夜街 / 矿洞 / 幻想），按参考图的「平涂大块面 + 明确光源 + 细线条 + 平滑材质」方向出样板，并排叠在人物剪影上，确认基调后再决定是否批量，不直接全库重绘。
- [ ] **明暗与饱和收口**：参考图整体明度更高、色块更整；对偏灰暗、颗粒偏粗的旧图，先评估统一的明度/饱和度微调（沿用既有 `desaturate.py` 只改 RGB、不动 alpha/尺寸的口径），逐家族人工核对，不做全库自动压色。
- [ ] **构图与主体位置**：中心主体落在三分点附近，地平线/家具顶面高度同一场景链上保持一致；宽屏素材按 216×194 内容矩形二次裁切，保证裁后主体不缩到边角。
- [ ] **人物/动物主体剔除**：背景层不画人物、不出现剪纸感木偶/动物主体；舞台类含人物的场景，重绘为空场景或把人物区留空。
- [ ] **材质与细节克制**：材质只保留木/石/砖/布/陶/植物/金属/水等场景已有材质，纹理用块面表达；去掉写实贴图、照片级皮肤毛发细节、电影级体积光与景深。

### 3.A.3 P2 · 体积与管线（性能）

- [ ] **体积预算与量化可行性复测**：现状 14.07 MB 未量化；复测 2×/3× 高清素材与调色板量化两条路线的体积/清晰度取舍（历史结论：素材本身是软像素 3 万级中间色，后处理只在「糊」和「块」之间取舍，根解是提高画布密度，代价是包体 14.6→约 35/70 MB）。结论写回 `KNOWLEDGE.md` §17.15，不重复踩已否决的硬边化/中值限色。
- [ ] **前景与背景配对一致性检查**：脚本比对同名背景/前景的色板与明度是否同一环境；前景软 alpha 边缘与背景衔接处不出现白边/发光描边。
- [ ] **新场景出图管线固化**：把「源图 → 比例裁切 → 贴 216×194 内容矩形 → 双帧复制 → alpha 清边 → 门禁校验 → 拼对照图肉眼复核」流程写成可复跑脚本与检查清单，新入库素材必须过 `validate_background.py` / `validate_foreground.py` + 叠剪影复核。

### 3.A.4 明确不做（历史已否决，避免返工）

- 不对全库跑 64 色量化/抖动/中值硬边化/AI 硬边重画（1.9.10 / 1.9.11 已否决，会把手绘压成大块像素）。
- 不做昼夜/天气变体图：滤镜层已按天气/时段染色压暗，重复出图会双重压暗。
- 图库未改动时不随本体升版；素材或依赖变化才独立升 ImagePack 版本。
- 不改存档、不写游戏数值；背景/前景目录严格分开，不把不透明背景图放进前景槽。

## 3.B 参考模组 DoL-UI-Soft-Wet 借鉴清单（2026-12-27 核查）

- 来源：<https://github.com/102326/DoL-UI-Soft-Wet>（Soft & Wet Next，Stone Free 引擎；实载基线 Thalia 0.5.13.8）。核查只读其 README / DECISIONS / ARCHITECTURE / COMPATIBILITY 原始文档，未复刻其内容。
- 灯台现状基线：2.1.2 + 图库 2.0.1；设置项全部为开关（`OPTION_SWITCHES` 12 项），无滑杆类排版/字体/通透度配置；天气为染色滤镜 + 雪雾混合层；无离线可视化工作台；商店/衣柜布局已适配，返回锚点待核查。

### 3.B.1 灯台已有，不重复立项
- 暗色整套主题预设（灯台 9 套主题 + 对比度/区分度/色弱线索）；强调色跟随宿主并做对比度回退，另带自定义 `input[type=color]` 取色器（`render.js` 2498）；长列表观察器/事件委托/content-visibility 减负；触摸 44px 热区；动效三档 + 系统减少动效；运行时负载/长任务门禁；第三方兼容诊断页。
- 紧凑/舒适状态条切换（`density` cozy/compact，`render.js` 2570）；主题预览不落盘（`data-theme-preview` 内存预览）；模块关闭时 `destroy()` 撤下事件/观察器/子层与临时节点（`render.js` 3153、`maplelantern-native.js` observer disconnect/off）；关闭回退打开前焦点（`lastFocus`）；面板内重绘保留滚动位置（`keepScroll`）。

### 3.B.2 新候选（按「直观 / 精美 / 性能」排序，均不碰存档与游戏数值）

| 优先级 | 项 | 参考做法 | 灯台现状与差距 | 可行性 / 风险 |
| --- | --- | --- | --- | --- |
| P1 | 阅读排版滑杆 | 正文/控件字号、行距、段距分别调；就地试读、保住阅读位置，取消撤预览 | 灯台无自字号/行距配置，仅随宿主 140% 缩放 | 原生 CSS 变量 + 滑杆即可；需带旧 WebView 降级，不引入构建依赖 |
| P1 | 玻璃通透度滑杆 | Acrylic 0–100% 连续可调，可关；关掉仍区分前景/背景/焦点 | 灯台只有「实底」二元开关，无连续通透度 | 复用现有模糊/纹理层，加一个透明度量；注意低端机模糊性能 |
| P1 | 偏好草稿/提交边界 | 表单持草稿、取消撤预览；只提交改动字段；保存成功才通知订阅者；失败留草稿可重试；订阅异常彼此隔离 | 设置单源化已落地，草稿与部分提交/通知边界可补强 | 改 `setSetting` 与订阅路径，配偏好回归测试；风险低 |
| P1 | 天气/时段图形层评估 | 雨夜/血月等局部边缘 WebP 静图微移或窄幅动图，Canvas 复用底图，渐隐蒙版、点击穿透；可关，卸载清图层/动画/轮询；桌面与平板看帧率/温升取舍 | 现仅有染色 + 雪雾混合，无独立图形素材层 | 先做离线样板评估体积/温升再定默认；素材只压在边缘渐隐区，不挡正文命中 |
| P2 | 本地字体选择 | 可选本机 TTF，临时注册 FontFace 就地试读、缺字系统字体补齐；保存写本站 IndexedDB，切回系统字体清旧文件 | 无字体配置 | 涉及 FontFace/IndexedDB 生命周期与清理；先做取消/切回/重载回归 |
| P2 | 抽屉详情返回锚点 | 商店/衣柜底部抽屉，返回焦点与滚动位置回到原项；搜索词/选区/试穿状态保留 | 布局已适配，返回锚点与状态保留待核查 | 复用既有事件委托；失配时保留内嵌操作 |
| P2 | 离线工作台 | 一页式离线样例（侧栏/商店/衣柜/值守轮入口），无需游戏宿主即可目检与回归 | tools 只有门禁脚本，无可视离线样例 | 纯静态 HTML + 夹具数据；先出设置/此刻两页样板 |
| P2 | 动效独立轨道与反向 | 每个表面独立动画轨道，从当前进度反向、失效取消；reduce motion 直达终态 | 动效三档已有，轨道反向/中途撤销未明确 | 收敛到 Web Animations/CSS transition；不引入 GSAP |
| P3 | 贴边工具柄 | 可拖拽高度、越中线换边、可隐藏，隐藏后从设置找回 | 灯台侧栏走宿主原生，不接管柄位 | 适用性低；仅在后续自绘工具柄时再做 |
| P3 | 混装兼容矩阵扩列 | ModHub/MapleBirch/头像/作弊/扩展剧情逐项身份识别、结构失配回退、双端实载记录 | 有第三方诊断页，缺逐项混装清单与回归记录 | 补身份白名单 + 失配回退用例；实载需隔离环境 |
| P3 | 长列表迟到回调竞态 | 旧回调不抢焦、不改写新状态、不自动重试；单件查询不遍历全表 | 图库已减负，其余列表待核查 | 沿既有委托/观察器路径补竞态用例 |

### 3.B.2b 2.0.0 复核新增候选（2026-12-27，对照源码取证；均不碰存档与游戏数值）

> 来源：参考仓已发到 v2.0.0（Vue3 + Vite + TS + Node26 构建链，技术栈不可照搬；仅提炼体验与边界规则）。灯台基线 2.1.3。

| 优先级 | 项 | 参考做法 | 灯台现状取证 | 可行性 / 风险 |
| --- | --- | --- | --- | --- |
| P2 | 面板列宽滑杆 | 阅读宽度独立于字号/行距/段距，大屏可收窄到铺满可用区，沉浸模式复用 | root 固定 380px（`style.css` 653，`max-width: vw-32`），无宽度配置 | 加一个宽度百分比/像素变量 + 滑杆；小屏仍受视口约束；旧 WebView 带降级，不引入构建依赖 |
| P2 | 字体名称轻量选择（拆分原 #184 重方案） | 名称模式只存字体名、不复制字体文件、不枚举本机字体；缺字/不可用回退系统字体 | 现无字体配置；原暂缓项卡在 FontFace/IndexedDB 闭环 | 降级为 CSS `font-family` 系统名栈选择：不注册 FontFace、不落文件、不碰 IDB；sanitize + 回退可在 jsdom 闭环；字体文件持久化/注册仍留可实载环境 |
| P3 | 长面板分组锚点 / 一键回顶 | 长弹窗吸顶分组跳转与回顶，平滑滚动不遮挡标题与关闭键 | 侧栏面板偏短，无可分组长窗 | 先评估是否出现超长可分组面板（图库/设置分组）再定；不阻塞输入，减少动态时直接定位 |
| P3 | 回归用例补强（预览污染 / 误操作 / 空结果） | 滑杆连按取消只预览不写盘；Tab/Enter 不误选背后项；空结果/等待态/忙碌光标；迟到回调不抢焦 | 主题预览不落盘、草稿重试、竞态失配丢弃已有；空结果/等待态/误操作键序用例未单列 | 沿既有 env 夹具补定向用例；不改变业务结果 |
| P3 | 兼容契约静态守护 | 语义变量缺值回退原生；区域外只绑自有弹窗、不全局染色；关闭归还自身样式/事件/观察器/节点 | 主题 token 化已落地；缺值回退与越界染色缺断言守护 | 补 CSS/测试守护断言（说明类选择器消费变量、无宿主区硬编码色），防后续主题注入越界 |

### 3.B.3 明确不做（与设计约束冲突）
- **页面接管类（2.0.0 主线，灯台不接管）**：衣柜/存档/商店/战斗/社交长窗替换，跨部位搜索、属性排序、临时 A/B 对比卡，存档分组/覆盖摘要/只读锁——碰原生业务操作与存档，灯台定位只读信息台，保留原生控件与结果。
- **阅读增强类**：阅读历史回看抽屉（环形缓冲静态 HTML）、沉浸阅读、快捷面板/可选底栏/卧室直达——非信息台范围。
- 多套主界面选择器：灯台定位信息台 + 替换层，不做第二套主界面。
- Vue 3 / 组件库 / Tailwind / 运行时定位库 / Vite / TS 构建链：保持原生 HTML + 语义 CSS 变量、无构建期依赖。
- WebGL2 / PixiJS：留在实验范围，不进默认包。

## 3.C 工程 / 性能 / 质量核查清单（2026-12-27 模拟扫描）

### 3.C.0 本轮实测基线（Linux / Chromium，可复查）
- `version-check` PASS 2.1.2；`check-theme-tokens` 基线 0、当前 0。
- `bench-budget.js --check` PASS：js **211,631 / 217,000**（余量 2.5%）、css **103,126 / 107,000**（余量 3.6%）、all 314,757 / 322,000；gzip 单文件最大 `maplelantern-native.js` 68,466 / 74,000。
- `bench-runtime.js --check --runs 5` PASS：opt200.p95 30/60、**longTask.max 243/250（贴近上限）**、deco.open.p95 23.9/80、gallery.open.p95 95/240、gallery.scroll.p95 1/20、passage.long.p95 122/200。
- 静态扫描：CSS 重复选择器均为主题/状态覆写，非死规则；JS 无真重复函数与死代码；测试覆盖 11 个源模块（core/deco-core/deco-panel/dossier-*/render/ui-kit/custom）。

### 3.C.1 新候选（工程 / 性能 / 质量，不并入 §3.B 体验项）

| 优先级 | 项 | 现状取证 | 做法与风险 |
| --- | --- | --- | --- |
| P1 | 体积余量预警与瘦身 | js/css gzip 余量均 <4%，native.js 单文件贴近 74KB；新功能再加会顶破预算 | 新功能前先盘点未用 JS/规则；门禁输出 js 分项与单文件余量；瘦身只删可证实未引用代码，配回归 |
| P1 | 长任务上限贴近 | longTask.max 243/250，首帧/装配路径逼近预算 | 拆解触发节点，为首帧/装配设子预算；不盲目加任务，先定位耗时段 |
| P2 | 探针环境解耦 | 9 个 smoke/探针脚本硬编码 Windows playwright 路径，Linux/CI 无法直接跑 | 浏览器模块路径抽环境变量或自动探测，跨端同一入口；保留原 Windows 路径兜底 |
| P2 | native 适配层专项测试 | `maplelantern-native.js`（4960 行）未被单测直接 require，DOM 模拟覆盖度待补 | 补弹层开关/侧栏/容器泄漏/返回焦点/竞态回归用例，沿既有 env 夹具 |
| P2 | CSS 未引用 class 扫描 | native.css 7759 行，长期缺防膨胀门禁 | 加静态扫描工具（排除动态/宿主 class），只报警不 FAIL，沉淀基线 |
| P3 | 外部数据源基线固化 | quick-rules / location-coverage 依赖游戏 i18n.json / HTML，本环境无数据源 | 把基线样本收进测试夹具，离线可跑；真实包仍以实载复核为准 |
| P3 | 全量测试稳健入口 | 51 文件全量在本环境被 kill，只能分批；缺聚合/内存上限入口 | run-tests 支持分批或提高内存上限，CI 可重复跑完；不改动断言口径 |

### 3.C.2 不重复立项
§3.B 的阅读排版/字体/玻璃通透度/抽屉返回锚点/离线工作台/天气图形层/动效轨道等体验项已登记；本节只补工程与质量面。

### 3.C.3 落地记录（2026-12-27，七项全部完成）
- **P1 体积余量预警**：`bench-budget.js` 输出每行单文件余量与总量 js/css/all 余量；`tests/budget.test.js` 口径不变。
- **P1 长任务拆解**：`bench-runtime.js` 门禁表加余量列，boot steps 前补 settings/root/chrome/apply/layout/passage/bind/native 逐段余量明细。
- **P2 探针环境解耦**：新建 `tools/playwright-host.js`（`loadPlaywright` / `resolveExecutable`，按环境变量→平台候选→playwright-core→playwright 探测）；9 个探针脚本移除硬编码 Windows playwright 路径与 Edge 绝对路径，无候选时交还 playwright 自带浏览器。
- **P2 native 适配层专项测试**：`tests/native-lifecycle.test.js` 覆盖重复挂载幂等、弹层开关幂等、反复开关无容器/样式残留、destroy 清理标记且不被刷新重建、重复 apply 计数有界（5 例）。
- **P2 CSS 未引用 class 扫描**：`tools/check-css-classes.js`（只报警不 FAIL，退出码恒 0）+ `tools/css-class-baseline.json` 基线；当前 318 个灯台前缀 class，未匹配 0；`tests/css-class-scan.test.js` 钉死基线。
- **P3 外部数据源基线夹具**：`tests/fixtures/i18n.sample.json`（快速按钮关键词）与 `tests/fixtures/game.sample.html`（addlocation/$location/`<<location>>`/$bus/passage）；`quick-rules-fixture.test.js`、`location-coverage-fixture.test.js` 离线可跑，真实包仍以实载复核为准。
- **P3 全量测试稳健入口**：`run-tests.js` 按 `ML_TEST_BATCH`（默认 10）分批独立子进程，批间释放内存，汇总退出码；55 文件 6 批全量通过，断言口径未改。

复核：`version-check` / `check-theme-tokens` / `bench-budget --check` / `bench-runtime --check --runs 5` / `check-css-classes` 均 PASS。

遗留（探针脚本，不进本体包、不在门禁）：`compat-smoke.js` / `game-smoke.js` 的第三方混装样本 zip 仍是 Windows 绝对路径，`game-smoke.js` 下载目录兜底写死用户名；`lantern-probe.js` 仍相对路径 require moli-cdp。浏览器/可执行路径已解耦，样本包路径待按需改环境变量传入。

### 3.B.4 参考仓借鉴清单落地记录（2026-12-27，逐项核查源码取证）

| 项 | 结论 | 证据 / 做法 |
| --- | --- | --- |
| 阅读排版滑杆 | **已落地** | core.js 新增 `lineHeight`/`paraGap`（百分比 80–180、5 步进、默认 100，sanitize 钳制）；render.js 写根变量 `--ml-leading`/`--ml-para`；style.css `.ml-body` 定义默认并由 `.ml-note` 行高/段距消费；设置页紧邻字号加两滑杆；中英词典补齐；`core.test.js` 钳制 + `dom.test.js` 变量写入回归。 |
| 玻璃通透度 | **复核已有，不重做** | render.js 700–713 把 `glass` 0–100 连续折算 `--ml-surface-alpha`/`--ml-blur`/`--ml-edge`，配合 `solid` 实底开关；旧二元开关即此路径。 |
| 草稿/提交边界 | **已补强** | dossier-panel.js `commit()` 改为：先 try 提交，宿主返回 false 或写盘异常时保留 `draft`/`pending`（可重试），成功才清空并 `sync()`；写盘失败不把半成品通知出去。`dossier-core.writeSettings` 失败返回 false 已有回归。 |
| 天气图形层 | **评估后不加** | 现状仅 CSS 染色/雾幕/压暗（deco-core filterTint/filterVeil/WEATHER_DIM），无独立粒子或素材层；longTask.max 已贴近 243/250 预算，本轮不叠加图形素材。待真机帧率/温升评估后再定。 |
| 本地字体选择 | **暂缓（缺运行时能力）** | 实测 jsdom 无 `FontFace` / `document.fonts` / `indexedDB`，无法为注册-试读-持久化-切回清理配闭环测试；旧 WebView 降级路径需真机验证。IDB 封装可复用 dossier-assets.js，但功能整体待可实载环境再做。 |
| 抽屉返回锚点 | **复核已有** | 灯台面板内 `keepScroll` 保留 body 滚动（render.js 1186/1197）；`lastFocus` 记录打开前焦点、关闭回退（2758/2844）。商店/衣柜是宿主原生抽屉，不在灯台接管范围。 |
| 离线工作台 | **已补全** | prototype/index.html 脚本/样式对齐 boot.json 加载顺序，补 compat-preload、ui-kit、dossier 四件套、custom、deco-panel 与 ui-kit/custom/ornaments 样式；离线可目检外观与自定义页。 |
| 动效独立轨道与反向 | **复核已有** | 开合为 CSS transition，浏览器天然从当前进度反向；calm 档统杀动画、`data-motion=off` 开关、`prefers-reduced-motion` 媒体查询直达终态；无显式 WAAPI 句柄需单独 cancel。 |
| 混装兼容矩阵 | **补回退回归** | system-compat.test.js 新增 4 例：合法宿主识别、apiVersion 非 1 回退、getCapabilities 非函数回退、装饰探针须为函数。MapleBirch/头像/作弊/扩展剧情无全局探针可识别，实载项留隔离环境。 |
| 长列表迟到回调竞态 | **复核已有防护** | 缩略图异步回调按 `__mlDecoToken` 失配丢弃（不改写新节点）；观察器 unobserve/disconnect、重建 prune 摘掉旧节点；委托 closest 定位。 |
| 贴边工具柄 | **暂缓** | 灯台侧栏走宿主原生，不接管柄位；后续自绘工具柄时再做。 |

### 3.B.5 第二批收口（2026-12-27，行距覆盖一致性）

- **行距倍率覆盖补全**：上轮 `--ml-leading` 只挂基础 `.ml-note`，三处 `.ml-note` 覆写（`field--opt` / `quick-field` / `quick-textfield`）与 `.ml-theme-desc-text`、`.ml-coach-text`、`.ml-compat-action` 行高写死，覆写时把行距倍率盖掉。本轮全部改 `calc(基准行高 * var(--ml-leading,1))`；单行标签/数值/徽标/输入框不跟行距。`contract.test.js` 加契约断言：说明类选择器凡声明 line-height 必须消费 `--ml-leading`，不得写死。

## 3.D 主题专项优化清单（2026-12-27，对照公开规范核查）

- 来源：W3C WCAG 2.2（1.4.3 / 1.4.11 / 2.4.13）、CSS Color Adjust（forced-colors / color-scheme）、MDN `color-scheme`、APCA（WCAG 3 草案）、GOV.UK / Adobe 色彩可及性指南。
- 灯台现状基线：2.1.3，9 套主题（auto + 8），三层表面对比度 ≥4.5:1 已过，色弱非颜色线索、主题说明/预览/撤销、token 化、18 张视觉基线已有。

| 优先级 | 项 | 规范依据 | 灯台现状取证 | 建议 |
| --- | --- | --- | --- | --- |
| P1 | `forced-colors` 高对比度适配 | CSS Color Adjust：`@media (forced-colors: active)`、系统色、`forced-color-adjust` | 全库零规则；面板大量渐变/半透明描边/阴影，强制色模式下层级会丢 | 加一个 `@media (forced-colors: active)` 块：描边改 `CanvasText`/`ButtonBorder` 系统色，去背景图/阴影，用 border 区分层级；配静态断言 |
| P1 | 交互控件非文本对比度 3:1 | WCAG 2.2 SC 1.4.11（UI 组件边界/状态 3:1） | `--ml-line-strong` 实测 on bg 1.66–2.66:1（`--ml-line` 1.3–1.6:1）；按钮/卡片边框靠它 | 交互控件边界抬到 ≥3:1，或补填充/内描边等非颜色线索；补 theme 测试断言 |
| P1 | 系统 `prefers-contrast: more` 响应 | CSS Media Queries 5；OS「增强对比度」 | 已有应用内 `contrast: auto/high` 开关，但不读系统偏好 | 用户未显式设 high 时，`prefers-contrast: more` 并入 high 路径（新增仅 `auto` 下的媒体查询判定） |
| P2 | `color-scheme` 声明 | MDN `color-scheme`：浏览器原生控件/滚动条/取色器 | 全库无声明；`paper`/`grass` 浅色主题下原生控件可能按系统深色渲染 | 按主题根节点设 `color-scheme: dark` / `light`（放在主题块，随换肤切换） |
| P2 | 焦点环对比度自动化守护 | WCAG 2.2 SC 2.4.13 / 1.4.11 | 焦点环用 accent，实测 9 主题 min 4.61:1 已达标；缺断言 | 补 theme 测试断言：accent 对三层表面 ≥3:1 |
| P2 | APCA 辅助诊断（WCAG 3 草案） | APCA Lc；深色主题 WCAG 比值易高估可读性 | 仅 WCAG 2.x 比值；深色主题 `faint`/`muted` 未做感知复核 | 加离线 APCA Lc 计算做提示（不替代 4.5:1 门禁）；核对深色 faint/muted 是否 ≥Lc 60，低则调色 |
| P2 | 主题感知 `::selection` | 文本选中高亮 | 全库无 `::selection` 规则，选中文本用浏览器默认高亮，深色主题下可能刺眼 | 用 accent-soft + 反色文字定义 `::selection` |
| P3 | 跟随系统明暗（themeMode 第三模式） | `prefers-color-scheme` | themeMode 只有 fixed / phase（时段映射） | 可选：`system` 模式明→浅色主题、暗→深色主题；属新增交互，低优先 |
| P3 | 灰度/色弱验收基线 | 色弱设计（形状/图案冗余） | 已有 colorBlind 开关 + 非颜色线索 | 已做；可选补一张灰度快照确认仍可区分，不阻塞 |

### 3.D.1 落地记录（2026-12-27，与 2.1.3 全量审查同批）

| 项 | 结论 | 落点 / 证据 |
| --- | --- | --- |
| P1 forced-colors | **已落地** | `style.css` `@media (forced-colors: active)` 块 + `maplelantern-native.css` 最小块（系统色 ButtonText/Canvas/ButtonFace，去背景图/阴影/backdrop）。native 块必须放在 CE 主题段「模组作弊（CheatExtended）面板：主题只接」注释之前，否则 `feedback-187.test.js` 的切片会把系统色规则误判成 CE 主题；`theme-a11y.test.js` 断言两处存在。 |
| P1 交互控件边界 3:1 | **已落地（新增 token）** | 新增 `--ml-line-ctl`（amber .46 / cyberpunk .70 / jade .50 / grass .72 / star .62 / fog .52 / school .52 / paper .55），三层表面实测均 ≥3.0；高对比块同步。未全局抬亮 `--ml-line-strong`（`contract.test.js` 钉死 grass .46）。`theme-a11y.test.js` 钉死数值。 |
| P1 prefers-contrast: more | **已落地** | `style.css` 仅作用 `#ml-root[data-contrast="auto"]`，用户手选 low 时不被系统偏好覆盖。 |
| P2 color-scheme | **已落地** | `style.css` 根块 + 各主题块、`maplelantern-native.css` 8 个主题块：paper / grass 为 light，其余 dark，随换肤切换。 |
| P2 焦点环 3:1 | **已落地（断言）** | accent 对 bg/bgSoft/bgRaise 三表面 ≥3:1 写入 `theme-a11y.test.js`（41 断言）；门禁默认只提示不阻塞。 |
| P2 APCA 诊断 | **已落地（诊断 + 二轮调色）** | 新增 `tools/check-theme-a11y.js`（APCA Lc 0.0.98G，默认 exit 0；`--check` 仅 muted<60 / faint<40 失败；`--json`）。二轮（2026-12-28）按工具同口径脚本验算后调 6 套深底主题 muted（faint 实测已 ≥45 不动）：cyberpunk `#97ADC8→#9FB4CE`、amber `#A99D87→#BBB09B`、jade `#9BC2B8→#9FC5BB`、star `#B6A4C8→#BCABCD`、fog `#A5B9B2→#A9BCB5`、school `#A6B8A9→#A9BBAC`；三处同步（`core.js` PALETTES / `style.css` `--ml-muted` / `maplelantern-native.css` `--mln-muted`，custom/ui-kit 兜底字面量跟随）。三层表面 muted 最差 Lc 60–62、faint 46–60，WCAG 4.5:1 全绿；18 张视觉基线已 `theme-matrix --update` 重建。未新增第 10 套主题。 |
| P2 主题感知 ::selection | **已落地** | `#ml-root ::selection` 与原生 `#passages ::selection`：accent 底 / accent-ink 字。 |
| P3 跟随系统明暗（themeMode=system） | **未做（预算内做不完，留档）** | 二轮评估：需动 `core.js`（themedFor 分支 / sanitize 取值 / DEFAULTS / 中英词典）、`render.js`（分段控件第三项、OS 明暗解析、`data-theme-mode`、手选回拨、`matchMedia` 监听）与多套测试；二轮 js 余 245 B gzip，单控件第三项 + 解析器 + 监听即超预算，未强行落地。后续若做：明→paper/grass、暗→深底六选一并保留手动覆盖，`matchMedia("(prefers-color-scheme: dark)")` 变化时重走 `applyThemeSurface`。 |
| P3 灰度/色弱快照 | **未做** | 可选验收项，不阻塞；现有色弱非颜色线索与测试已保留。 |
| 顺手修复（审查 P3） | **已落地** | `:focus`→`:focus-visible` 收口；`-webkit-backdrop-filter` 伴生；`color-mix` 前补 token 基色兜底；hover 规则包入 `@media (hover: hover) and (pointer: fine)`（style 9 条 + native 44 条）；`:hover` 抬升不再粘在触屏；`100vh` 改 `var(--ml-vh, 100vh)`（DOM 变量兜底）。 |
| 明确未做（理由） | — | 二轮已闭环：statmeters 额外行 `:has()` 补 `data-mln-meter-row` attr 双轨兜底（JS 打标 + 销毁清标，CSS 独立规则不混排）；effects 死 keyframes `ml-tabline` / `mln-passage-in` 已删，契约断言同步放宽。仍留档：`.dol-shadow` 降 blur（contract 钉死 6px，现状即 6px，不再降）；其余 `:has()` 全量拆旧内核写法（363 处 overlay 守卫已由 JS `data-mln-ce`/`data-overlay` 主标记兜底，跨面大改不做）；ui-kit/native `:is()` 分组选择器旧内核降级（改动面大）。 |

## 4. 不重复做 / 已否决

- **拆 CSS/JS + 延迟初始化**：`boot.json` 全量静态加载，拆文件只增加请求数；面板内容本就 `openPanel→renderActive` 才构建。保留「首帧分段可观测 + 定点优化」。
- **主题卡片微缩实景预览**：现有瓦片已含渐变场景 + 文字线 + `auto` 四色斜带与选中 ✓，不再重复造。
- **新增第 10 套主题**：2026-12-23 主题核查结论为现有 9 套全部保留、不删除也不新增；本轮按用户决定只做既有主题的可访问性与交互优化。

## 5. 设计约束（新功能先过这几条）

1. **先就地反馈，不加常驻浮层**：变化提示贴近触发处（侧栏/选项卡/状态行），不藏掉当前决策需要的信息。
2. **动效必须有状态含义**：进入/退出、升降方向、成功/警告要一致；纯装饰动效可被静默档关掉。
3. **先保旧 Android WebView**：新 CSS 属性必须带降级；不引入构建期依赖；不改宿主 DOM 结构。
4. **每次改动留可复查证据**：定向测试 + 390×844 或 280px Chromium 实测；token / 体积 / 运行时门禁全过。

## 6. 建议顺序

已完成（读数 + 长列表 + 曲线 token → 状态条合成层动画 → 图库观察器/委托减负 → 140% 字号走查 → 运行时门禁扩展 → 主题 token 第一批 69 处 + 主题矩阵视觉基线 → `style.css` 全量 273 处 token 化 → 主题三层对比度/区分度/宿主色校验/色弱线索/说明预览撤销）。下一步：P2 候选池里先做「历程」「阅读辅助」「一键反馈包」。
## 7. 2.1.3 全量代码审查落地记录（2026-12-27）

来源：`MapleLantern-2.1.3-代码全量审查.md`（8 分区并行审查，P1×6 / P2 ~25 / P3 ~25）。本轮用户拍板「该修的全修」：P1 六条全修、可闭环 P2 尽量全修、P3 低风险清理 + §3.D 主题专项；**不升版（仍 2.1.3）、不打包、不提交、不发布**。

### 7.1 各分区落地摘要

| 分区（文件） | 落地内容 |
| --- | --- |
| core + render | `sanitizeSettings` 补 `themeMode/solid` 默认（缺键/null 回落默认、非法值仍走修复）；`openThirdParty` 两处延迟 click 加 `disposed` + `isConnected` 守卫、timer 入 state 并在 destroy 清理；`PerformanceObserver` 存 `state.longTaskObserver` 并在 destroy `disconnect`；destroy 从面板 body（`els.body`）摘 scroll，不再错摘 `doc.body`；`renderActive(animate, model)` 可复用已构建模型；insights 脏检查不重复写；配置导入/文件选择/insights 读入统一 256KB 上限；`normalizeHex` 支持 3 位 hex；`fitTabs` 先批量读宽度再统一判定写；`mount` 增加 disposed 守卫与 mount timer / DOMContentLoaded 句柄回收；英文 `worn.note` 文案对齐行为；删未消费的 `penetrate` 字段；`passageName` 兼容对象形态；中英词典对称补 `compat.*.action`×6、`assets.err.*`×8、`toast.settingsReset`。 |
| native | 删 4 个死函数；`markShopTools` / 统计合并 / 统计折叠行 / CE 分隔壳 / 单选标记属性 补还原逆操作；`featsTimer` 入 state 并在 disposed/bind 清理；onClick 5 处 setTimeout 收编 `later()` 调度器 + `clearLateTimers`；resize 120ms 防抖（zoom 观察器走 immediate）；`mount` 首行 disposed 守卫；applyFloatPosition 缓存尺寸；table 白名单精确化；`persistQuickBlacklist` 走 `sanitizeSettings`；金额保留前后缀；防误触字段复位；6 个适配器加 `actionKey`。 |
| deco | 导出 `bgExcluded` 并导入迁移旧 `bgOff/fgOff`；预设存盘/套用走 `sanitizeZMap/sanitizeImageMap`；`resolveImage` 失败落 missing 缓存、`retryPack` 清缓存；`deco.css` 补 `.ml-deco-recent[hidden]`、删 2 条死规则、`color-mix` 兜底、pixelated 前缀；删 `packCount/packTotal/state.timer`；水合失败/落库拒绝补 drop；`lang()` 缓存；`detectExternal` 清单缓存 + `invalidateExternalCache()`；`catalogHas` 哈希；`cloneObject` 深拷贝兜底；滑杆 rAF 合并；本地图缩略图 onerror。 |
| dossier | 复用判定 `pane.contains(existing)`；`destroy` 清 hintTimer / doc 级拖动监听 / drag / img 缓存并回收 Theme（已销毁则跳过避免重入）与 Assets；Assets 新增 `destroy()`、IDB 打开失败清 dbPromise 可重试 + `dbState()`；无 PointerEvent 走 touch+mouse 兜底；commit base 用 `draft || readSettings()`；开关失败回刷 aria；`getSettings` 空值回落；损坏 JSON 留痕 `consumeSettingsReset()` + 面板提示一次；IDB 成功清 memory；toBlob 定时器清理；非图片按扩展名/魔数早校验；错误统一 `{code, detail?}`，panel `errText` 查 `assets.err.<code>`（词典只存主 core 一处，panel `t()` 缺键回落 `Core.STRINGS`，不再双份）；观察器收窄到 `#ml-pane`；删 `urlFor/releaseAll/hasColors/RESET_GROUPS.veil`；clone 数组浅拷贝；IDB 记录加 `RECORD_VERSION=1` 与形状校验；魔法数提常量。 |
| tools / CI | CI 接入 `bench-runtime` + `theme-matrix`（Node 20/22、npm 缓存、`npm ci`）；两脚本支持 `--allow-missing-browser`（打印 SKIP 退出 0，CI 带该开关，本地默认仍非零）；`check-theme-tokens` 纳入 native.css 并支持主题作用域色值规则；`pack*.ps1` git 走 PATH 回退；`pack-image` 按 imgFileList 白名单；`run-tests` 透传 spawn error + `ML_TEST_TIMEOUT_MS`；`cheat-panel` settle 超时抛错；`version-check` 交叉核对主 README 图库版本；`.gitignore` 加 `.pytest_cache/`、`tests/README` pnpm→npm、`package.json` engines/脚本。 |
| CSS 主题专项 | 见 §3.D.1。 |

### 7.2 集成阶段收口（主审）

- **跨分区语义修正**：`ensureOverlayFinder` 观察目标**不收窄**（保持 `doc.documentElement`；`#customOverlay` 在不同宿主可能挂在 `#story` 外，收窄会漏节点换代，`contract.test.js` 1.3.1 同口径）；`render.js` destroy 摘 `panelBody` 的 scroll → `contract.test.js` 1.3.7 断言改为 `panelBody.removeEventListener`；`dossier-panel.destroy` 只在 Theme 未销毁时调 `Theme.destroy()`，`dom.test.js` 级联序列回到 `['native','theme','panel']`；`native-206` 尺寸断言接受 `var(--ml-vh, 100vh)` 写法；`feedback-187` 要求 CE 主题段纯净 → native forced-colors 块移到 CE 主题段之前；`perf-layer` 侧栏光带 5 档 `background-size` 恢复（`230% 230% 100% 100% 100%`，拆成 2 档会让纹理层跟着放大）；`dolsmartphone` X 线颜色断言改为 `var(--mln-text, CanvasText)`。
- **词典去重**：dossier-panel 的 9 个 `assets.err.*` / `toast.settingsReset` 不再自存一份，`t()` 缺键回落 `MapleLanternCore.STRINGS`（core 在 boot 第一位，必然先加载）。
- **预算收敛**：gzip 超支（js +3157）后按「删本轮新增行内注释（逐文件可复查，净省 ~2100）→ 词典去重（333）→ 删死函数 `Core.oneOf`、`deco-panel.folderReady` → radio 属性名表生成 selector」收敛；**未动预算数字**。终值：js **216,645 / 217,000（余 355）**、css **104,646 / 107,000（余 2,354）**、all **321,291 / 322,000（余 709）**。

### 7.3 未做 / 降级（理由）

| 项 | 处理 | 理由 |
| --- | --- | --- |
| `render.js` 销毁遍历补 `MapleLanternCustom` / `DossierAssets` 顶层 | 降级 | Assets 已由 `dossier-panel.destroy` 间接回收；Custom 无 destroy 契约，顶层再加一层是重复调用。 |
| render 存储键字面量复用 dossier-core 常量 | 未做 | dossier-core 在 render 之后加载，eval 期取不到；跨文件常量复用需改加载顺序，风险大于收益。 |
| `fitTabs` 的 `controlVisible` 样式读缓存 | 未做 | 按节点缓存 `getComputedStyle/offsetParent/rect` 在节点显隐切换后会读到陈旧可见性，误判第三方入口。 |
| `openThirdParty` 用 `!state.open` 守卫 | 未改 | `closePanel("bridge")` 会先置 `open=false`，延迟点击的正是宿主原生按钮；已有 disposed + isConnected 守卫。 |
| `insights` 写盘 debounce | 改脏检查 | 300ms 定时器会与既有 60ms 内落盘断言冲突；序列化比对已消除重复写。 |
| APCA muted/faint 调色 | **二轮已做** | 见 §3.D.1：6 套深底 muted 已调到 Lc≥60，faint 实测已达标未动；基线重建、4.5:1 全绿。 |
| native 三个壳逆操作（`.mln-ce-locs` / 裸竖线<br> / `markShopCats` 壳） | 未做 | 需真机/真实第三方页面复核，本轮无宿主样本。 |
| `:has()` 正向改写、effects 死 keyframes、`.dol-shadow` blur | 部分闭环 | 二轮：statmeters 额外行 `:has()` 补 attr 兜底；`ml-tabline`/`mln-passage-in` 死 keyframes 已删并同步契约。`.dol-shadow` 仍被 contract 钉死 `blur(6px)`（现状即 6px，不再收口）；其余 overlay 守卫 `:has()` 由 JS 主标记兜底，不全量拆。 |
| Python pytest 入 CI、ps1 在 Linux 实跑 | 未做 | 镜像缺 numpy/Pillow 依赖清单；ps1 需 Windows 环境复核。 |
| playwright 写入 devDependencies / 锁文件 | 未做 | CI 用 `npm install --no-save playwright`，避免锁文件大改；本地已有 Chromium 可用。 |

### 7.4 新增测试与门禁（终态）

- 新增：`tests/review-core-render.test.js`（14）、`tests/review-native.test.js`（17）、`tests/review-deco.test.js`（16）、`tests/review-dossier.test.js`（18）、`tests/review-tools.test.js`（14）、`tests/theme-a11y.test.js`（41 断言）；`tools/check-theme-a11y.js`。
- 既有测试同步：`contract.test.js`（1.3.7 断言）、`native-206.test.js`（`--ml-vh` 口径）、`core.test.js`（中文文案英文词白名单 +apiVersion/customOverlay）、`theme-token.test.js`（七源口径）、`dolsmartphone-compat.test.js`（X 线颜色）、`dom.test.js` 不改（源码修正后通过）。
- 门禁：`version-check` PASS 2.1.3；`check-theme-tokens` PASS（基线 112，当前 105）；`check-css-classes --check` PASS（unused 0）；`bench-budget --check` PASS 321,291 B；`bench-runtime --check --runs 5` PASS（boot.total 28.9ms / opt200.p95 27ms / longTask.max 149ms / gallery.open.p95 89ms / passage.long.p95 57ms）；`theme-matrix --check` PASS（9 主题 / 18 张，0.000%）；全量 `ML_TEST_BATCH=8 node tools/run-tests.js` 结果见 KNOWLEDGE §45。

### 7.5 第二轮收口（2026-12-28，未升版 / 未打包 / 未提交 / 未发布）

**范围**：上一轮「剩什么」清单与 §3.D.1 / §7 中能静态闭环的项；预算很紧，新增代码先靠既有瘦身空间，未改预算数字。

| 项 | 处理 | 落点 / 证据 |
| --- | --- | --- |
| APCA 深底 muted/faint 调色 | **已闭环** | 6 套深底 muted 提亮至 Lc≥60（faint 已 ≥45 不动）；core.js PALETTES + style.css + native.css 三处同步，custom.css / ui-kit.css 兜底字面量跟随；`check-theme-a11y.js --check` exit 0；`core.test.js` 三层 WCAG 4.5:1 全绿；18 张基线 `theme-matrix --update` 重建后 `--check` 0.000%。 |
| statmeters 额外行 `:has()` attr 兜底 | **已闭环** | `maplelantern-native.js` `markStatmeters` 对无 id 且含 `.meter/.rightMeter` 的行打 `data-mln-meter-row`，销毁遍历清标；CSS 5 条 attr 独立规则与 `:has` 规则双轨（D3 契约禁止混排，故拆成两套完整规则）。`contract.test.js` 新增 D4 断言（打标 / 清标 / ≥5 条 attr 规则）。 |
| effects 死 keyframes | **已闭环** | 删 `ml-tabline`、`mln-passage-in`（全 src / prototype 无 animation 引用，README 仅历史记述）；`contract.test.js` 必需名单去掉两项，B1 用例改为「死 keyframes 不得复现」回归守卫。 |
| `.dol-shadow` blur 收口 | **保持现状** | contract `:1185` 钉死 `backdrop-filter: blur(6px)`，现状即 6px；不再降半径，也不改契约。 |
| digit-led `--400/--800` 兜底、effects `min()` 降级、ui-kit 回退链、侧栏 backdrop 半径 | **上一轮已闭环，本轮复核确认** | 变量兜底字面量已在；`width: 32vmax` 基声明 + `min()` 覆盖；ui-kit 三 token 回退链完整；侧栏 stats 已收至 `blur(6px) saturate(1.08)`。 |
| themeMode=system | **留档未做** | 见 §3.D.1 P3：跨 core/render/词典/测试，js 余 245 B gzip 装不下。 |
| pytest 入 CI / playwright 进 devDependencies / ps1 Linux 实跑 | **仅文档留理由，未硬上** | 镜像缺 numpy/Pillow 依赖清单；CI 用 `npm install --no-save playwright` 避免锁文件大改；ps1 需 Windows 环境复核。 |
| native 三处壳逆操作（`.mln-ce-locs` / 裸竖线 `<br>` / `markShopCats`） | **明确不做** | 需真机/真实第三方页面样本，不造假还原。 |

**终态门禁（2026-12-28）**：`version-check` PASS 2.1.3；`check-theme-tokens` PASS（105）；`check-css-classes --check` PASS（unused 0）；`bench-budget --check` PASS：js **216,755 / 217,000（余 245）**、css **104,591 / 107,000（余 2,409）**、all **321,346 / 322,000（余 654）**；`bench-runtime --check --runs 5` PASS：boot.total 28.4ms / opt200.p95 29ms / longTask.max 127ms / gallery.open.p95 85ms / passage.long.p95 52ms；`theme-matrix --check` PASS（9 主题 / 18 张，0.000%）；全量 `ML_TEST_BATCH=8 node tools/run-tests.js` 61 文件全过。 |
