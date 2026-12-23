# 灯台 MapleLantern — 知识图谱（机器可检索版）

> 生成：2026-12-24 / 版本 **2.1.2**。
> 2.1.0 新增节点方向：设置单源（`OPTION_SWITCHES` → DEFAULTS / `setModuleAttrs`）、视觉预设（`PRESETS` / `presetPatch` → `renderActive(false)`）、状态反馈（`observeInsights` → `state.lastVitalsAll` → `diffVitals` → 变化条 / 阈值脉冲）、性能观测（`perfSnapshot` / `resetPerf`）、负载门禁（`tools/bench-budget.js` ↔ `tests/budget.test.js`）。
> 定位约定：`FN-*` 功能条目见 `docs/FUNCTION-MATRIX.md`（带 file:line）；本图只画「谁调谁、谁约束谁、哪条坑位解释哪段设计」。1.5.1 的旧节点保留；1.5.7–1.5.14 的布景/图库增量已补入；1.6.0 补 UI kit 组件层；1.7.0 补场景层/本地图/兼容诊断。
> 检索方法（给 AI 用）：
> 1. 想找「某功能怎么实现」→ 先 FUNCTION-MATRIX 拿 `FN-*` 与行号，回源码精读。
> 2. 想找「动它会牵动什么」→ 下图按节点 ID grep `-> KG-xxx` 与 `KG-xxx ->`。
> 3. 想找「为什么这么设计/踩过什么坑」→ 节点类型 PIT/CST 指向 `docs/KNOWLEDGE.md` 章节或 `.learnings/ERRORS.md`。
> 4. 维护：新增功能/约束/坑位时，在 §2 加一条边，必要时在 §3 加 tag；行号改了就顺手更新 FUNCTION-MATRIX。

> **2.1.1 后增量（2026-12-23 主题可访问性轮）**：`fog` 改冷雾蓝、`school` 改绿黑板+粉笔灰绿，8 套主题 `bg/bgSoft/bgRaise` 与原生 4 层表面全部 AA；`auto` 改名「跟随游戏 / Follow Game」，`cssColorToHex` + `hostAccentColor` 校验宿主色（不达标回退 `#5B8DEF`）；色弱模式补趋势线虚线型/状态点形状/提醒虚线边框；9 套主题加说明 + 悬停/聚焦预览 + 撤销（含时段模式恢复）；18 张视觉基线重建；未升版未打包未发布。
> **2.1.2 发布（2026-12-24）**：主题可访问性、区分度、说明预览与交付复核修补随 2.1.2 发布；六源 CSS 普通规则硬编码色清零，18 张主题矩阵基线纳入；全量 627/627 PASS；图库包保持 2.0.0。
> **2.1.1 后增量（2026-12-24 交付复核）**：主题撤销与时段模式交叉状态修补——手动切「固定/跟时段」时清掉旧的主题撤销快照，避免撤销回滚后来选的模式；跟时段下点新主题自动固定时同步模式控件选中态并保留关闭提示；DOM 回归 +2，全量 **627/627 PASS**，budget 314,755 B，未升版未打包未发布。
> **2.0.8 增量（2026-12-21）**：选项后加成的多节点提示/扩展语义色完整收进选项卡，提示改为标题同行内流并在关闭时还原；选项文字垂直居中；passage 级单选组恢复整行单列；侧栏状态恢复原版语义色；新增 `tests/native-208.test.js` 7 条，全量 **563/563 PASS**；图库包保持 2.0.0。
> **2.0.7 增量（2026-12-20）**：本体 2.0.7 发布 2.0.6 工作区修复（中文关键词 10 词、旧默认迁移、软键盘编辑不失焦）；图库独立升 **2.0.0**（即 1.9.12 的 19 张越界前景收口版）；全量 **556/556 PASS**。
> **图库 1.9.12 增量**：`docs/foreground-style/validate_foreground.py` 把背景的 `CONTENT_X0=32/CONTENT_X1=248/CONTENT_Y1=194` 内容矩形门禁同步到前景；19 张旧左带前景（barb/bus_station/cliff/cliff_dock/connudatus/danube/domus/elk/farmroad1/harvest/high/hotel/mer/mer_pier/orphanage/oxford/police_back_office/underground_dance/wolf）经 `tools/fit-foreground.py` 按 alpha bbox 等比收进 `x=32..85,y=0..193`；前景 121/121、背景 121/121、单测 10/10 PASS；图库包 1.9.12（244 条目 / 242 图 / 14,524,483 B / `a5fbb497…e7d9`）；全量 553/553 PASS。
> **2.0.6 工作区修复（2026-12-20）**：`QUICK_NEXT_RULES` 的中文 10 词经 `tools/check-quick-rules.js` 对 ModI18N 1.0.1a 的 `i18n.json` 核验全部有链接标签命中；英文 6 词命中 0 已去掉并由中文等价词覆盖，`sanitizeSettings` 对旧 16 项默认整表迁移；`render.js#panelEditing` 阻止 `onResize` 在输入框聚焦时调用 `renderActive(false)`，从而保留 textarea 节点与软键盘；`mount()` 对 `state.repaired` 先 `saveSettings()`；新增 `native-quick-edit.test.js`，全量 **556/556 PASS**。
> **2.0.6 增量**：`optFloatNext` 升级为两类悬浮按钮共用总开关，两类开关默认开启；`optQuickNext` 开启时 `markDailyQuick` 仅在无 `#next/#listContainer/#replaceAction`、OPT 快速继续未启用且当前 passage 不在黑名单时扫描 `a[role=link]/a.link-internal/a.macro-link`，按 `quickNextRules` 行序优先取一个候选生成 `.ml-quick-next`，点击 `source.click()` 转发；关闭角标首次记内存 `quickClosed` 并临时隐藏，再次关闭写 `quickNextBlacklist` 经 `MapleLantern.updateSetting` 持久化；拖拽与战斗继续共用 `onNextDragStart/Move/End`、`onNextClickCapture` 450ms 防误触、`MapleLantern.nextPos.v1`；CSS 宽高 `min(calc(...), calc(100vw/100vh - 24px))` 防 320+140% 溢出，通用 `#passages .passage > ... button` 排除 `.ml-quick-next` 防止 44px 通用最小高度撑坏关闭角标；真实 Chromium 390/320 验证，全量 **553/553 PASS**。
> **2.0.5 增量**：`optFloatNext` 置顶开关页；其下 `.ml-next-size` 按开关显隐，公共 `makeRangeControl` 渲染 `nextWidth`/`nextHeight` 两个滑杆（100% 原尺寸起，5% 步进），`applySettings` 写 `--ml-next-w/--ml-next-h` 到 `documentElement`；悬浮继续 CSS 由 `6.5em * var(--ml-next-w)` 控最小宽、`(30px + 22px*font-scale) * var(--ml-next-h)` 控最小高，默认 97.5×52（原 220×52），设置 key 经 sanitize 夹到 100–240 / 100–200；真实 Chromium 390×844 验证 100%=97.5×52、150%=146.25×78、240×200%=234×104；全量 **544/544 PASS**。
> **2.0.4 增量**：`packOptionEffects` 把选项后以「|」引导的加成 span 收进 `.ml-option-effects`，无图标时包 `.ml-option-plain`，`unpackOptions` 对称还原；`tidyCombatLabels/syncCombatChecked` 清竖线并同步 radio 选中态；`markCombatNext` 按文本识别战斗继续按钮（兼容 `(1)` 前缀与框架多按钮），`optFloatNext=true` 时标 `data-ml-next-float` 并套用 `MapleLantern.nextPos.v1`；`computeSheet` 补 `screen.width<=600` 与 `(pointer: coarse)` 回退；CSS 关键坑：悬浮态需 `a.macro-link[data-ml-option][data-ml-combat-next][data-ml-next-float]` 高优先级覆盖选项卡 `width:100%/margin`，否则会被拉成整行（真实 Chromium 探针发现）；全量 **542/542 PASS**。
> **2.0.3 增量**：`liftOverlay` 不再因 `optOverlay=false` 退回 passage（只撤换皮、宿主留 body）；新增 `purgeOverlayHosts` 换页清旧宿主，`restoreOverlay` 不搬进脱链旧 passage；`#mlc-bg` `z-index:-101` 压在原版负 z 内容之下；弹层 id 读取走 `overlayEl`（querySelector 树序优先）；全量 **534/534 PASS**。
> **2.0.2 增量**：作弊面板（七页签 CE 覆盖层）版式回归——`packCheatSeparators` 不再吞掉「设置/清除」之间的动作竖线，`markCheatSegments` 只认 CE 自身容器、不再把转化区误判为分段，通用 44px 按钮规则让位于 `numberStepper` 的 32px 分段几何；主题显示名 青瓷→翡翠、星空→紫夜（`theme.*` 词典，节点 ID / 选择器 / 存档值不变）；全量 **531/531 PASS**。
> **2.0.1 增量**：八套既有主题重调色与对比度收尾；补齐青瓷/星空线色与轨道色，清理赛博朋克/琥珀/旧校舍/自动预览残留旧色，纸灯强调色压深至 `#AD3E65`；全量 **529/529 PASS**。
> **2.0.0 增量**：0.5.14 适配——`scopedNodes` 遇祖先脏根（`r.contains(root)`）改为全扫目标容器，修复服装店首层分类在换 passage 首拍漏配对；`markWardrobeMessage` 给纯空白 `#wardrobeMessage` 写 `data-ml-empty="1"` 供 CSS 隐藏；`packWardrobeRows` 写 `data-ml-ward-has-menu="1"` 为右侧 ⋯ 菜单留 34px；`markRadioRows` 跳过 `.clothingFilterDropdown/.clothingFilterMenu/.clothingFilterPanel/#hairContainer/#hairGrid/.hairGrid`；CSS 在通用 details 之后追加 0.5.14 商店/衣柜/筛选/分页/衣物套规则；全量 **529/529 PASS**。
> **1.10.1 增量**：`importConfigText` 的自定义外观导入优先调用 `MapleLanternCustom.setSettings`（写盘 + `Theme.apply`），无 API 时退化为写盘 + `MapleLanternDossierTheme.apply`；导入回执查询重绘后的新状态节点；全量 **522/522 PASS**。
> **1.10.0 增量**：`render.js#fitTabs` 负责页签量宽换行；`dossier-panel.js` 的 `TEXT` 词典只服务外观组，不扩大主面板 strings；`exportConfigText/importConfigText` 只碰 `MapleLantern.settings.v1` 与 `MapleLanternDossier.settings.v1`；`observeInsights` 的历史写 `MapleLantern.insights.v1`，与 `State.variables` 完全隔离。

## 1. 节点清单

### 1.1 模块（MOD）

| ID | 名称 | 锚点 |
|---|---|---|
| KG-MOD-CORE | 纯逻辑核 | src/core.js（全局 MapleLanternCore） |
| KG-MOD-UIKIT | UI 组件原语 | src/ui-kit.js（全局 MapleLanternUI；ES5，无 :scope/模板字符串/可选链） |
| KG-MOD-RENDER | 面板渲染 | src/render.js（全局 MapleLantern） |
| KG-MOD-NATIVE | 原生层接管 | src/maplelantern-native.js（全局 MapleLanternNative） |
| KG-MOD-DCORE | 外观逻辑 | src/dossier-core.js（MapleLanternDossierCore） |
| KG-MOD-DASSETS | 图库存储 | src/dossier-assets.js（MapleLanternDossierAssets） |
| KG-MOD-DTHEME | 外观应用层 | src/dossier-theme.js（MapleLanternDossierTheme） |
| KG-MOD-DPANEL | 外观面板 | src/dossier-panel.js（MapleLanternDossierPanel） |
| KG-MOD-CUSTOM | 外观入口 | src/custom.js（MapleLanternCustom） |
| KG-MOD-DECO | 布景九层逻辑 | src/deco-core.js（MapleLanternDeco） |
| KG-MOD-DECOPANEL | 布景页 | src/deco-panel.js（MapleLanternDecoPanel） |
| KG-MOD-COMPAT | inject_early 兼容层 | src/compat-preload.js |
| KG-MOD-CSSN | 原生层样式 | src/maplelantern-native.css（`html[data-ml-native="on"]` 前导） |
| KG-MOD-CSSP | 面板样式 | src/style.css（#ml-root） |
| KG-MOD-CSSUIKIT | UI kit 语义样式 | src/ui-kit.css（#ml-root + 原生正文；状态矩阵/触屏/断点） |
| KG-MOD-CSSF | 动效层 | src/effects.css |
| KG-MOD-CSSC | 自定义外观样式 | src/custom.css |
| KG-MOD-CSSDECO | 布景页样式 | src/deco.css（#ml-root .ml-deco-*） |
| KG-MOD-CSSORN | 主题边饰样式 | src/ornaments.css（#passages::before） |

### 1.2 功能（FUNC，锚点用 FUNCTION-MATRIX 的 FN-ID）

| ID | 名称 | FN-ID |
|---|---|---|
| KG-FUNC-SETTINGS | 主设置链路（读写/净化/应用） | FN-core-defaults, FN-core-sanitize, FN-render-settings |
| KG-FUNC-THEMES | 九主题调色板与区分度 | FN-core-palettes |
| KG-FUNC-THEMEACC | 主题宿主色校验与表面应用 | FN-core-hostaccent, FN-render-themesurface |
| KG-FUNC-THEMEPREVIEW | 主题说明 / 预览 / 撤销 | FN-render-themepreview |
| KG-FUNC-ORNAMENT | 主题边饰 | FN-render-settings-page, CSSO-frame |
| KG-FUNC-TEXTCOLOR | 正文文字色 | FN-core-textcolor, FN-render-textcolor, FN-native-textcolor, CSSN-textcolor, CSSP-color |
| KG-FUNC-CONTRAST | 对比度与颜色推导 | FN-core-contrast, FN-dc-colors |
| KG-FUNC-VIEWPORT | 缩放/视口/面板原点 | FN-core-viewport |
| KG-FUNC-PANEL | 面板开关与页签 | FN-render-panel, FN-render-tabs |
| KG-FUNC-UIKIT | UI 原语与状态矩阵（row/card/section/segmented/mark） | FN-ui-mark, FN-ui-row, FN-ui-card, FN-ui-section, FN-ui-segmented, FN-ui-export |
| KG-FUNC-ORB | 悬浮球 | FN-render-orb |
| KG-FUNC-PRESS | 按压反馈（只缩放） | FN-render-press, CSSP-press, CSSN-press |
| KG-FUNC-PASSAGE | passage 同步（无入场 transform） | FN-render-passage |
| KG-FUNC-DESTROY | 级联销毁 | FN-render-destroy, FN-dp-panel |
| KG-FUNC-SIDEBAR | 侧栏四格打标 | FN-native-stats, FN-native-sidebar, FN-native-watch |
| KG-FUNC-INNER | 商店/衣柜内层 | FN-native-shop |
| KG-FUNC-OPTIONS | 选项图标收纳 | FN-native-options |
| KG-FUNC-CE | CE 共存与布局 | FN-native-ce, FN-native-dialog |
| KG-FUNC-ENTRY | 灯台入口注入 | FN-native-entry, FN-render-findbutton, FN-render-thirdparty |
| KG-FUNC-FEATS | Feats/Statistics 折叠 | FN-native-feats, FN-native-saverows |
| KG-FUNC-DOSSIER | 自定义外观（三件套） | FN-dc-defaults, FN-dt-apply, KG-MOD-CSSC |
| KG-FUNC-STAGE | 预览舞台拖拽 | FN-dp-stage, FN-dc-geometry |
| KG-FUNC-GALLERY | 图库与图片处理 | FN-da-db, FN-da-decode, FN-da-url, FN-dp-file, FN-dp-load |
| KG-FUNC-DECO | 布景九层（4 背景 + 5 前景） | FN-deco-layers, FN-deco-location, FN-deco-auto, FN-deco-presets, FN-deco-export, FN-deco-overlay, FN-deco-register |
| KG-FUNC-DECOPANEL | 布景页交互 | FN-deco-page, FN-deco-layersui, FN-deco-picker, FN-deco-pack, FN-deco-autoUI, FN-deco-presetUI, FN-deco-exchange |
| KG-FUNC-CATALOG | 图库键与覆盖链 | FN-deco-catalog, FN-deco-passage, FN-deco-bus, KG-MOD-DECO |
| KG-FUNC-FOREGROUND | 前景规格与安全区 | KG-CST-DECOSAFE；121/121；见 docs/FOREGROUND-STYLE.md |
| KG-FUNC-MEE | MEE 假阳性修复 | FN-compat-mee |

### 1.3 约束（CST）

| ID | 名称 | 详情 |
|---|---|---|
| KG-CST-GEOM | 原生几何基线 | #ui-bar 280px、#img left:64px、canvas 256×256 不重写；KNOWLEDGE.md §1 |
| KG-CST-ZOOM | 缩放判据 | 预览 vs 设备缩放换算；KNOWLEDGE.md §2 |
| KG-CST-STATWIDTH | 宽屏状态卡右缘预留 | `#statmeters` `width: calc(100% - 10px)`：8px 滚动条 + 2px 呼吸；≤632px 走 100%；旧 32px 会在 640px 级宽屏留空带（KNOWLEDGE §17.19） |
| KG-CST-CSP | DoL CSP 只认 'self' + data: | 图片必须 data URL；KNOWLEDGE.md §7.2 |
| KG-CST-GATE | 原生层门控 | 全部 CSS 以 `html[data-ml-native="on"]` 前导；DoLGameUI 启用时让位；native.js:86 |
| KG-CST-HAS | 旧 WebView `:has` 降级 | 平铺选择器与 `:not(:has(...))` 成员**不得混排**（旧引擎整条丢弃）；契约 D3；FUNCTION-MATRIX CSSN-press |
| KG-CST-PRESSSEM | 按压语义 = 只缩放不下沉 | 契约 contract.test.js「按压反馈」+「.md-apply:active 只缩放」 |
| KG-CST-UIKITSTATE | UI kit 状态语义 | `data-ui` 只放一个主语义；segmented 选项用 `data-ui-option=1`，避免覆盖主题卡 card；状态 normal/hover/active/selected/disabled/danger/empty/loading；disabled 不被选中同步覆盖，方向键/Home/End 跳过禁用项 |
| KG-CST-UIKITREAD | UI kit 可读性 | section hint 与 empty 文字统一用 `--ml-ui-muted`，不得用 faint；绿茵 `#7D8C6B` 对 `#E6F0D4` 仅 3.05:1，低于正文 4.5:1 |
| KG-CST-TEXTCOLOR | 文字色只改正文与标题 | 自定义色走 `--mln-text-custom`，只挂 `#passages`/`.passage` 与 `.passage h1–h4`；不改写 `--mln-text`，选项/读数/侧栏不受影响；低于 4.5:1 不生效 |
| KG-CST-MOTION | 动效三层关断 | `data-ml-motion="off"` + prefers-reduced-motion + 原生层同构 |
| KG-CST-STORE | 存储键与迁移 | MapleLantern.settings.v1 / MapleLanternDossier.settings.v1；sanitize 白名单 |
| KG-CST-BOOT | 加载顺序 | boot.json scriptFileList：core→ui-kit→deco-core→native→render→dossier 四件→custom→deco-panel；style：style→ui-kit→native→effects→custom→deco→ornaments；inject_early=compat-preload |
| KG-CST-VERSION | 版本三源一致 | boot.json:3 / core.js:16 / dossier-core.js:17 必须同步 |
| KG-CST-OLDVIEW | 旧 WebView 验证口径 | 无旧设备实测；用「静态剥离模拟 + D3 契约 + 真实 mouse.down 测量」替代 |
| KG-CST-DECODIR | 布景目录分离 | 背景 `img/decorations/ml/background1`、前景 `img/decorations/ml/foreground1`，不得混放；背景/前景均为 512×256 |
| KG-CST-DECOSAFE | 前景中央安全区 | 前景中央 `x=86–237` 必须透明；121/121 PASS（严格静态 117/121，4 张动画帧白名单）；见 docs/FOREGROUND-STYLE.md |
| KG-CST-DECOJSON | 布景 JSON 往返 | `exportDeco`/`importDeco` 只覆盖布景键；Z 夹紧 ±50、路径拒绝 `..`、预设 1–99、坏数据整段拒收 |
| KG-CST-DECOREG | 原模组优先 | 原「前景背景模组」已注册图层时只读兼容、让出渲染权；原模组缺失时才由灯台注册九层，异常不向游戏抛 |

### 1.4 坑位（PIT → KNOWLEDGE.md / .learnings）

| ID | 名称 | 详情 |
|---|---|---|
| KG-PIT-SIDEBAR-SCOPE | 原生层不能只扫正文 | 侧栏/开始页/菜单也要扫；KNOWLEDGE.md §4 |
| KG-PIT-CE-STACK | 作弊层叠灯台 | ERR-20261115-002 / §8 |
| KG-PIT-CE-SHIFT | CE 层偏移出屏 | ERR-20261115-003 |
| KG-PIT-TOPBAR-CLIP | 四格顶栏裁剪 | ERR-20261115-004 |
| KG-PIT-MEE | MEE 假阳性（未装也被判装了） | compat-preload.js 头注 + compat-preload.test.js |
| KG-PIT-IMG-RETRY | 图片加载有限重试 | LOAD_RETRY_LIMIT=2；dossier-panel.js:670 |
| KG-PIT-FILEINPUT | 文件框复用 | 单实例 file input；dossier-panel.js pickFile |
| KG-PIT-SMOKE | 冒烟口径 | init 非 mod 数、仅 A/B/C 判失败；项目根 mce-e2e\real_smoke_baseline.json |
| KG-PIT-IDB | 实机装载通道 | file:// IndexedDB；game\mce-mod-import.html 导入；项目 AGENTS.md §6 |
| KG-PIT-NEO-RANGE | ModLoader Neo 版本区间 | `InfiniteSemVer` 只按 `&&` 拆同一区间的上下界，空格连接的 `>=a <b` 会被整段当成单条 `>=`；必须写 `>=a && <b`，否则 `0.5.12.13` 反被判不满足 |
| KG-PIT-BUS | `$bus` 街区档位不同名 | DoL 的 commercial/industrial/residential 不是图库键；必须走 `BUS_ALIAS` → com_alley/ind_alley/res_alley；`alley`/`industrial` 场景同样适用 |
| KG-PIT-PASSAGE | 室内借用页同 location | 车站/施粥所/警局办公室与几百个室内页共用 `$location`，只能按 passage 名命中；`underground dance` 同理 |
| KG-PIT-PACKSTATE | 图库包三态 | ready/partial/missing；missing 时缩略图不阻塞面板、重试入口只在非 ready 显示；`deco-panel.js:654/728` |
| KG-PIT-FGSAFE | 前景中央压人物 | 前景中央 `x=86–237` alpha 必须为 0；新增前景先跑 `validate_foreground.py`，动画帧走 `--animated-allow` 白名单 |
| KG-PIT-BGSTYLE | 背景规格与像素化 | 背景 512×256 双帧、二值 alpha、内容矩形 `x=32–247/y=0–193`；校验 `docs/background-style/validate_background.py`；写实图走 `tools/pixelize-backgrounds.py`（默认 216×194/64 色；128×115/32 颗粒过粗、192×172/48 有压缩感、80 色偏写实，均已弃用）；昼夜/天气变体由滤镜层承担，不另出背景图 |

### 1.5 验证（VLD）

| ID | 名称 | 详情 |
|---|---|---|
| KG-VLD-TESTS | 全量测试 | `node tools/run-tests.js`（显式枚举 `tests/*.test.js` 调 `node --test`，跨平台一致）；2026-12-24 交付复核 = **627/627 PASS**（51 个测试文件，403.5s，fail 0 / cancelled 0 / skipped 0）；2026-12-23 第四轮迭代 = **619/619 PASS**（51 个测试文件，404.2s，fail 0 / cancelled 0 / skipped 0）；2026-12-23 第三轮迭代 = **619/619 PASS**（51 个测试文件，fail 0 / cancelled 0 / skipped 0）；2026-12-23 第二轮迭代 = **617/617 PASS**（51 个测试文件，401.9s）；2026-12-23 2.1.1 升版复核 = 617/617 PASS（51 文件，405.0s）；2026-12-23 优化轮 = 613/613 PASS（51 文件，407.4s）；2.1.0 清理后 = 609/609 PASS（51 文件，2026-12-22，清理前 610/610）。历史：2.0.1 源码 = **529/529 PASS**（40 个测试文件）；1.7.0 源码 = **367/367 PASS**（18 个测试文件）；1.6.6 源码 = **360/360 PASS**（18 个测试文件） |
| KG-VLD-THEME | 主题 token 与视觉基线 | `node tools/check-theme-tokens.js`（基线 0，只许减不许增；六源普通规则硬编码色已清零）；`node tools/theme-matrix.js --check`（9 主题 × 设置/此刻 = 18 张 390×844 截图，与 `tests/visual-baseline/theme-matrix/` WebP + manifest 做同 pixelmatch 口径的 YIQ 像素差，阈值 0.3%）；`tests/theme-token.test.js` + `tests/theme-matrix.test.js` 锁清零、三层表面 AA、语义色 ΔE、CSS/原生落值同步与清单哈希 |
| KG-VLD-UIKIT | UI kit 专项 | `node --test tests\ui-kit.test.js`（5 条：原语/状态矩阵/四高频面/布景+原生衣柜/disabled 键盘）；视觉基线 12 张 contact（3 主题 × 390/600/899/1280），DOM 溢出 0 |
| KG-VLD-DECO | 布景专项 | `node --test tests\deco.test.js tests\deco-panel.test.js`；九层/路径/地点链/`$bus`/PASSAGE_MAP/自动/预设/JSON/滤镜/面板生命周期；1.6.5 滤镜 38/38（天气参数化/雪 screen/雾 veil/强度/补间/screen+veil 渲染两遍） |
| KG-VLD-VERIFY | 四步验证 | `pwsh tools\verify.ps1`：全量测试 / 宿主装配 / 源码防漂移 / 写指纹；2.0.1 = 4/4（112 文件 / `fd21e45d2e685ca8` / stamp `7ed033d8…99cf`）；1.6.6 = 4/4（79 文件 / `6ba7e27b6c079509` / stamp `b80159c5…dade`）；1.6.5 = 4/4（78 文件 / `bdc11a94fb867f43` / stamp `acae6df1…d7d2`）；1.6.0 = 4/4（76 文件 / `63e90109f370a51d` / stamp `482206de…`） |
| KG-VLD-HOSTPROBE | 宿主探针 | `pwsh tools\host-probe.ps1`（服务根=工程根，否则全 false） |
| KG-VLD-PACK | 确定性打包 | `pwsh .\pack.ps1` + `.\pack-image.ps1` → dist + 两份 SHA 文件；2.0.1 主包 318,398 B / 21 条目 / `bcebce43…1b19`（主题调色与收尾；verify 529/529 + host PASS，112 文件 / `fd21e45d2e685ca8` / stamp `7ed033d8…99cf`；已发 Release 487453439 / tag v2.0.1，两资产 digest 与本地 SHA256 全等）；2.0.0 主包 318,280 B / 21 条目 / `4a23b59a…4391`（0.5.14 适配；verify 529/529 + host PASS，112 文件 / `0456ecdbbb024ea6` / stamp `3abe2b2b…a826`；已发 Release 484952222 / tag v2.0.0，两资产 digest 与下载回读全等）；1.7.0 包：主包 256,908 B / 21 条目 / `96e356c0…efa5`、图库 1× 14,179,098 B / 214 条目 / 212 图 / `9c40c309…f6ad`、HD 17,762,365 B / 214 条目 / 212 图 / `8557cedf…ef78`（verify 367/367 + host PASS，stamp `78ce1b94…0693`；1×/HD 二选一；未发 Release）；1.6.6 双包：主包 248,594 B / 21 条目 / `efd22b6d…8309`、图库 4,992,774 B / 214 条目 / 212 图 / `af174ea9…5909`（verify 360/360 + host PASS，stamp `b80159c5…dade`；修复 ModLoader Neo GameVersion 区间 `>=0.5.12.13 && <0.5.14.0`；已发 Release 462421259 / tag v1.6.6，两资产 digest 与下载回读全等）；1.6.5 双包：主包 248,418 B / 21 条目 / `7011a786…224f`、图库 4,992,769 B / 214 条目 / 212 图 / `71de5f51…6ff6`（verify 360/360 + host PASS，stamp `acae6df1…d7d2`；滤镜天气参数化 + 雪雾 screen/veil + 强度滑杆 + 220ms 过渡，背景 106 张 256 色量化；已发 Release 462391160 / tag v1.6.5，两资产 digest 与下载回读全等）；1.6.4 双包：主包 245,224 B / 21 条目 / `b04f9f1f…6f2d`、图库 14,352,465 B / 214 条目 / 212 图 / `376a7586…06d9`（verify 353/353 + host PASS，stamp `96797317…ee4f`；修商店分页竖排、衣物选项配件叠加图标出卡、632px 窄屏图标格；已发 Release 462215877 / tag v1.6.4，两资产 digest 与下载回读全等）；1.6.3 双包：主包 243,124 B / `d5c6a4f4…ecda`、图库 14,352,464 B / `8ef884a4…2962`（未发布）；1.6.2 双包：主包 242,400 B / `3b8f00a6…3edc`、图库 14,352,465 B / `56c87eaa…29ee`（Release v1.6.2）；1.6.0 双包：主包 240,431 B / `cc8e469c…f665c`、图库 14,352,462 B / `5885c117…e75a`（Release 460184297 / v1.6.0）；1.5.14 Release 主包 234,182 B / 19 条目 / `5786985b…c0512` |
| KG-VLD-CHECK | 包结构校验 | dol-ui-design `check_ui_mod.py`（1.6.6 主包 13 PASS/2 WARN/0 FAIL、图库 11 PASS/2 WARN/0 FAIL；WARN = GameVersion 放宽 + 用 DoLGameUI 未声明 StoneFreeHost / 图库非 UI 包） |
| KG-VLD-REAL | 实机安装探针 | 1.7.0 `deco-pack-probe` PASS（both：图库已接入 · 背景 106 / 前景 106、9 层、7 页签、320 无溢出、320+140% 三列 3 行不溢出、透明度 40% 同步 main/cache、本地图 data URL + srcfn 一致且可清除、pageErrors 0；未提交/未发布）。1.6.6 真实 0.5.12.13 + ModLoader Neo：1.6.5 双包 `checkGameVersion("0.5.12.13")=false`，精确复现 `mod[MapleLantern] need gameVersion[>=0.5.12.13 <0.5.14.0] but gameVersion is [0.5.12.13]`（主包+图库各一条）；1.6.6 双包同条件 `true`、无 not satisfies、`MapleLanternDeco.VERSION=1.6.6`、面板可开；同 profile 先装 1.6.5 再装 1.6.6，Loader 去重到 1.6.6 并 mounted。1.6.6 Release 462421259 / tag v1.6.6：主包 248,594 B、图库 4,992,774 B，`gh release download` 回读 sha256 与 `dist\SHA256*.txt` 全等。`deco-pack-probe` PASS（both：图库已接入 · 背景 106 / 前景 106、9 层、7 页签、320 无溢出、真实 getImage 可读、pageErrors 0）。1.6.5 固定 profile 真实 `file://` IDB：导入主包+图库包后 `MapleLanternDeco.VERSION=1.6.5`；天气探针 晴天 brightness 0、雪天 `screen` alpha 0.228 / brightness -0.1 / veil 0.11、未知 blizzard -0.63、强度 50 → alpha 0.5 / brightness -0.1；白 tint `screen` 渲染像素 255；`applyOverlay` 补间 0 → 0.8（360ms）；布景页强度滑杆 0–100 step5 值 100；pageerror 0。`deco-pack-probe` PASS（both：图库已接入 · 背景 106 / 前景 106、9 层、7 页签、320 无溢出、真实 getImage 可读、pageErrors 0）。1.6.5 Release 462391160 / tag v1.6.5：主包 248,418 B、图库 4,992,769 B，`gh release download` / curl 回读 sha256 与 `dist\SHA256*.txt` 全等；1.6.4 Release 462215877 / tag v1.6.4：主包 245,224 B、图库 14,352,465 B，`gh release download` 回读 sha256 与 `dist\SHA256*.txt` 全等；1.5.14 双包 both/missing 0 失败；Release 458919886 / tag v1.5.14；两资产 digest 与下载回读全等；1.6.0 双包探针 PASS（非真实 file:// IDB）。**1.6.0 真实 file:// IDB PASS**（全新 Edge profile；导入页回读双包 240,431 B / 14,352,462 B；游戏内 version/core/dossier 三源 1.6.0、7 页签、设置 37 UI 打标、布景「图库已接入 · 背景 106 / 前景 106」、1280/390 0 越界、按压 `matrix(0.97…)` 无 translate、pageerror 0；控制台 6 条 ModLoader fetch / file-not-found 保留为噪声；默认 `panel:false`，API 开面板，原生 OPTIONS → `[data-ml-entry=panel]` 补测 PASS）。改前 `02751c9` 12 组基线：严格 0.5% 10/12，grass 600/899/1280 0.5951–0.5978% 窄超线且差异集中卡片轮廓，见 `.ml-verify/baseline-1.5.14-20261127/contract.md`、`diff-strict-1.5.14-to-1.6.0-20261127` |
| KG-VLD-SMOKE | game-smoke | mce-e2e\real_smoke.ps1 |

## 2. 边（依赖/调用/约束关系，每行一条）

```text
# --- 装配顺序（boot.json） ---
KG-MOD-COMPAT -> KG-MOD-CORE        inject_early 先于主链
KG-MOD-CORE   -> KG-MOD-UIKIT       UI kit 在 core 之后装配，语义层不依赖 core
KG-MOD-UIKIT  -> KG-MOD-RENDER      render 消费 UI.mark / UI.segmented
KG-MOD-UIKIT  -> KG-MOD-DECOPANEL   deco-panel 消费 UI.mark 做布景语义
KG-MOD-UIKIT  -> KG-MOD-NATIVE      native 衣柜行追加 row/filled 标记
KG-MOD-UIKIT  -> KG-MOD-CSSUIKIT    原语与状态矩阵样式
KG-MOD-CORE   -> KG-MOD-DECO        deco 消费 core 的 normalizeName/palette
KG-MOD-DECO   -> KG-MOD-DECOPANEL   deco-panel 消费 MapleLanternDeco
KG-MOD-CORE   -> KG-MOD-RENDER      render 消费 MapleLanternCore
KG-MOD-CORE   -> KG-MOD-NATIVE      native 消费 MapleLanternCore
KG-MOD-CORE   -> KG-MOD-DCORE       dossier 消费 core 的 palette/luminance
KG-MOD-RENDER -> KG-MOD-DTHEME      render.destroy 级联 DTheme.destroy
KG-MOD-RENDER -> KG-MOD-DPANEL      render.destroy 级联 DPanel.destroy
KG-MOD-RENDER -> KG-MOD-NATIVE      setSetting→Native.refresh；destroy 级联
KG-MOD-RENDER -> KG-MOD-DECOPANEL   deco 页签按需 renderPage；destroy 级联
KG-MOD-CUSTOM -> KG-MOD-DTHEME      custom.boot→DTheme.apply
KG-MOD-CUSTOM -> KG-MOD-DASSETS     custom.attach 走 dataUrlFor
KG-MOD-DECOPANEL -> KG-MOD-CSSDECO  布景页样式
KG-MOD-CSSORN -> KG-FUNC-ORNAMENT   边饰伪元素层

# --- 功能内依赖 ---
KG-FUNC-SETTINGS -> KG-CST-STORE    净化白名单与迁移
KG-FUNC-SETTINGS -> KG-FUNC-THEMES  theme 枚举约束
KG-FUNC-THEMES -> KG-FUNC-THEMEACC  三层表面 / 区分度 / 宿主强调色校验
KG-FUNC-THEMES -> KG-FUNC-THEMEPREVIEW  说明 / 预览 / 撤销
KG-FUNC-THEMEACC -> KG-VLD-THEME  主题矩阵与 token 门禁
KG-FUNC-SETTINGS -> KG-MOD-NATIVE   opt* 门控→OPT_ATTRS 属性
KG-FUNC-VIEWPORT -> KG-CST-ZOOM     缩放换算口径
KG-FUNC-VIEWPORT -> KG-CST-GEOM     面板原点不破原生几何
KG-FUNC-PANEL -> KG-FUNC-ORB        悬浮球 toggle 面板
KG-FUNC-PANEL -> KG-FUNC-DESTROY    closePanel(reason) 级联
KG-FUNC-UIKIT -> KG-CST-UIKITSTATE  状态/键盘/单一主语义
KG-FUNC-UIKIT -> KG-CST-UIKITREAD   hint/empty 用 muted 的可读性门槛
KG-FUNC-UIKIT -> KG-FUNC-PANEL      面板控件消费原语
KG-FUNC-PRESS -> KG-CST-PRESSSEM    只缩放契约
KG-FUNC-PRESS -> KG-CST-HAS         按压选择器拆净混排（D3）
KG-FUNC-PRESS -> KG-CST-MOTION      reduced-motion 下停涟漪
KG-FUNC-PASSAGE -> KG-CST-MOTION    passage 入场动效受 motion 关断
KG-FUNC-SIDEBAR -> KG-PIT-SIDEBAR-SCOPE   扫描范围坑
KG-FUNC-CE -> KG-PIT-CE-STACK      CE 共存
KG-FUNC-CE -> KG-PIT-CE-SHIFT      CE 布局回退
KG-FUNC-CE -> KG-CST-GATE           CE 面板排除在原生层之外
KG-FUNC-ENTRY -> KG-FUNC-OPTIONS    入口行在 OPTIONS 弹层
KG-FUNC-DOSSIER -> KG-CST-CSP       图片 data URL 硬约束
KG-FUNC-DOSSIER -> KG-FUNC-CONTRAST 颜色对比度提示
KG-FUNC-STAGE -> KG-FUNC-DOSSIER    舞台拖拽写 bgX/bgY/zoom
KG-FUNC-GALLERY -> KG-PIT-IMG-RETRY 有限重试
KG-FUNC-GALLERY -> KG-PIT-FILEINPUT 文件框复用
KG-FUNC-DECO -> KG-CST-DECODIR      背景/前景目录分离
KG-FUNC-DECO -> KG-CST-DECOSAFE     前景中央安全区
KG-FUNC-DECO -> KG-CST-DECOJSON     九层 JSON 往返
KG-FUNC-DECO -> KG-CST-DECOREG      原模组优先、缺失才接管
KG-FUNC-DECO -> KG-PIT-BUS          `$bus` 三档别名
KG-FUNC-DECO -> KG-PIT-PASSAGE      室内借用页 passage 命中
KG-FUNC-DECO -> KG-FUNC-CATALOG     121 键图库
KG-FUNC-DECO -> KG-FUNC-DECOPANEL   布景页读写九层
KG-FUNC-CATALOG -> KG-FUNC-FOREGROUND 图库与前景规格同源
KG-FUNC-FOREGROUND -> KG-CST-DECOSAFE 安全区校验
KG-FUNC-DECOPANEL -> KG-PIT-PACKSTATE 图库包三态
KG-FUNC-DECOPANEL -> KG-CST-DECOJSON 导出/导入
KG-FUNC-MEE -> KG-PIT-MEE           compat-preload 修复点

# --- 样式层 ---
KG-MOD-CSSN -> KG-CST-GATE          全部规则 data-ml-native 前导
KG-MOD-CSSUIKIT -> KG-FUNC-UIKIT    UI 原语语义/状态矩阵
KG-MOD-CSSUIKIT -> KG-CST-UIKITSTATE 状态选择器
KG-MOD-CSSUIKIT -> KG-CST-UIKITREAD  hint/empty 可读性色
KG-MOD-CSSUIKIT -> KG-CST-MOTION    loading/hover 三路关断
KG-MOD-CSSN -> KG-FUNC-PRESS        CSSN-press 按压组
KG-MOD-CSSN -> KG-CST-STATWIDTH 宽屏状态卡右缘预留
KG-MOD-CSSP -> KG-FUNC-PRESS        CSSP-press 按压组
KG-MOD-CSSP -> KG-CST-MOTION        CSSP-motion-off 零 JS 判据
KG-MOD-CSSC -> KG-FUNC-DOSSIER      三件套样式
KG-MOD-CSSDECO -> KG-FUNC-DECOPANEL 九层卡/选择器/状态条
KG-MOD-CSSORN -> KG-FUNC-ORNAMENT   八套主题边饰
KG-MOD-CSSF -> KG-MOD-CSSN          mln-* keyframes 供原生层
KG-MOD-CSSF -> KG-MOD-CSSP          ml-* keyframes 供面板层

# --- 验证链 ---
KG-VLD-TESTS -> KG-CST-VERSION      测试断言版本三源
KG-VLD-TESTS -> KG-CST-HAS          contract D3 不变量
KG-VLD-TESTS -> KG-VLD-DECO         17 文件 / 340 断言中的布景专项
KG-VLD-UIKIT -> KG-FUNC-UIKIT       原语/状态/四高频面迁移
KG-VLD-UIKIT -> KG-CST-UIKITSTATE   disabled 保持与键盘跳过
KG-VLD-UIKIT -> KG-CST-UIKITREAD    hint/empty 对比度契约
KG-VLD-DECO -> KG-FUNC-DECO         九层/地点链/自动/JSON
KG-VLD-DECO -> KG-PIT-BUS           `$bus` 三档断言
KG-VLD-DECO -> KG-PIT-PASSAGE       PASSAGE_MAP 六条断言
KG-VLD-VERIFY -> KG-VLD-TESTS       四步验证第 1 步
KG-VLD-VERIFY -> KG-CST-BOOT        宿主装配检查加载顺序
KG-VLD-HOSTPROBE -> KG-CST-BOOT     四全局装配+双源
KG-VLD-PACK -> KG-VLD-CHECK         打包后过 check_ui_mod
KG-VLD-REAL -> KG-PIT-IDB           真实导入路径
KG-VLD-SMOKE -> KG-PIT-SMOKE        口径约束
```

## 3. 标签索引（tag → 节点）

```text
#按压 #press          KG-FUNC-PRESS KG-CST-PRESSSEM KG-CST-HAS CSSP-press CSSN-press
#悬浮球 #orb           KG-FUNC-ORB CSSP-orb
#面板 #panel           KG-FUNC-PANEL KG-MOD-RENDER CSSP-mask
#侧栏 #sidebar         KG-FUNC-SIDEBAR KG-MOD-NATIVE KG-PIT-SIDEBAR-SCOPE CSSN-shell CSSN-topbar
#商店 #shop            KG-FUNC-INNER CSSN-inner
#选项 #options         KG-FUNC-OPTIONS FN-native-options
#CE #作弊 #cheat       KG-FUNC-CE KG-PIT-CE-STACK KG-PIT-CE-SHIFT CSSN-overlay CSSN-dialog
#入口 #entry           KG-FUNC-ENTRY CSSN-entry CSSP-native-entry
#外观 #dossier         KG-FUNC-DOSSIER KG-MOD-DCORE KG-MOD-DPANEL KG-MOD-CSSC
#图片 #image #图库      KG-FUNC-GALLERY KG-FUNC-CATALOG KG-CST-CSP KG-PIT-IMG-RETRY KG-PIT-FILEINPUT
#布景 #deco            KG-FUNC-DECO KG-FUNC-DECOPANEL KG-MOD-DECO KG-MOD-DECOPANEL KG-MOD-CSSDECO
#前景 #foreground      KG-FUNC-FOREGROUND KG-CST-DECOSAFE KG-PIT-FGSAFE
#主题 #theme           KG-FUNC-THEMES CSSN-cyber CSSP-cyber CSSN-texture
#UI #uikit            KG-FUNC-UIKIT KG-MOD-UIKIT KG-MOD-CSSUIKIT KG-CST-UIKITSTATE KG-CST-UIKITREAD KG-VLD-UIKIT
#边饰 #ornament        KG-FUNC-ORNAMENT KG-MOD-CSSORN CSSO-frame
#文字色 #textcolor     KG-FUNC-TEXTCOLOR KG-CST-TEXTCOLOR CSSN-textcolor CSSP-color
#动效 #motion          KG-CST-MOTION KG-MOD-CSSF CSSP-motion-off
#几何 #缩放 #viewport   KG-FUNC-VIEWPORT KG-CST-ZOOM KG-CST-GEOM
#状态卡 #status       KG-CST-STATWIDTH KG-MOD-CSSN
#销毁 #destroy         KG-FUNC-DESTROY
#MEE #compat           KG-FUNC-MEE KG-PIT-MEE KG-MOD-COMPAT
#版本 #version         KG-CST-VERSION KG-VLD-TESTS
#打包 #pack            KG-VLD-PACK KG-VLD-CHECK
#冒烟 #smoke           KG-VLD-SMOKE KG-PIT-SMOKE KG-PIT-IDB
#feats #统计           KG-FUNC-FEATS CSSN-feats CSSN-statsfold
```

## 4. 版本里程碑节点（只记大版本行为线）

| ID | 版本 | 行为线 |
|---|---|---|
| KG-VER-1422 | 1.4.22 | 审计落修轮（本表基线前）：默认外观门控、pointercancel、MEE、destroy 级联、CSP data URL、图片有限重试、文件框复用、`:is(:has)` 拆分、入口 `<a>` |
| KG-VER-150 | 1.5.0 | 压按语义改「只缩放」、`:not(:has)` 混排 32 条拆净（契约 D3）、237/237、重打包 SHA `b9c8eaffd626aaf1da2287320fbd9ff59d1226a2d7ccbb1fb2e157bbd2e28109` |
| KG-VER-151 | 1.5.1 | 新增绿茵（阳光草场浅色档）与主题边饰（8 套 SVG 边框，可总开关；auto 解析为 cyberpunk，边饰随 cyberpunk）；新增正文文字色（跟随主题/预设/自定义，4.5:1 护栏，只挂正文层）；删除石墨并让旧档回落默认；246/246；包 `MapleLantern-1.5.1.mod.zip` 189,445 B / 16 条目 / SHA256 `5cefdd342e4d056aed176c3864643e42fa7b0c1c8bd04c96496477d5e8a05e0d`；实机探针 20/20 |
| KG-VER-157_10 | 1.5.7–1.5.10 | 布景九层/图库分包起步（83 图）→ 自动背景收录、一键全收录、桌面 7 页签等分；图库逐步扩到 106 背景 + 106 前景 |
| KG-VER-1511 | 1.5.11 | 街道总线 `BUS_ALIAS` 三档 + 室内借用页 `PASSAGE_MAP`；`hotel` 补图；图库 106+106；测试 326/326；`check_ui_mod` 14 PASS/1 WARN |
| KG-VER-1512 | 1.5.12 | 覆盖清单 107 地点 / 67 同名 / 7 visual / 32 父链 / 可达但无图 0；图库本地可用过滤、最近 8 项、JSON 往返、4 张前景两帧微差 + `--animated-allow`；326/326 |
| KG-VER-1513 | 1.5.13 | 触屏 hover 收进 `@media (hover:hover)`；抽屉底部留白 16→10；衣柜衣物行卡化（图标 38×38 回卡内、整行 358×74、动作行仍两列）；334/334；包 `2c623bcc…` 233,682 B / 19 条目 |
| KG-VER-1514 | 1.5.14 | 衣柜行卡兜底：扫描全部 `.wardrobeItem`（商店列表除外）、`span.spanIcon` 兼容、`:has()` 分组行摊平整宽、正文 `flex:1 1 0` 防换行；390 宽实测普通/已分组/已标记均 326×86、图标 38×38 `inRow=true`；335/335；`verify.ps1` 4/4（73 文件 / `04c3b1db…`）；双包 `MapleLantern-1.5.14.mod.zip` 234,182 B / 19 条目 / `5786985b…c0512`、图库 14,352,459 B / 214 条目 / 212 图 / `e16afc29…a09cb`；Release 458919886 / tag v1.5.14 |
| KG-VER-1514-UI | 1.5.14 · UI kit | 新增 `ui-kit.js` / `ui-kit.css` 五入口（row/card/section/segmented/mark）+ 八状态矩阵；迁移此刻/身心/着装/设置/布景/原生衣柜；44px 触控、hover 只细指针、active 只缩放、三路动效关断；340/340（17 文件）；12 张 contact 视觉基线（3 主题 × 390/600/899/1280），DOM 溢出 0；1.5.14 源上完成，未单独发版；并入 1.6.0 |
| KG-VER-160-UI | 1.6.0 | UI kit 从 1.5.14 工作区升为正式版；六源版本同步（本体 boot/core/dossier-core/deco-core + 图库 boot/README），图库依赖 `>=1.6.0`；340/340；verify 4/4（76 文件 / `63e90109f370a51d` / stamp `482206de…`）；主包 240,431 B / 21 条目 / `cc8e469c…f665c`、图库 14,352,462 B / 214 条目 / 212 图 / `5885c117…e75a`；已发布 Release 460184297 / v1.6.0；真实安装与改前基线见 KG-VLD-REAL |
| KG-VER-170-SCENE | 1.7.0 · 图库全彩 + 场景层 | 1× 主包 212 张 512×256 RGBA 全彩、2× HD 包与 1× 二选一；九层逐层 alpha + 四混合 + `syncLayerParams`；预设绑定地点与 `applySceneOnPassage`；本地图 `processLayer` → 512×256 PNG → IDB data URL；系统页 `compatReport` + `selectorCanary`；320px+140% 三列页签；`pack.ps1 -Release` / `pack-image.ps1 -Release` / `version-check.js` / CI；367/367；主包 256,908 B / `96e356c0…efa5`；未发 Release |
| KG-VER-176-CE | 1.7.6 · CE 图层与退出 | `#story.gateBlur` 的 `filter` 会造 fixed containing block：打开 CE 时 `markCeOpen` 写 `data-mln-ce-open`，CSS 摘 `filter/transform` 并抬 z 90005，面板从视口左缘铺满；文档级 pointerdown/click/touchstart 捕获 + 坐标兜底，X 32px/44×44；374/374 |
| KG-VER-177-CE | 1.7.7 · CE 按钮交还原版 + 关闭兜底 | 删掉对所有 button 的 `min-height:32px / padding:3px 7px / font-size:13px` inline 强制，普通按钮几何交还 CE；仅保留纯箭头 34px 与 `numberStepper` 整树跳过；新增 `isTopRightCornerTap`，`ceCloseButton()` 取不到 `.CE-close-btn` 时按 overlay 右上角 110×110 关闭；384/384（20 文件）；主包 268,574 B / 21 条目 / `d74d1f6e…d91d4b`；Release v1.7.7 / 提交 `cc29cd1`。①页签右上角未填满、②底部错开仍未修（需真实 CE DOM） |
| KG-VER-178-PERF | 1.7.8 · 侧栏死动画清理 + 停环境层 | `mln-bar-drift` 改 `background-position`，被 `#ui-bar` 的 `background: … !important` 简写锁成 `0% 0%`，实测 4s 内计算值恒定→删声明（外观零变化）；`#ml-root[data-open="1"] .ml-ambient` 六类选择器 `animation-play-state: paused` + `will-change: auto`，13 层归零并在关闭后原地续跑；首版漏 `.ml-ambient::before/::after` 只停 11 层；391/391（20 文件，新增 `perf-layer.test.js` 7 条）+ `perf-pause-probe.py` 四项（计数 / 时间轴 / will-change / 像素 peak=0）；体积上限 253→256 KB；主包 269,559 B / 21 条目 / `c8bfe55b…e506c5`；verify 指纹 `a53b3684…`；已发 Release `v1.7.8`（`c56e749`，附件 digest 与本地 SHA 全等） |
| KG-VER-179-SHOP | 1.7.9 · 商店筛选 / 颜色弹窗 / 启动锚点 / 联动入口 | 四类根因：①`.filters-div` / `.options-div` 是原版 `position:fixed` 深色浮层，灯台 7 张表全 0 命中→补主题底、描边、文字与输入控件；② CE 排除规则让 `#customOverlayContent` / `#ui-dialog-body` 整块让位，颜色页被连带成纯黑→`:has(.colour-options-div)` 单独补底并让 `.colour-button` 跟随主题；③ canary 表写成 `#storyCaption`（游戏 0 命中，实际 `#storyCaptionDiv`）且系统页复用挂载期快照→改选择器并每次现算，CE 环境读 6/7；④ `findButton` 只查 `button/input/a`，DoL/CE 原生菜单多为 `div.div-link`→追加并限三根认「选项 / 设置」；396/396（新增 A3–A7 五条）；体积上限 256→288 KB；P4/P5 商店两套入口密度判定为原版设计差异，不改 |
| KG-VER-1710-OPT | 1.7.10 · Options 浮层让位只认直接子元素 | 根因：CE 排除写成后代式 `:not(:has(CE…))`，浮层里任意深度出现一个 CE 残留节点（`#cheat_extended_options` / `#CE_settingsDiv` / `.CEtab` / `.CEbuttonBar` / `.CEDISPLAY` / `#mce-root`）就让 `#customOverlayContent` / `#ui-dialog-body` 上 328 条主题规则全部失效，Options「转化」分类与「图层调整」退回原版 `--850` 深底 + `gold` 标题、下拉框「默认」几乎不可见，颜色弹窗一并变黑；改为 `:not(:has(>CE…))` 只认直接子元素，CE 面板仍照原样让位；真机探针（Playwright + Edge，注入 src 绕开 ModLoader）：直接子 CE 节点仍让位 `rgb(51,51,51)/rgb(255,215,0)`，嵌套 CE 残留恢复 `rgb(16,24,48)/rgb(0,229,255)`；398/398（新增 A8 / A9） |
| KG-VER-1711-NUM | 1.7.11 · 身心数值最多两位小数 | 根因：`readModel` 读到的心身值是浮点除法结果（stress / trauma 为 0–2000 量表），「此刻」页身心速览 `render.js` 直接 `String(v.value)`，把 `26.000000000000018` 整条浮点尾巴塞进窄格子，数字被挤成乱码；新增 `C.numText`（整数原样、非整数最多两位小数并去尾零、`null`/`NaN` 给 `—`），速览值、速览上限、「身心」页数值与上限统一改用它；`numText(26.000000000000018)="26"`、`numText(13.40625)="13.41"`、`numText(13.4)="13.4"`；399/399（新增 A10） |
| KG-VER-1712-SHOP | 1.7.12 · 商店线稿图标 / 正文下拉框 / 超市面板 | 根因三处：① DoL 分类图标是纯白 PNG（`img/ui/clothes/categories/*.png`），原版靠深色底 + `.category-tab:hover/active` 的 `filter:invert()` 显示，灯台 1.7.9 把底换成 `--mln-surface-2` 后没配套反相，浅色主题（`paper` / `grass`）下白线全部消失→`:is(...)` 作用域内 `filter: brightness(0) opacity(.58)`，hover `.8`、active `.92`；② `<<listbox>>` 生成原生 `select`，DoL 只给 `color:var(--100)`，灯台此前仅在 `#customOverlayContent` / `#ui-dialog-body` 接管，正文里的「每页数量」「行动集」浅字压浅底→补 `#passages .passage select` 与 `option`；③ `.food_ui`（超市/厨房/集市）是 `background:var(--850)` 整块深灰，内部还有 `--800` 搜索条与数量条、`--750` 输入框，零接管导致整块黑底配深色商品名→面板底、搜索条、输入框、`.numberStepperGroup`、`.titlePercentage` 一并跟随主题。测试 A11–A14。 |
| KG-VER-1713-COMBAT | 1.7.13 · 战斗界面切换行动 / 侧栏开合重排 | 战斗页 `replaceActionLink` 输出的是裸 `<a onclick>`（无 `link-internal` / `macro-link`），任何 `a.macro-link` 卡片规则都覆盖不到 → 只能按 `#replaceAction` / `#listContainer` 结构接管；`#listContainer` 原版 `flex-flow:row wrap` 与全宽卡片冲突 → 收 `column nowrap`。侧栏：`syncSidebar` 每拍 `getBoundingClientRect` 会在 `#story` 的 `margin-left .2s` 过渡里强制同步布局 → 加 `state.sidebarOpen` 缓存 + 样式层快速否定；≤560 抽屉的 `visibility:hidden` 用 `transition-delay .2s` 等滑入结束 |
| KG-VER-1714-CLOSE | 1.7.14 · 原版弹层 ✖ 关闭失效 | 玩家录屏（720×1584，15s 起面板静止、X 从未关闭）取证：面板是 DoL 原版 `#customOverlay`，关闭键由 `<<widget "closeButton">>` 输出为 `.customOverlayClose`（24×24、`right:12px`，`::before/::after` 画 ✖），灯台此前只认 CE 的 `.CE-close-btn`，X 完全无人接。第二层：`function closeOverlay()` 第一句 `wikifier("journalNotesTextareaSave")` 在 ModLoader 作用域抛错，后续 `updateOptions()` / `addClass("hidden")` 全不执行。第三层：灯台 `html[data-ml-native="on"] #customOverlay:not(:has(>CE…)):not([data-overlay="modloader"])` 的 `display:flex !important` 特异性（`:has` 里带 id → 计 2 个 id）高过 `.hidden` 的 `display:none`，overlay 带着 hidden 类仍可见、JS 按类判「已关」→ 死锁。修法：`ceCloseButton` 认 `.customOverlayClose`；`closeCePanel` 首行 `!ceOverlayOpen() && !btn` 放行、`stillVisible` 加 `!!btn`；`onCeClosePointer` 先取按钮再判开合；弹层接管规则补 `:not(.hidden)`；`.hidden` 再钉一层 `display:none !important`；pointerdown 后的合成 click 在防抖分支同步 `stopPropagation`，避免二次触发原 handler。验证：`_diag_close.js` 夹具 A `hit=customOverlayClose / afterTouch.hidden=true / hostHidden=true`，夹具 B `scenB.display=none / visible=false`；410/410（新增 A19 + 2 条行为测试）；包 275,868 B / 21 条目 / `eebe8e99…6723ef` |
| KG-VER-180-COLLECT | 1.8.0 · 1.7.9–1.7.14 六轮补丁收口 | 不引入新功能、不改存档与数据格式；图库包仍 1.7.0，`dependenceInfo` 仍是 `>=1.7.0`，老玩家不用重装图库。六个补丁的根因、取证与验证见 KNOWLEDGE.md 第 16 节与 KG-VER-179 ~ KG-VER-1714。收口时顺手修 `core.js` 里 1.7.11 插入 `numText` 时把 `function phaseKey(state) {` 与 `if (...)` 挤到同一行的格式问题。410/410（20 文件）；verify 版本六源 1.8.0 / 宿主探针 PASS |
| KG-VER-191-NEO | 1.9.1 · DoL 0.5.13.8 / ModLoader Neo v1.0.7 共存 | 加载器管理器 `#MyConfig` 与 44px 悬浮球（z 2147482600）自成一套；手机 390×844 下抽屉右下与球相交。灯台只读球位置，抽屉预留球高 + 8px，自家球撞上时上移；管理器与 `.neo-*` 零改写。真机 Chromium 146 装 1.9.1 包验证 76px 安全带、底栏不重叠、桌面不留白；`loader-neo-107` 4/4 |
| KG-VER-201-PALETTE | 2.0.1 · 主题调色与发布 | 八套既有主题按宝石蓝/樱花粉/橄榄绿/薄荷青/椰奶白/天湖金/葡萄紫重调；全 token 对底色 ≥4.5:1；补青瓷/星空 line/track，去分段选中硬编码琥珀，赛博荧光青洋红降饱和；面板/原生/边饰/环境光/预览卡同步；清理残留旧色并补调纸灯强调色；已发 Release 487453439 / tag v2.0.1（529/529 PASS，主包 318,398 B / `bcebce43…1b19`，图库 1.9.11 不重打） |
| KG-VER-1912-DECO | 1.9.12 · 图库前景内容区收口 | 19 张旧左带前景按 `x=32..247,y=0..193` 内容矩形收进 `x=32..85`；`validate_foreground.py` 新增 content rect 门禁（固定拒收 x<32、x>=248、y>=194）与 10 条单测；前景 121/121、背景 121/121；图库包 244 条目 / 242 图 / 14,524,483 B / `a5fbb497…e7d9`；本体 2.0.6 不变 |
| KG-VER-206-QUICK | 2.0.6 工作区修复 | 日常默认关键词去英文占位并核对汉化版 10 词命中；旧默认整表迁移；`panelEditing()` 修复软键盘 resize 重渲染导致 textarea 失焦/键盘收起；`check-quick-rules.js`；556/556 PASS；未改版本/未打包 |
| KG-VER-207-RELEASE | 2.0.7 / 图库 2.0.0 · 升版与双包 | 本体六源与包内版本升 2.0.7；图库独立升 2.0.0（内容仍为 19 张前景内容矩形收口版）；版本断言含正则转义形式同步；全量 556/556 PASS；本体包 21 条目 / 332,118 B / `4c280c9e…2e06`；图库包 244 条目 / 242 图 / 14,524,582 B / `8a5f469a…afc1`；已发布 Release v2.0.7（commit `7484b63`） |
| KG-VER-208-RELEASE | 2.0.8 · 贴吧反馈修复与升版 | 选项卡完整收进加成 / 难度提示与扩展语义色、标题同行内流、关闭完整还原；选项文字垂直居中；passage 级单选组恢复整行单列且保留标签空格；侧栏恢复原版语义色；新增 native-208 7 条；全量 563/563 PASS（46 文件）；本体包 21 条目 / 333,570 B / `23da8393a89b…3f29`；已发布 Release v2.0.8（commit `169cda4`，图库保持 2.0.0） |
| KG-VER-210-PACK | 2.1.0 · 预设/反馈/本地化收口与打包 | 四套视觉预设（保滚动保焦点）、动效三档与系统减动效一致、高对比/色弱、本步变化条（全量身心差分含意志）、阈值脉冲、趋势阈值/峰谷/当前点、系统页性能面板、`tools/bench-budget.js` 负载门禁、280px 边界、中文文案清掉 sheet/float/passage/none；全量 589/589 PASS（47 文件）；包 21 条目 / 343,823 B / `f6ed0d2d…`；**未发布** |
| KG-VER-2122-TESTCLEAN | 2.1.0 · 测试审计去重与遗留探针清理 | 删 3 组重复断言（0513/0514 版本段→收口 `version-check.js` 六源+图库区间+文档、feedback-183 与 wardrobe-card 重复 CSS、contract 与 perf-layer 重复侧栏光带断言）；版本断言改与 `boot.json` 动态比对，升版不再改测试；公共 helper 抽到 `tests/helpers.js`（tick/shell/ICON/ruleBodies，26 文件收敛 −135/+57 行）；删 20 个不可运行的旧取证探针（仅留 `custom-host.html` 给 host-probe）；全量 609/609 PASS（51 文件）；不改版本号、不打包不发布 |
| KG-VER-20261223-TREND | 2.1.1 · 趋势读数 / 图库长列表 / 曲线 token | `sparkline()` 增整条命中区 + 游标线/点，鼠标 `pointermove`、触摸 `pointerdown` 显示单步读数，`pointerleave/cancel` 还原说明，`touch-action: pan-y` 不锁滚动；`.ml-deco-pick` 加 `content-visibility: auto` + `contain-intrinsic-size: 88px 84px`（122 项选择器实测生效）；`--ml-tired` / `--ml-pain` 收口 4 处硬编码（纸灯/绿茵 `#2E6CA8/#9A4B2A`，对比度 4.75+/5.32+，token 346→342）；新增 4 条测试（dom 1 + contract 3）；全量 613/613 PASS（51 文件，407.4s）；budget 308,256 B；未改版本未打包 |
| KG-VER-20261223-ITER2 | 2.1.1 · 状态条合成层 / 图库减负 / 140% 排版 / 重场景门禁 | 宿主 `#statmeters` 条与自绘 `.ml-bar-fill` 改 `scaleX`（宿主保留 inline width 供 `readPercent`，`syncMeterFills` 写 `--ml-meter-pct`，额外状态行同步）；图库 122 项由 122 只 `IntersectionObserver` 合 1 只（触发即 `unobserve`，重建清理已删节点）+ 网格事件委托 + `DocumentFragment`；`.ml-stat-v` / `.ml-slot-v` 允许换行，`.ml-head` `overflow:hidden` 修掉 `scrollWidth 818>372` 的扫光溢出；`bench-runtime.js` 新增 `decoOpenMs/deco.open.p95`、`galleryOpenMs/gallery.open.p95`、`galleryScrollMs/gallery.scroll.p95`、`passageLongMs/passage.long.p95`；新增/更新 4 条测试（native 1、contract 2、dom 1）；全量 617/617 PASS（51 文件，401.9s）；budget 309,296 B；未改版本未打包 |
| KG-VER-20261223-REL211 | 2.1.1 升版与发布 | 六源 2.1.0 → 2.1.1；两轮迭代收口（趋势读数/长列表/状态条合成层/图库减负/140% 排版/重场景门禁）；全量 617/617 PASS（51 文件，405.0s）；token 342/342；budget 309,294 B；包 21 条目 / 350,577 B / sha256 `f70baf74de08efb27226ca08c1edb90dae5e458c82eff378d2c4ebfa4823102d`；tag v2.1.1，Release 挂本体包，图库保持 2.0.0 |
| KG-VER-20261223-TOK1 | 2.1.1 后 · 主题 token 第一批 + 视觉基线 | `custom.css`(7) / `effects.css`(61) / `deco.css`(1) 共 69 处硬编码色收进 `--mlc-btn-sheen` / `--mlc-card-sheen` / `--ml-mask-ink` / 作用域 `--ml-fx-layer-bg`，token 342→273（剩余全在 style.css）；新增 `tools/theme-matrix.js`（--update/--check，pixelmatch threshold 0.12、单图 0.3%）+ 18 张 WebP 基线 + manifest；定向 190/190 PASS，全量 619/619 PASS；9 主题 computed style 改前/改后 0 差异；未升版未打包未发布 |
| KG-VER-20261223-TOK2 | 2.1.1 后 · style.css 全量 token 化 | `style.css` 273 处普通规则硬编码色清零；基础语义 token 新增（panel/mark/orb/ring/seg/stat/color-wheel 等），主题块补齐并按 token 收敛重复覆写，补回赛博抽屉 `.ml-panel` 背景优先级；预览卡 `--ml-pv-scene-bg` / auto `--ml-pv-auto-*`、原生纸灯 `--mln-paper-goods-*`、原生入口 `--mln-entry-*` 同步；`theme-token-baseline.json` → 0，`theme-token.test.js` 锁六源清零，`contract.test.js` 4 条断言改守 token 语义；theme-matrix 18 张 0.000%，全 DOM 9×2 与 180 合成状态计算样式 0 差异；定向 118/118 PASS；budget 310,419 B；未升版未打包未发布 |
| KG-VER-20261223-THEME3 | 2.1.1 后 · 主题可访问性、区分度与说明预览 | 8 套主题 `bg/bgSoft/bgRaise` 与原生 4 层表面全 ≥4.5:1（最低 `paper rose on bgSoft 4.55`）；`fog` 冷雾蓝 `#9DC4DA`、`school` 绿黑板 `#101A14` + 粉笔灰绿 `#AFC29A`，语义色两两 ΔE ≥18；`auto` 改名「跟随游戏」；`cssColorToHex`/`hostAccentColor` 校验宿主色并回退 `#5B8DEF`；色弱线索补趋势线虚线型/状态点形状/提醒边框；9 主题说明 + 悬停/聚焦预览 + 撤销（恢复 `themeMode`）；18 张视觉基线重建 0.000%；core 30 / theme-matrix 8 / dom 76 / contract 109 PASS，全量 627/627 PASS；budget 314,755 B；2026-12-24 复核修补模式控件同步与旧撤销清理；未升版未打包未发布 |
| KG-VER-20261224-REL212 | 2.1.2 升版与发布 | 六源 2.1.1 → 2.1.2；第五轮主题可访问性 + 第三/四轮 token 清零 + 18 张主题矩阵基线 + 交付复核修补一次收口；全量 627/627 PASS（51 文件，404.5s）；token 普通规则硬编码 0、18 张 0.000%；budget 314,757 B；包 21 条目 / 356,210 B / sha256 `c0ed56182a9f9334e9fabb29ce28421db8fb7ae5910c98f606221c3475bee1f8`；tag v2.1.2，Release 挂本体包，图库保持 2.0.0 |
