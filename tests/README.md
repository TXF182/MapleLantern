# tests — 灯台测试与夹具索引

改灯台任何一层，先跑 `node tools/run-tests.js`（或 `pwsh tools\verify.ps1` 全链：版本门禁 + 单测 + 宿主装配 + 防漂移 + 指纹）。

## 1. 正式断言（进交付门槛）

| 入口 | 判据 | 期望 |
|---|---|---|
| `node tools/run-tests.js` | `tests/*.test.js` 全量 55 文件（分批独立子进程，`ML_TEST_BATCH` 可调）：契约 / 原生层 / 自定义核心 / DOM / 生命周期 / 主题矩阵 / 性能与开关页 / 历史反馈回归 / 离线基线夹具 | 全批通过（fail 0 / cancelled 0 / skipped 0，用例数以当次汇总为准） |
| `npm test`（= `node tools/run-tests.js`） | 同上 | 同上 |
| `pwsh tools\verify.ps1` | [0/4] 版本六源 + 文档 → [1/4] 全量测试 → [2/4] `tools\host-probe.ps1`（起服务跑 `tests/custom-host.html`）→ [3/4] 源码防漂移 → [4/4] `dist\verify.json` | 4/4 PASS |
| `node tools/version-check.js` | 六源（`src/boot.json`、`core.js`、`dossier-core.js`、`deco-core.js`、`package.json`、`package-lock.json`）+ 图库依赖/GameVersion 区间 + 文档版本口径 | PASS |
| `node tools/check-theme-tokens.js` | 普通规则硬编码色不增长（基线 `tools/theme-token-baseline.json`；七源含 `maplelantern-native.css`，其余六源清零，native.css 基线锁定实测值，只减不增） | PASS |
| `node tools/theme-matrix.js --check` | 9 主题 × 2 页（390×844）与 `tests/visual-baseline/theme-matrix/` 逐像素对比（YIQ 色差同 pixelmatch 口径，单图 ≤0.3%；第五轮已按新配色与主题说明区重建 18 张）。带 `--allow-missing-browser` 时缺 playwright/Chromium 打印 SKIP 并 exit 0（CI 无浏览器环境用）；本机严格模式缺浏览器非零退出 | PASS |
| `node tools/bench-budget.js --check` | 启动负载预算（gzip） | PASS |
| `node tools/bench-runtime.js --check --runs 7` | 启动分段 / opt200 p95 / step.p50 / deco.open / gallery.open / gallery.scroll / passage.long 门禁。浏览器降级口径同 theme-matrix（`--allow-missing-browser` 缺浏览器 SKIP exit 0） | PASS |

- 测试公共 helper 在 `tests/helpers.js`：`ICON`、`makeTick(默认毫秒)`、`shell(html)`、`makeRuleBodies(css)`，不承载断言口径。
- 版本号只在 `tools/version-check.js` 统一校验，测试文件不再硬编码版本号（`tests/core.test.js`、`custom.test.js`、`native-206.test.js`、`contract.test.js` 均与 `boot.json` 比对）。
- 唯一保留的宿主夹具：`tests/custom-host.html`（供 `tools/host-probe.ps1` 使用，脚本从工程根起服务）。

### DolSmartPhone 0.3.91.1 覆盖矩阵（2026-11-22）

隔离判据是**整机子树**，不是类名白名单：`#phone-wrapper` 是 `.passage` 直接子级，11 个内置 APP 的 DOM 都在 `#phone-content` 内；规则写成 `#passages .passage > :not(#phone-wrapper) ...`，新增 APP 自动落在岛内，不需要逐类补排除。

| 区域 | 关键选择器 | 核验口径 |
|---|---|---|
| 手机壳 / 屏幕 / 内容滚动 | `.phone-main.phone-open`、`.phone-content`、`.phone-screen-on` | 选择器不进入手机子树；`overflow-x:hidden` 与 `#1a1a1a` 底色保持 |
| 手机根继承复位 | #passages .passage > #phone-wrapper | 只恢复 .passage 传下来的字体/16px/行高 normal/断行 wrap；手机纯文本行高与标题高度回到原版，不写任何手机内部控件样式 |
| 状态栏 / 电池 / 桌面 / 工具栏 | `.phone-status-bar`、`#battery`、`.phone-app-icon`、`.toolbar-icon` | 图标 30×30、图标盒 60×60；灯台只保留 `img{max-width:100%}` |
| Yenote | `.yenote-title`、`.yenote-add`、`.yenote-avatar`、`.yenote-back`、`.yenote-delete`、`.comment-btn`、`.memo-btn` | on/off 几何探针：尺寸、padding、border、background、font-size 0 差异 |
| 日志内手机条目 | `ul.journal.carry #phone-journal`（`scripts/smartphone-main.js:1355-1371`） | 手机模组把「持有的手机」插进原生日志 `ul.journal.carry`；灯台卡片仍保留 40px 悬挂缩进，30px 图标落在卡片左内边 +6px，未出现负偏移；条目链接保持在卡片宽度内 |
| 相机 | `.camera-side`、`.camera-blur`、`.camera-filter-item`、`.photo-image` | 侧键/虚化 0 差异；图片靠模组自身 width/height/object-fit |
| 应用商店 tab / 普通手机按钮 | `.app-tab`、`.phone-btn` | 0 差异（25px 紧凑高度不被 44px 通用规则接管） |
| 手机弹窗 | `#phone-popup-container`、`.phone-popup`、`.customOverlayClose` | X 保持 24×24，3px 线宽；不越界到灯台遮罩关闭键 |
| 手机对话框 | `#phone-dialog`、`.dialog-btn` | 确定/取消 0 差异 |
| 11 个 APP | 闹钟、备忘录、淘桃网购、摄像、相册、小黄书、通讯录、游戏、设置、DD打车、美食屋 | 全部共享同一 `#phone-wrapper` 子树；实物探针覆盖壳层、Yenote、相机、tab、弹窗、对话框，其余按结构覆盖，未逐屏截图 |
| 手机外正文 / MEE | `.passage` 直接按钮、`#customOverlay` | 直接/嵌套按钮仍 44px；MEE 容器不在 `.passage` 子树，S5/S8/S10 定向 16/16 PASS |

## 2. 历史探针（已删）

2026-12-22 测试审计清理：20 个一次性取证脚本已从仓库删除（`_diag_*.py`、`_probe_bg_src.py`、`perf-pause-probe.py`、`sexdiagram_probe.py`、`ce_settings_probe.py`、`custom_host/viewports/formats.py`、`ce_overlay_mobile_probe.mjs`、`cheat_panel_probe.mjs` 及 3 个配套 `*-host.html`）。它们不进任何门禁，依赖旧 Edge profile 与早期游戏页，已不可复现；取证结论保留在 `docs/KNOWLEDGE.md`，脚本从 git 历史可查。

## 3. 可再生 / 不入库

`_edge_profile_*`、`shots\`、`fmt\` 都在 `.gitignore` 里；`tests/fixtures/` 入库的是人工维护的离线基线样本（`i18n.sample.json` 快速按钮关键词、`game.sample.html` 地点覆盖解析），探针生成的临时数据用 `_` 前缀并在 `.gitignore` 单独忽略。当前唯一会生成临时 profile 的入口是 `tools/host-probe.ps1`（Chromium/Edge headless）。

## 4. 四条铁律

1. **宿主页必须复刻真机 CSP**（历史教训）：不复刻就会把「被 CSP 拦」验成绿（ERR-20261117-010 / LRN-20261117-011）。当前 `tests/custom-host.html` 只用于装配/宿主探针，**不用于验证 `data:`/`blob:` 载体**；载体判据见 `docs/KNOWLEDGE.md` §7.2。
2. **computed style 有 url ≠ 像素画出来**：可见性一律以截图取色为准，颜色判据用纯红/纯绿，不靠肉眼。
3. **宿主页必须从工程根起服务**：脚本是 `../src/*.js`，以 `tests\` 为根会 404、探针全 false（ERR-20261118-009）。直接跑 `pwsh -NoProfile -File tools\host-probe.ps1`，它负责起服务、跑探针并收尾。
4. **声明了动画 ≠ 动画在跑**：`animation: x` 只是候选值，更早层任何 `!important` 长/简写都能把它压死——`background` 简写里就含 `background-position`。判「在跑」要读 `getComputedStyle` 随时间变化或 `document.getAnimations()` 的 `playState`；判「暂停生效」还要看**动画总数是否不变**，`display:none` 同样能让 running 归零，两者别混。两个实例：`mln-bar-drift` 被 `#ui-bar#ui-bar` 的 `background: … !important` 压死（4s 内 `background-position` 恒 `0% 0%`，从未生效，1.7.8 已删声明）；暂停规则首版只写了 `*::before/*::after`，漏掉 `.ml-ambient::before/::after`，13 层只停 11 层（`perf-pause-probe.py` 抓到，脚本已按 §2 删除）。