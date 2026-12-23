# MapleLantern 优化清单（2026-12-23 核查更新）

基线：**2.1.1**（含 2026-12-23 两轮迭代；已升版、打包并发布）。
核对原则：只把「代码已落地 + 有门禁/测试可复查」的项打勾；旧清单里已完成但描述残留的项一并纠正。

## 0. 本轮核查结果

核查命令与实测（Linux / Chromium）：

- `node tools/version-check.js` → PASS 2.1.1（六源 + 图库依赖 + 文档）。
- `node tools/check-theme-tokens.js` → PASS，普通规则硬编码色 **342**（本轮由 346 收敛；基线已同步）。
- `node tools/bench-budget.js --check` → PASS，启动负载 **309,294 B**。
- `node tools/bench-runtime.js --check` → PASS：boot.total 32.7ms / step.p50 0.8ms / opt200.p95 31ms / longTask.max 158ms；新增 deco.open.p95 32.6ms / gallery.open.p95 96ms / gallery.scroll.p95 1ms / passage.long.p95 133ms。
- 全量 `node tools/run-tests.js` → **617/617 PASS**（51 文件，405.0s，fail 0 / cancelled 0 / skipped 0）。
- Chromium 390×844（DPR2，触摸环境）真渲染：趋势曲线悬停读数 `压力 72% · 第 3/4 次换页`，图库 122 项 `content-visibility: auto` 生效，`gridScrollable=true`，无 pageerror。

旧清单状态纠正：原清单头部仍写 2.0.8，且把「运行时耗时门禁 / 不透明模式 / 时段主题 / 趋势悬浮读数」留在未做或半做状态；实际前三项已在 2.1.0 落地，本轮补齐最后一项。原「主题卡片微缩预览」与「拆 CSS/JS」已有结论（已有预览 / 不拆），不再重复立项。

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
- [x] 主题 token 门禁 `tools/check-theme-tokens.js`（基线 342，只许减不许增）。
- [x] 测试清理：`tests/helpers.js` 收敛 26 文件重复 helper，删除 20 个旧探针/夹具，版本断言统一到 `tools/version-check.js`。

## 3. 待办清单（按优先级）

### P1 · 视觉一致性 / 性能底座

- [ ] **主题全量 token 化（余 342 处）**
  分布：`style.css` 273、`effects.css` 61、`custom.css` 7、`deco.css` 1。按风险从低到高：`custom.css`（第三方联动，需与 CE 契约一起看）→ `effects.css`（天气/环境光，改动逐主题截图）→ `style.css`（按视觉类别分批）。每批跑 `node tools/check-theme-tokens.js --update`、`tests/theme-token.test.js`，并在 390×844 真渲染下留前后对照。
- [x] **状态条改合成层动画**（2026-12-23 第二轮落地：宿主条 `--ml-meter-pct`、自绘条 `--ml-bar-scale`，`transition` 仅 `transform`；见 §1）
- [x] **140% 字号全页走查**（2026-12-23 第二轮落地：390×844 + 320×700 逐页签 `badCount=0`；见 §1）
- [ ] **主题矩阵视觉基线**
  给 9 套主题各拍 390×844 的设置页与「此刻」页基线，作为后续 token 化与对比度调整的 before/after 判据（不靠肉眼）。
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

## 5. 设计约束（新功能先过这几条）

1. **先就地反馈，不加常驻浮层**：变化提示贴近触发处（侧栏/选项卡/状态行），不藏掉当前决策需要的信息。
2. **动效必须有状态含义**：进入/退出、升降方向、成功/警告要一致；纯装饰动效可被静默档关掉。
3. **先保旧 Android WebView**：新 CSS 属性必须带降级；不引入构建期依赖；不改宿主 DOM 结构。
4. **每次改动留可复查证据**：定向测试 + 390×844 或 280px Chromium 实测；token / 体积 / 运行时门禁全过。

## 6. 建议顺序

已完成（读数 + 长列表 + 曲线 token → 状态条合成层动画 → 图库观察器/委托减负 → 140% 字号走查 → 运行时门禁扩展）。下一步：P1 主题剩余 token 化 → 主题矩阵视觉基线 → 候选池里先做「历程」「阅读辅助」「一键反馈包」。