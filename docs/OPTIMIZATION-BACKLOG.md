# MapleLantern 优化清单（2026-12-21 更新）

基线：2.0.8 已发布；当前工作树（2.1.0 内容，未升版）已含“选项加成胶囊开关 / 视觉优化 / 左轨语义认键修复 / 开关声明表单源 / 状态变化反馈 / 高对比与色弱 / 视觉预设 / 性能面板 / 启动负载预算”。

盘点方法：读 `src/boot.json`、`core.js`、`render.js`、`maplelantern-native.js`、`effects.css`、`native.css`、README 与现有测试；静态统计源码体量、主题分支与动效规则；对照以下外部参考：

- 数字反馈与读屏：Damage Numbers Design Atlas（<https://design.solhun.com/en/game-ui/damage-numbers/>）、Floating Damage Numbers handoff（<https://blog.vberai.com/blog/game-ui-floating-damage-numbers-handoff-2026>）、游戏数字动效拆解（<https://game.xiaomi.com/viewpoint/1392697565_1648604898682_11>）
- 状态不能只靠颜色：Carbon Status Indicator（<https://v10.carbondesignsystem.com/patterns/status-indicator-pattern/>）、WCAG 2.1 1.4.1（<https://www.w3.org/Translations/WCAG21-zh/>）
- 动效服务状态切换：What Web Design Can Learn From Video Games（<https://unicornplatform.com/blog/what-can-web-design-learn-from-video-games/>）
- 渲染隔离：CSS Containment（<https://webperfclinic.com/article/css-containment-layout-paint-size-2026>）、content-visibility（<https://web.developers.google.cn/articles/content-visibility?hl=zh_cn>）
- 动画性能：web.dev Animations Guide（<https://web.dev/articles/animations-guide?hl=zh-cn>）

## P0 · 架构与性能底座

- [x] **设置项单一真源**（本轮已完成）
  `core.js` 新增 `OPTION_SWITCHES`、`OPT_ATTRS`、`optionDefault()`、`optionEnabled()`；`DEFAULTS`、`sanitizeSettings`、`renderSwitches`、`render.applySettings`、`native.setModuleAttrs` 全部改为派生。同步补上 `optOptionPills` 的原生根属性表缺口，关原生层会清空全部 `data-ml-opt-*`。以后加开关只改声明表 + 文案。
- [ ] **主题全量 token 化**
  现状：`native.css` 中 `cyberpunk` 85 处、`grass` 73 处、`paper` 69 处主题限定规则，且 `core.js` 另有一份色板。目标：把表面、描边、8 个状态语义色、警告/危险、遮罩、侧栏条收成 `--ml-*` token；主题块只覆盖变量，对比度门禁自动跑。
- [ ] **拆分大文件 + 延迟初始化**
  `native.js` 约 230 KB、`native.css` 约 347 KB、`render.js` 约 119 KB、`style.css` 约 94 KB；全部随 `boot.json` 启动加载。先拆 CSS（侧栏 / 选项 / 弹层 / 商店衣柜 / CE），JS 先抽无状态纯函数；布景与自定义外观面板保持首次打开才初始化。
- [x] **性能预算接进 CI**（本轮已完成，资产维度）
  `tools/bench-budget.js` 按 `boot.json`（含 `scriptFileList_inject_early`）统计启动负载 gzip：js 202,431 / 217,000、css 98,659 / 107,000、合计 301,090 / 322,000、单文件上限 74,000。`tests/budget.test.js` 把它做成门禁，并顺带挡住“src 下新增文件忘了进 boot.json”。运行时维度继续由 `tools/bench-native.js`（每页 apply/sweep 上限）守着。
- [ ] **运行时耗时门禁**（未做，需真机/Chromium 长跑数据）
  200 选项连续刷新耗时、切 passage 的 long task 与 layout 次数统计；`contain: layout paint` 只加在边界明确的卡片/字段上并回归圆角/溢出/tooltip，`content-visibility: auto` 只配 `contain-intrinsic-size` 用于长列表。

## P1 · 主题与可读性

- [x] **高对比 / 色弱**（本轮已完成）
  `data-contrast="high"` 只改描边/次级文字/条高，不重排不改字号；`data-cb="1"` 给状态条加 10% 刻度线与填充末端亮边，左轨同款刻度，配合“箭头 + `!` 符号 + 文字”三重冗余。原生层同步 `data-ml-contrast` / `data-ml-cb`。
- [ ] **不透明模式（`prefers-reduced-transparency`）**（未做）
  所有阈值与状态提示补“颜色 + 形状/图标 + 符号 + 文字”至少三项（如 `▲ 高压` / `!` 角标 / `aria-live`），不能只靠红绿；加高对比主题 token 与 `prefers-reduced-transparency` 纯色面板。
- [ ] **时段 / 场景联动主题（可选，默认关）**
  昼夜、室内外、雨雪在 2～3 套调色板间缓慢过渡，复用现有 `--ml-fx-dur-theme` / `ml-theme-wash`，不新增 DOM、不抢注意力。
- [x] **一键视觉预设**（本轮已完成）
  四组（流畅省电 / 默认观感 / 高可读 / 截图展示）只写现有 key，不改存档结构；套用后可逐项微调。
  「流畅省电 / 默认观感 / 高可读 / 截图展示」四组预设，只批量写入现有设置 key，不改存档格式。
- [ ] **主题卡片微缩实景预览**
  直接展示侧栏胶囊、选项卡、状态条、警告色的小样例，而不是只有色块。

## P1 · 状态动效

- [x] **状态变化增量反馈**（本轮已完成）
  趋势点差分（`C.diffVitals`）驱动“此刻”页本步变化条与身心行内浮签：箭头表方向、数字表幅度、按幅度排序、最多 3 条其余收起；入场 180ms 只动 opacity/transform，静默档整体 0ms。
  复用 `render.js` 本地趋势点（上限 72）比较前后值：只对真正变化的项出浮签 `↑ +12 压力` / `↓ −5 疲惫`；图标+符号+文字，不单靠颜色。规格参考游戏数字反馈：进入 160–200ms、停留约 800ms、退出 150ms；最多同时 2 条，300ms 内同项变化合并求和，避免刷屏；位移只用 transform，弱动效/静默档直接省略浮签只保留数值变化。
- [x] **阈值提醒“过一次响一次”**（本轮已完成）
  `state.lastAlerts` 记录本轮命中的键，只有新跨线的项打 `is-new` 一次性脉冲（1.2s、单次），无循环呼吸；`aria-live="polite"` 同步播报；`!` 符号保证不靠颜色。
  只在跨阈值时触发一次短脉冲/柔光环 + `!` 角标 + 顶部提示，带回差避免 70% 上下反复闪；`aria-live` 同步播报。禁止无限循环呼吸灯。
- [ ] **状态条改合成层动画**
  评估把 `#statmeters .meter > div` 的 `transition: width 180ms` 改为 `transform: scaleX()` + `transform-origin:left`；不能绕开宿主 inline width 时，至少把宽度过渡限制在 7 条状态条内。新增动效一律只用 `opacity/transform`，`will-change` 只在动画期间挂。[web.dev](https://web.dev/articles/animations-guide?hl=zh-cn)
- [x] **动效强度三档**（本轮已完成）
  `motionLevel`：静默 / 克制 / 完整，默认克制；旧 `motion:false` 迁移静默、`true` 迁移克制；`data-motion` on/off 由档位派生，旧 CSS 契约不变。克制档隐藏环境光与头部高光。
  从开/关扩展为「静默 / 克制 / 完整」，默认克制；旧 `motion:false` 自动迁移静默。面板页签加方向感（按页签顺序 ±4～6px 位移），正文 `.passage` 继续保持无 transform。

## P2 · 更直观的功能

- [x] **“本步变化”摘要条**（已完成）
  差分覆盖全部可见身心项（含意志力，趋势仍只存 5 项）；右侧“看趋势”一键跳身心页；无变化时也保留入口。
  “此刻”页顶部一句：`压力 ↓4 · 疲惫 ↑6 · 金钱 −£12`，点击跳身心页；变化取自趋势点差分，无变化不显示。
- [x] **趋势图增强**（本轮已完成：阈值虚线 + 峰谷读数 + 当前点；悬浮读数仍待补）
  阈值虚线、悬浮读数、近 12 步最大/最小标记；默认只突出异常项，不把 72 个点全铺满。
- [x] **系统页轻量性能面板**（本轮已完成：applies / writes / writesSaved+比例 / sweeps / packs / ceNorm / 最近渲染耗时，可清零）
  展示 `state.perf` 的 applies / writes / writesSaved / ceNorm / 最近刷新耗时，附“复制诊断信息”。
- [x] **补齐 280px 边界**（本轮已完成）
  280px 下卡片转单列、预设转 2×2、差分条收边距、身心行与趋势行压列宽并隐藏峰谷读数；Chromium 390 / 280 实测无横向溢出。二次巡检补：身心速览三列会把 `Willpower/Trauma` 截成省略号，已改两列（2+1）并解除标签省略，标签全部 `clipped=false`。140% 字号仍未逐项走查。

- [x] **系统“减少动态效果”一致性**（已完成）
  系统开 reduce 时根属性按 `calm` 生效，设置页与系统页都写明“系统已要求减少动效”，玩家选择仍保留在设置里不被改写。


## 六项遗留：现状取证与落地（2.1.1 轮）

取证方式：CSS 用规则级扫描（`tools/check-theme-tokens.js --verbose`，逐条声明判定，注释先剥离）；运行时用 Chromium 390×844 DPR2 真渲染（`tools/bench-runtime.js`），不用 jsdom 冒充。

| 项 | 现状（实测） | 本轮结论 |
|---|---|---|
| 主题全量 token 化 | 主题定义块内色值 455 处（合法 token 值）；普通属性里写死 **346** 处（style 277 / effects 61 / custom 7 / deco 1 / ui-kit 0） | **门禁已落 + 首批已收敛**：`tools/check-theme-tokens.js` + 基线 346（原 353）。ui-kit 与 deco 走完：`--ml-warn / --ml-caution / --ml-ok / --ml-shadow-card` 提成 token，`--ml-danger` 复用既有主题色（布景页“自动布景”的红从硬编码 #cc4444 变成跟随主题，默认主题下为 #E06B6B，比原亮红柔和） |
| 拆 CSS/JS + 延迟初始化 | `mount()` 只做读设置/建壳/页签/应用/布局/页面同步/绑定，面板内容本就 `openPanel→renderActive` 时才建 | **不拆**：`boot.json` 全量静态加载，拆了只多请求不减首帧；延迟初始化已存在，改为「首帧分段可观测 + 定点优化」 |
| 运行时耗时门禁 | 首帧 42.3ms（chrome 15.2 / layout 15.9 最慢）；200 选项换页 p50 32 / p95 49；宿主长任务 1 次 145ms | **已落**：八段打点 + `perf()` + 系统页两行 + `bench-runtime --check`（含 2 轮预热，冷启动样本不进统计） |
| 不透明模式 | 玻璃滑杆 0% 只是“不透明但仍带纹理”，缺一键实底 | **已落**：设置页「实底模式」，alpha=1 / blur=0 / 去纹理去凝光 / 描边加深；去纹理用 `background-image: none !important`（部分主题在更高特异性规则里写死渐变，变量覆盖不到）；实测 200 选项换页中位 33ms（玻璃 44ms），更快 |
| 主题卡片微缩预览 | 瓦片已有渐变场景 + 三行文字线 + `auto` 四色斜带与 A 标识 + 选中 ✓ | **已具备**，不再单列；仅在 280px 降高 32px，可接受 |
| 时段/场景联动主题 | `clock.phase`（dawn/day/dusk/night，取自宿主 `Time.dayState`）与 `passageend` 已就绪 | **已落**：`themeMode: fixed\|phase`，默认 fixed；映射 paper/grass/amber/star；只在时段真变时换，未知时段回落固定主题，手动选主题自动回落 fixed 并回执 |

### 实底模式的实现要点（避免下轮踩坑）

- 变量覆盖写在 `html[data-ml-solid="1"] #ml-root`：特异性 (1,2,1) 高于 CE 背景段的 `html[data-mlc="on"] #ml-root` (1,1,1)，玩家显式开实底时不被第三方“面板遮蔽”滑杆拉回半透明。
- 内联 `--ml-surface-alpha` 是滑杆算出来的值，样式表规则压不过内联，所以 `applySettings` 在实底时直接把内联值写成 1、`--ml-blur` 写成 0。
- 面板 `background-color` 有过渡：切换后立刻读 computed 会拿到中间帧（0.92），**实测必须等 ~600ms** 才是 `rgb(…, 1)`。

### 下一批 token 收敛顺序（按风险从低到高）

1. ~~`ui-kit.css`（1）~~ 已完成 → 2. ~~`deco.css`（7→1）~~ 已完成（剩下 1 处是老浏览器降级用的 `rgba(198,138,46,.12)`，下一行 color-mix 会覆盖，保留合理）→ 3. `custom.css`（7，第三方联动段，需与 CE 契约一起看）→ 4. `effects.css`（61，天气/环境光渐变，改动最影响观感，必须逐主题截图）→ 5. `style.css`（277，最后做，按视觉类别分批）。

每批做完刷新基线（`--update`）并跑 `node --test tests/theme-token.test.js`。

## 设计约束（新功能先过这几条）

1. **先就地反馈，不加常驻浮层**：变化提示贴近触发处（侧栏/选项卡/状态行），像死亡空间 HUD 的教训——隐藏次要 chrome 可以，不能藏掉当前决策需要的信息。
2. **动效必须有状态含义**：进入/退出、升降方向、成功/警告要一致；纯装饰动效可被静默档关掉。
3. **先保旧 Android WebView**：新 CSS 属性必须带降级；不引入构建期依赖；不改宿主 DOM 结构。
4. **每次改动留可复查证据**：定向测试 + 390×844 或 280px 真机/Chromium 截图数据。

## 本轮未做（明写原因，不含糊）

- **主题全量 token 化**：涉及 227 处主题限定规则 + `core.js` 另一份色板，盲改等于把三套主题的视觉一起押上；需要先有主题矩阵截图基线（`tests/theme-matrix.test.js` 只覆盖对比度与块存在性），否则回归无法判定。建议单独一轮，按主题逐个替换并留 before/after 像素对照。
- **拆分大文件 + 延迟初始化**：`native.js` / `native.css` / `render.js` / `style.css` 的拆分要动 `boot.json` 条目数与打包条目断言，且延迟初始化会改变首帧时序（现有 `panelEditing` / `ceNorm` 都依赖“面板先建好”）。需要一轮专门的时序回归，不宜与视觉改动混在一起。

## 建议顺序

设置 schema（已完成）→ 主题 token 化 → 状态变化增量反馈 → 性能预算 CI → 高对比/色弱 + 阈值脉冲 → 拆 CSS/JS 与惰性面板。
