# 灯台 MapleLantern — 功能矩阵

> 生成：2026-12-21 / 版本 **2.1.3**（模块行数按 2.0.1 源码；功能行号沿用 1.10.0 基线，后续大改按文末「行号复核命令」重抓）。
> 用途：按「功能 → 文件:行号 → 实现要点 → 测试 → 坑位」快速定位。行号随改码漂移，大改后按文末「行号复核命令」重抓锚点。
> 维护纪律：新增/改名函数时同步本表与 `docs/KNOWLEDGE-GRAPH.md`。
> **2026-12-23 第一轮迭代（2.1.1 增量）**：趋势曲线增加悬停/轻点单步读数（`trend.hint` / `trend.readout`，`touch-action: pan-y` 保纵向滚动）；图库 `.ml-deco-pick` 加 `content-visibility: auto` + 固有尺寸占位；疲惫/疼痛曲线色收进 `--ml-tired` / `--ml-pain`，纸灯/绿茵调深到 4.5:1 以上；token 基线 346 → 342。全量 **613/613 PASS**（51 文件）；详见 `docs/KNOWLEDGE.md` §38。
> **2026-12-23 第二轮迭代（2.1.1 增量）**：状态条（宿主 + 自绘）改 `scaleX` 合成层动画并保留 inline width 供读数；图库 122 项改共享观察器 + 事件委托 + 片段插入；140% 字号/320 宽下状态值与槽位换行、标题栏裁掉扫光溢出；`bench-runtime.js` 新增 deco/gallery/scroll/passage 四项重场景预算。全量 **617/617 PASS**（51 文件）；详见 `docs/KNOWLEDGE.md` §39。
> **2026-12-23 第三轮迭代（2.1.1 后增量）**：`custom.css` / `effects.css` / `deco.css` 共 69 处硬编码色收进 token（`--mlc-btn-sheen`、`--mlc-card-sheen`、`--ml-mask-ink`、9 主题 `--ml-fx-layer-bg`），token 基线 342 → **273**（剩余全在 `style.css`）；新增 `tools/theme-matrix.js` 与 9 主题 × 2 页 390×844 视觉基线（18 张 WebP + 浏览器内 YIQ 像素差对比）；全量 **619/619 PASS**（51 文件）；未升版、未打包。详见 `docs/KNOWLEDGE.md` §41。
> **2026-12-23 第四轮迭代（2.1.1 后增量）**：`style.css` 剩余 273 处普通规则硬编码色全部收进 token，六源普通规则硬编码色清零（基线 273 → **0**）；主题块补齐覆写并收敛重复规则，补回赛博抽屉 `.ml-panel` 背景优先级；预览卡 / 原生纸灯商品字色 / 原生入口 / orb 四相位火焰同步 token 化；`contract.test.js` 4 条旧字面量断言改守 token 语义；主题矩阵 18 张 0.000%、全 DOM 与 180 合成状态计算样式 0 差异；全量 **619/619 PASS**（51 文件）；未升版、未打包。详见 `docs/KNOWLEDGE.md` §42。
> **2026-12-24 2.1.2 收口**：第五轮主题可访问性（三层表面 AA、雾港/旧校舍区分、`auto`→跟随游戏与宿主色校验、色弱非颜色线索）与六源 token 化清零、9 主题 18 张视觉基线一并随 2.1.2 发布；交付复核修补模式控件同步与旧撤销清理；全量 **627/627 PASS**。详见 `docs/KNOWLEDGE.md` §43/§44。
> **2.1.0 增量（2026-12-21）**：设置单源化（`OPTION_SWITCHES` / `OPT_ATTRS` / `optionDefault` / `optionEnabled` 派生 DEFAULTS）+ 四套视觉预设与动效三档 / 高对比 / 色弱；「此刻」页本步变化条基于全量身心项差分（`diffVitals`，趋势点仍只存 5 项以控存档体积）；阈值命中脉冲（`state.lastAlerts`）；趋势页阈值线 / 峰谷 / 当前点；系统页 `perfSnapshot` / `resetPerf` 本地性能面板；新增 `tools/bench-budget.js` 启动负载门禁与 `tests/budget.test.js`；280px 窄屏补齐；中文文案清掉 sheet/float/passage/none 等引擎词。全量 **589/589 PASS**；图库包保持 2.0.0。
> **2.0.8 增量（2026-12-21）**：选项后的多节点加成/难度提示与扩展语义色完整收进选项卡，提示改为标题同行内流并支持关闭时完整还原，选项文字垂直居中；passage 级单选组恢复整行单列且只清选项竖线不误删正文换行；侧栏状态恢复 DoL 原版语义色；新增 `tests/native-208.test.js` 7 条，全量 **563/563 PASS**；图库包保持 2.0.0。
> **2.0.7 增量（2026-12-20）**：本体 2.0.7 收口关键词汉化核对/旧默认迁移与软键盘编辑失焦修复（实现细节见下条 2.0.6 工作区修复记录）；图库独立升 **2.0.0**（内容为 1.9.12 的 19 张越界前景收口版）；全量 **556/556 PASS**。
> **图库 1.9.12 增量**：`docs/foreground-style/validate_foreground.py` 新增内容矩形门禁（每帧只允许 `x=32..247,y=0..193` 内为不透明，矩形外 alpha 必须为 0）；19 张旧左带前景经 `tools/fit-foreground.py` 收进 `x=32..85`；单测 10/10、前景 121/121、背景 121/121 PASS；图库包 1.9.12（244 条目 / 242 图 / 14,524,483 B / `a5fbb497…e7d9`）；全量 553/553 PASS；本体 2.0.6 不变。
> **2.0.6 工作区修复（2026-12-20）**：`core.js` 默认 `QUICK_NEXT_RULES` 收敛为 10 个汉化版实有中文选项（移除 6 个在 0.5.12.13 汉化脚本链接标签中 0 命中的英文占位；旧 16 项默认整表自动迁移，自定义保留），`quick.rulesHint` 补充包含匹配示例；`render.js` 新增 `panelEditing()`，软键盘 `window.resize` 时编辑态只重算布局不重渲染，修复 textarea 被替换导致的收起键盘；`mount()` 对 `state.repaired` 先写回设置避免重复迁移提示；新增 `tests/native-quick-edit.test.js` 3 条与 `tools/check-quick-rules.js`，全量 **556/556 PASS**。
> **2.0.6 增量**：`core.js` 新增 `optQuickNext` 并把 `optFloatNext`/`optQuickNext` 两类开关默认设为 true、`quickNextRules`（默认词表，最多 30 条/单条 20 字、忽略大小写去重）、`quickNextBlacklist`（最多 100 条/单条 80 字）与 `cleanQuickRules/cleanQuickBlacklist`；`render.js` 开关页顶部 `optFloatNext` 卡内嵌日常子开关、关键词/黑名单编辑与恢复默认，并导出 `MapleLantern.updateSetting`；`maplelantern-native.js` 新增 `currentPassageKey/findDailyQuickCandidate/optQuickContinueActive/markDailyQuick/onQuickClose` 等，日常壳 `.ml-quick-next[data-ml-quick-next="1"]` 与战斗按钮共用 `data-ml-next-float` 拖拽状态机和 `MapleLantern.nextPos.v1`；`maplelantern-native.css` 追加日常壳/关闭角标/toast 规则，通用正文按钮选择器排除 `.ml-quick-next`，宽高用 `min()` 封顶视口；新增 `tests/native-206.test.js` 9 条，全量 **553/553 PASS**。
> **2.0.5 增量**：`renderSwitches` 把 `optFloatNext` 移到开关页首项，开启后在紧邻尺寸区用公共 `makeRangeControl` 渲染宽度（`nextWidth` 100–240%）/高度（`nextHeight` 100–200%）滑杆；`applySettings` 把比例写到根节点 `--ml-next-w/--ml-next-h`；`maplelantern-native.css` 悬浮继续默认最小宽度由 220px 收紧为 `6.5em`（约 97.5px），宽高分别随比例变量放大；`core.js` `DEFAULTS`/`sanitizeSettings` 新增两字段（最小 100%，5% 步进）；新增 `tests/native-205.test.js` 2 条，全量 **544/544 PASS**。
> **2.0.4 增量**：`maplelantern-native.js` 新增 `packOptionEffects/collectOptionEffects/unpackOptions` 加成提示收养（需以 `|` 开头，跳过衣柜行）；新增 `tidyCombatLabels/syncCombatChecked/findContinueControl/markCombatNext` 与拖拽 `onNextDragStart/Move/End/onNextClickCapture`（位置存 `MapleLantern.nextPos.v1`）；`render.js` `computeSheet` 补粗指针/物理屏宽回退，开关页新增 `optFloatNext` 与复位按钮；`style.css` 窄屏面板贴底兜底，`deco.css` 胶囊紧凑；新增 `tests/native-204.test.js` 8 条，全量 **542/542 PASS**。
> **2.0.3 增量**：页面背景层 z-index 压回原版负 z 内容之下（神殿恩典条不再被盖）；关闭「原生弹层/属性卡」只撤换皮、宿主留在 body（侧栏可点）；换页清理旧弹层宿主只留一份；弹层 id 读取统一走树序 `overlayEl`（兼容旧 jsdom）；新增 `tests/feedback-overlay-leak.test.js` 2 条，全量 **534/534 PASS**。
> **2.0.2 增量**：七页签作弊面板排版回归原版（转化行逐行独立、动作分隔竖线保留、`numberStepper` 回到 32px 分段控件），主题显示名 青瓷→翡翠 / 星空→紫夜（标识与存档零迁移），详见 `docs/KNOWLEDGE.md` §19；全量 **531/531 PASS**。
> **2.0.1 增量**：八套既有主题重调色与对比度收尾，清理赛博朋克/琥珀/旧校舍/自动预览残留旧色，详见 `docs/KNOWLEDGE.md` §18；全量 **529/529 PASS**。
> **2.0.0 增量**：0.5.14 适配——`scopedNodes` 支持祖先脏根展开为目标容器全扫；`markWardrobeMessage` 隐藏纯空白 `#wardrobeMessage`；`packWardrobeRows/unpackWardrobeRows` 维护 `data-ml-ward-has-menu`；`markRadioRows` 跳过 `.clothingFilter*` 与发型容器；`maplelantern-native.css` 追加 0.5.14 商店/衣柜/筛选/分页/衣物套主题块；`tests/ui-compat-0514.test.js` 7 条新契约；全量 **529/529 PASS**。
> **1.10.1 增量**：`importConfigText` 导入自定义外观时走 `MapleLanternCustom.setSettings` / `Theme.apply` 即时重放，不再只写 localStorage；导入回执在设置页重绘后写入新 `role=status` 节点；全量 **522/522 PASS**。
> **1.10.0 增量**：页签 `fitTabs()` 运行时量宽切 4+3；`@media (pointer: coarse)` 统一 44px；外观组本地双语词典；设置页 `ml-setnav` 吸顶目录 + `#ml-settings-look/#ml-settings-backup/#ml-settings-reset` 锚点；`exportConfigText/importConfigText` 零存档写入；`markSeen/showCoach` 一次性引导；`observeInsights/renderInsights/exportVitalsSnapshot` 本地趋势与阈值。全量 **521/521 PASS**。
> **1.9.4 扫描口径**：`src` 21 文件 = 11 JS（boot 注入）+ 7 CSS + `boot.json` + `README.md`；测试 21 个 `*.test.js`；图库 1.9.3 独立版本（121+121）；全量测试以当轮输出为准。1.8.0 的历史扫描口径保留在发布记录。

## 0. 模块总览（加载顺序 = boot.json `scriptFileList`）

| ID | 文件 | 行数 | 职责 | 全局出口 |
|---|---|---|---|---|
| MOD-core | `src/core.js` | 891 | 纯逻辑层：设置/字符串/主题/视口/面板原点，无 DOM | `window.MapleLanternCore` |
| MOD-deco-core | `src/deco-core.js` | 1,721 | 九层布景纯逻辑：4 背景 + 5 前景、地点链、自动收录、预设、JSON 往返、宿主桥接 | `window.MapleLanternDeco` |
| MOD-native | `src/maplelantern-native.js` | 3,861 | 原生层接管：侧栏四格、状态卡、商店/衣柜、CE 共存、入口注入 | `window.MapleLanternNative` |
| MOD-render | `src/render.js` | 2,600 | 面板渲染：悬浮球、面板、页签、按压反馈、生命周期 | `window.MapleLantern` |
| MOD-ui-kit | `src/ui-kit.js` | 169 | UI 组件原语：row/card/section/segmented/mark；状态与键盘语义 | `window.MapleLanternUI` |
| MOD-dossier-core | `src/dossier-core.js` | 570 | 自定义外观逻辑：颜色推导、对比度、背景几何、设置净化 | `window.MapleLanternDossierCore` |
| MOD-dossier-assets | `src/dossier-assets.js` | 381 | 图库：IndexedDB 存取、解码缩放、webp 检测、CSP data URL | `window.MapleLanternDossierAssets` |
| MOD-dossier-theme | `src/dossier-theme.js` | 241 | 外观应用层：CSS 变量、背景层几何、主题变量快照 | `window.MapleLanternDossierTheme` |
| MOD-dossier-panel | `src/dossier-panel.js` | 1,286 | 自定义外观设置面板：舞台拖拽、文件拾取、颜色/滑杆控件 | `window.MapleLanternDossierPanel` |
| MOD-custom | `src/custom.js` | 71 | 外观持久化与应用入口 | `window.MapleLanternCustom` |
| MOD-deco-panel | `src/deco-panel.js` | 1,954 | 布景页：九层卡、图库选择器、图库包状态、自动地点、预设、JSON 导入导出 | `window.MapleLanternDecoPanel` |
| MOD-compat | `src/compat-preload.js` | 110 | inject_early：MEE 假阳性修复（`window.mee` 未安装保持 undefined） | — |
| CSS-native | `src/maplelantern-native.css` | 7,330 | 原生层样式（`html[data-ml-native="on"]` 前导） | — |
| CSS-style | `src/style.css` | 2,270 | 面板层样式（`#ml-root` 作用域） | — |
| CSS-effects | `src/effects.css` | 880 | 动效层 keyframes | — |
| CSS-custom | `src/custom.css` | 517 | 玩家自定义外观三件套（背景/按钮底纹/浮窗卡片） | — |
| CSS-deco | `src/deco.css` | 221 | 布景页九层卡/图库选择器/状态条样式 | — |
| CSS-ornaments | `src/ornaments.css` | 136 | 主题边饰：`#passages::before` 四边框、标题枝、八套主题、小屏收敛 | — |
| CSS-ui-kit | `src/ui-kit.css` | 271 | UI 语义层：44px 触控、间距/线/面/文字/强调/危险令牌、状态矩阵、600/899/1280 与减少动效 | — |

## 1. JS 功能矩阵

### 1.1 core.js（纯逻辑，无 DOM）

| ID | 功能 | 位置 | 要点 | 测试 |
|---|---|---|---|---|
| FN-core-version | VERSION 常量 | core.js:16 | 版本三源之一（另：boot.json:3、dossier-core.js:17） | contract:version |
| FN-core-constants | TAB_KEYS / THEMES / DENSITIES / LANGS | core.js:18-21 | 枚举白名单，供 sanitize 用 | core |
| FN-core-palettes | THEME_META / PALETTES / STRINGS / SLOT_LABELS | core.js:23/56/107/392 | 9 主题元数据（含 descKey 中英说明）、8 套调色板（auto 共用赛博）、zh/en 文案、着装槽标签；石墨已移除 | core |
| FN-core-defaults | DEFAULTS 冻结表 | core.js:242 | 全部设置默认值（含 opt* 门控默认 true、`panel:false`） | core |
| FN-core-sanitize | sanitizeSettings(raw) | core.js:275 | 设置净化：oneOf 白名单 + clamp + 未知键丢弃 | core |
| FN-core-readmodel | readModel(env) | core.js:471 | 从 `V.*` 读金钱/时间/日期/穿衣/天气/第 x 部分等 | core |
| FN-core-thirdparty | readThirdParty(vars) | core.js:430 | 第三方状态读取（O0O/BasicNeeds 等） | core |
| FN-core-format | fmt/formatClock/formatDate/formatWeekday/formatMoney | core.js:368-410 | 双语格式化 | core |
| FN-core-contrast | hexToRgb/luminance/contrast | core.js:542-560 | WCAG 对比度计算 | core |
| FN-core-textcolor | normalizeHex/textColorFor/textColorChoices | core.js:579-605 | 正文文字色：预设从主题调色板逐色过 4.5:1，自定义按主题底色校验；非法值回落 auto + repaired | core |
| FN-core-hostaccent | cssColorToHex / hostAccentColor | core.js:984-1018 | 解析宿主强调色（`#RGB`/`#RRGGBB`/`rgb()`/`rgba()`，半透明与命名色拒绝）；需对 bg/bgSoft/bgRaise/accentInk 均 ≥4.5:1，否则回退赛博蓝 `#5B8DEF` | core |
| FN-core-viewport | zoomFactor/viewportSize/panelOrigin | core.js:573-624 | 缩放换算与面板原点（详见 KNOWLEDGE.md §2） | core/dom |
| FN-core-diag | buildDiagnostics(info) | core.js:625 | 诊断信息组装 | core |

### 1.2 render.js（面板层）

| ID | 功能 | 位置 | 要点 | 测试 |
|---|---|---|---|---|
| FN-render-mount | `__mounted` 防重挂 | render.js:11 | 重复加载直接 return | dom |
| FN-render-boot | boot() / window.MapleLantern 出口 | render.js:1900/1912 | 绑定全部事件；出口含 toggle/openPanel/closePanel/destroy/refresh 等 | dom/native-round2 |
| FN-render-settings | loadSettings/saveSettings/setSetting/applySettings | render.js:165/189/201/240 | 设置读写（`MapleLantern.settings.v1`）；applySettings 同步 body 属性与原生层 | core/dom |
| FN-render-buildroot | buildRoot() | render.js:394 | 构建 #ml-root 面板 DOM | dom |
| FN-render-tabs | renderTabs/activateTab/onTabKey | render.js:510/558/585 | 七页签切换与键盘 | dom |
| FN-render-now | renderNow/renderBridge/bridgeRow | render.js:650/727/771 | 「此刻」页：桥接行（含第三方） | dom |
| FN-render-vitals | renderVitals | render.js:867 | 「身心」页 | dom |
| FN-render-worn | renderWorn | render.js:905 | 「着装」页 | dom |
| FN-render-system | renderSystem | render.js:947 | 「系统」页：诊断/复制 | dom |
| FN-render-switches | renderSwitches | render.js:1024 | 「开关」页 | dom |
| FN-render-settings-page | renderSettings | render.js:2148 | 「设置」页：滑杆/主题/密度/语言/门控；滑杆生成含 pointercancel 清理；主题说明/预览/撤销；主题下的「文字色」行只重画色点不重建整页 | dom |
| FN-render-themesurface | hostTokenValue / applyThemeSurface | render.js:622-662 | auto 依次读 documentElement→body 宿主 CSS 变量；校验后写 `--ml-accent`（支持时 color-mix 软强调）并转发 radius/cardRadius；离开 auto 清掉内联覆盖 | dom |
| FN-render-themepreview | renderSettings 主题说明/预览/撤销 | render.js:2300-2422 | 主题卡下方名称+说明+预览标记+撤销；鼠标悬停/键盘聚焦临时预览不落盘、触屏忽略；点击落盘后撤销恢复 theme 与 themeMode；phase 下选当前基准主题强制固定 | dom/contract |
| FN-render-textcolor | colorControl（renderSettings 内） | render.js:1158-1221 | 自动/预设色点/自定义取色器；换主题时 `textColorFor` 不达标即回 auto + 提示 | dom/contract |
| FN-render-findbutton | findButton(root, rx, allowAnchor) | render.js:805 | 按钮查找；`allowAnchor` 支持 `<a>` 入口（1.4.22 修复） | native-round2 |
| FN-render-thirdparty | findOptionsButton/findOverlayButton/openThirdParty | render.js:818/823/841 | 第三方美化页入口策略 | native-round2 |
| FN-render-panel | openPanel/closePanel/togglePanel/syncPanelOrigin | render.js:1399/1454/1491/1430 | 面板开关；closePanel(reason) 触发级联 destroy | dom |
| FN-render-orb | placeOrb/onOrbDown/onGripDown | render.js:362/1564/1644 | 悬浮球拖拽/双击回中（仅「悬浮灯台」开启时） | dom |
| FN-render-press | PRESS_SELECTOR/onPressFx/fxVisualScale/clearPressTimers | render.js:1816-1880 | 按压反馈 JS 侧：pointerdown 加 `.ml-is-pressed`，涟漪挂 `#ml-root .ml-fx-layer` 并按视口点击点定位；`fxVisualScale()` 用「层矩形宽 ÷ 布局宽」折算 `body.zoom`/祖先缩放，不随宿主 `scale()` 漂移 | contract |
| FN-render-passage | applyPassage/onPassage | render.js:1707/1721 | passage 渲染后同步（不再加入场 transform，1.4.22 修复） | contract |
| FN-render-destroy | destroy() | render.js:1778 | 级联：撤销事件、清 root、清按压、原生/主题/面板层 destroy | dom |

### 1.3 maplelantern-native.js（原生层）

| ID | 功能 | 位置 | 要点 | 测试 |
|---|---|---|---|---|
| FN-native-attr | ATTR=`data-ml-native` / setAttr / setModuleAttrs | native.js:15/49/76 | 门控属性；OPT_ATTRS 映射设置→属性 | native |
| FN-native-root | hostEnabled/setRoot | native.js:86/95 | DoLGameUI 启用时原生层整体让位（apiVersion!==1 回退） | native |
| FN-native-stats | markStats/mergeStatsRows/markStatmeters/markRailMeters | native.js:171/154/322/374 | 侧栏四格打标、状态卡、滑杆皮肤（RAIL_KEYS） | native |
| FN-native-statsmax | STAT_MAX/readStatMax/INVERTED_STAT | native.js:268/287/314 | 各属性上限与反比属性（innocence→awareness） | native |
| FN-native-shop | markShopCats/tidyShopText/markEmptyDetails/markShopTools | native.js:472/516/529/539 | 商店内层美化；工具栏换标签保留按钮内部链接 | native |
| FN-native-options | packIconOptions/unpackOptions | native.js:604/966 | 选项图标收纳/还原（含 CE 结构签名识别） | native |
| FN-native-ce | ceStructureSig/normalizeCheatLayout/rememberCeStyle/restoreCeStyle | native.js:996-1385 | CE 共存：识别 CE 结构、临时接管布局、退出还原 | native |
| FN-native-passages | packSignature/markPassages | native.js:1386/1398 | 正文打标（签名缓存防重复） | native |
| FN-native-overlay | overlayKey/openPanel/thirdPartyOverlay/markThirdPartyOverlay | native.js:1449-1506 | 第三方弹层识别与标记 | native |
| FN-native-entry | addEntry/removeEntry/markEntry | native.js:1507-1551 | OPTIONS 弹层「灯台」入口行 | native |
| FN-native-textcolor | applyStoryColor | native.js:103-118 | 写 `data-ml-text="custom"` 与 `--mln-text-custom`；对比度不合格即撤除，回落主题色 | contract/dom |
| FN-native-feats | markFeatsIntro/armFeatsIntro/restoreFeatsIntro | native.js:1552-1596 | Feats 说明卡折叠 | native |
| FN-native-saverows | alignStatRows/markSaveRows | native.js:1597/1661 | 存档行对齐与打标 | native |
| FN-native-dialog | markOverlay/markDialog/liftOverlay/restoreOverlay | native.js:1674-1722 | 弹层/对话框接管与 lift 层级 | native |
| FN-native-sidebar | fitSidebarLabels/restoreSidebarLabels | native.js:1723/1749 | 侧栏标签自适应（挤压换短文本） | native |
| FN-native-clear | clearMarks() | native.js:1762 | 清全部打标 | native |
| FN-native-apply | apply() | native.js:1808 | 主入口：一次性 DOM 流程 | native |
| FN-native-watch | watchPassages/watchSidebar/watchOverlay/watchZoom/onClick/syncSidebar | native.js:1895/1936/2058/2118/1961/2003 | MutationObserver/事件监听族；onClick 防误点入口 | native |
| FN-native-bind | bind() | native.js:2133 | 装配全部监听与 ready 钩子 | native |

### 1.4 dossier-* 与 custom / compat

| ID | 功能 | 位置 | 要点 | 测试 |
|---|---|---|---|---|
| FN-dc-version | VERSION 1.5.0 / SETTINGS_KEY | dossier-core.js:17/18 | 版本三源之三 | dossier-lifecycle |
| FN-dc-defaults | CUSTOM_DEFAULTS / DEFAULTS | dossier-core.js:23/49 | 自定义外观默认值（三 kind：bg/btn/card） | dossier-lifecycle |
| FN-dc-colors | isHexColor/normalizeHex/hexToRgb/relLuminance/contrastRatio/derivePalette | dossier-core.js:100-176 | 颜色解析与调色板推导 | dossier-lifecycle |
| FN-dc-sanitize | sanitizeCustom/sanitize/merge/resetCustom | dossier-core.js:177-332 | 净化 + 合并 + RESET_GROUPS 分组重置 | dossier-lifecycle |
| FN-dc-plan | ML_MAP/planVars/alignForBackground | dossier-core.js:376-453 | 同步灯台 CSS 变量的计划表；背景对齐角 | dossier-lifecycle |
| FN-dc-geometry | computeBackgroundSize/dragToPosition/fitWithin | dossier-core.js:454-503 | 背景缩放/拖拽几何 | dossier-lifecycle |
| FN-da-db | DB_NAME/openDb/tx/load/save/drop | dossier-assets.js:19-97 | IndexedDB `MapleLanternDossier.assets.v1`，MAX_FILE 15MB | dossier-lifecycle |
| FN-da-decode | decode/decodeViaImg/canvasOf/supportsWebp/toBlob/process | dossier-assets.js:105-244 | 图片解码缩放；webp 探测；有限重试 LOAD_RETRY_LIMIT=2（dossier-panel.js:670） | dossier-lifecycle |
| FN-da-url | toDataUrl/dataUrlFor/urlFor/release/releaseAll | dossier-assets.js:268-310 | CSP 只认 data:/blob: → dataUrlFor 兜底（KNOWLEDGE.md §7.2） | dossier-lifecycle |
| FN-dt-apply | apply(settings)/attach(kind,img)/destroy | dossier-theme.js:136/201/208 | 外观应用层 + 主题变量快照 snapshotMl/restoreMl | dossier-lifecycle |
| FN-dt-geometry | applyBackgroundGeometry/bgBox/ensureLayer | dossier-theme.js:93/81/125 | 背景层几何与滚动视差层 | dossier-lifecycle |
| FN-dp-panel | panelOpen/inject/bind/destroy | dossier-panel.js:1051/1059/1094/1107 | 面板生命周期；destroy 级联（1.4.22） | dossier-lifecycle |
| FN-dp-stage | buildStage/onStageDown/onStageMove/onStageUp/paintStage | dossier-panel.js:258-506 | 预览舞台拖拽/双击居中 | dossier-lifecycle |
| FN-dp-file | pickFile/onFilePick/ingest/setImage | dossier-panel.js:507-600 | 文件框复用（单实例 file input，1.4.22） | dossier-lifecycle |
| FN-dp-load | loadImages() | dossier-panel.js:672 | 启动回载三 kind 图片，有限重试 | dossier-lifecycle |
| FN-dp-colors | COLOR_ROWS/cssColorToHex/fallbackHex/contrastHint/buildColorRow | dossier-panel.js:697-780 | 颜色行与对比度提示 | dossier-lifecycle |
| FN-custom-boot | storage/attach/migrate/boot | custom.js:14/20/36/45 | CSP data URL 注释(custom.js:18) + 启动装配 | custom |
| FN-compat-mee | variables/hasDaily/guard/makeProxy/ensureDaily | compat-preload.js:21-110 | `window.mee` 代理：MEE 未安装保持 undefined，避免 `if (window.mee)` 假阳性 | compat-preload |

### 1.5 deco-core.js（九层布景纯逻辑）

| ID | 功能 | 位置 | 要点 | 测试 |
|---|---|---|---|---|
| FN-deco-layers | LAYERS 九层定义 | deco-core.js:19-29 | 4 背景 `baseZ -30/-25/-20/-15` + 5 前景 `300/305/310/315/320`；`varKey/showKey/zKey` 与原「前景背景模组」兼容 | deco |
| FN-deco-catalog | CATALOG 图库键 | deco-core.js:40-60 | **121 项**：原 106 + 0.5.13.8 的 13 个新场景 + Thug 街景/车厢 2 组；目录只决定选择器展示 | deco |
| FN-deco-passage | PASSAGE_MAP | deco-core.js:61-82 | 9 条精确：`bus station` / `soup kitchen` / `soup kitchen closed` / `police back office` / `underground dance` / `underground dance intro` / `bus` / `mine` / `thug rent` | deco |
| FN-deco-bus | BUS_ALIAS | deco-core.js:77-81 | `commercial→com_alley` / `industrial→ind_alley` / `residential→res_alley`，修正 `$bus` 街区档位与图库键不同名 | deco |
| FN-deco-path | safeImagePath / imagePath | deco-core.js:140/158 | 背景目录 `img/decorations/ml/background1`、前景 `foreground1`；绝对/`..`/非 png 路径拒绝，legacy 路径归一 | deco |
| FN-deco-location | locationInfo | deco-core.js:184-254 | 地点链：visual 派生 → `$location` → 父级回退；`town/outside` 才吃 `$bus`，passage 优先插链首 | deco |
| FN-deco-auto | autoCatalogName / ensureAutoLocation | deco-core.js:296/311 | 白名单内自动收录；玩家手动移除进 `decoAutoBgExcluded` 不再回流；`skill` 由入口触发 | deco |
| FN-deco-presets | savePreset / applyPreset / deletePreset / nextPresetSlot | deco-core.js:335-398 | 预设槽 1–99；保存九图、Z、override、显示与自动名单；套用前先恢复自动层 | deco |
| FN-deco-recent | decoRecent / decoRemember | deco-core.js:399/413 | 最近使用去重、置顶、上限 8；空值不入表 | deco |
| FN-deco-export | exportDeco / importDeco | deco-core.js:486/521 | JSON 往返：只覆盖布景键；Z 夹紧 ±50；路径拒绝 `..`；坏数据整段拒收 | deco |
| FN-deco-overlay | computeOverlay / applyOverlay | deco-core.js:568/819 | 夜间/雨天滤镜只作用于声明层；颜色/亮度输出可预测 | deco |
| FN-deco-autoapply | applyAutoBackground / applyAutoForeground | deco-core.js:641/687 | 备份玩家原图/显示；重复匹配不覆盖备份；关闭后完整恢复 | deco |
| FN-deco-register | registerLayers / mode | deco-core.js:971/1063 | 原模组存在则只读兼容让出渲染权；原模组缺失时灯台注册九层；异常不向游戏抛 | deco |
| FN-deco-refresh | refresh / applyAutoOnPassage | deco-core.js:807/709 | passage 渲染后刷新；自动背景/前景按当前地点链套用 | deco |

### 1.6 deco-panel.js（布景页 UI）

| ID | 功能 | 位置 | 要点 | 测试 |
|---|---|---|---|---|
| FN-deco-page | renderPage / rebuildPage | deco-panel.js:1315/1367 | `deco` 页签入口；九层卡 + 状态条 + 图库/自动/预设/交换四区 | deco-panel |
| FN-deco-mark | markDeco / syncPackStatus 重标 | deco-panel.js:1343/733 | 布景语义标注；缺包只让 `.ml-deco-status` 承载 danger，预设/自动/地点区块保持 normal | deco-panel |
| FN-deco-layersui | buildLayers / layerCard / layerGroup | deco-panel.js:941/879/926 | 4 背景 + 5 前景分组；缩略图、显示开关、Z 滑杆、选择/清除 | deco-panel |
| FN-deco-picker | openPicker / renderPickerGrid / renderRecentRow | deco-panel.js:1384/1452/1421 | 图库选择器：搜索 150ms 去抖、中文输入法组合期不重建、最近使用 8 项可点可清 | deco-panel |
| FN-deco-set | setImage / setVisible / setZ | deco-panel.js:507/535/542 | 写 `background_image* / foreground_image*`、`show_*`、`deco_bg*/deco_fg*`；路径与 Z 走净化 | deco-panel |
| FN-deco-pack | probeImagePack / probe / syncPackStatus | deco-panel.js:659/676/733 | 图库包检测：ready/partial/missing 三态；缩略图按需加载、失败态不阻塞面板 | deco-panel |
| FN-deco-autoUI | buildAuto / addLocation / addAllLocations / removeLocation | deco-panel.js:1101/585/597/619 | 自动背景/前景开关、当前地点加入、一键全收录、移除进排除 | deco-panel |
| FN-deco-presetUI | buildPresets | deco-panel.js:971 | 预设保存/套用/删除；槽位 1–99 与名称输入 | deco-panel |
| FN-deco-exchange | buildExchange | deco-panel.js:1042 | 配置 JSON 导出/导入；失败提示与整段拒收 | deco-panel |
| FN-deco-filterUI | buildFilter | deco-panel.js:1250 | 夜间/雨天滤镜开关与强度；只改声明层 | deco-panel |
| FN-deco-boot | bootHost / onPassage / onStoryReady / bindHost / destroy | deco-panel.js:1520/1530/1541/1550/1564 | 原模组先注册；1000ms 后补自举；passage/storyready/destroy 生命周期 | deco-panel |

### 1.7 ui-kit.js（UI 原语与状态语义）

| ID | 功能 | 位置 | 要点 | 测试 |
|---|---|---|---|---|
| FN-ui-mark | mark(node, kind, state) | ui-kit.js:24 | 只追加 `data-ui` / `data-ui-state` 与 `ml-ui-*` 类；既有 DOM 可复用，不重建布局 | ui-kit |
| FN-ui-row | row(opts) | ui-kit.js:38 | 整宽行卡；默认 `normal`；迁移身心行、开关行、`dlRow` 与原生衣柜行 | ui-kit/dom |
| FN-ui-card | card(opts) | ui-kit.js:44 | 状态卡/主题预览/空槽；可带 label/value；主题卡与 option 分开标记避免覆盖 | ui-kit/dom |
| FN-ui-section | section(opts) | ui-kit.js:62 | 标题 + hint + body；hint 用 `--ml-ui-muted`（绿茵 faint 仅 3.05:1，不作正文） | ui-kit |
| FN-ui-segmented | segmented(opts) | ui-kit.js:95 | radiogroup；`aria-checked`、`data-ui-option`、方向键/Home/End；disabled 保持 disabled 状态且键盘跳过 | ui-kit |
| FN-ui-export | window.MapleLanternUI | ui-kit.js:161 | 导出 el/mark/row/card/section/segmented；ES5，无 :scope/模板字符串/可选链 | ui-kit/contract |

### 1.8 1.7.0 增量（图库 / 场景层 / 兼容诊断）

| ID | 功能 | 位置 | 要点 | 测试 |
|---|---|---|---|---|
| FN-1701 | 逐层不透明度 | deco-core.js:1200 附近；deco-panel.js:1129 | 每层 0–100% 滑杆写 `decoImageAlpha`；`syncLayerParams` 同步 `CanvasModels.main`、`pet` 与全部 `CanvasModelCaches` 槽位 | deco / deco-panel / pack-probe |
| FN-1702 | 逐层混合模式 | deco-core.js `COMPOSITES`；deco-panel.js | `source-over/multiply/screen/overlay` 四值；非法值回落 `source-over` | deco / deco-panel |
| FN-1703 | 场景预设按地点接管 | deco-core.js:385/477/487 | 预设保存 `locations`；`applySceneOnPassage` 按地点链命中后套用九层，优先于单层自动；手动套用关闭自动场景 | deco / deco-panel |
| FN-1704 | 自定义布景图导入 | dossier-assets.js:248；deco-panel.js:652/1083 | PNG/WebP/JPEG 固定转 `512×256` PNG，`contain` 居中保 alpha；写 IndexedDB `decoLayer/<id>`，运行时只用 data URL（CSP 禁 blob） | deco / dossier / pack-probe |
| FN-1705 | 第三方兼容诊断 | maplelantern-native.js:108/147；render.js:973 | 适配器表覆盖 DoLGameUI / MapleBirchCE / MEE / BasicNeeds / DolSmartPhone / ModLoader Neo，输出选择器、命中数、让位原因 | native / deco-panel |
| FN-1706 | 启动锚点 canary | core.js:736/757 | 必需 `#passages`、`#ui-bar`；可选 `.passage`、`#customOverlay`、`#mobileStats`、`#storyCaption`、`#cheat_extended_options` | core / pack-probe |
| FN-1707 | 320px + 140% 页签 | style.css:735 | `max-width:380px` 三列换行，隐藏 glint；探针断言不横向溢出、全部在视口、行数 >1 | deco-panel / pack-probe |
| FN-1708 | 发布链门禁 | pack.ps1 / pack-image.ps1 / tools/verify.ps1 / tools/version-check.js | `-Release` 要求干净树 + HEAD tag + verify stamp `gitTag`；本体版本源 + 图库依赖（图库未改不升版）+ 文档一致性 | pack / version-check |

### 1.9 1.7.1–1.7.9 增量（系统页 / 刷新 / 让位 / 单选组 / CE / 渲染层）

| ID | 功能 | 位置 | 要点 | 测试 |
|---|---|---|---|---|
| FN-1709 | 系统页节点构造 | render.js `nodeText` | 6 处 `appendChild(text(...))` 改为 `nodeText(...)`，修 `parameter 1 is not of type 'Node'` | system-compat |
| FN-1710 | 刷新防闪烁 | render.js `renderActive`；style.css | `renderActive(false)` 写 `data-refresh="1"`，保留 `scrollTop`；刷新不重播 pane 入场 | dom / deco-panel |
| FN-1711 | 前景背景模组让位 | deco-core.js `externalModInstalled`；deco-panel.js | 命中 external 后不注册九层、不写自动变量；布景页横幅并禁用控件 | deco / deco-panel |
| FN-1712 | 单选组按 name 聚合 | maplelantern-native.js `markRadioGroups`；native.css | 兼容 label 直排 / wrapper / 独立卡片；同容器多组隔离；长文本整行 | ui-compat-0513（旧选择器）/ 云端合成 DOM |
| FN-1713 | CE 1.20.5 overlay | native.js `overlayHasCe` / `liftOverlay` / `normalizeCheatLayout`；native.css | 不再搬 `#customOverlayContainer` 到 body；手机端 CE 从普通弹层 `left:0` 分流，保留原版 `-17.6em` 左移 + 8px 视口边距；页签自然宽 + 横向滚动 | native / contract / ce_overlay_mobile_probe |
| FN-1714 | CE 标题层关闭按钮 | native.js `syncCeClose` / `ceStructureSig`；native.css | 从 `#customOverlayTitle .CE-close-btn` 接管；内收 14px、36×36，绑 `pointerdown` 先关；CE 原 handler 优先，异常回退 `window.closeOverlay()`，最后 DOM 隐藏兜底；分类栏预留 50px | native / contract / ce-close 真实 DOM 探针 |
| FN-1715 | CE 图层与退出（1.7.6） | native.js `markCeOpen` / `ceCloseButton` / `closeCePanel` / `installCeCloseGuard`；native.css `#story[data-mln-ce-open]` | 打开时摘掉 `#story` 的 `filter/transform`（gateBlur 会造 containing block），抬到 90005，面板从视口左缘铺满；文档级 pointerdown/click/touchstart 捕获 + 坐标兜底；X 32px、44×44；系统返回/CE 自关后下一次触摸撤残留标记 | native / contract / 真实 DoL 静态几何探针 |
| FN-1716 | CE 按钮几何交还原版（1.7.7） | native.js `normalizeCheatLayout` 按钮循环 | 删除对普通 button 统一写 `min-height:32px / padding:3px 7px / font-size:13px / line-height:1.2` 的四条 inline 强制；仅保留纯箭头按钮 34px 固定宽高与 `numberStepper` 整树跳过 | native / contract |
| FN-1717 | CE 右上角关闭坐标兜底（1.7.7） | native.js `isTopRightCornerTap` / `onCeClosePointer` | `ceCloseButton()` 取不到按钮时，overlay 右上角 110×110 区域命中即 `closeCePanel(null, ev)`：原 handler → `closeOverlay()` → DOM 隐藏 | native |
| FN-1718 | 侧栏漂移动画清理（1.7.8） | native.css 三主题 `#ui-bar`；effects.css `@keyframes mln-bar-drift` | 删掉 `animation: mln-bar-drift`——它改 `background-position`，被同元素 `background: … !important` 简写锁成 `0% 0%`，实测从未生效；背景图 / 尺寸 / 重复保持不变，外观零变化；关键帧留给 `.ml-fx-drift` 工具类 | perf-layer / contract |
| FN-1719 | 面板打开时停环境层（1.7.8） | effects.css `#ml-root[data-open="1"] .ml-ambient` | 13 层常驻动画 `animation-play-state: paused` + `will-change: auto` 释放合成层；选择器必须含 `.ml-ambient::before/::after`（主题光带与呼吸层），通配 `*::before/*::after` 覆盖不到自身伪元素；关闭后原地续跑，像素 `peak=0` | perf-layer / perf-pause-probe |
| FN-1720 | 商店筛选 / 选项面板接主题（1.7.9） | native.css `.filters-div` / `.options-div` / `.filter-buttons-div` / `.options-buttons-div` / `.filter-block` | 原版两块是 `position:fixed` 深色浮层（`border:2px solid --000` / `background: --850`），灯台此前 7 个样式表全 0 命中；只换底、描边、文字、圆角与分隔线，不动布局和滚动 | native / contract A5 |
| FN-1721 | 颜色弹窗补主题底（1.7.9） | native.css `#customOverlayContent:has(.colour-options-div)` / `#ui-dialog-body:has(…)` / `.colour-button` | CE 排除规则把颜色页连带排除成纯黑；只给含配色条的浮层补底与文字色，配色按钮与 active 态跟随主题，不碰 CE 面板本体 | native / contract |
| FN-1722 | 启动锚点修正（1.7.9） | core.js `CANARY_SELECTORS`；render.js 三处 `selectorCanary(doc)` | 侧栏说明栏写成 `#storyCaption`（游戏里 0 命中，实际是 `#storyCaptionDiv`），该项从加入起不可能命中；系统页 / 复制诊断 / 诊断快照原用挂载期快照，改为每次现算；`required` 仍是 `#passages` + `#ui-bar` 两项 | contract A3 / A4 |
| FN-1723 | 联动入口扩到 `div.div-link`（1.7.9） | render.js `findButton` / `findOptionsButton` | DoL 与 CE 原生菜单项多为 `div.div-link`（内部 `a` 带 `pointer-events:none`），只查 `button/input/a` 必然漏；范围追加 `div.div-link`，并在 `#customOverlay` / `#ui-bar` / `#menu` 三个原生根里认「选项 / 设置」，全文档兜底仍严格匹配「选项 / Options」；找游戏 Options 时跳过 CE 面板自己的「设置」页签（`skipCe`，排除 `#cheat_extended_options,#CE_settingsDiv,.CEtab,.CEbuttonBar,.CEDISPLAY,#mce-root`） | contract A2 / A6 |
| FN-1724 | Options 浮层让位只认直接子元素（1.7.10） | native.css 328 处 `:not(:has(>#cheat_extended_options,>#CE_settingsDiv,>.CEtab,>#CEbuttonBar,>#CEDISPLAY,>#mce-root))`；测试常量 `FOREIGN_GUARD` | CE 排除写成后代式 `:not(:has(CE…))`，浮层里任意位置出现一个 CE 残留节点就让 `#customOverlayContent` / `#ui-dialog-body` 整个主题块失效，Options「转化」分类与「图层调整」退回原版 `--850` 深底 + `gold` 标题、下拉框「默认」几乎不可见，颜色弹窗连带变黑；改为只认直接子元素，CE 面板仍照原样让位 | native / contract A8 / A9 |
| FN-1725 | 身心数值最多两位小数（1.7.11） | core.js `numText`（导出 `C.numText`）；render.js 此刻页 `.ml-quick-v` 与身心页 `.ml-vrow-v` / `<small>` 上限 | `readModel` 读到的心身值是浮点除法结果（stress / trauma 为 0–2000 量表），此刻页直接 `String(v.value)` 把 `26.000000000000018` 整条尾巴塞进窄格子；统一为整数原样、非整数最多两位小数并去尾零，`null` / `NaN` 给 `—` | contract A10 |
| FN-1726 | 商店线稿图标浅色主题反相（1.7.12） | native.css `:is([data-ml-theme="paper"],[data-ml-theme="grass"])` 作用域下的 `#clothingShop-div > img.icon` / `#shopCategories .category-tab > img` / `.filters-button > img` 等 | DoL 分类图标是纯白 PNG（`img/ui/clothes/categories/*.png`），原版靠深色底 + `.category-tab:hover/active` 的 `filter:invert()` 显示；灯台把底换成 `--mln-surface-2` 后未配套反相，浅色主题下白线直接消失。改为 `filter: brightness(0) opacity(.58)`，hover `.8`、active `.92` 分档。测试 A11 / A12。 |
| FN-1727 | 正文 select 与超市面板主题化（1.7.12） | native.css `#passages .passage select` / `select > option` / `.food_ui` / `.food_ui #search` / `.food_ui .numberStepperGroup` / `.food_ui .titlePercentage` | `<<listbox>>` 生成原生 `select`，DoL 只给 `color:var(--100)`（原版浅色），灯台此前仅在 `#customOverlayContent` / `#ui-dialog-body` 接管，正文里的「每页数量」「行动集」浅字压浅底；`.food_ui`（超市/厨房/集市）是 `background:var(--850)` 整块深灰 + `--800` 搜索条/数量条 + `--750` 输入框，零接管导致浅色主题下整块黑底配深色商品名。两者一并跟随主题。测试 A13 / A14。 |
| FN-1728 | 战斗界面切换行动与行动列表接管（1.7.13） | native.css 尾部 `#replaceAction` 胶囊（整块 `color:transparent` 吃掉原版 `\|`，`a` 取回主题色）/ `#listContainer` 收成 `column nowrap` / `.Control` 全宽 / 部位说明 `opacity:.82` | A15 / A16 | DoL 行动链接是裸 `<a onclick>`，不认 `macro-link`；`#listContainer` 原版 `flex row wrap` 会把全宽卡片挤塌 |
| FN-1729 | 侧栏开合隐藏延迟与几何读取缓存（1.7.13） | native.css ≤560 抽屉 `visibility 0s linear .2s`（展开）/ `0s`（收起）；native.js `syncSidebar` 先读样式（`stowed` / `display` / `visibility` / `opacity`）再按需 `getBoundingClientRect`，`state.sidebarOpen` 命中缓存 | A17 / A18 | 每拍读几何会在 `#story` 的 `margin-left .2s` 过渡里强制同步布局；同值 `setAttribute` 也会触发样式失效 |
| FN-1730 | 原版弹层 ✖ 关闭失效修复（1.7.14） | native.js `ceCloseButton` 追加 `.customOverlayClose`；`closeCePanel` 在有关闭键时绕过 `ceOverlayOpen`；`onCeClosePointer` 先取按钮再判开合；native.css 弹层接管规则补 `:not(.hidden)`，并把 `.hidden` 钉成 `display:none !important` | native 2 条行为测试 + contract A19 | DoL 原版关闭键由 `closeButton` widget 输出为 `.customOverlayClose`（24×24、`right:12px`），灯台此前只认 CE 的 `.CE-close-btn`，X 无人接；`closeOverlay()` 第一句 `wikifier("journalNotesTextareaSave")` 在 ModLoader 作用域抛错，后续 `addClass("hidden")` 不执行；灯台 `display:flex !important` 又顶掉 `.hidden` 的 `display:none`，overlay 看得见但 JS 按类判「已关」→ 永远关不掉 |
| FN-1731 | 模组作弊页归属判定（1.8.0） | native.js `hasExtendedCheatTabs` / `isOriginalCheatOverlay` / `isCePanelActive` / `overlayHasCe` | `#overlayTabs` 超过原版五个页签（移动端 Close 按钮不计），或出现「模组作弊」标签，即判第三方扩展；内容换页把 CE 节点整块换掉也不翻回灯台，`data-mln-ce*` 保持，面板尺寸/页签排布/右上 ✖ 按 CE 原版 | native 83 条 / contract / `_probe23` / `_probe24` |

### 1.10 1.9.1 增量（ModLoader Neo 共存）

| ID | 功能 | 位置 | 要点 | 测试 |
|---|---|---|---|---|
| FN-1732 | 加载器悬浮球让位 | render.js `foreignOrbRect` / `reserveForeignOrb` / `placeOrb`；style.css 抽屉 `padding-bottom: var(--ml-foreign-orb)` | 只读 `#neo-manager-orb` 真实位置：手机抽屉预留球高 + 8px（横屏面板与球横向错开时撤销），桌面仅在横向相交且球顶低于面板底边时占位；不接管、不改写 `#MyConfig` / `.neo-*`；自家悬浮球撞上时上移 | loader-neo-107 / loader-neo-smoke |
| FN-1733 | 宽屏状态卡右缘对齐（1.9.15） | native.css `#statmeters` 的 `width` / `max-width` | 旧 `calc(100% - 32px)` 在 640px 级宽屏上把卡片右缘推离滚动条 32px（加外层 8px 内边距共约 40px），照片 1920×1440 / DPR3 实测约 43px；收为 `calc(100% - 10px)`（8px 滚动条 + 2px 呼吸），读数整体右移 22px；≤632px 手机断点仍 100% | contract 1.9.15 两条 + 1920×1440 / 390×844 几何探针 |
| FN-1734 | 四类手机反馈收口（1.9.16） | native.css 选项卡/战斗/状态标签/CE 步进器；custom.css 底纹选项 | 选项卡与战斗字号、卡片高度、内边距、间距统一随 `--mlc-font-scale`；隐藏描述句只作用于七个主状态行，醉酒/药物/致幻放回本地化 span；CE 1.20.6 `.numberStepper` 恢复 32×32、零内边距、仅左分隔线，通用 44px 正文按钮保留 | contract 1.9.16 一条九断言 + 390×844 真实页面复量 |

## 2. CSS 分区矩阵

### 2.1 maplelantern-native.css（`html[data-ml-native="on"]` 前导；行号 = 分区起点）

| ID | 分区 | 位置 | 主要选择器/内容 |
|---|---|---|---|
| CSSN-shell | 外壳 | :497 | `#ui-bar` 本体与容器 |
| CSSN-topbar | 金钱/时间/星期 | :570 | 四格芯片、金额/时间/日期 |
| CSSN-stats | 状态卡 | :724 | `#stats` 芯片与数值 |
| CSSN-btns | 侧栏按钮/菜单 | :918 | `#ui-bar` 按钮、菜单 |
| CSSN-rail | 手机左轨 | :1003 | `#mobileStats` |
| CSSN-story | 正文与选项 | :1157 | `#passages` 选项、`.ml-native-entry` |
| CSSN-textcolor | 正文自定义文字色 | 见 `[data-ml-text="custom"]` 段 | 只给 `#passages` / `.passage` / `.passage h1–h4` 挂 `--mln-text-custom`，不碰按钮/读数 |
| CSSN-inner | 衣柜/商店内层 | :1471 | `#shop`/`#wardrobe` 类内层 |
| CSSN-overlay | 弹层 | :2041 | `#customOverlay`（含 `:not(:has(...))` 排除 CE） |
| CSSN-basicneeds | BasicNeeds 0.5.0 适配 | :2131 | 第三方适配段 |
| CSSN-dialog | 对话框 | :2409 | `#ui-dialog`（含 CE 排除） |
| CSSN-feats | Feats 说明卡 | :3550 | feats 卡片 |
| CSSN-statsfold | Statistics 折叠卡 | :3579 | 折叠统计 |
| CSSN-entry | 入口 | :3696 | OPTIONS「灯台」行 |
| CSSN-scrollbar | 滚动条 | :3748 | `::-webkit-scrollbar` |
| CSSN-motion | 动效 | :3786 | 入场/呼吸动效 |
| CSSN-cyber | 赛博朋克主题装饰 | :4083 | `[data-ml-theme="cyberpunk"]` |
| CSSN-grass | 绿茵主题（阳光草场浅色档） | 见 `[data-ml-theme="grass"]` 段 | 割草条纹、斑驳阳光、青绿边框与亮色语义覆盖 |
| CSSO-frame | 主题边饰层（独立 `src/ornaments.css`，见 2.6） | 2.6 | `#passages::before` 12px `border-image` 帧 + `.passage` 内衬 + `h1::after` 标题枝 |
| CSSN-texture | 主题纹理层 | :4477 | 纹理变量层 |
| CSSN-press | 原生按压反馈 | :4584 | 按压组：平铺规则与 `:not(:has(...))` 排除规则**分列**（1.5.0 拆净，见契约 D3） |

### 2.2 style.css（`#ml-root` 作用域）

| ID | 分区 | 位置 |
|---|---|---|
| CSSP-orb | 悬浮球 | :383 |
| CSSP-mask | 遮罩与面板 | :461 |
| CSSP-now | 此刻 | :740 |
| CSSP-vitals | 身心 | :956 |
| CSSP-worn | 着装 | :991 |
| CSSP-system | 系统 | :1038 |
| CSSP-settings | 设置（含文字色点） | :1087 |
| CSSP-color | 正文文字色色点 | :1190 | 44px 触控目标 + 26px 视觉圆；自动点「A」、自定义点彩虹环内嵌取色器 |
| CSSP-drawer | 抽屉模式 | :1222 |
| CSSP-toast | 提示 | :1317 |
| CSSP-motion-off | 动效关断（零 JS 判据） | :1352 |
| CSSP-host-counter | 宿主按钮反制（逐类封回） | :1387 |
| CSSP-cyber | 赛博朋克主题装饰 | :1432 |
| CSSP-native-entry | 原生选项入口 | :1581 |
| CSSP-texture | 主题纹理层 | :1611 |
| CSSP-press | 点击/按压反馈 | :1688 |

### 2.3 effects.css（keyframes）

| ID | 内容 | 位置 |
|---|---|---|
| CSSF-core | ml-breathe / ml-tabline / ml-hairline / ml-panel-ambient / ml-pane-in / ml-ring-breathe / ml-press-ripple | :35-74 |
| CSSF-native | mln-bar-drift / mln-passage-in / mln-overlay-in / mln-stat-row-in / mln-press-ripple | :75-100 |
| CSSF-sky | ml-ambient-drift / ml-veil-flow / ml-sky-band / ml-sky-glow / ml-sky-ribbon / ml-dust-drift / ml-scan-sweep | :739-780 |

### 2.4 custom.css（玩家自定义外观）

| ID | 分区 | 位置 |
|---|---|---|
| CSSC-bg | 8a 背景层 | :35 |
| CSSC-btn | 8b 按钮底纹（含 `.md-apply:active` 只缩放） | :69 |
| CSSC-card | 8b2 浮窗卡片 | :132 |
| CSSC-stage | 8c 设置页预览舞台 | :175 |
| CSSC-controls | 8c 设置页控件 | :411 |

### 2.5 deco.css（布景页）

| ID | 分区 | 位置 | 主要选择器/内容 |
|---|---|---|---|
| CSSD-page | 页容器/状态条 | :2-19 | `.ml-deco-page`、`.ml-deco-status`、`.ml-deco-pill`、`.ml-deco-chain`、图库三态色 |
| CSSD-group | 九层分组 | :21-39 | `.ml-deco-section`、`.ml-deco-group`、`details` 折叠头与箭头 |
| CSSD-grid | 九层卡网格 | :40-66 | 三列 `.ml-deco-grid`、缩略图 2:1、缺失态红边 |
| CSSD-controls | 卡内控件/重试 | :67-188 | 小按钮、图库就绪隐藏重试、勾选、滑杆、选择器/预设/JSON 区 |

### 2.6 ornaments.css（主题边饰）

| ID | 分区 | 位置 | 主要选择器/内容 |
|---|---|---|---|
| CSSO-tokens | 边饰变量 | :13-19 | `--mln-orn-frame/title/a/thick/pad`；auto 保持 `none` |
| CSSO-frame | 正文四边框 | :23-39 | `#passages` 内衬 + `#passages::before` 12px `border-image`；`pointer-events:none` |
| CSSO-passage | 正文内衬/标题枝 | :40-61 | `.passage` 内衬、`h1::after` 枝；不挂 background |
| CSSO-themes | 八套主题图案 | :62-113 | cyberpunk/amber/jade/star/fog/school/paper/grass 八套 `--mln-orn-*` |
| CSSO-small | 小屏收敛 | :114-135 | ≤600 收 8px；≤420 仅标题枝；静态、无动画 |

### 2.7 ui-kit.css（UI 语义层）

| ID | 分区 | 位置 | 主要选择器/内容 |
|---|---|---|---|
| CSSU-tokens | 原语令牌 | :6-26 | 44px 触控、4 档间距、线/面/文字/强调/危险/圆角/focus；同时挂 `#ml-root` 与原生正文 |
| CSSU-primitives | 原语底座 | :30-77 | row 最小 44px；card `min-width:0/overflow:hidden`；section 标题省略、hint 不换行 |
| CSSU-states | 状态矩阵 | :85-126 | selected / disabled / danger / empty / loading；loading 只在 `prefers-reduced-motion:no-preference` 播 shimmer |
| CSSU-hover | 细指针 hover | :131-151 | 只在 `(hover:hover) and (pointer:fine)`；active 只 `scale(.97)`，无 `translateY` |
| CSSU-migrate | 迁移面 | :154-222 | 此刻/身心/着装/设置/布景/原生衣柜的追加语义，不覆盖原 `.ml-*` 布局 |
| CSSU-responsive | 响应式 | :226-251 | 600 收间距与空槽高度；899 hint 右对齐；1280 放大 section gap |
| CSSU-motion | 动效关断 | :254-270 | `data-motion=off` + 原生 `data-ml-motion=off` + `prefers-reduced-motion` 三覆盖 |

## 3. 设置键矩阵

### 3.1 灯台主设置（`MapleLantern.settings.v1`，默认见 core.js:242）

| 键 | 默认 | 含义 |
|---|---|---|
| theme | cyberpunk | 八主题之一（auto/cyberpunk/amber/jade/star/fog/school/paper/grass） |
| ornament | true | 主题边饰总开关（auto 在原生层解析为 cyberpunk，边饰随 cyberpunk） |
| scale / glass | 100 / 60 | 面板缩放 / 玻璃度 |
| lineHeight / paraGap | 100 / 100 | 面板长文本行距 / 段距倍率（80–180、5 步进，仅作用灯台自身面板） |
| density | cozy | cozy/compact |
| motion | true | 动效总开关 |
| lang | auto | auto/zh/en |
| side / y | right / 0.78 | 面板侧与纵坐标 |
| native | true | 原生层总开关 |
| thirdPartyNative | false | 第三方美化页原生接管 |
| optStats / optMoney / optRailSkin / optRailPct / optMeterSkin / optMeterValue / optOptions / optSidebar / optOverlay | 均 true | 原生层细粒度门控（映射到 `data-ml-opt-*` 属性，见 native.js:68 OPT_ATTRS） |
| panel / seen | false | 面板当前开合 / 是否见过 |

### 3.2 自定义外观（`MapleLanternDossier.settings.v1`，默认见 dossier-core.js:23）

| 键组 | 键 | 说明 |
|---|---|---|
| 背景 bg | bgOn / bgOpacity / bgFit / bgZoom / bgX / bgY / bgSoft | fit ∈ cover/contain/fill |
| 按钮 btn | btnOn / btnOpacity / btnFit / btnZoom / btnX / btnY | 同构 |
| 卡片 card | cardOn / cardOpacity / cardFit / cardZoom / cardX / cardY | 同构 |
| 通用 | fontScale / surfaceAlpha / syncMl | syncMl=true 时同步灯台主题变量（dossier-core.js:376 ML_MAP） |
| 颜色 | colors.{accent,surface,text,line} | 空串=跟随灯台主题 |

### 3.3 布景九层（游戏存档 `V.*`，不是 localStorage；以 `deco-core.js` 为准）

| 键组 | 键 | 说明 |
|---|---|---|
| 图层图 | `background_image1..4` / `foreground_image1..5` | 图层图名（图库键）；空/none/undefined 均视为无图 |
| 显示 | `show_background1..4` / `show_foreground1..5` | 未声明为显示，显式 `false` 才隐藏 |
| Z 偏移 | `decoImageZ` → `deco_bg1..4` / `deco_fg1..5` | 基准 Z + 偏移，夹紧 ±50；非数值按 0 |
| 路径覆盖 | `decoImagePath` → 图层 id | `safeImagePath` 只允许 png 与图库目录，拒绝 `..` |
| 自动背景 | `decoAutoBgEnabled` / `decoAutoBgLocations` / `decoAutoBgExcluded` / `decoAutoBgActive` / `decoAutoBgSource` / `decoAutoBgBackup` / `decoAutoBgBackupShow` | 开启后按地点链收录；移除进排除；`Active/Backup` 用于关闭后恢复 |
| 自动前景 | `decoAutoFgEnabled` / `decoAutoFgLocations` / `decoAutoFgActive` / `decoAutoFgSource` / `decoAutoFgBackup` / `decoAutoFgBackupShow` | 与背景同构；`decoAutoFgLocations` 独立白名单 |
| 预设 | `decoPresets` | 槽 1–99；每槽含九图、Z、路径、显示与自动名单 |
| 最近使用 | `decoRecent` | 去重置顶，上限 8 |
| 滤镜 | `decoColorOverlay` / `decoFilterLayers` / `decoAutoBgFilterEnabled` | 夜间/雨天只作用于声明层；关闭清空 |

## 4. 测试矩阵（核心文件节选）

**51 个 `*.test.js` / 627 用例**（`node tools/run-tests.js` 2026-12-24 vm/Linux 实测：627/627 PASS，耗时见 `docs/KNOWLEDGE.md` §43；fail 0 / cancelled 0 / skipped 0）。版本六源与图库依赖/GameVersion 区间由 `tools/version-check.js` 守门；历史真机取证探针（`ce_overlay_mobile_probe.mjs` 等 20 个）已于 2026-12-22 清理（见 `tests/README.md` §2），相关结论保留在 `docs/KNOWLEDGE.md`。主题视觉基线由 `tools/theme-matrix.js --check` 单独守门（9 主题 × 2 页，390×844，浏览器内 YIQ 像素差同 pixelmatch 口径）。

| 测试文件 | 覆盖 |
|---|---|
| core.test.js | core 纯逻辑全量（版本与 `boot.json` 动态比对、九主题调色板与浅底对比度、文字色逐色 ≥4.5:1） |
| system-compat.test.js | 系统页第三方兼容区渲染；`appendChild(text(...))` 回归（1.7.1） |
| ui-compat-0513.test.js | 0.5.13 原生单选行/CE 传送页标记；旧 `data-ml-radio-row` 选择器契约 |
| ui-compat-0514.test.js | 0.5.14 适配：图库依赖提示文案；商店分类祖先脏树配对；筛选 radio 不误标；筛选下拉/搜索/分页主题；衣柜页签/固定行/衣物套/行菜单；`#wardrobeMessage` 空白标记 |
| dom.test.js | render 面板层 DOM 装配（文字色落值/换主题回退） |
| native.test.js / native-round2.test.js | 原生层打标（round2 含 `<a>` 入口、CE 结构签名回归） |
| contract.test.js | CSS/JS 契约不变量（按压选择器分列、主题落值、边饰八套/开关/小屏、文字色只挂正文层） |
| custom.test.js / custom-card.test.js | custom.js 外观应用与浮窗卡片 |
| dossier-lifecycle.test.js | dossier 四件套生命周期（含 1.5.0 修复回归） |
| compat-preload.test.js | MEE 代理（假阳性修复回归） |
| deco.test.js | 九层定义、路径/Z/地点链、`$bus` 三档、PASSAGE_MAP / 前缀映射、自动背景/前景、预设、JSON 往返、滤镜、CATALOG 121 |
| deco-panel.test.js | 布景页生命周期、九层卡、图库选择器、图库包三态、自动地点、预设、交换、销毁 |
| theme-matrix.test.js | 主题元数据唯一性/顺序、zh/en 名称与说明、三层表面 4.5:1 对比度、语义色 ΔE 与雾港/旧校舍区分度、style/原生落值同步与原生四层表面 AA、预览、面板块/原生块/边饰、18 张视觉基线 |
| hover-guard.test.js | 触屏 hover 粘连回归（`@media (hover:hover)` 10 条规则） |
| wardrobe-card.test.js | 衣柜行卡化（图标回卡内、整行 100%、动作行两列、商店分支） |
| ui-kit.test.js | UI kit 原语/状态矩阵/四高频面语义/布景与原生衣柜/segmented disabled 与键盘 |
| dolsmartphone-compat.test.js | DolSmartPhone 手机壳隔离矩阵（`#phone-wrapper` 整机子树） |
| modhub-companion.test.js | ModHub 伴生入口与兼容 |

> 上表为 2.0.x 核心文件节选；2.1.0 起新增的 `solid` / `theme-phase` / `runtime` / `perf-layer` / `theme-token` / `budget` / `native-205` / `native-208` / `feedback-186/187` / `overlay-*` / `toy-shop-card` / `sex-shop-grid` / `native-quick-edit` 等文件详见 `tests/` 目录与 `tests/README.md`。版本号断言已统一收敛到 `tools/version-check.js` + `contract.test.js`（测试不再硬编码版本号）；公共 helper 在 `tests/helpers.js`。

## 5. 坑位速查（详文在 KNOWLEDGE.md）

| 主题 | 位置 |
|---|---|
| 几何基线（#ui-bar 280px / #img 原生） | KNOWLEDGE.md §1 |
| 缩放判据（预览 vs 设备） | KNOWLEDGE.md §2 |
| 动效库分区 | KNOWLEDGE.md §4「动效库分区」 |
| 自定义外观四道判据 + CSP | KNOWLEDGE.md §7.2/7.3 |
| 布景九层 / 地点链 / `$bus` 三档 / PASSAGE_MAP | KNOWLEDGE.md 顶部 1.5.11–1.5.14 记录；`docs/COVERAGE.md` |
| 布景图库 121+121 / 前景内容矩形 `x=32–247,y=0–193` + 安全区 `x=86–237` | `docs/FOREGROUND-STYLE.md`；`docs/foreground-style/validate_foreground.py` |
| 背景规格校验 / 写实图程序像素化 | `docs/background-style/validate_background.py`；`tools/pixelize-backgrounds.py`（默认 216×194/64 色）；规范 `docs/background-style/BACKGROUND-STYLE.md` |
| 图库包三态（ready/partial/missing）与重试门控 | `src/deco-panel.js:659/733`；`tools/deco-pack-probe.js` |
| 主题视觉基线（9 主题 × 2 页） | `tools/theme-matrix.js`（`--update`/`--check`）；基线 `tests/visual-baseline/theme-matrix/`；`tests/theme-matrix.test.js` 锁清单/哈希/指标 |
| 原生层开关 + CE 共存 | KNOWLEDGE.md §8 / ERR-20261115-002/003 |
| 错误台账全集 | KNOWLEDGE.md §6 |
| 系统页 appendChild TypeError | KNOWLEDGE.md §15.1 / ERR-20261201-001 |
| 角色创建单选组/竖线残留 | KNOWLEDGE.md §15.2/15.5 / ERR-20261201-002 |
| 布景让位/外部模组误判 | KNOWLEDGE.md §15.4 / ERR-20261201-005 |
| CE 弹窗一级菜单不可滑 / 手机端窄栏 | KNOWLEDGE.md §15.6 / §15.6.1 / ERR-20261201-003、006 |
| Windows 重打包 SHA 漂移 | KNOWLEDGE.md §15.7 / ERR-20261201-004 |
| 游戏外：冒烟门禁口径（init 非 mod 数、仅 A/B/C 判失败） | 项目根 `mce-e2e\real_smoke_baseline.json` |

## 6. 行号复核命令（大改后跑）

```powershell
cd MapleLantern\src
Select-String -Path *.js -Pattern '^  (function \w+|var [A-Z_]+ =)' | ForEach-Object { $_.Filename + ":" + $_.LineNumber }
Select-String -Path *.css -Pattern '^-{1,3} [-=]+ .*' | ForEach-Object { $_.Filename + ":" + $_.LineNumber }
```






