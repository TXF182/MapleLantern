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