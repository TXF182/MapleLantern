# 灯台 MapleLantern — 维护知识与错误台账

> 最近核对：2026-12-21 / 本体 **2.1.0**、图库 **2.0.0**：版本六源与包内版本同步到 2.1.0，图库保持 2.0.0 未改动；`version-check` PASS 2.1.0；全量 **589/589 PASS**（47 文件，373s）；确定性本体包 `MapleLantern-2.1.0.mod.zip`（21 条目 / 343,823 B / sha256 `f6ed0d2d835b7f6fa7d50296427979a05765c253ba0363771e0bf9e957146ad4`）；**未发布**（升版与打包已就绪，等发布指令）。

> 最近核对：2026-12-20 / 图库 **1.9.12**：19 张越界前景按 `tools/fit-foreground.py` 收进左侧可见带 `x=32..85,y=0..193`；`validate_foreground.py` 新增内容矩形门禁（单测 10/10），前景 121/121、背景 121/121 PASS；图库包 14,524,483 B / 244 条目 / 242 图 / sha256 `a5fbb497ae6f213274dc2f466008e4f022e9add9462943c0b8fd37a17ed7e7d9`；全量 553/553 PASS；本体 2.0.6 不变，未发布 Release。

> 最近核对：2026-12-18 / 本体 **2.0.1 主题调色与收尾**：八套主题参照宝石蓝 / 樱花粉 / 橄榄绿 / 薄荷青 / 椰奶白 / 天湖金 / 葡萄紫重调，全主题正文/次要字/强调/语义色对底色 ≥4.5:1；面板、原生层、边饰、环境光与预览卡同步，并清理残留旧色与补调纸灯强调色，详见 §18。

> 最后核对：2026-12-12 / 本体 **1.9.16**、图库 **1.9.11**（本体收四类手机反馈：选项卡/战斗几何随字号、三行状态标签、CE 步进器，见 §17.20；图库仍为 1.9.9 画风 + 饱和 0.92）

> 最后核对：2026-11-27 / **1.6.0 UI kit 组件层**（新增 `src/ui-kit.js` / `src/ui-kit.css`：`mark / row / card / section / segmented` 五入口，normal / hover / active / selected / disabled / danger / empty / loading 八状态；迁移此刻、身心、着装、设置、布景与原生衣柜；44px 触控、hover 只细指针、active 只 `scale(.97)`、`prefers-reduced-motion` / `data-motion=off` / 原生 `data-ml-motion=off` 三路关断。三处修复：segmented 选中同步不得覆盖 disabled，方向键/Home/End 跳过禁用项；section hint 与空槽文字由 faint 改 `--ml-ui-muted`（绿茵 `#7D8C6B` 对 `#E6F0D4` 仅 3.05:1）。布景 `markDeco()` 只让状态条承载缺包 danger，预设/自动/地点区块不被连带标红。全量 **340/340**（17 文件）、`verify.ps1` 4/4（76 文件 / `63e90109f370a51d` / stamp `482206de…`）；12 张 contact 视觉基线（3 主题 × 390/600/899/1280），DOM 溢出 0；1.6.0 双包探针 PASS（both / 106+106 / 9 层 / 7 页签 / 320 无溢出 / pageErrors 0）；1.6.0 真实 file:// IDB 探针 PASS（全新 profile / 240,431 B + 14,352,462 B / 7 页签 / 106+106 / 1280+390 0 越界 / pageerror 0）；改前 02751c9 像素基线 12 组，严格 0.5% 10/12（grass 3 组 0.595–0.598% 窄超）；**已升 1.6.0，`dist\` 已重建**（主包 21 条目 / 240,431 B / `cc8e469c…`；图库 214 条目 / 212 图 / 14,352,462 B / `5885c117…`）；1.6.0 Release 已发布（Release 460184297 / v1.6.0），v1.5.14 旧资产不含 UI kit）。

> 最后核对：2026-11-26 / **1.5.14 衣柜兜底轮**（`packWardrobeRows()` 改为扫描全部 `.wardrobeItem`（商店列表除外），商店分类分支补调用，图标识别兼容 `span.spanIcon`；已分组行用 `:has()` 兜底：`.ml-option-group` 摊平 `display:contents`、整行 100% 宽、图标 38×38 回卡内、正文 `flex:1 1 0` 防换行；实测 390 宽普通/已分组/已标记三类行均整宽 326×86、图标 38×38 `inRow=true`，动作行仍 159 两列；`moli --eval` 必须带 `--layout`，否则返回 100×20 假几何（ERR-20261126-009）；全量 **335/335**、`verify.ps1` 4/4；确定性双包 `MapleLantern-1.5.14.mod.zip`（234,182 B / 19 条目 / SHA256 `5786985b…c0512`）与 `MapleLantern-ImagePack-1.5.14.mod.zip`（14,352,459 B / 214 条目 / 212 图 / SHA256 `e16afc29…a09cb`），**已发布**（<https://github.com/TXF182/MapleLantern/releases/tag/v1.5.14>，release 458919886，tag 指向 `d8fe52c`；两资产 digest 与下载回读 SHA256 全等））。
> 最后核对：2026-11-26 / **1.5.13 修补轮**（触屏悬停位移收进 `@media (hover: hover)`：10 条规则、测试 4 条含反断言；抽屉正文底部留白 16→10px，着装页内容高 421→415 一屏放下；衣柜衣物行卡化：`packWardrobeRows()` 把裸 `img.icon` + 名称/属性收进整宽行卡（图标 38×38 在卡内），主循环与 `adoptOrphanIcons` 跳过 `.wardrobeItem`，动作按钮仍两列胶囊，新增 4 条断言；全量 **334/334**、`verify.ps1` 4/4；确定性打包 `MapleLantern-1.5.13.mod.zip`，体积与 SHA 以 `dist\SHA256.txt` 为准；**已发布**（<https://github.com/TXF182/MapleLantern/releases/tag/v1.5.13>）。上一轮 1.5.12 发布记录如下）。
> 最后核对：2026-11-25 / **1.5.12 发布轮**（1.5.11 以来的本地修补升为 1.5.12 并发布：覆盖清单按原版 `setup.addlocation` 107 个地点 + 42 个 `<<location "x">>` 宏 + `$bus` 168 值域重算（67 同名 / 7 visual / 32 父链 / 可达但无图 0 / 未使用 1 `plains` / 图库独有键 0），`PASSAGE_MAP` 补 `underground dance` 两页；图库「只看本地点可用」按 `locationInfo` 链过滤并给空链提示、「最近使用 8 项」可点可清除、搜索 150ms 去抖且中文输入法组合期不重建；配置 JSON `exportDeco` / `importDeco` 九层往返（Z 夹紧 ±50 / 路径拒绝 `..` / 预设 1–99 / 坏数据整段拒收）；四张室内前景两帧呼吸微差（中央逐像素一致、alpha 不变、最大通道差 14）+ `--animated-allow` 白名单；全量 **326/326**、前景校验 **10/10**、宿主 PASS、真机双包 both / missing 各 0 失败；确定性打包 `MapleLantern-1.5.12.mod.zip`（232,072 B / 19 条目 / SHA256 `767a1ef5296305bff3705db728a3e7776677a464e8623a4a47ce738f7178fddb`）与 `MapleLantern-ImagePack-1.5.12.mod.zip`（14,352,459 B / 214 条目 / 212 图 / SHA256 `94c8a08d2200b9e9aa20d526e3387660bf9e458bd8b4b781900832925a2f8edd`））。
>
> 1.5.11 轮记录（2026-11-25）：**1.5.11 地图补齐轮**（由 `docs/COVERAGE.md` 覆盖清单驱动：`alley` 25 处、`industrial` 1 处虽已有 `com_alley` / `ind_alley` / `res_alley` 三张街区图，但 `$bus` 分流判据只在 `base === "town"` 时插图，暗巷页与工业区页永远回退城镇图；`hotel` 2 处无同名图）。改法：`src/deco-core.js` 新增 `BUS_ALIAS`（`commercial→com_alley` / `industrial→ind_alley` / `residential→res_alley`，常量放在 `PASSAGE_MAP` 之后），`locationInfo` 判定改为 `streetBase = base ∈ {town, alley, industrial}` + `outside` + `bus !== "none"` + 别名与 `base`/`visual` 去重，链上按 `$bus` 档位直接命中街区图；`CATALOG` 追加 `hotel`（**106 项**），补 `hotel` 专属背景/前景（512×256 RGBA 双帧逐像素一致，前景中央 `x=86–237` alpha=0、透明 73.9%，`validate_foreground.py` **106/106 PASS**；严格静态口径为 102/106，另 4 张动画帧按白名单放行）；`imagepack/boot.json` 的 `imgFileList` 210 → **212**，`pack-image.ps1` / `tools/host-probe.js` / `tools/deco-pack-probe.js` / `tests/contract.test.js` 的 105/106/107 计数断言逐处同步。测试按 TDD 先红后绿：`tests/deco.test.js` 新增街道档位与 hotel 两条断言，全量 **326/326** PASS（另有前景校验器 **10/10 OK**）；宿主装配探针 PASS；真机双包探针（both / missing）**0 失败**，新增断言：`alley` 三档分别命中 `com_alley` / `ind_alley` / `res_alley`、`industrial` 链首 `ind_alley`、`hotel` 链首 `hotel`（实测 chain `[hotel, home]`，`picked=hotel`）；`node tools/location-coverage.js --write` 重生成覆盖清单（`$location` 70 个取值 / 图库 106+106 / 直接命中 67 / 无同名图 3 个：alley、industrial 已用别名接线，banner 判非地点不补）；确定性打包 `MapleLantern-1.5.11.mod.zip`（231,338 B / 19 条目 / SHA256 `843e10a993c7d9c38731251d4b73801a9cc17ec103dcc7ef150fe5cf65b6bf4a`）与 `MapleLantern-ImagePack-1.5.11.mod.zip`（14,352,459 B / 214 条目 / 212 图 / SHA256 `cc844c388ea0cf43a098b9420c2bbd37abf132934897a4d54fdb5577fb40358a`），**尚未发布**。同轮第二批（2026-11-25）：覆盖清单改以原版 `setup.addlocation` 107 个地点为权威（并入 42 个 `<<location "x">>` 宏取值与 `$bus` 168 个值域），实测 67 同名 / 7 visual 派生 / 32 父链 / 可达但无图 0 / 未使用 1（`plains`）/ 图库独有键 0，`PASSAGE_MAP` 补 `underground dance` 与 `underground dance intro`；布景页新增图库「只看本地点可用」（按 `locationInfo` 链过滤）、「最近使用 8 项」（`vars.decoRecent` 去重置顶、上限 8）与配置 JSON 导出/导入（`exportDeco` / `importDeco`：只覆盖布景键、Z 夹紧 ±50、路径拒绝 `..`、预设槽 1–99、坏数据整段拒收）；`hotel` / `bus_station` / `soup_kitchen` / `police_back_office` 四张前景改两帧呼吸微差（frame1 仅左右装饰带 RGB ×1.06，中央两帧逐像素一致、alpha 不变、最大通道差 14），`validate_foreground.py` 增 `--animated-allow` 白名单（默认仍严格一致），4 张与全库 106 张在放行口径下均 PASS。
>
> 同日修补轮（四格深色底）：贴吧玩家反馈：四格模式顶部露出一块深色底，要求改成浅色主题同色系、参照侧栏底）。根因：原版 `#stats` 自带 `background-color: var(--850)`（默认主题 `#222`，game 第 14273-14286 行），灯台 `[data-ml-opt-stats="1"]` 只改了 display/尺寸/间距，未覆盖容器底色。修法：四格容器 `background: var(--mln-bg) !important` + `border-color: var(--mln-border) !important`（原版上下 2px `--150` 分隔线一并换主题色），变量随主题自适应（paper 实测 `rgb(241,231,211)`=#F1E7D3，dark 实测 `rgb(11,13,16)`=#0B0D10），关闭四格的原版布局不受影响。新增契约断言 2 条（contract.test.js）；全量 **320/320** PASS；`check_ui_mod.py` 14 PASS / 1 既有 WARN；无头 Edge 计算样式采样 + 截图双主题 PASS（paper/dark）；确定性打包 `MapleLantern-1.5.11.mod.zip`（227,720 B / 19 条目 / SHA256 `c1a7bda093aeab9d72217f2e290d458ed7156d9a2db8ec2238e3c8cbe6b08480`，**尚未发布**，图库包未变）。
>
> 前一轮：2026-11-24 / **1.5.11** 打包轮（室内三地点补图接入）：图库扩为 **105 背景 + 105 前景**（此前 Core4 补 `mer_pier` / `orphanage` / `cliff_dock` / `lake_rock` + `underground_dance`；13 街道 + 农场路1 走 `$bus` 街道总线；本轮新增室内借用页键 `bus_station` / `soup_kitchen` / `police_back_office`——三页段内 `$bus` 赋值 0、`$location` 与几百个同地室内页相同，故 `deco-core.js` 新增 `PASSAGE_MAP`（normalizeName 形态、空格保留）按 passage 名精确命中并插到图链最前，缺图回退 town/temple/police_station；`locationInfo` 及自动背景/前景透传链均带 passage）；`background1` / `foreground1` 两目录严格分开；上传前景包 `x=86–237` 中央带 **105/105 PASS**；全量 **319/319** PASS；宿主装配 PASS；真实 `file://` 双包探针 **37/37 PASS**（both）+ 仅主包 **37/37 PASS**（missing），新增真机断言：四个 passage 名（`Bus Station` / `Soup Kitchen` / `Soup Kitchen Closed` / `Police Back Office`）链首命中各自新图、无关室内页不插、无 passage 现状一致；面板「加入当前地点 / 匹配当前地点 / 按当前地点套用」三按钮改用链首键并全程透传 passage，室内借用页收录的是新键而非共用图；`check_ui_mod.py` 14 PASS / 1 既有 WARN；确定性打包 `MapleLantern-1.5.11.mod.zip`（227,564 B / 19 条目 / SHA256 `e41929cf2fbb2a0a1926bc40cb4db19ef7b732236684c395f4a0345f11523986`）与 `MapleLantern-ImagePack-1.5.11.mod.zip`（14,096,472 B / 212 条目 / 210 图 / SHA256 `c5172f5afafae59190fd91a5620699259755ef099d41dcbc1b638b3d185a8960`）。检索入口：`docs/FUNCTION-MATRIX.md`（功能矩阵）+ `docs/KNOWLEDGE-GRAPH.md`（知识图谱）。
> 1.5.10 发布轮记录：桌面 380px 面板把 7 个页签等分，「开关 / 设置」不再被横向滚出可视区；320/390 窄屏保持等分。全量 **308/308** PASS；宿主装配 PASS；真实 `file://` 双包 1280×800 与 320×844 探针 7/7 页签全部可见、设置页完整、图库 83 项可读；`check_ui_mod.py` 14 PASS / 1 既有 WARN；确定性打包 `MapleLantern-1.5.10.mod.zip`（223,393 B / 19 条目 / SHA256 `c5203e6f66b039c37bdc26887f371522e8932ab33bd1e176d8fcdaed2483c77f`）与 `MapleLantern-ImagePack-1.5.10.mod.zip`（8,809,489 B / 85 条目 / 83 图 / SHA256 `519d19e1652b8bc31a0607b0711d15ff10e8569c46b1a91cfe11d94200044341`）。
> 1.5.9 发布轮记录：布景自动背景开启即收录当前地点，之后每到一个新地点自动收录；手动移除的地点记入排除，不再回流，也不会被父级地点顶替；新增「一键添加所有地点」，一次加入图库内全部 83 个地点并清空排除。全量 **308/308** PASS；宿主装配 PASS；真实 `file://` 双包与仅主包探针 PASS；`check_ui_mod.py` 14 PASS / 1 既有 WARN；确定性打包 `MapleLantern-1.5.9.mod.zip`（223,302 B / 19 条目 / SHA256 `66eb8ccaf0ada300dfc263db39af4149845779d235eb0bf4facc2cee7bbb1f72`）与 `MapleLantern-ImagePack-1.5.9.mod.zip`（8,809,490 B / 85 条目 / 83 图 / SHA256 `e5f3093d1afffd78444266defca6c46c20d6adffad427c19a2b3fd0b4f817ecb`）。
> 1.5.0 发布轮记录：1.4.22 全仓审计落修（默认外观门控、pointercancel、MEE 兼容、destroy 级联、CSP data URL、图片有限重试、`:is(:has)` 拆分、入口 `<a>`）+ 按压语义改「只缩放」+ 原生 CSS `:not(:has(...))` 混排 32 条拆净（契约 D3）；九文件 **237/237** PASS；宿主探针 PASS（scripts=5 / 1.5.0 / cardKeys / bgKeys）；确定性打包 `MapleLantern-1.5.0.mod.zip`（183,503 B / 15 条目 / SHA256 `b9c8eaffd626aaf1da2287320fbd9ff59d1226a2d7ccbb1fb2e157bbd2e28109`）并替换启动器旧包；实机探针（真实导入 → file:// IDB → 游戏）**15/15 PASS**（按压只缩放：真实 mouse.down `scale(.972)` 无 translateY + CDP 样式表审计平铺按压 16 条 / CE 排除 280 条 / 0 条 translateY）；game-smoke A/B/C/D/E/G PASS、F 工具范围 WARN（CE 不在此 origin）；`git diff --check` 干净（仓库行尾约定 CRLF，已设 repo-local `core.whitespace cr-at-eol`）。
> 本文件只记「为什么这样定」和「已经踩过的坑」。可执行判据仍在 `README.md`、`tests/`、`tools/`。
> 历史设计稿在 `docs/archive/`，只作追溯，不代表当前行为。

## 1. 当前几何基线（v1.2.0 起，1.3.0/1.3.1 沿用）

v1.2.0 起的立绘与侧栏**完全走游戏原生**，1.3.0/1.3.1 沿用，不重写画布。任何缩放、432 或 540 视口都不应再改变这套几何。

| 区域 | 当前规则 | 说明 |
|---|---|---|
| `#ui-bar` 宽度 | **280px（原生）** | 不写 `#ui-bar#ui-bar { width: ... }` |
| `#img` 定位 | **`left:64px`（原生）** | 不写 `body.has-images #img` |
| `#img > canvas` | **256×256（原生）** | 不写 `width:100%; height:auto` |
| `#stats` | `width:100% !important` | 状态卡占满可用宽度 |
| 顶栏 | 两行三列：开关跨两行 / 金额+时间在上 / 日期整行在下 | 280 宽日期格 233px，216 宽 169px |
| 金额 | 单行 `nowrap`，窄屏 10px | 不换行、不拆成两行 |
| 日期 | 横排 | 不竖排成“星期/日”两行 |
| 正文选项 | 窄屏单列 | 只重排，不改按钮业务 |

**禁止项**（回归测试已锁）：

- `body.has-images #img`
- `#img > canvas`
- `#ui-bar#ui-bar { width: ... }`

取证：`git show v1.1.22:src/maplelantern-native.css` 里没有上述三类规则；用户实机的正常基线就是 v1.1.22。

## 2. 缩放判据（手机与预览对不上时先查这个）

DoL 手机端的“页面缩放”与预览工具不是同一个值。实测：

- 预览 `540@85`：侧栏物理宽约 **480px**
- 同一 540 视口 `540@100`：侧栏物理宽约 **565px**
- `565 / 480 = 1.177 ≈ 100 / 85`

所以用户手机截图里 565px 的侧栏，不是 CSS 断点写错，而是**手机跑在 100% 缩放**，预览跑在 85%。只拿 85% 预览去对手机，会得出“右侧被盖住/画布被压缩”的错误结论。

**规则**：

1. 任何“手机布局正常/不正常”的结论，必须同时看 **85% 与 100%** 两张同视口截图。
2. CSS 宽度换算物理像素：`CSS px × DPR × 页面缩放`。540 视口、DPR=2 时，100% 下 280px 侧栏约 560px（含边框约 565px）。
3. 不用 85% 预览单独验收 100% 实机。

对照图（保留在 `prototype/shots/`）：

- `v1131f-85-540.png` / `v1131f-100-540.png`
- `v1131h-85-540.png` / `v1131h-100-540.png`

## 3. 第三方共存：O0O 战斗美化G2

包：`[可直装]O0O战斗美化G2.zip`，技术名 `[修改版]O0O战斗美化G2`，version `1.100.0`。

结构事实：

- `imgFileList` 5100 项；`scriptFileList` / `tweeFileList` 为空
- `scriptFileList_inject_early`: `dist/CombatImageHook.js`、`dist/legfix.js`
- `scriptFileList_preload`: `dist/preload.js`
- 依赖：`ModLoader >=2.100.0`、`ImageLoaderHook >=2.100.0`、`ReplacePatcher >=1.2.1`
- `ReplacePatcher` 只有一条：`30-canvasmodel-editor.js` 的 `button.append(icon);` → `icon.style.width='auto';button.append(icon);`
- `CombatImageHook` 只包装 `ImageLoader`，处理 `img/sex/*`，按路径缓存 dataURL，并预加载全部战斗图
- `legfix` 包装 `PlayerCombatMapper.mapPlayerToOptions`，创建 body 直属 `#o0o-legfix`（44×44「腿」按钮，`z-index:999999`，默认 `display:none`，仅战斗显示）

结论：**不需要为 MapleLantern 1.3.0 做适配**。它不接管 `#ui-bar`/`#passages`/正文按钮/画布，灯台也不再覆盖 `#img`/canvas。

联合装载实测（隔离 profile，540×1170）：

- MapleLantern mounted、`data-ml-native=on`
- O0O 索引 **5095** 张、缓存 **5095** 张
- `#o0o-legfix` 已创建且战斗外 `display:none`
- pageerror **0** → `COEXIST: PASS`

风险（属 O0O 自身，不是适配缺口）：

1. 压缩 **21.17MB** / 解压 **27.10MB** / 7692 条目，超过 15MB；Android WebView 有内存与首次加载压力。
2. `preloadAll()` 把 5095 张图转 dataURL 全量缓存，移动端可能出现明显内存峰值。
3. 「腿」按钮固定在右下、`z-index:999999`；若同时开灯台悬浮球，可能视觉重叠，但按钮可拖动，不是功能冲突。

装载顺序：按 O0O README，放在其他图像包之后；MapleLantern 放前放后均可。若手机卡顿，优先做 O0O 的按需加载补丁，不要改灯台几何。

## 4. 主题扩展：雾港 / 旧校舍 / 纸灯（1.3.0 已发布）

主题从 6 套扩到 **9 项**（`auto` + 8 套）。新增三套的接入点固定为五处，少一处就会“设置里能选、实际只换一半”：

1. `src/core.js`：`THEMES` 增加 `fog / school / paper`，`PALETTES` 增加三套，中英文 `theme.*` 各增加三条。
2. `src/render.js`：设置页主题 segmented 增加三项；主题组使用 `ml-seg--themes` 3×3 网格，避免第 9 个按钮单独换行。
3. `src/style.css`：新增三套 `#ml-root[data-theme="..."]` 变量/纹理块；纸灯额外覆盖选中态边框、卡片内高光、悬浮球亮纸材质。
4. `src/maplelantern-native.css`：新增三套 `html[data-ml-native="on"][data-ml-theme="..."]` 变量/纹理块；纸灯额外覆盖 8 个状态色、危险删除按钮、`#ui-bar` 暖棕阴影、普通弹层/内容层暖纸兜底。
5. `tests/core.test.js` + `tests/contract.test.js`：主题总数 9、三套 `includes`、三套对比度、三套双 CSS 入口与设置项。

三套色板（正文/次要/强调均按 WCAG 逐项算过，正文与背景 ≥4.5:1）：

| 主题 | 背景 | 主文字 | 强调 | 原生 radius |
|---|---|---|---|---|
| 雾港 `fog` | `#0B1418` | `#E9F2F3` | `#E7B66B` | 12 / 8 |
| 旧校舍 `school` | `#12110D` | `#ECE5D4` | `#C9AE72` | 6 / 4 |
| 纸灯 `paper` | `#F1E7D3` | `#2A2118` | `#A9362A` | 12 / 8 |

纸灯是唯一亮色主题，必须额外处理原版语义色。原版 `.gold` `#FFD700`、`.teal` `#08C1C1`、`.red` `#EC3535` 在暖纸底上对比不足；已逐类换深墨：

| 类 | 深墨值 | 对 `#F1E7D3` 对比度 |
|---|---|---|
| `.gold` | `#6F5210` | 5.92 |
| `.teal` | `#0E5F5F` | 6.07 |
| `.red` | `#A02A1F` | 6.01 |
| `.green` | `#2F6B45` | 5.17 |
| `.blue` | `#2C4F85` | 6.67 |
| `.lblue` | `#2E6378` | 5.39 |
| `.pink` | `#8A3D6A` | 5.79 |
| `.purple` | `#5D3F86` | 6.79 |
| `.orange` | `#8A4B1E` | 5.51 |

### 原生层不能只扫正文：侧栏/开始页/菜单也要扫

第一次只覆盖了 `#passages .passage`，侧栏仍有 15 处低于 4.5:1。实测位置与修复：

| 主题 | 位置 | 原值 | 修复值 | 对背景 |
|---|---|---|---|---|
| 纸灯 | `#startCaption .gold` | `#FFD700` | `#6F5210` | 5.92 |
| 纸灯 | `#startCaption .link-external` | `#5888DD` | `#2C4F85` | 6.67 |
| 纸灯 | `#menu a` | `#EEEEEE` | `var(--mln-text)` | 12.87 |
| 纸灯 | `#ui-bar .macro-button` | 黑底 `#222` + 白字 | `#F3E7D2` 底 + `#2A2118` 字 | 12.92 |
| 纸灯 | `.small-description` | `#888888` | `var(--mln-muted)` | 5.03 |
| 纸灯 | `#gameVersionDisplay(2)` | `#777777` | `var(--mln-muted)` | 5.03 |
| 雾港 | `#history-backward/forward` | `#444444` | `var(--mln-muted)` | 8.34 |
| 雾港 | `#passages .passage .red` | `#EC3535` | `#E58C7F` | 6.20 |
| 雾港 | `#gameVersionDisplay(2)` | `#777777` | `var(--mln-faint)` | 5.56 |
| 旧校舍 | `#history-backward/forward` | `#444444` | `var(--mln-muted)` | 6.91 |
| 旧校舍 | `#passages .passage .red` | `#EC3535` | `#E08373` | 6.08 |
| 旧校舍 | `#gameVersionDisplay(2)` | `#777777` | `var(--mln-faint)` | 4.91 |
| 纸灯 | OPTIONS `.gold` | `#FFD700` | `#6F5210` | 5.92 |
| 纸灯 | OPTIONS `.linkBlue` / `(?)` | `#5888DD` | `#2C4F85` | 6.67 |
| 纸灯 | SAVES `a.link-external`（Fanbox） | `#5888DD` | `#2C4F85` | 6.67 |

扫描口径：540×1170、隔离 profile、逐可见文字节点取 `getComputedStyle().color` 与最近不透明祖先背景，按 WCAG 相对亮度算对比度；三套原生页修复后 `lowCount = 0`，三套 OPTIONS / SAVES 弹层复扫也均为 `lowCount = 0`。注意 `#history-*` 禁用态还有 `opacity`，禁用控件不计入 WCAG 正文要求。

视觉验收截图（540×1170，隔离 profile，0 pageerror）：

- 面板设置页：`prototype/shots/theme-fog-settings-540.png` / `theme-school-settings-540.png` / `theme-paper-settings-540.png`（本轮已刷新）
- 原生开始页：`prototype/shots/theme-fog-native-540.png` / `theme-school-native-540.png` / `theme-paper-native-540.png`（本轮已刷新，侧栏已展开以显示光带）
- 窄屏设置页：`prototype/shots/theme-paper-settings-390.png` / `theme-paper-settings-320.png`（本轮新增）
- 侧栏细节：`prototype/shots/theme-fog-bar-540.png` / `theme-school-bar-540.png` / `theme-paper-bar-540.png`（本轮新增，280 宽侧栏元素截图，避免 540 展开侧栏后正文被裁）
- 纸灯弹层：`prototype/shots/theme-paper-options-540.png` / `theme-paper-saves-540.png`（上一轮静态，未随动效重拍）
- 游戏内 Bedroom：`prototype/shots/theme-fog-game-540.png` / `theme-school-game-540.png` / `theme-paper-game-540.png`（上一轮静态，未随动效重拍）
- 原生几何实测：`#ui-bar 281`、`#img 216×192`、`canvas 256×256`、`#stats 280×72`

### 动效层（1.3.0/1.3.1 已发布）

三套主题的动效全部是 CSS，不读 `capabilities.reducedMotion`，也不改任何业务状态。

| 层 | 实现 | 三套参数 |
|---|---|---|
| 面板环境光 | `.ml-panel::after` 两层 radial，`translate3d(-3.5%,-2%)→(3.5%,2%)`，`opacity .34→.5→.38`，`scale 1.03→1.07` | 26 / 31 / 22s |
| 面板发丝线 | `.ml-panel::before` `ml-hairline`，`opacity .55→1→.55` | 7s |
| 页签淡入 | `.ml-pane` `ml-pane-in`，`opacity 0 + translateY(4px) → 1 + 0` | 200ms |
| 表盘呼吸 | `.ml-ring::after` `ml-ring-breathe`，`opacity .72→1`，`scale 1→1.015` | 5.6s |
| 原生侧栏光带 | `#ui-bar#ui-bar` `mln-bar-drift`，`background-position 0%→100%` | 28 / 32 / 24s |
| 悬浮反馈 | 按钮/页签/图标 `translateY(-1px)`；卡片 `translateY(-2px)`；active `scale(.97~.98)` | 160–220ms |

关键约束：

- 原生侧栏 **不能用环境光替换纹理**。`background-image` 必须写成 `var(--mln-bar-ambient), var(--mln-bar-texture)`；三套主题合计 5 层（2 环境光 + 3 纹理），`background-size` 也必须给 5 个值，否则第 5 层会回退到 230% 并被拉变形（ERR-007）。
- 环境光 alpha：雾港 `rgba(121,201,190,.16)` + `rgba(231,182,107,.10)`；旧校舍 `rgba(201,174,114,.16)` + `rgba(127,156,132,.09)`；纸灯 `rgba(255,250,238,.52)` + `rgba(169,54,42,.06)`。暗色两套从首版 .10/.07 提到 .16/.10，静态截图才能看出；纸灯保持高亮底不刺眼。
- 侧栏光带 alpha：雾港 11% 冷青 + 6% 暖金；旧校舍 11% 粉笔金 + 2.5% 横纹；纸灯 38% 宣纸白 + 4% 朱红。全部是低 alpha 背景层，文字仍在内容层。
- 三路关断：`data-motion="off"`（面板）、`data-ml-motion="off"`（原生）、`@media (prefers-reduced-motion: reduce)`；面板/环形/侧栏/页签四类动画均 `none`，hover/active 的 `transform` 与 `box-shadow` 也清零。
- 320/390 追加 `@media (max-width:430px)`：6 个页签 `flex:1 1 0; min-width:0`，全部可见；此前 `flex:1 0 auto` + `min-width:54px` 会让最后一个「设置」页被横向裁掉。

实机探针（540×1170，Edge 隔离 profile，三套主题）：

- `#ml-panel::after`：`ml-panel-ambient` / 26s、31s、22s，`opacity ≈0.34`；`::before`：`ml-hairline`；`.ml-pane`：`ml-pane-in`；`#ml-panel .ml-ring::after`：`ml-ring-breathe / 5.6s`。
- `#ui-bar`：`mln-bar-drift` / 28s、32s、24s；`background-size` 5 层；`background-image` 同时含环境光与纹理，纹理未被吞。
- hover 选中态主题按钮：`matrix(1,0,0,1,0,-1)`（-1px）；`ml-hairline` / `ml-panel-ambient` 均为 `running`。
- 关断：`data-motion=off` + `data-ml-motion=off` 后 panel/ring/bar/pane 全 `none`；`prefers-reduced-motion: reduce` 后同样全 `none`；0 pageerror。
- 窄屏：390/320 面板宽 390/320，页签 71/61×44 全部可见，主题网格 3×115 / 3×91×44，文档 `scrollWidth == clientWidth`，0 pageerror。

### 动效库分区（`src/effects.css`，2026-11-15）

`src/effects.css` 于 2026-11-15 从两套组件 CSS 中抽出，专门承载可复用的动效定义；组件文件只保留选择器与状态，不再内联 `@keyframes`。

- 加载顺序：`src/boot.json` 的 `styleFileList = ["style.css","maplelantern-native.css","effects.css"]`；`effects.css` 最后加载，因此 `:root` token 与 12 个 keyframes 对面板层和原生层都可见。
- 时间/缓动 token：`--ml-fx-dur-fast .16s`、`--ml-fx-dur-hover .18s`、`--ml-fx-dur-pane .2s`、`--ml-fx-dur-panel .22s`、`--ml-fx-dur-ripple .46s`、`--ml-fx-dur-orb 4.2s`、`--ml-fx-dur-hairline 7s`、`--ml-fx-dur-ring 5.6s`、`--ml-fx-dur-native 160ms`；缓动 `--ml-fx-ease-out cubic-bezier(.16,1,.3,1)`、`--ml-fx-ease-pane cubic-bezier(.2,.8,.2,1)`、`--ml-fx-ease-ripple cubic-bezier(.2,.8,.25,1)`。
- keyframes：面板层 `ml-breathe` / `ml-tabline` / `ml-hairline` / `ml-panel-ambient` / `ml-pane-in` / `ml-ring-breathe` / `ml-press-ripple`；原生层 `mln-bar-drift` / `mln-passage-in` / `mln-overlay-in` / `mln-stat-row-in` / `mln-press-ripple`。
- 工具类：`#ml-root .ml-fx-pane`（页签/面板淡入）、`.ml-fx-hairline`（发丝线呼吸）、`.ml-fx-breathe`（环形呼吸）、`.ml-fx-drift`（侧栏光带漂移）；新增组件可直接加类，不再复制 animation 定义。
- 测试：`tests/contract.test.js` 增加 `effects.css` 专项断言；`style.css` / `native.css` 若再出现 `@keyframes` 会直接失败。
- 实机探针（隔离 profile，Edge）：雾港主题下 `#ml-panel::before`=`ml-hairline`、`::after`=`ml-panel-ambient`、`.ml-pane`=`ml-pane-in`、`#ui-bar`=`mln-bar-drift`、`--ml-fx-dur-pane`=`.2s`、`--ml-fx-dur-ripple`=`.46s`；`#ml-root[data-motion="off"]` 后三者全为 `none`。

## 5. 验证命令（当前链路）

```powershell
pwsh -File tools\verify.ps1                    # 全链 4 步：版本门禁 + 全量单测 + 宿主探针 + 防漂移 + 指纹
node tools\run-tests.js                        # 51 文件 / 619 用例（Windows / Linux 一致）
node tools\version-check.js                    # 版本六源 + 图库依赖/GameVersion 区间 + 文档口径
node tools\check-theme-tokens.js               # 硬编码色基线门禁（2.1.1 第四轮后 0）
node tools\theme-matrix.js --check             # 9 主题 × 2 页 390×844 视觉基线（pixelmatch）
node tools\bench-budget.js --check             # 启动负载 gzip 预算
node tools\bench-runtime.js --check --runs 7   # 启动分段 / opt200 p95 / step.p50 门禁
python tools\pack.py                           # 确定性 zip（POSIX 排序 + create_system=3，跨平台同哈希）
```

`boot.json` 必须是 **UTF-8 无 BOM**。版本六源 = `src/boot.json`（事实源）、`core.js`、`dossier-core.js`、`deco-core.js`、`package.json`、`package-lock.json`，全部由 `tools/version-check.js` 统一校验并与文档口径比对；测试文件不再硬编码版本号（`core.test.js` / `custom.test.js` / `native-206.test.js` / `contract.test.js` 与 `boot.json` 动态比对）。图库包独立版本，依赖下限必须 ≤ 本体版本。

早期一次性取证脚本（`custom_host.py`、`_diag_*.py` 等 20 个）已于 2026-12-22 清理删除（见 §37 与 `tests/README.md` §2），取证结论留在本文件正文；唯一保留的宿主夹具是 `tests/custom-host.html`（`tools/host-probe.ps1` 使用）。

### 1.5.13 发布轮（2026-11-26）

- **改动**：① 触屏悬停位移收进 `@media (hover: hover)`（10 条规则）；② 抽屉正文底部留白 16→10px，着装页内容高 421→415；③ 衣柜衣物行卡化：`packWardrobeRows()` 把裸 `img.icon` + 名称/属性收进整宽行卡（图标 38×38 在卡内，行 358×74），主循环与 `adoptOrphanIcons` 跳过 `.wardrobeItem`，无图标动作行仍两列（175 宽）。
- **回归**：全量 **334/334**；`tools\verify.ps1` 4/4（73 文件 / 指纹 `6253bd2a…`）；`pack.ps1` 14 PASS / 1 WARN（历史 StoneFreeHost）/ 0 FAIL；两次重打同 SHA `2c623bcc…`（233,682 B / 19 条目）。
- **发布链**：`github.com:443` 直连超时，改走 GitHub Git Data API 逐提交 replay —— 4 个提交 SHA 与本地逐位相同，`main` → `eb0e6c5`，tag `v1.5.13` 同 SHA，无需 reset。Release `458862580`：本体 233,682 B / `2c623bcc…82f01`，图库 14,352,460 B / `455cebb4…e3ca78`。
- **回读校验**：Release JSON（2 资产 digest 与本地全等）、tag ref、`contents?ref=v1.5.13`（`boot.json` / `core.js` 均 1.5.13，`tests/wardrobe-card.test.js` 在树内）、本体资产下载回读 SHA —— 四层全过。
- **资产上传坑**：`upload_url` 是 URI Template（`{?name,label}`），直接拼查询串会 `Invalid URI`；先剥 `{` 段再 `EscapeDataString`，详见 `ERR-20261126-008`。

### 1.3.8 孩子详情恢复原版正文色（2026-11-15）

- **根因**：`src\maplelantern-native.css:1114` 的 `#passages .passage { color: var(--mln-text) }` 把主题正文色（赛博主题 `--mln-text #E6F7FF`）继承到孩子详情容器 `.childDetails`；原版该容器没有独立颜色，沿用正文 `--100`。FertilityExpansion 的 `modules\css\eden.css` 与 `boot.json` 均未改 `.childDetails` 颜色，排除该模组。
- **修复**：新增 `html[data-ml-native="on"] #passages .passage .childDetails { color: var(--100, #eee); }`（特异性 1,3,0 > 1,1,0）。`Type:` 的 `.gold` 标签、`.childName input` 与孩子图标各有自己的颜色，不受影响。
- **实测**（Edge 1280×720，赛博主题，原生层开启）：注入 `.childDetails` 后计算色 `rgb(221, 221, 221)`（即当前 `--100 #ddd`），修复前为 `rgb(230, 247, 255)`；`.gold` 仍 `rgb(255, 215, 0)`。版本显示 `v1.3.8`。
- **测试**：`node --test tests\*.test.js` **131 / 131 PASS**；新增断言恢复 `--100` 且不再出现 `--mln-text`。
- **最终产物**：`dist\MapleLantern-1.3.8.mod.zip`，**115,287 B / 8 条目 / SHA256 `6b240707ed49ed385578c2ac1762814195b0ba47cdd6ea1364e860a542d62d05`**；`check_ui_mod.py` 13 PASS / 1 WARN / 0 FAIL；`game-smoke` 18 项 PASS / `SMOKE: PASS`。

### 1.3.7 手机面板滚动摘模糊（2026-11-15）

- **改动**：`src\style.css` 末尾新增 `@media (max-width:899px)`，`#ml-root .ml-panel[data-scrolling="1"]` 双写 `-webkit-backdrop-filter:none!important` / `backdrop-filter:none!important`；`src\render.js` 新增 `state.scrollTimer`、`markPanelScrolling()`，在 `body` 与 `window` 各挂 `{ passive:true }` 滚动监听，滚动置 `data-scrolling="1"`，停止 160ms 后 `removeAttribute`；`closePanel()` 同步清计时器与属性，`destroy()` 解绑 `body` / `window` 滚动监听。桌面断点不启用，静止时材质不变。
- **测试**：`node --test tests\*.test.js` **130 / 130 PASS**（约 15.7s）；版本双源 `1.3.7`；新增 `1.3.7：手机面板滚动期间摘掉 backdrop-filter，停止 160ms 后恢复` 契约（CSS 媒体块 + `markPanelScrolling` + passive 双监听 + 160ms 恢复）。
- **单变量 A/B（`ml_131_ab.js`，Edge 390×844 DPR2、CPU 4x、`--disable-gpu`、`--disable-frame-rate-limit`，页面追加 3000px filler）**：
  - `body::before` 固定底层替代 `html background-attachment:fixed`：基线页面 `1.91 / 1.56 / 1.09ms`、TaskDuration `188.1 / 154.6 / 115.2ms`；底层页面 `2.55 / 1.59 / 1.23ms`、TaskDuration **`250.3 / 187.8 / 122.8ms`**，全面更差，**否决**，原方案保持。
  - 面板滚动期摘 blur：基线 `3.69 / 3.38 / 4.97ms` → 关模糊 **`3.15 / 2.92 / 2.40ms`**，约省 20–35%，**采用**。
- **真实 1.3.7 包复测**（同一套 Edge 参数，5 轮去冷启首轮）：页面 `2.04 / 1.32 / 1.62 / 1.55ms`（首轮冷启 7.25ms），与 1.3.6 的 1.19–1.93ms 同区间；面板 `3.50 / 3.23 / 3.77 / 3.42 / 3.07ms`，区间 **3.07–3.77ms，均值约 3.40ms**（1.3.6 同环境 3.63–5.18ms）。
- **实时状态取证**（`ml_137_probe.js`）：滚动中 `data-scrolling="1"`、`backdropFilter:none`；停止 260ms 后属性 `null`、恢复 `blur(12px) saturate(1.1)`。静止/滚动截图 `%TEMP%\ml_137\panel-rest.png` / `panel-scrolling.png` 对照，静止仍为完整玻璃，滚动期背景变清晰。
- **最终产物**：`dist\MapleLantern-1.3.7.mod.zip`，**115,043 B / 8 条目 / SHA256 `07b604d31c73faa4985a75432b8f946c35aece1bebff7f00c425728d47f050b7`**；`check_ui_mod.py` 13 PASS / 1 WARN / 0 FAIL（WARN 与历史一致：依赖仅 ModLoader/GameVersion，未声明 StoneFreeHost；`maplelantern-native.js` 已有 `apiVersion !== 1` 退出守卫）。
- **冒烟**：`ML_ZIP=dist\MapleLantern-1.3.7.mod.zip node tools\game-smoke.js` 18 项 PASS；`node tools\compat-smoke.js` 21 项 `COMPAT: PASS`。失败请求均为 `game\` 缺失的 `modList.json` / `style.css` / `usettings.js` / 旧图，非本次改动引入。

### 1.3.6 手机端二次收口（2026-11-15）

- **改动**：`src\effects.css` 手机媒体查询在 1.3.5 基础上再隐藏 `.ml-ambient__veil` 与 `.ml-ambient::before` / `::after` 两条主题光带；粒子 `nth-child(n + 4)` → `nth-child(n + 3)`，只留 2 颗。保留静态天空层（`--ml-sky-dust` 星场 + 天光）和 2 颗静态粒子。
- **测试**：`node --test tests\*.test.js` **129 / 129 PASS**；新增断言覆盖 `n + 3`、veil 隐藏、两条 ambient 伪元素隐藏。
- **5 轮基准**（Edge 390×844 DPR2、`--disable-gpu`、CPU 4x、`--disable-frame-rate-limit`；`ml_final_bench_136.js`，去冷启首轮）：页面 **5.54–8.78ms，均值 6.66ms**；强制可滚动面板 **12.26–15.16ms，均值 13.16ms**。1.3.5 对应约 13.05 / 14.54ms；关 ambient 约 5.4–7.5ms，页面已基本贴住下限。
- **视觉**：`ml_sky_game.js` 星/auto 390×844 截图仍保留全屏星场；`ml_mobile_probe_136.js` 实测 390 宽 `veil display:none`、wisp 仅前 2 个 `display:block`、ambient 动画 `none`。
- **最终产物**：`dist\MapleLantern-1.3.6.mod.zip`，**114,385 B / 8 条目 / SHA256 `c4289d417f91d2ce8855e9e7107bf4d7adf03d60416bbde819fb5e5d5aa2523b`**；`check_ui_mod.py` 13 PASS / 1 WARN / 0 FAIL（WARN 与历史一致：依赖仅 ModLoader/GameVersion，未声明 StoneFreeHost；`maplelantern-native.js` 已有 `apiVersion !== 1` 退出守卫）。
- **冒烟**：`ML_ZIP=dist\MapleLantern-1.3.6.mod.zip node tools\game-smoke.js` 18 项 PASS；`node tools\compat-smoke.js` 21 项 `COMPAT: PASS`。失败请求均为 `game\` 缺失的 `modList.json` / `style.css` / `usettings.js` / 旧图，非本次改动引入。

### 1.3.5 性能收口（2026-11-15，最终包以 `dist\SHA256.txt` 为准）

- **星空页底 87→9 层**：`src\maplelantern-native.css` 星空 `--mln-page-texture` 删除约 78 个逐点星层，只留 6 个基础渐变；`html` 的 `background-image` / `background-attachment` 实测均为 9，`--mln-page-texture` 从 8,313 字符 / 84 gradient 降到 554 字符 / 6 gradient。
- **星尘改平铺**：新增 `--ml-sky-dust`，星空 `220px/280px`、auto night `240px/300px`；`.ml-ambient__sky` 以 `background: var(--ml-sky-dust, none)` 消费，星点全屏可见但不增加 `html` fixed 层。
- **手机 ambient 降载**：`@media (max-width:600px)` 粒子 `nth-child(n + 4)`（5→3）；`.ml-ambient` `inset:0`；环境层及其所有子元素/伪元素 `animation:none!important`、`will-change:auto!important`；`#ml-root[data-open="1"] .ml-ambient { display:none!important; }`，面板打开时不再绘制环境层。桌面/平板不受影响。
- **面板模糊封顶 12px**：`src\render.js` 在 tier 计算后加 `if (innerWidth > 0 && innerWidth <= 899) blur = Math.min(blur, 12);`；`onResize()` 150ms 后重算 `applySettings()`。390 宽实测 `blur(12px) saturate(1.1)`；桌面 1024 宽 glass 100 仍 `32px`。
- **CE 模糊 10→6**：`#customOverlay .dol-shadow` 两条 `backdrop-filter` 改为 `blur(6px) saturate(1.08)`。
- **测试**：`node --test tests\*.test.js` **129 / 129 PASS**（约 15.2s）；新增 `--ml-sky-dust`、星空页底 ≤9 gradient、手机 `n + 4`、ambient 全量静态、面板打开隐藏、CE `blur(6px)`、render 手机封顶与 390/1024 双断点用例。
- **无头滚动基准**（Edge 390×844 DPR2、`--disable-gpu`、CPU 4x、`--disable-frame-rate-limit`；`ml_scroll_bench2.js`，3 轮）：`page-base` 21.83 / 12.56 / 13.05ms（中位 13.05；1.3.4 基线 18.5–24.3）；`page-ambient-off` 7.70 / 5.40 / 6.75ms；`panel-base` 18.22 / 13.58 / 14.54ms（中位 14.54；1.3.4 基线 21–24）；`panel-ambient-off` 12.05 / 15.34 / 15.22ms。第一轮含冷启动，看中位与后两轮；软件渲染只作同向对比。
- **视觉**：`ml_sky_game.js` 星/auto 390×844 截图（`%TEMP%\ml_sky_game\game-star-390.png` / `game-auto-390.png`）；`::before/::after` 计算值 `animation:none`，星点仍全屏；`ml_sky_matrix.js` 320/360/390 closed + 390 open 无 `pageerror`，面板显示 v1.3.5 且打开时 ambient 隐藏。
- **导入状态**：Edge profile `%TEMP%\lantern-edge-profile` 的 ModLoader 列表已移除 1.3.2/1.3.3/1.3.4，仅加载 `MapleLantern-1.3.5.mod.zip`；旧包数据键未删。
- **最终产物**：`dist\MapleLantern-1.3.5.mod.zip`，**114,201 B / 8 条目 / SHA256 `5d0fa36284d57a917ac2636307781a5825471ac06f19354b80f93ae3d421a57e`**；`check_ui_mod.py` 13 PASS / 1 WARN / 0 FAIL（WARN 与历史一致）。
- **冒烟**：`ML_ZIP=dist\MapleLantern-1.3.5.mod.zip node tools\game-smoke.js` 18 项 PASS；`node tools\compat-smoke.js` 与 `COMPAT_HOSTS=1` 两轮均 `COMPAT: PASS`（各 21 项）。失败请求均为 `game\` 缺失的 `modList.json` / `style.css` / `usettings.js` / 旧图，非本次改动引入。

### 1.3.4 天空层基线（历史）

- `node --test tests\*.test.js`：**127 / 127 PASS**。
- `check_ui_mod.py`：**13 PASS / 1 WARN / 0 FAIL**；唯一 WARN 仍是 `maplelantern-native.js` 引用 `window.DoLGameUI` 但未声明 `StoneFreeHost` 依赖，与 1.2.0 / 1.3.0 / 1.3.1 / 1.3.2 / 1.3.3 基线一致。
- `ML_ZIP=dist\MapleLantern-1.3.4.mod.zip node tools\game-smoke.js`：**SMOKE: PASS**，18 项断言全 PASS。
- 天空层探针（390×844，`prototype/index.html?hud=0&theme=<theme>`）：`skyRect 491×945`（随 ambient 的 `inset:-6vmax` 外扩盒），`z-index:0`；`::before` 为 `ml-sky-glow`（实测 24/30/32/36s 随主题），`mask` 上 48%，背景含 `linear-gradient(180deg, --ml-sky-c2, transparent 42%)` + 双径向 + `--ml-sky-stars`；`::after` 为 `ml-sky-ribbon`，`mask` 下缘 66–92%，背景含 `radial-gradient(56% 38% at 50% 104%, --ml-sky-a, transparent 74%)` + 104° 斜带。实测 `--ml-sky-opacity`：auto `.62`、star `.68`、cyberpunk `.58`、fog `.70`。
- `auto` 四时段变量实测：dawn `rgba(255,196,120,.48)` / `rgba(255,143,112,.30)` / `rgba(255,228,180,.28)`；day `rgba(126,190,255,.36)` / `rgba(255,255,255,.24)` / `rgba(126,214,200,.22)`；dusk `rgba(255,150,90,.46)` / `rgba(255,110,150,.30)` / `rgba(255,205,130,.26)`；night `rgba(120,150,255,.34)` / `rgba(90,210,220,.24)` / `rgba(255,255,255,.20)`，night 另有 6 颗 `--ml-sky-stars`。
- `auto` 旧地平光/天光带已改吃同一组变量（390×844 计算样式回读）：`::before` dawn `rgba(255,196,120,.48)`→night `rgba(120,150,255,.34)`；`::after` dawn 奶白 `rgba(255,228,180,.28)`→day 青 `rgba(126,214,200,.22)`→night 蓝白 `rgba(255,255,255,.20)`，不再固定暖橙。
- 1.3.3 顶栏两行网格探针（1.3.3 包，540×1170 展开侧栏，强制 `#stats` 宽 280/216/180，金额 `£9,474.99`、日期 `星期日 9月4日`）：280 下 row `264×67`、toggle `28×67`、money `172×32`、time `58×32`、day `233×32`；216 下 money `108`、day `169`；180 下 money `72`、day `133`。三档 `scrollWidth ≤ clientWidth`，无裁切；`#stats` 恒 72 高，不把状态卡下推。
- 合成 CE 几何探针（1.3.2/1.3.3 包，540×1170 / 360×780）：540 `#customOverlay` `x=0,y=10,w=524,h=1150`、`left/right=0`，content `x=8,w=508`，CE `x=17,w=490`；360 `x=0,y=10,w=344,h=760`，content `x=8,w=328`，CE `x=17,w=310`；容器 `visibility=visible` / `pointer=auto`，`#story` hidden，`errors=[]`。
- Edge 计算样式探针：`effects.css` token `.2s` / `.46s` / `cubic-bezier(.16, 1, .3, 1)` 可读，雾港 `#ml-panel::after`=`ml-panel-ambient`、`#ui-bar`=`mln-bar-drift`，关断后全 `none`。
- 主题环境层探针（390/1280）：`#ml-root .ml-ambient` 为 8 颗粒子 + 1 层 veil + 1 层 sky（共 10 个节点）、mobile 5 颗粒子可见、`pointer-events:none`、`z-index:0`；雾港 ambient `1.0`、veil `.44`，打开面板后 ambient 降到 `.55`；`auto` 根节点带 `data-phase`，环境层 `::after` 天光带动画名为 `ml-sky-band`，天空层 `::after` 为 `ml-sky-ribbon`。

## 6. 错误台账

### ERR-20261114-001 `ui.canvas.native-geometry-overreach`

- 状态：**fixed**（v1.2.0）
- 现象：为了“侧栏左右贴边”，1.1.25 起把侧栏压到 216px、`#img left:0`；1.1.28 又用 `canvas width:100%;height:auto;left:0` 把 256 画布缩进窄栏。人物被侧栏背景盖住，实机与 1.1.22 不一致。
- 根因：把“侧栏贴边”当成画布问题，连续加断点补丁（216 / 420–480 / 481–632），没有回到 v1.1.22 取证。
- 取证：`git show v1.1.22:src/maplelantern-native.css` —— v1.1.22 没有 `body.has-images #img`、没有 `#img > canvas`、没有 `#ui-bar` 宽度覆盖。
- 修复：删除三套画布规则与全部 `#img`/canvas 覆盖（CSS 共 111 行），`#stats` 改 100%；新增“不得覆盖 `#img`/canvas/`#ui-bar` 宽度”回归测试。
- 防复发：任何“侧栏/立绘几何”改动先跑该回归测试；不得用 `canvas` 缩放解决栏宽。

### ERR-20261114-002 `ui.zoom.preview-vs-device-mismatch`

- 状态：**resolved**
- 现象：用户手机截图与 540 预览不一致；人物更大、背景边界不同，误判为 CSS 断点 bug。
- 根因：预览是 85% 缩放，手机是 100%。`565/480 = 100/85`，不是布局差异。
- 修复：补 540@100 对照图，确认手机与 100% 预览比例一致；不再用 85% 预览单独验收手机。
- 防复发：见本文第 2 节；任何手机几何结论必须双缩放对照。

### ERR-20261114-003 `compat.o0o.preload-memory-risk`

- 状态：**audit-only**（未改第三方包）
- 现象：O0O 与灯台共存无异常，但 21.17MB / 5100 图 / 全量 `preloadAll` 在 Android 上有内存与加载风险。
- 结论：不是适配缺陷；不改 O0O 源码。若实机卡顿/闪退，再做“按需加载”补丁，并单独验证。
- 防复发：把“体积、条目数、是否全量预加载”纳入第三方包评估；不把 `COEXIST: PASS` 当成移动端性能通过。

### ERR-20261114-004 `theme.paper.semantic-text-contrast`

- 状态：**fixed**（1.3.0，未发布）
- 现象：纸灯亮色主题首次截图中，原版 `.gold` / `.teal` / `.red` 语义文字在暖纸底上过亮，链接与警告几乎不可读。
- 根因：只替换了主题变量与面板/原生容器色，没有覆盖 DoL 正文里按 class 写死的语义色（`.gold` `#FFD700`、`.teal` `#08C1C1`、`.red` `#EC3535`）。
- 修复：在 `html[data-ml-native="on"][data-ml-theme="paper"] #passages .passage` 下逐类换深墨，9 类全部 ≥4.5:1（表见第 4 节）。
- 防复发：新增亮色主题时必须检查 `#passages .passage` 的 `.gold/.teal/.red/.green/.blue/.lblue/.pink/.purple/.orange` 九类，不能只看主题主色对比度。

### ERR-20261114-005 `theme.paper.native-link-context`

- 状态：**fixed**（1.3.0，未发布）
- 现象：纸灯原生正文中“broad changes / randomly / Gameplay Settings / Options”在首版截图里仍是青/亮金。
- 根因：这些是 SugarCube 生成的 `<span class="teal|gold">` 语义文字，不是 `a.link-internal`；只改 `a.link-internal` 选择器不会命中。
- 修复：同 ERR-004，按语义 class 覆盖；截图复验为深青 `#0E5F5F` / 深金 `#6F5210`。
- 防复发：DoL 正文强调色有两套载体（`a.link-internal` 与 `span.gold/teal/red`），亮色主题两套都要查。

### ERR-20261114-006 `theme.native-contrast-scope-partial`

- 状态：**fixed**（1.3.0，未发布）
- 现象：修完正文九类语义色后，纸灯侧栏仍有 15 处低于 4.5:1；雾港/旧校舍侧栏也有历史按钮、红色语义和版本号 6 处偏低；后续弹层复扫又发现纸灯 OPTIONS `.gold` 1.28、`.linkBlue` 3.21，SAVES `a.link-external` 2.86。
- 根因：对比度扫描只覆盖 `#passages .passage`，漏掉 `#startCaption`、`#menu`、`#ui-bar .macro-button`、`#gameVersionDisplay(2)`、`#history-*`、按钮内的 `.red` 以及 `#customOverlay` / `#ui-dialog` 弹层。
- 修复：按上表补纸灯侧栏/开始页/菜单/宏按钮/版本号与弹层 `.gold`/`.linkBlue`/外部链接，补雾港/旧校舍历史按钮、红色语义与版本号；三套原生页与三套 OPTIONS/SAVES 弹层重扫均 `lowCount = 0`。
- 防复发：对比度验收必须按"可见文字节点 + 最近不透明背景"扫全 `#ui-bar`、`#passages .passage`、`#customOverlay`、`#ui-dialog`，不能只扫正文；新增主题至少跑一次 540×1170 全页扫描 + 一次弹层扫描。

### ERR-20261114-007 `effects.native-sidebar-texture-shadowed`

- 状态：**fixed**（1.3.0，未发布）
- 现象：给三套原生侧栏加 `background-image: var(--mln-bar-ambient)` 后，侧栏只剩环境光，原有 `--mln-bar-texture` 三层纹理全部消失。
- 根因：`#ui-bar` 的纹理层与动效层共用 `background-image`。后写的主题规则用单值环境光覆盖了前面的纹理规则，浏览器只保留最后一个 `!important` 的完整声明；`background-size` 也只给了 2 个值。
- 修复：改为 `background-image: var(--mln-bar-ambient), var(--mln-bar-texture)`，并给 `background-size` 5 个值（2 层 230% 光带 + 3 层 100% 纹理）；契约测试锁住“ambient + texture”与 5 个 size。
- 防复发：任何“给已有背景加动效”的改动，先确认原 `background-image` 是否多值；不能把 `background-image` 当单层属性整体替换。

### ERR-20261114-008 `qa.effect-probe.state-contamination`

- 状态：**fixed**（探针脚本）
- 现象：纸灯设置页截图里「旧校舍」按钮带红边，雾港/旧校舍设置页顶部还露出展开的原生侧栏；看起来像主题选择器或层级 bug。
- 根因：探针按主题串行截图，上一轮为拍原生侧栏光带点了 `#ui-bar-toggle` 展开，下一轮没有恢复 `stowed`；同时鼠标停在上一个主题按钮上，`:hover` 残留，两个状态被带进下一张图。
- 修复：每轮设置页截图前若 `#ui-bar` 非 `stowed` 则点回收起；截图前 `page.mouse.move(1,1)` 清 hover；原生截图再单独展开侧栏。
- 防复发：视觉脚本必须把“页面状态”与“产品状态”分开记录；截图前显式复位 hover、抽屉、滚动与展开态，不能只靠上一步自然结束。

### ERR-20261115-001 `layout.mobile-story-two-char-column`

- 状态：**fixed**（1.3.1）
- 现象：手机展开侧栏后，右侧正文被压成两字一列，立绘/状态卡同时错位。
- 根因：`src/maplelantern-native.css` 的 `@media (max-width:632px)` 里写着 `html[data-ml-native="on"] body.has-images #ui-bar:not(.stowed) ~ #story { margin-left:17.5em !important; }`。该规则由 `c20205f`（v1.1.25）引入；360 视口只剩约 64px，扣掉 `.passage` 左右 padding 后约两字宽。
- 反证：1.2.0 官方包 `maplelantern-native.css` 528–532 行同样有这条规则，所以 1.2 不是“没写”，而是 `body.has-images` + 侧栏展开 + `<=632px` 三个条件未同时成立，未显形。
- 修复：删除 17.5em 覆盖；`<=560px` 改为抽屉语义，侧栏**实际可见**时隐藏 `#story` 并断 `pointer-events`，收起立即恢复。是否可见由 `syncSidebar()` 读 `display/visibility/opacity/getBoundingClientRect()` 后挂 `data-ml-sidebar-open`，不再按 `.stowed` class 猜——侧栏自身 `display:none` 时不会误隐藏正文。
- 防复发：窄屏侧栏只能二选一，要么并排且给正文留足宽度，要么抽屉隐藏正文；不得用 `margin-left` 把正文压到两字宽。

### ERR-20261115-002 `overlay.native-cheat-layer-stacks-lantern`

- 状态：**fixed**（1.3.1）
- 现象：点开模组作弊/原生菜单后，`#customOverlay` 与灯台浮卡同屏叠加，中央菜单被左侧浮卡裁切。
- 根因：原生层由 CE 异步挂载，正文观察器看不到 `#customOverlay` 子树；浮卡只按自身开关判断是否退场。
- 修复：`nativeLayerVisible(overlay)` 同时看 `hidden`、计算样式与几何；`watchOverlay()` 维护 `state.overlayVisible`，隐藏→可见跳变时调用 `MapleLantern.close()`；原生入口点击后 80ms 再按真实几何补关，覆盖观察器来不及的首帧；`ensureOverlayFinder()` 在 `#customOverlay` 节点换代时重挂。
- 防复发：原生弹层与自有浮层不得只靠 class 判断可见性；必须读真实几何，并覆盖“节点重建”与“点击后异步挂载”两条路径。

### ERR-20261115-003 `overlay.ce-layer-shifted-offscreen`

- 状态：**fixed**（1.3.2）
- 现象：手机点开「模组作弊」后，CE 层内容只占左半屏，右半屏只剩星空背景；540×1170 实机截图 `DvNUdYPGju` 复现。
- 根因：原版游戏 CSS `@media only screen and (max-width:870px) { .customOverlay { left:-17.6em } }` 用 280px 侧栏宽度做左移。灯台把 `#customOverlayContainer` 改成 `position:fixed; inset:0; width:100vw` 后容器已全视口，这条左移把 `.customOverlay` 整体推到屏幕左侧外 281.6px。540 探针修复前 `#customOverlay` `left:-281.6px`、`x=-281.59`、`width=524`、`right=242.41`；`#customOverlayContent` `x=-273.59`；合成 CE `x=-264.59`。
- 修复：`src/maplelantern-native.css` 的 `@media (max-width:899px)` 给 `html[data-ml-native="on"] #customOverlay` 补 `left:0 !important; right:0 !important`，宽度继续由既有 `max-width: calc(100vw - 16px)` 约束。540 复测 `left/right=0`、`x=0`、`width=524`，内容 `x=8 / width=508`，CE `x=17 / width=490`；360 复测 `x=0 / width=344`，内容 `x=8 / width=328`。另在 `<=560px` 侧栏展开时给 `#customOverlayContainer` 补 `visibility:visible !important; pointer-events:auto !important`：该容器由 PassageFooter 渲染，可能落在 `#passages` 子树内，`#story` 的抽屉隐藏会连带吞掉作弊层。
- 防复发：任何把第三方弹层容器改成全视口 fixed 的覆盖，必须同步封回原版针对侧栏宽度的 `left/right/margin` 补偿；验收不能只看盒子 `width`，要同时读 `x/right`，否则“宽度对了但整体在屏外”会被漏掉。合成 CE 探针只能证明几何，真实 CE 入口仍需实机/存档验证。
- 后续（2026-11-19 复核）：本条历史的「容器全视口」前提已不成立——fixed 包含块实际是游戏缩放祖先，容器改为 `width:100%` 只吃包含块；详见 §8「fixed 弹层容器约束」与 ERR-20261119-004。

### ERR-20261115-004 `topbar.four-column-clipping`

- 状态：**fixed**（1.3.3）
- 现象：手机顶栏四格一行时，日期只显示「星期」或「星期日」，`9月4日` 被裁；更窄容器下金额被裁成 `£9,4`，开关图标单独换行居中，四格错位。实机截图 `jub5F0bpUq` 复现。
- 根因：顶栏被写成四列定宽 `28px | 1fr | 46px | 44px`。日期格只有 44px，中文完整日期 `星期日 9月4日` 文本约 61.5px，`scrollWidth 54 > clientWidth 42`；金额格在容器变窄时被 `minmax(0,1fr)` 压到 37px，`overflow:hidden` 直接裁字。原版 `#stats .centered-elements` 是 `display:flex; justify-content:center; gap:20px`，本来允许收缩换行，不是固定四列。
- 修复：改成两行三列 `28px minmax(0,1fr) 64px`，`grid-template-areas: "toggle money time" / "toggle day day"`；开关跨两行，金额+时间在上，日期独占整行。280 宽日期格 233px，216 宽 169px，180 宽仍有 133px。`markStats()` 增加 `ml-src` / `ml-replaced-src` 与中文星期文本兜底，翻译改图后日期格不再丢标记。
- 防复发：`#stats` 内容区固定 280 宽，不要再按视口加第 4 列；验收必须同时量 280/216/180 三档的 `scrollWidth/clientWidth`，只看截图会漏掉尾部裁切。

## 7. 玩家自定义外观（1.4.0 → 1.4.11，1.4.8 增加第三方美化页入口策略，1.4.9 新增原生模块开关）

### 7.1 分层与数据流

```
玩家选文件  <input type=file>
   → Assets.process(file)        Image/ImageBitmap 解码，长边压到 1200（窄屏）/1600（宽屏），上限 15MB
   → Assets.save(key, blob)      IndexedDB: MapleLanternDossier.assets.v1 / store=images / key=bg|btn
   → Assets.dataUrlFor(key, blob) FileReader.readAsDataURL → data: URL（按 blob 缓存同一串）
   → Theme.attach(kind, url)     探针 Image onload 后才写变量
   → Theme.apply()               Core.planVars(settings) → 一组 --mlc-* 变量 + data-mlc / data-mlc-bg / data-mlc-btn
```

- 设置持久化：`localStorage` 键 `MapleLanternDossier.settings.v1`；图库在 IndexedDB，两者分开，**恢复出厂不动图库**。
- 承载：背景 `#mlc-bg`（`position:fixed; inset:0; z-index:-101`）画在 `body` 底色之上、内容之下；底纹挂 `#passages .passage a.link-internal:not(.macro-link)`。
  - 负 z 取 -101：原版最低负 z 是 -100（`.layer-behind`），状态条 `.meter` / `.rightMeter` 是 -10，灯台布景背景层在 -30…-15。停在 -1 会把它们盖没（2026-12-19 反馈：开页面背景后神殿恩典条消失；`ornament` 关时 `.passage` 不是层叠上下文才会暴露）。
- 舞台：`paintStage()` 用 `cap=min(max(240, vh*0.46), 420)` 定高，比例取当前视口，**与真实页面同构**（预览通过 ≠ 真机通过，见 LRN-20261117-009）。

### 7.2 硬约束：DoL 的 CSP 只认 `'self'` 与 `data:`

`game\Degrees of Lewdity.html` 的 `<head>` 内：

```html
<meta http-equiv="Content-Security-Policy"
      content="default-src 'self' 'unsafe-eval' 'unsafe-inline' *; img-src 'self' data:; font-src 'self' data:">
```

- `img-src` 不含 `blob:` ⇒ `URL.createObjectURL` 出来的 `blob:file:///...` 一律被拦，`securitypolicyviolation` 报 `img-src blob`。
- 后果很反直觉：`--mlc-bg-img` 有值、`#mlc-bg` 的 computed `background-image` 也是合法 url、rect 满屏、opacity 1，**但一个像素都不画**。
- 因此**图库的一切载体必须是 `data:`**；`Assets.urlFor()` 已降级为「同步取已编码结果」，不再产 blob。
- 自建宿主 `tests/custom-host.html` 没有这条 CSP，所以在那里 blob 一直是能用的——**宿主不复刻 CSP，就永远测不出这类拦截**（LRN-20261117-011）。

### 7.3 判据（改这块必须过的四道；2026-12-22 按现行入口更新）

| 层 | 命令 | 通过标准 |
|---|---|---|
| 纯逻辑/契约 | `node tools/run-tests.js` | 619/619 PASS（51 文件），含版本六源一致性（`node tools/version-check.js`） |
| 真实 DOM 宿主 / 装配 | `pwsh tools\host-probe.ps1`（`tests/custom-host.html`） | PASS；`tests/custom-host.html` 不复刻真机 CSP，不用于载体判据 |
| 载体与像素 | 已并入 `docs/KNOWLEDGE.md` §7.2 / §7.4 的历史取证结论 | 图库一切载体必须是 `data:`；旧 `custom_host.py` / `custom_viewports.py` / `_diag_*.py` 探针已于 2026-12-22 删除（§37） |
| 真机取色 | 历史 `_diag_realinject.py` / `_diag_csp.py` 证据留档（左红右绿判据图） | 脚本已删，结论作为回归基线保留 |

### 7.4 已踩过的坑（按修复顺序）

1. `decode()` 返回 ImageBitmap 本体却被当 `{source,...}` 解构 → 导入必失败（1.4.1，ERR-20261117-007）。
2. 面板底板 `--ml-surface-alpha` 与滑杆 `--mlc-surface-alpha` 没接线 → 图在上面被自家面板挡住（1.4.2，ERR-20261117-008）。
3. 选项原版是内联文字链接，底纹只铺文字宽度 → 加 `data-mlc-btn=on` 才立成按钮盒（1.4.3）。
4. 不透明度 45% 把深色立绘洗成背景色 → 默认 100 + `alignForBackground` 双修正 + 旧档迁移（1.4.4，ERR-20261117-009）。
5. `blob:` 被 CSP 拦 → `data:` 载体（1.4.5，ERR-20261117-010）。
6. 浮窗卡片底图：原生 `#customOverlayContent` / `#ui-dialog-body` 的 `background-attachment: fixed` 必须收回 `scroll`；手机端用 `!important` + 双 ID 对抗，且排除 ModLoader GUI 与 CE 面板（1.4.6）。
7. 着装页服饰名：优先 `cn_name_cap` / `cn_name`，中文显示、英文保留原名，空白回落、不二次翻译；页签只保留一个 `.ml-tab-glint`，旧分段 `::after` 删除（1.4.7）。

## 8. 原生 UI 模块开关（1.4.9，1.4.10/1.4.11/1.4.12 扩属性卡与 CE）

「开关」页位于「系统」与「设置」之间，9 个键默认 `true`，关闭只撤对应模块：

| 键 | 根属性 | 管什么 |
|---|---|---|
| `optStats` | `data-ml-opt-stats` | 顶部金钱/时间/日期/开关四格 |
| `optMoney` | `data-ml-opt-money` | 金额整数补 `.00` |
| `optRailSkin` | `data-ml-opt-rail-skin` | 手机左轨胶囊/色条/描边 |
| `optRailPct` | `data-ml-opt-rail-pct` | 左轨七项百分比小条 |
| `optMeterSkin` | `data-ml-opt-meter-skin` | 状态七行一张大卡 |
| `optMeterValue` | `data-ml-opt-meter-value` | 状态卡「当前/上限 · 百分比」 |
| `optOptions` | `data-ml-opt-options` | 正文选项整行卡片 |
| `optSidebar` | `data-ml-opt-sidebar` | 侧栏按钮两列卡片 |
| `optOverlay` | `data-ml-opt-overlay` | 原生弹层外壳圆角/留白/背景 + 属性页卡片皮肤 |

**1.4.12 CE 设置页约束**：CheatExtended 1.20.4 的设置页（`<<CE_options>>`）由 JS 动态建 `.settingsGrid`；§8 另见 2026-11-19 复核补丁 `fixed 弹层容器约束`，子项是原生 `.settingsToggleItem`；其桌面几何必须回到 DoL 原版 `repeat(auto-fit,minmax(48.5%,1fr))`，不能用 520px 最小列宽（否则 900–1000px 面板宽只放一列，表现为手机端）。同一行必须 `align-items:stretch`，否则不同高度的卡片各自起排、看起来错位；卡片不能 `overflow:hidden`，否则 tooltip 与焦点框被裁。规则只允许挂 `#customOverlay #cheat_extended_options ~ *` 与 `#customOverlay #CE_settingsDiv`，不得再挂 `#customOverlayContent`——原生 Options 也在这个容器里，挂上去会把它一起压成单列。几何探针 `tests\ce_settings_probe.py` 24/0（1280/900/390，含原生 Options 双列对照）。

**1.4.12 复核补丁 fixed 弹层容器约束**：`#customOverlayContainer` 挂在被游戏缩放/平移的 `#story` 祖先里，fixed 包含块不是视口；横向不得用 `100vw`（桌面实测右缘多 320px），改 `width:100%; max-width:100%`，纵向用 `height:var(--ml-vh,100vh)`。`#customOverlay` 不得再用 `top+bottom`，改 `bottom:auto` + `height/max-height:calc(var(--ml-vh,100vh) - 96px)`、`min-height:0`。真实页探针：桌面 `docW=1280`、面板 `920×804`；手机 `docW=390`、面板 `326×748`；CE 设置页真实页模拟桌面 `908×880`/2 列、手机 `326×824`/1 列，均 `out=0/overlaps=0`。

**1.4.11 属性卡约束**：皮肤只改外观，不覆盖原生排版。通用 `.characteristic-box-list` 保持 DoL 原生 `flex-wrap`，属性、技能、成绩、职业页按自身 `min-width` 换行；`#sex-diagram` 单独保留左右 50% 纵排双列，`<=450px` 回 100%。社交页同理：`.relation-box-list` 保留原生 grid 列数，`#global-recognition` 保留原生 `flex-wrap`，不得统一压成单列。属性页真机探针 `tests\sexdiagram_probe.py` 扩到 5 个平铺列表，桌面 + 手机 73/0，含旧 grid 压立绘复现。

**1.4.10 属性页约束**：DoL 原生 `#sex-diagram` 是左右两列 50% flex，中央 `#player-body` 绝对定位；通用 `.characteristic-box-list` 的 `grid` 不能覆盖它，否则卡片横铺压住人物。修复规则在 `maplelantern-native.css` 的 `#sex-diagram` 专用段：列表纵排、宽 50%，`<=450px` 回 100%；所有 `.characteristic-*` 皮肤规则都挂 `data-ml-opt-overlay="1"`，关闭开关即回原版卡片与布局。

**gate 边界**：CSS 只 gate 纯视觉皮肤规则。结构、可见性与几何约束必须常开——`#customOverlayContainer` 的 z-index/visibility、`#ui-dialog-body#ui-dialog-body` 的视口约束、`@media (max-width:899px)` 下 `#customOverlay` 的左右归零、`#story` 侧栏抽屉；关闭外壳开关不能把弹层推出屏幕，也不能让 `#story` 的 hidden 把它吞掉。JS 侧由 `maplelantern-native.js` 的 `setModuleAttrs()` 写根属性，`markStats/markStatmeters/markRailMeters/markPassages` 按各自键跳过标记或还原文本；`clearMarks()` 同时撤掉全部根属性并还原金额。

## 9. 第三方模组适配（1.4.13）
只针对具体第三方 DOM 加规则，第三方不存在时选择器不命中；不改第三方包、不改原版 DOM 结构。所有规则仍以 `html[data-ml-native="on"]` 为前导，关闭原生层即回第三方原样。

| 模组 | 页面/结构 | 灯台侧处置 | 判据 |
|---|---|---|---|
| BasicNeeds 0.5.0 | `#bn-bp-detailbox` 被 append 到 `#customOverlay`，第三方写 `left:100%` | 仅在 `#customOverlay:has(.bn-bp)` 时把详情盒放回面板内右侧栏（`right:12px`、`top:104px`、`max-height:calc(100% - 116px)`、`overflow:auto`），内容区 `padding-right:312px`；`<=760px` 改底部抽屉（`max-height:32vh` + 内容 `padding-bottom:calc(32vh + 24px)`） | 1280×900：盒 `807→1087`、`dClip=0`、吃掉按钮 `useHit=true`；390×844：盒 `17→373`、`dClip=0`、`useHit=true`；网格与盒交集 0 |
| MyExhibitionism 1.0.4 | `#statmeters` 内四行 `courage/calm/desire/satisfaction`，上限 1000 | `STAT_MAX` 补四键为 1000，读数统一为 `当前/1000`；不新增 MEE 专用行宽规则 | S5：四条 `data-ml-total=1000`、读数 `307.2/1000` 等；11 行无重叠/无裁切 |
| MyExhibitionism 1.0.4 | 随身衣物页 `#titleCarriedclothes`，第三方写 `left:10px`，窄屏 `left:-17.6em !important` / `height:40%` | 同页高特异性拉回 `left/right:0`、`margin:auto`、`top:48px`、`height/max-height:calc(var(--ml-vh,100vh) - 96px)`；不覆盖 width | 1280×900 面板 `920×804@180,48`；390×844 面板 `374×748@8,48`；`mee-carry-panel-clamped` PASS |

**反向条口径**：原版 `statbarinverted` 只换配色，条宽仍是 `current/max`；`INVERTED_STAT` 只保留 `innocence`（`awareness -200` 才是无知进度），`control` / `oxygen` 不再二次反向。S7 断言自控 1000/1000→100%、氧气 45/100→45%。

**验证入口**：七文件 `207/207`；`tools\host-probe.ps1` 输出 `version=1.4.15`、`cardKeys=True bgKeys=True scripts=5`；第三方仿真 `%TEMP%\lantern_adapt\fix_probe.py` 45 PASS / 0 FAIL（1280 / 798 / 390 三档，含作弊页块级断行、步进器无横向溢出、衣物槽多列、正文宽度、BasicNeeds 卡面在状态卡皮肤开/关两态下的文字与 7px 轨道、左轨滚动与视口收束）。

## 10. 1.4.14 电脑端排版与随身衣物

- **flex 是作弊页错位与衣物槽塌列的共同根因**：灯台曾把非 CE 的 `.settingsToggleItem` / `.settingsToggleItemWide` 写成 `display:flex; flex-wrap:wrap`。DoL 原版这些条目靠块级流和 `<br>` 排版，flex 会把 `<br>` 当 flex 项，BasicNeeds 的膀胱/大便步进器与说明挤到一行；MEE 的 `auto-fill` 网格作为 flex 子项按 max-content 计算，8 个空槽纵向堆叠。1.4.14 改回 `display:block`，与 `game_base.css:14211` 原版一致。
- **步进器宽度只收敛 BasicNeeds 追加项**：`#bn-cheat`、`#bn-cheat-stats` 与 `.settingsToggleItem:has(.bn-water-all)` 内的 `numberStepperContainer` 设 100%，不动原版 Options 的 446px 固定宽度。
- **MEE 随身衣物需要补 `T.currentOverlay`**：本版游戏 `overlayReplace` 宏写 `T.currentOverlay = T.key`，而 `T.key` 全包无赋值，实际为 `undefined`；MEE `clothingCaptionButtonClick`（`js\mee_js.js:546`）只在 `=== "carriedclothes"` 时调 `putToCarried`，否则走脱衣。灯台 `overlayKey()` 按 `#customOverlayContent` 内的 `#titleCarriedclothes` / `.clothing-takeback-button-container` 结构识别该页，`markOverlay()` 在叠层未 hidden 时补写 `window.T.currentOverlay`；关闭由游戏 `closeOverlay()` 删除，切到其他页时灯台也会清掉该临时值。
- **桌面正文不再压成 72ch**：`@media (min-width:701px)` 下 `#passages .passage` 改为 `max-width:min(100%,1100px)`；手机仍 72ch。
- **BasicNeeds 状态列表独立卡面**：`#bn-panel` 的 8 行文字与 7px 轨道只挂在 `data-ml-native="on"`，不再要求 `#statmeters` 祖先或状态卡皮肤开启；`.bn-text` 解除第三方 `nowrap/ellipsis`。关闭「原版数值优化」只回退原版六行，BasicNeeds 作为第三方仍保持卡面。
- **证据边界**：合成宿主里 `getComputedStyle(.settingsGrid).display` 为 `block`，是该探针宿主 `#grid` 的 id 样式所致，**不能用来判断真实作弊页列数**；真实两列布局仍以游戏 `.settingsGrid` 的 `repeat(auto-fit,minmax(48.5%,1fr))` 为准。真实 `file://` + ModLoader 同时装三模组的点击级验收仍未做。

## 11. 1.4.15 MEE 随身衣物左侧点击

- **全屏容器截走点击**：灯台把 `#customOverlayContainer` 从右侧内容区撑成整屏（`inset:0 / width:100%`），原版 `.customOverlayContainer` 自带的 `pointer-events:all` 随之覆盖左侧 `#ui-bar`。MEE 叠层一打开，左侧衣物图标仍在渲染，但命中落在容器而不是按钮。
- **字段与规则**：`markOverlay()` 给容器写 `data-ml-overlay-host`（值为当前 `overlayKey`）；只在 `min-width:701px` 且值为 `carriedclothes` 时，容器 `pointer-events:none`、`background:transparent`，`#customOverlay[data-ml-overlay="carriedclothes"]` 恢复 `pointer-events:auto`。不依赖 `:has()`，切页即更新标记。
- **实测判据**：Edge 1080×900 合成宿主，修复前 `elementFromPoint(左侧衣物按钮)` 返回 `customOverlayContainer`，修复后返回按钮本身；弹层内槽位仍命中 `clothing-takeback-button-container`。全量 `207/207`，CSS `204,760 B`。

## 12. 1.4.16 成就页金币图

- **图标列与图片尺寸不一致**：灯台把 `#featsList .feat` 排成 `grid-template-columns:30px minmax(0,1fr)`，`featImage` 30×30 且只给 `.dot` 写了 12px。已解锁的 `img.featCoin` 原图 74×74、原版只有 `padding:1px`，溢出列宽后覆盖到标题上，手机与电脑同样出现。
- **处置**：`featImage` 加 `box-sizing:border-box`，把 2px 内边距收进 30px；同一规则对 `img.dot` / `img.featCoin` 生效，设 `22px × 22px`、`object-fit:contain`。未解锁圆点仍保留原版 `border-radius:50%` 与底色。
- **实测判据**：390 与 1080 宽度合成宿主，图标列 30px、图片外框 24px、图片右缘 62（390）/126（1080），文字起点 73 / 137，`overflowX=false`。全量 `208/208`，CSS 仍为 `204,760 B`，不超预算。

## 13. 正文文字色（1.5.1）

**目标**：让玩家改故事正文的颜色，但不破坏主次层级，也不允许调出看不见的字。

**为什么只挂正文**：正文（`#passages` / `.passage` / `.passage h1–h4`）与选项按钮、状态读数、侧栏共用 `--mln-text`。直接改 `--mln-text` 会一锅端：选项按钮在 `--mln-surface` 上，按正文底色算的对比度在这里不成立；状态条标签和数值本来靠 `muted`/语义色分层。因此新建 `--mln-text-custom`，只在 `html[data-ml-text="custom"]` 下给正文容器与标题设 `color`（`!important` 压过基础规则），其余元素一律不匹配。

**预设怎么来**：不写死色表。`textColorChoices(theme)` 从当前主题调色板取 accent / jade / rose / danger，逐色以主题 `bg` 算 WCAG 对比度，低于 4.5:1 直接剔除（例如绿茵的 jade `#3F8F5B` 只有 3.36:1，不会出现在绿茵的色点里）。所以换主题时预设会跟着换，且永远是当前底色上能读的色。

**自定义护栏**：取色器给任意色，落值前用 `textColorFor` 按当前主题 `bg` 校验；不合格弹提示且不写入。换主题时若旧自定义色在新底色上不合格，`setSetting("theme")` 会把它回落 `auto` 并提示——不留“设置里亮着、正文没生效”的悬挂值。

**落值链路**：设置存 `textColor`（`auto` 或小写 `#rrggbb`，非法值净化回 `auto` 并 `repaired=true`）→ render 写 localStorage 并 `syncNative()` → native 的 `applyStoryColor` 在每次 `apply()` 里重算，写 `data-ml-text` 与 `--mln-text-custom`，原生层关闭时撤除。零 DOM 节点、纯变量覆盖。

**测试**：core 断言八主题预设逐色 ≥4.5:1、白字在绿茵判不合格、非法值修复；dom 断言色点选择落盘、落 `data-ml-text`、换绿茵自动回 `auto`、自定义 `#2f6b2b` 生效；契约断言 CSS 只挂正文层（含 h1–h4）且色点 44px；实机探针 3 项（正文与标题跟随预设、不波及选项、回跟随主题）。


## 14. 商店工具栏（1.5.2）

**问题**：商店列表右上角的「筛选 / 选项 / 图例」三个按钮在 1.5.1 里全部点不动，玩家进不去选项面板，也改不了商品默认颜色。

**点击链**：原版三个按钮都是 `.div-link`，结构是「按钮文本 + 一个空 `a`」；`linkifyDivs` 绑的是外层 div，点击时执行 `find("a").first().click()`。灯台把它们收进工具栏时用 `textContent = ""` 清空，`a` 被连带删除，点击链断在找不到链接这一步。

**修法**：换标签前先把按钮内所有 `a` 取出，清空文本、插入 `.ml-shop-tool-label` 后再把 `a` 原样挂回。移动按钮本身不会丢监听，必须保住的是承载链接的子节点。

**入口**：「选项」打开的 `#shop-options` 里本来就有默认主色 / 副色选项，色表含 black、custom、random；按钮恢复即恢复配色路径，不另做功能。

**验证**：`tests/native.test.js` 新增用例断言三个按钮都保留 `a`、点外层仍能命中内部链接；全量 247/247 PASS。

## 15. 1.7.1–1.7.4 布景让位、单选组与 CE 弹窗（2026-12-01）

### 15.1 1.7.1 系统页 `text()` 误当 DOM 构造器

- **现象**：打开灯台「系统」页即抛 `TypeError: Failed to execute 'appendChild' on 'Node': parameter 1 is not of type 'Node'`，第三方兼容诊断区整块不渲染。
- **根因**：1.7.0 的兼容区 6 处 `appendChild(text(...))`，`text()` 是文案格式化函数，返回字符串；`appendChild` 只接受 Node。
- **修法**：`render.js` 新增 `nodeText(tag, value, cls)`，6 处改为 `appendChild(nodeText(...))`；新增 `tests/system-compat.test.js`，用 jsdom 打开系统页，断言 `[data-ml-compat="1"]` 与 `.ml-compat-title` 都是真实 DOM。
- **验证**：修前系统页 TypeError；修后系统页兼容区正常渲染，全量 368/368。

### 15.2 1.7.2 角色创建双列第一版

- `maplelantern-native.js` 增加 `stripRadioSeparators()`、`markCharacterCreateMenu()`；只对 `.settingsToggleItem > label[data-ml-radio-row="1"]` 写 50%，并清除纯 `|` 文本节点；≤640px 顶部模式入口固定两列。
- 局限：只覆盖 label 直接挂在 `.settingsToggleItem` 下的结构；wrapper、每项独立卡片、同容器多组 radio 仍单列，1.7.4 才重构。

### 15.3 1.7.3 面板刷新防闪烁

- `renderActive(animate)` 增加 `animate === false` 分支：刷新写 `data-refresh="1"`，保留 `els.body.scrollTop`，换 passage / resize / 宿主重排都走 `renderActive(false)`；开面板和切页签仍保留入场。
- `style.css` 对 `[data-refresh="1"]` 关闭 `.ml-pane-in` 与 ring 呼吸；`maplelantern-native.css` 移除 `.passage` 的 `mln-passage-in` 整块透明度入场。

### 15.4 1.7.4 前景背景模组让位

- `deco-core.js#externalModInstalled()` 先读 `#MyConfig_field_NowLoadedModeList_r` 已加载列表文本，再优先用 `modUtils.getAllModInfoByFromType()` 扫 `IndexDB / Local / SideLoad / ModLoader`，最后回退 `getMod()` 与 `modList / mods / loadedMods`；排除 `地點圖包` / `地点图包` / `image pack`，只认 `前景背景` / `decorations`。
- 命中后 `registerLayers()` 进入 `MODE.external`，不注册灯台自有九层；`applyPreset` / `applySceneOnPassage` / `applyAutoBackground` / `applyAutoForeground` 全部直接返回，变量不被覆盖。
- `deco-panel.js` 插入 `.ml-deco-external` 让位横幅并禁用布景页控件；`setImage()` 直接返回。图库包保持 1.7.0，无需重装。
- **版本规则**：图库包未改动时保持当前版本，不随本体升版；只有图库内容或依赖变化时才升版。
- **已知缺口**：`getAllModInfoByFromType()` 分支没有检查 `enabled/active`。若 API 返回「已安装但停用」的前景背景模组，灯台会误让位；需真实 5.12 包验证。

### 15.5 1.7.4 角色创建单选组重构

- `markRadioRows()` 只标记自身拥有 radio 的 label（`input.closest("label") === label`），排除 `#customOverlayContainer` / `#customOverlay`。
- 新增 `radioItemOf` / `radioLabelsInItem` / `radioNameOf` / `stripRadioChrome` / `commonAncestor` / `visibleRadioText` / `radioGroupContainer` / `markRadioGroup` / `markRadioGroups`，按 radio `name` 聚合，兼容 label 直排、label 外包 wrapper、每个选项独立 `.settingsToggleItem` 三种结构。
- 同容器混有两组 radio 时只给 cell 写 50% 宽度，不铺 grid；长文本阈值只看可见选项名（去掉 `mouse` / `.tooltip` / `.small-description`），角色背景长文本仍整行；铺 grid 时删组容器第一层 `<br>`，不碰说明文字与 tooltip 内部换行。
- CSS 去掉 `.settingsToggleItem` 祖先限制，改用 `[data-ml-radio-grid]` / `[data-ml-radio-cell]`；grid 下隐藏游戏模式缩进 `img.icon`。

### 15.6 1.7.4 CE 1.20.5 弹窗兼容

- `overlayHasCe()` 识别 `#cheat_extended_options` / `#CE_settingsDiv` / `.CEtab` / `.CEbuttonBar` / `.CEDISPLAY` / `#mce-root`；`liftOverlay()` 遇到 CE 直接 `restoreOverlay()`，不再把 `#customOverlayContainer` 搬到 `body`。
- `normalizeCheatLayout()` 写 `data-mln-ce-host` / `data-mln-ce` / `data-mln-ce-content`；页签先 `flex:0 0 auto`，总宽真的不溢出才 `flex:1 1 0`，并保留横向滚动。
- `maplelantern-native.css` 的全屏 fixed 规则排除 CE 容器；CE 页签规则排除 `data-mln-ce-two-level="1"` / `.CE-two-level-tabs`。
- **已知缺口**：CE 1.20.5 真实包未安装，现有验证是合成 DOM 390px；真实一级菜单滑动仍需实机确认。

### 15.6.1 1.7.4 热修：CE 手机端被普通弹层 `left:0` 压成窄栏

- **现象**：手机点「作弊 → 模组作弊」后，CE 面板从侧栏右缘开始，只占 `calc(100% - 17.6em)` 的容器宽度，右侧溢出屏幕；`numberStepper` 被挤成整行，视觉上像巨大返回箭头，底部页签互压。
- **根因**：1.7.4 为普通弹层加的 `@media (max-width:899px) #customOverlay { left:0; right:0 }` 无条件套到了 CE，覆盖原版 `@media (max-width:870px) .customOverlay { left:-17.6em }`；JS 同时给 CE 写 `width:calc(100vw - 16px)`，左边界却仍在 17.6em，宽度与起点错位。
- **修法**：普通弹层规则改为 `#customOverlay:not([data-mln-ce="1"])`；新增 `#customOverlay[data-mln-ce="1"] { left:calc(8px - 17.6em); right:8px }`，让 CE 继续吃原版容器右缘 + 左移，同时留 8px 视口边距。JS 未改，`data-mln-ce` 仍由 `normalizeCheatLayout()` 写入；`native.test.js` 已锁「打开时打标记、关闭时摘标记」。
- **验证**：Edge headless + 真实 `src/maplelantern-native.css`，360 / 390 / 516 三档均为 overlay `8..vw-8`、content `vw-48`、numberStepper `32×32`、`scrollWidth=vw`；探针入口 `tests\ce_overlay_mobile_probe.mjs`。
- **未验**：真实手机游戏内仍未装修复包；桌面端规则不在媒体查询内，理论不受影响，已用 1280 视口合成 DOM 确认无溢出。

### 15.6.2 1.7.5 热修：CE 弹层「退不出去」

- **现象**：1.7.4 手机端点「作弊 → 模组作弊」后，右上角 ✖ 有蓝色按压反馈，但弹层不关闭；长按时会出现放大镜样式的大 ✖，原细线 ✖ 仍在右缘。
- **根因**：CE 1.20.5 的关闭按钮由 `title_cheatExtendedMenu` 追加到 `#customOverlayTitle`，不在 `#customOverlayContent` / `#cheat_extended_options`；`normalizeCheatLayout()` 只在后两者里找，`closeBtn` 永远为空。按钮保持 CE inline `right:0`，全宽后贴屏幕最右缘（360 CSS 视口实测按钮右缘 352，距屏幕边仅 8px），落进 Android 侧边返回手势区；点击链又完全依赖 CE 自己的 `onclick=closeOverlay()`，在 ModLoader 作用域里不稳定。
- **修法**：`syncCeClose()` 从 `#customOverlayTitle .CE-close-btn` 接管，`right:14px` / `top:6px` / 36×36，`touch-action:manipulation`，禁 `-webkit-touch-callout` / `user-select`；在灯台作用域绑 `pointerdown` 立即关闭，优先调用 CE 原 handler，异常时回退 `window.closeOverlay()`，最后直接给 `#customOverlay` / `#customOverlayContainer` 加 `hidden` 并补发 `:oncloseoverlay`。`ceStructureSig()` 把关闭按钮的接管标记纳入签名，CE 重开换新按钮时会重新绑定。分类栏占位从 36px 改为 50px。
- **验证**：真实 DoL 0.5.13.7 编译页 + CE 1.20.5 `CE_sideBarIcon.js` 构造真实标题 DOM；360×792、DPR2，按钮 36×36、右缘 338、距屏幕右缘 22px、距 overlay 右缘 14px；`pointerdown` 250ms 内 overlay + 容器均 hidden；800ms 长按同样在按住阶段已关闭；移除 CE 原 handler 且让 `closeOverlay()` 抛错时，DOM 兜底仍关闭。
- **未验**：真实 Android 手机游戏内仍未装 1.7.5；侧边手势区结论来自几何与系统行为，需用户实机复验。

### 15.6.3 1.7.6：CE 图层真正的根因是 `#story.gateBlur` 的 filter

- **现象**：1.7.5 装上后 X 已内收，但手机截图里 CE 面板从侧栏右缘才开始，左侧状态/存/叶/齿轮/痛/欲/疲/压…整条竖栏仍露在外面；用户手绘箭头沿左缘向上，判为「图层搞错，应该在上面」，且重开后仍退不出去。
- **原始材料**：DoL 0.5.13.7 编译页 headless + 360×780、DPR3，读 computed style：`#story` 在开局带 `class="gateBlur"`，`filter: blur(16px)`。CSS filter 会为 `position:fixed` 后代创建 containing block，CE 的 `#customOverlayContainer` 因此以 `#story`（x=48、宽 296）为包含块，实测 `width=14.4`、overlay x=56；面板不是被侧栏盖住，而是根本没画到侧栏上。`#ui-bar` 自身也有 `filter: blur(16px)`，z-index 30；`#story` 原 z-index 10，单纯抬容器 z-index 无效。
- **修法**：`markCeOpen(true)` 给 `#story` 写 `data-mln-ce-open="1"`；CSS 在 `#story[data-mln-ce-open="1"]` 上 `position:relative; z-index:90005; filter:none; transform:none; perspective:none; contain:none`，让 fixed 容器回到视口，面板 `left:calc(0px - 17.6em); right:8px` 从 x=0 铺到 vw-8；关闭撤标记，gateBlur 原样恢复。关闭不再只靠按钮自绑：document capture `pointerdown/click/touchstart` + 按 `getBoundingClientRect()` 坐标兜底，X `right:32px`、44×44，重开新按钮未 normalize 也能关。CE 被系统返回键或它自己的 `closeOverlay` 关掉、不经过 X 时，document capture 在下一次触摸发现 overlay 已关就撤标记；按钮回退关闭同样清标记，避免 `#story` 永久停在 z90005。
- **验证**：同一真实 DoL 页注入 `src/maplelantern-native.css`，修前 `#story.filter=blur(16px)`、host x=329.6/w=14.4、overlay x=56；修后 `filter=none`、host x=281.6/w=78.4、overlay x=0/w=352；`elementFromPoint(20/40/60/300,100)` 全部命中 `#CE_settingsDiv`，不再命中 `#ui-bar`。全量 374/374 PASS。
- **未验**：仍未在真实 Android 手机游戏内安装 1.7.6；系统侧边返回手势与厂商 WebView 差异需用户复验。

### 15.6.4 1.7.7：按钮排布交还原版 + 右上角关闭坐标兜底

- **现象**：1.7.6 装上后用户验收提出 4 项：①「模组作弊」面板右上角没填满（页签栏右端到 ✖ 之间留白）；②下面错开；③一些按钮排布应做「原版」样式；④作弊面板「没法关闭了」。附 5 张 PC 截图（4096×3072）+ 1 张手机截图（1080×2354）。
- **面板归属取证**：先用 PowerShell 在 64MB 游戏 HTML 里 `IndexOf` 全部关键串（模组作弊 / JavaScript 作弊器 / Twine 作弊器 / 常用面板 / 标签页管理 / 时间旅行 / 模组转化 / `CE-close-btn` / `cheat_extended_options` / `mce-root`）→ **全部 = -1**，证明这些是运行时注入内容，base game HTML 无此 DOM/CSS。再在 MapleBirchCE 编译产物 `javascript/maplebirchce.js` 里核对 16 个页签名（常用面板 / 怀孕与生产 / 金钱与报酬 / 时间与系统 / 物品与衣柜 / 场景助手 / 标签页管理 / 时间流速控制 / 时空穿越 / DEBUG MODE / 虚空创造 / 成就解锁器 / 用功学习）→ **全部 = 0**，只有「战斗 / 身体 / 解锁 / Mod」命中。结论：截图里的「模组作弊」页属 **CE（Cheat Extension）**，不是 `#mce-root`；CE 1.20.5 本体只存浏览器 IndexedDB、磁盘不可得，所以 ①② 无法在本机取得真实几何。
- **修法（仅 ③④）**：③ 删除 `normalizeCheatLayout()` 里对所有 button 统一写 `min-height:32px / padding:3px 7px / font-size:13px / line-height:1.2` 的四条 inline 强制，普通按钮几何交还 CE 原版；只保留纯箭头按钮（`<>‹›←→«»▲▼◀▶⏪⏩`）的 34px 固定宽高，因为状态条箭头会继承超大字号被撑成整块。④ 新增 `isTopRightCornerTap(ev)`：`ceCloseButton()` 拿不到按钮时（CE 类名不含 `.CE-close-btn`），按 overlay 右上角 110×110 区域命中即走 `closeCePanel(null, ev)`，链路仍是原 handler → `window.closeOverlay()` → DOM 隐藏兜底。
- **未修（需真机实取）**：① 右上角没填满、② 底部错开——两者都依赖 CE 真实 DOM 的页签栏宽度与 `CEDISPLAY_setting` 高度分配，磁盘拿不到 CE 本体，下一轮须经 `game\mce-mod-import.html` + Edge/playwright-core 导航到真实「模组作弊」面板读 computed style 再改。
- **验证**：全量 **384/384 PASS**（20 个测试文件，新增 `tests\native-grid.test.js` 与本轮 3 条断言）；`verify.ps1` 四关全过（版本六源 1.7.7 / 384 项 / 宿主装配 PASS / 防漂移 83 文件 `149e7d6bfad4367d` / 指纹 `a71315ea…`）；`check_ui_mod.py` 13 PASS / 2 WARN（既有警告）。
- **打包**：`MapleLantern-1.7.7.mod.zip` = 268,574 B / 21 条目 / SHA256 `d74d1f6eb…d91d4b`。Release `v1.7.7` 已发布，提交 `cc29cd1`。

### 15.6.5 1.7.8：侧栏死动画清理 + 面板打开时停环境层

- **起因**：用户问「这个 UI 在性能方面有没有要优化的」。先跑 `tools\bench-native.js`（jsdom）确认 JS 侧干净——静态页 `applies=5 / sweeps=2 / packs=1 / writes=6 / writesSaved=355`（阈值 8/4/1/8），200 选项页连续 20 次 apply 共 56ms，CE 面板开着 20 次 refresh 后 `ceNorm=0`；再静态扫 7 个样式表：463 KB / 1482 规则 / 1205 个 `!important`，`backdrop-filter` 13 处实际生效仅 2 处，无大面积 `filter: blur()`、无 `transition: all`。
- **P0 曾判为性能问题，实测证伪**：原怀疑 `#ui-bar` 的 `mln-bar-drift`（28s 改 `background-position`）每帧重绘整条全高侧栏。像素等效探针显示「新版位移 0」与「旧版 100%」逐像素完全相同（peak 0）；再读实时计算样式，间隔 0.45s 连读 4 次，`background-position` 恒为 `0% 0%`——成因是 `#ui-bar#ui-bar { background: var(--mln-bg) !important }` 这个**简写**把 `background-position` 锁成初始值，`!important` 压过动画。**这条动画从上线起就没跑过**，不存在该 P0；曾把光带挪到 `::before` 走 transform，证伪后整体回退，只保留删声明。
- **修法**：① `maplelantern-native.css` 三主题 `#ui-bar` 规则删掉 `animation: mln-bar-drift`，保留 `background-image` / `background-size` / `background-repeat`，外观零变化，`@keyframes mln-bar-drift` 留给 `.ml-fx-drift` 工具类。② `effects.css` 新增 `#ml-root[data-open="1"] .ml-ambient` 及 `::before` / `::after` / `*` / `*::before` / `*::after` 六类选择器的 `animation-play-state: paused !important` 与 `will-change: auto !important`。
- **首版漏层**：暂停规则最初只写 `.ml-ambient *::before/*::after`，通配只覆盖后代、覆盖不到 `.ml-ambient` 自己的伪元素，而那正是主题光带与呼吸层——真机探针读到 13 层只停 11 层，补上 `.ml-ambient::before/::after` 才归零。
- **验证**：全量 **391/391 PASS**（20 文件，新增 `tests\perf-layer.test.js` 7 条）；真机探针 `tests\perf-pause-probe.py`（Edge headless CDP + PIL）四项——动画计数 13→0→13 且总数恒为 13（是暂停不是摘元素）、`currentTime` 冻结（本次观测 924.3ms 停 400ms 一格未动，恢复续到 1561.6ms）、`will-change` `transform`→`auto`→`transform`、像素 `peak=0 / mean=0.0000`。`verify.ps1` 版本六源 1.7.8 / 391 项 / 宿主装配 PASS。
- **明确不改**：`overlayFinder` 仍监听 `documentElement`（防 SugarCube 重建 `#customOverlay` 后原生菜单盖住灯台，缩范围会漏）；CE 面板打开时 `data-open` 不置位、环境层仍跑（跨仓库）；`.ml-orb-flame` / `.ml-panel::before` / `.ml-ring::after` 常驻动效属设计本身。
- **打包**：`MapleLantern-1.7.8.mod.zip` = 269,559 B / 21 条目 / SHA256 `c8bfe55b…e506c5`；`SHA256.txt` 记录的 verify 指纹 `a53b3684…`（version 1.7.8 / tests 391 / host PASS）。Release `v1.7.8` 已发布，提交 `c56e749`，附件 digest 与本地 SHA 逐位一致（269,559 B / 21 条目）。
- **仍遗留**：CE「模组作弊」① 右上角未填满、② 底部错开，同 1.7.7，需真实 CE DOM。

### 15.7 当前验证与测试缺口

- 本机 `tools\verify.ps1`：**410/410 PASS**（20 个测试文件），宿主装配、源码防漂移、指纹写入均 PASS；CE 手机端几何探针 3/3 PASS，CE 关闭按钮真实 DOM 探针 PASS，1.7.6 真实 DoL 静态几何探针 PASS（filter=none、overlay 0..vw-8、左缘命中 CE），1.7.8 环境层暂停探针四项 PASS。
- **1.7.7 遗留缺口（1.8.2 已清，见第 17 节）**：CE「模组作弊」面板 ① 页签栏右上角未填满、② 底部内容区错开——两者均需真实 CE DOM 几何，本机无 CE 1.20.5 源文件；同时需补一条「普通按钮不得被统一强制几何」之外的反向断言，确认收敛后 CE 自身状态条仍可用。
- 现有单测没有直接覆盖 1.7.4 新增的 `markRadioGroups` / `externalModInstalled` / `overlayHasCe` 三个入口；1.7.5 已补 `syncCeClose` 的标题层接管、`pointerdown`、重开重绑与异常兜底断言；1.7.6 补 `markCeOpen`、文档级捕获、坐标兜底、无 `data-mln-ce` 的新按钮关闭、系统返回后残留标记清理与图层 CSS 契约。真实手机手势区仍需实机复验。
- 本机 `pack.ps1 -Force` 产出 **263,033 B / SHA `08053325…f9b3`**（1.7.4）；1.7.6 重打后以新 `dist\SHA256.txt` 为准。差异来自 Windows 工作区 CRLF 被直接写入 zip。

## 16. 1.7.9–1.8.0：六轮补丁收口（2026-12-04）

1.8.0 不引入新功能，把 1.7.8 之后六个补丁合并为一次 minor 发布。以下按时间顺序，保留原始取证与验证方式。

> **版本口径（2026-12-05 更正）**：`v1.7.8` 是最后一个对外发布版本，1.8.1–1.8.9 从未发布，仅为内部构建号。本文第 16–18 节里的 1.8.1–1.8.9 统一并入 **1.8.0** 对外发布，正文保留当时的行文与原版本号以便追溯。

### 16.1 1.7.9 商店筛选 / 颜色弹窗 / 启动锚点 / 联动入口

- **起因**：贴吧反馈三类现象——商店筛选浮层还是原版深灰、转化分类的颜色弹窗整块变黑、面板「选项」按钮点了报「没找到」。
- **根因（四类）**：① `.filters-div` / `.options-div` 是原版 `position:fixed` 深色浮层，灯台 7 张主题表 0 命中；② CE 排除规则让 `#customOverlayContent` / `#ui-dialog-body` 整块让位，颜色页被连带成纯黑；③ canary 表把侧栏说明写成 `#storyCaption`（游戏里 0 命中，实际是 `#storyCaptionDiv`），系统页还复用挂载期快照；④ `findButton` 只查 `button/input/a`，DoL 与 CE 的原生菜单项多为 `div.div-link`（内部 `a` 带 `pointer-events:none`）。
- **修法**：补 `.filters-div` / `.options-div` 主题底描边与输入控件；`:has(.colour-options-div)` 单独补底并让 `.colour-button` 跟随主题；canary 改选择器并每次现算；`findButton` 追加 `div.div-link`，只在 `#customOverlay` / `#ui-bar` / `#menu` 三个原生根里放宽文字、全文档兜底仍严格匹配「选项 / Options」。
- **测试**：A3–A7 五条；396/396。
- **补丁**：`7d30643` 追加 `skipCe`，找游戏 Options 时跳过 CE 自己的「设置」页签，否则会把玩家丢进 CE 设置、再因为找不到第三方入口而报「没找到」。

### 16.2 1.7.10 Options 浮层让位只认直接子元素

- **根因**：CE 让位写成后代式 `:not(:has(CE…))`，浮层里任意深度出现一个 CE 残留节点（`#cheat_extended_options` / `#CE_settingsDiv` / `.CEtab` / `.CEbuttonBar` / `.CEDISPLAY` / `#mce-root`）就让 `#customOverlayContent` / `#ui-dialog-body` 上 304 处主题规则整块失效，Options 的「转化」分类与「图层调整」退回原版 `--850` 深底 + `gold` 标题、下拉框「默认」几乎不可见。
- **修法**：改为 `:not(:has(>CE…))`，只认直接子元素；CE 面板仍照原样让位。
- **验证**：真机探针（Playwright + Edge，注入 src 绕开 ModLoader）——直接子 CE 节点仍让位 `rgb(51,51,51)/rgb(255,215,0)`，嵌套 CE 残留恢复 `rgb(16,24,48)/rgb(0,229,255)`；398/398（A8 / A9）。

### 16.3 1.7.11 身心数值最多两位小数

- **根因**：`readModel` 的心身值是浮点除法结果（stress / trauma 为 0–2000 量表），「此刻」页直接 `String(v.value)`，把 `26.000000000000018` 整条尾巴塞进窄格子，数字被挤成乱码。
- **修法**：新增 `C.numText`（整数原样、非整数最多两位小数并去尾零、`null` / `NaN` 给 `—`），速览值、速览上限、身心页数值与上限统一改用。
- **验证**：`numText(26.000000000000018)="26"`、`numText(13.40625)="13.41"`、`numText(13.4)="13.4"`；399/399（A10）。

### 16.4 1.7.12 商店线稿图标 / 正文下拉框 / 超市面板

- **根因三处**：① DoL 分类图标是纯白 PNG，原版靠深色底 + `.category-tab:hover/active` 的 `filter:invert()` 显示，灯台 1.7.9 把底换成 `--mln-surface-2` 后没配套反相，浅色主题（`paper` / `grass`）下白线全消失；② `<<listbox>>` 生成原生 `select`，DoL 只给 `color:var(--100)`，灯台此前只在 `#customOverlayContent` / `#ui-dialog-body` 接管；③ `.food_ui`（超市/厨房/集市）是 `background:var(--850)` 整块深灰，内部还有 `--800` 搜索条与数量条、`--750` 输入框，零接管。
- **修法**：`:is(...)` 作用域内 `filter: brightness(0) opacity(.58)`，hover `.8`、active `.92`；补 `#passages .passage select` 与 `option`；`.food_ui` 面板底、搜索条、输入框、`.numberStepperGroup`、`.titlePercentage` 一并跟随主题。
- **测试**：A11–A14；403/403。

### 16.5 1.7.13 战斗界面切换行动 / 侧栏开合重排

- **根因**：战斗页 `replaceActionLink` 输出裸 `<a onclick>`（无 `link-internal` / `macro-link`），任何 `a.macro-link` 卡片规则都覆盖不到，点过切换整排退回原版蓝字；`#listContainer` 原版 `flex-flow:row wrap` 与全宽卡片冲突。侧栏：`syncSidebar` 每拍 `getBoundingClientRect`，在 `#story` 的 `margin-left .2s` 过渡里强制同步布局；≤560 抽屉在点击当帧隐藏正文，侧栏还要滑 0.2s，观感是正文先整块空白。
- **修法**：按 `#replaceAction` / `#listContainer` 结构接管成主题胶囊与单列卡片，原版 `|` 分隔符隐掉；`state.sidebarOpen` 缓存 + 样式层快速否定（`stowed` / `display` / `visibility` / `opacity`），几何只在首次判定或收起后重新展开时才量；抽屉 `visibility:hidden` 用 `transition-delay .2s` 等滑入结束。
- **测试**：A15–A18；407/407。

### 16.6 1.7.14 原版弹层 ✖ 关闭失效

- **现象**：录屏 720×1584 / 18.8s，「模组作弊」面板从 15s 起到结尾完全静止，右上角 ✖ 点了没反应。
- **取证**：抽帧确认 X 在 44×44 圆角块内、背景为灯台 hover 态 `--mln-surface-2`，事件确实落到按钮上。全文检索 `MapleBirchCE` 开发仓库与游戏 HTML：中文文案 0 命中（来自 ModI18N 运行时翻译），但 `customOverlayTitle` 命中 20 次，确认是 DoL 原版 `#customOverlay`，CE 只往「模组作弊」页填内容。
- **根因三层**：① 原版关闭键由 `<<widget "closeButton">>` 输出为 `.customOverlayClose`（24×24、`right:12px`、`::before/::after` 画 ✖），灯台只认 `.CE-close-btn`，X 完全无人接；② `function closeOverlay()` 第一句 `wikifier("journalNotesTextareaSave")` 在 ModLoader 作用域抛错，后续 `updateOptions()` / `addClass("hidden")` 全不执行；③ 灯台 `#customOverlay:not(:has(>CE…)):not([data-overlay="modloader"])` 的 `display:flex !important` 特异性（`:has` 里带 id → 计 2 个 id）高过 `.hidden` 的 `display:none`，overlay 带 hidden 类仍可见、JS 按类判「已关」→ 死锁。
- **修法**：`ceCloseButton` 认 `.customOverlayClose`（`closest` + 三条坐标兜底查询）；`closeCePanel` 首行 `!ceOverlayOpen() && !btn` 放行、`stillVisible` 加 `!!btn`；`onCeClosePointer` 先取按钮再判开合；弹层接管规则补 `:not(.hidden)`；`.hidden` 再钉一层 `display:none !important`；pointerdown 后的合成 click 在防抖分支同步 `stopPropagation`，避免二次触发原 handler。
- **验证**：Playwright + Edge headless 夹具 A（正常打开、`closeOverlay` 抛错）点中后 `hidden=true / hostHidden=true`；夹具 B（容器摘 hidden、overlay 保留 hidden）修前 `display=flex` 关不掉，修后 `display=none / visible=false`。410/410（A19 + 2 条行为测试）。

### 16.7 1.8.0 收口

- **不改**：版本号从 1.7.14 跳到 1.8.0，不引入新功能、不改存档与数据格式；图库包仍 1.7.0，`dependenceInfo` 仍是 `>=1.7.0`，老玩家不用重装图库。
- **顺手修**：`core.js` 里 1.7.11 插入 `numText` 时把 `function phaseKey(state) {` 与 `if (...)` 挤到了同一行，已补回换行。
- **仍遗留**：CE「模组作弊」① 页签栏右上角未填满、② 底部内容区错开（同 1.7.7 / 1.7.8），两者都需要真实 CE 1.20.5 DOM 几何，本机无源文件。

## 17. 1.8.1：CE「模组作弊」面板整块交还原版（2026-12-04）

用户反馈：✖ 依然关不掉、页签/内容重叠错位、灯台主题不该套到 CE 面板上。验收要求「直接看原版怎么处理，别让 UI 接管这个逻辑」。

### 17.1 三个可见症状的根因（源码取证）

- **✖ 不可见**：原版 \#customOverlayTitle\ 没有 \position:relative\，\.customOverlayClose\（\position:absolute; right:12px; width/height:24px\）的包含块是 \.customOverlay\。灯台 1.7.10 起给标题层加 \position:relative\ + \overflow:hidden\ + \white-space:nowrap\，✖ 被裁进标题栏并被页签挤出可视区；同时 44×44 / \right:32px\ 的 inline 触控区又把标题右端 88px 让掉。
- **面板从屏幕中段起画、右缘溢出**：窄屏 \@media <=870px\ 原版把 \.customOverlay{left:-17.6em}\ 配 \#customOverlayContainer{width:calc(100% - 17.6em)}\ 互补贴满；灯台 1.7.10 的 CE 排除写成 \:has(>CE…)\ 直接子，而 CE 节点实际在 \#customOverlayTitle\ / \#customOverlayContent\ 内层 → 匹配失败 → 普通弹层的 flex + \width:min(920px,…)\ 套到 CE 上，几何崩。
- **页签折两行 / 胶囊化**：\#overlayTabs button\ 被灯台统一改成 \order-radius:999px\ / \min-height:40px\ / \ont-size:12px\，\#overlayTabs\ 被 \lex-wrap:wrap; gap:6px\，CE 自己的 \lex-wrap:nowrap\ 与 \.CEtab\ 布局被覆盖。

### 17.2 修法（让位，不改原版逻辑）

- **CSS 排除改为属性 + 直接子**：\#customOverlay:not([data-mln-ce="1"])\、\#customOverlayContent:not([data-mln-ce-content="1"])\，不再用后代 \:has()\（D3/A8 仍守）。
- **CE 专属几何只兜视口**：\#customOverlayContainer[data-mln-ce-host="1"]{position:fixed; inset:0; width/height:100%}\；\#customOverlay[data-mln-ce="1"]{position:fixed; inset:8px; width/height:auto; display:block}\。删除 \left:-17.6em\ 补丁。
- **标题/页签/✖/按钮/传送列表全部停写**：删掉 \syncCeClose\ 的 44×44 inline、\
ormalizeCheatLayout\ 的宽度/背景/页签/渐隐/地点重排 165+90+17 行；\isCePanelActive\ 放宽为「页签存在 或 弹层内任一 CE 节点」。
- **关闭逻辑保留**：\.customOverlayClose\ 仍认，\closeCePanel\ 仍能在原 handler 抛错时 DOM 兜底。

### 17.3 验证

- 全量 **410/410 PASS**（20 文件）；\erify.ps1\ 四关 PASS（版本六源 1.8.1 / 宿主探针 / 防漂移 / 指纹）。
- \	ests/ce_overlay_mobile_probe.mjs\（Edge headless，360/390/516 三档）：overlay 8..width-8、content 不窄、tabs 不超宽、numberStepper 32×32；新增断言 \	itle.position === "static"\、\	itle.paddingRight !== "88px"\、页签不再 40px/999px —— 确认灯台标题与页签规则不再命中 CE。
- 契约测试同步改写：A19 从「必须被接管」改为「必须可关闭 + CE 标题层不得被命中」；1.1.9 / 1.1.18 / CE 页签 / 传送页 / numberStepper 全部改为「不得写 inline」。

### 17.4 1.8.2 补漏：CE 面板的灯台配色与材质清零（2026-12-04）

1.8.1 只让出了外壳，复查发现仍有四类规则会命中 CE：

1. `#customOverlay` / `#customOverlayContent` 的 rgba + 纹理兜底（旧 WebView 无 `:has()` 时走的那份）没带 CE 排除；
2. `.CEbuttonBar` 仍被写入灯台底色与 `--mln-overlay-texture`；
3. `.dol-shadow` / `.CEDISPLAY_setting` / `#CE_settingsDiv` 仍套主题边框、文字色与遮罩色；
4. 纸灯 / 绿茵 / 星空的 `#customOverlay` 底色与赛博朋克 `#overlayTabs button` 规则缺 `data-mln-ce` 排除。

修法：上述规则全部补 `:not([data-mln-ce="1"])` / `:not([data-mln-ce-content="1"])`；`.CEbuttonBar` 只留 `flex-wrap:nowrap` + 横向滚动；`.dol-shadow` 只留 6px 模糊降载。验证：**410/410 PASS**（20 文件）、`ce_overlay_mobile_probe` 3/3 PASS。
### 17.5 1.8.3：换场景后页签失效与「退不出去」（2026-12-04）

真游戏取证（Windows / Edge headless / Neo-1.0.4 + CE 0.5.12.13 包）：`titleCheats` 打开时执行 `Engine.play("Forest")`，SugarCube 重置 `T`，`T.tab` 变 undefined，标题与页签仍留在 DOM；点「外观」等页签即报
`0.5.12.13 出错 (:: Shopping Centre): <<toggleTab>>: errors within widget code (<<run>>: bad evaluation: TypeError: Cannot read properties of undefined (reading 'toggle'))`
——与用户截图逐字一致。页签按钮的 `<<toggleTab>>` 在点击时才读 `T.tab`，旧 passage 创建的按钮在新 passage 全部失效。

另：秋枫白桦框架在 `titleCheats` 尾部追加第 6 个页签「模组作弊」；灯台把 `.customOverlayClose` 放大到 44×44（原版 24×24），页签条一长就压到 ✖，点击落到页签而不是关闭键。

修法：
1. `passagestart`（原生事件 + jQuery `:passagestart.mlnCe`）收起 `data-overlay="cheats"` / `data-mln-ce="1"` / 含 `#cheat_extended_options` 的弹层，并撤掉 `data-mln-ce` 让位标记；
2. 捕获阶段发现 `#overlayTabs button` 被按时 `T.tab` 缺失，按当前 DOM 重建 `window.Tab("overlayTabs","tab-selected")`；
3. `.customOverlayClose` 加 `z-index:5`；关闭后的合成 click 在 `!ceOverlayOpen()` 分支直接掐断；
4. `syncCeClose` 的按钮级 `close()` 在 `!stillVisible` 时补 `restoreCeStyle()`。

验证：新增 2 条 `native.test.js`（过场景收起、T.tab 重建），全量 **412/412 PASS**；真游戏探针复跑：`Engine.play("Forest")` 后 overlay `hidden` / host `hidden` / `data-mln-ce` 撤掉，点 ✖ 正常收起，页签点击不再出现 `undefined.toggle`。
### 17.6 1.8.4：原版作弊页 ✖ 的按钮级关闭（2026-12-04）

真机录屏复核（720×1570 / 14.33s）：打开的是**原版 `titleCheats` 弹层**（顶栏「状态 / 外观 / NPC / 传送 / 其它 / 模组作弊」），不是 CE 的 `CEcheatMenu`；右上 ✖ 是灯台放大后的 `.customOverlayClose`（44×44、right:6），点按时只变蓝、面板不动、无报错框。说明文档级 capture 在用户 WebView 上没有接住这一下，而原版 ✖ 只有 inline `onclick="closeOverlay()"`；`closeOverlay()` 首句 `wikifier("journalNotesTextareaSave")` 抛错后，`addClass("hidden")` 永远到不了。

修法：
1. `syncCeClose` 的候选选择器补 `.customOverlayClose`，不再只认 `.CE-close-btn`；
2. `normalizeCheatLayout` 在 CE 早退**之前**，对任何 `data-overlay="cheats"` / `data-mln-ce="1"` / 含 `#cheat_extended_options` 的弹层调用 `syncCeClose`，原版入口也会绑；
3. 按钮自己绑 `pointerdown` / `touchstart` / `click`，不再依赖文档级 capture；`touchstart` 用 `{passive:false}`，旧 WebView 回退 `true`；
4. 摘掉 inline `onclick` **属性**（只清 property 不够，属性 handler 会在同一元素上再跑一次）；
5. `closeCePanel` 按事件对象去重（`state.ceCloseEvent`），同一次点按只走一条链路、只调一次 `closeOverlay`；原版 ✖ 不保留 inline handler，CE `.CE-close-btn` 仍优先走 CE 原 handler。

验证：新增 1 条 `native.test.js`（原版 ✖ 按钮级绑定 + touchstart 关闭），全量 **413/413 PASS**；真游戏探针 `_probe17.cjs`：原版 `data-mln-ce="1"` 形态 `bound:true / onclick:null / attr:null`，点 ✖ 后 `hidden`、`closeCalls:1`；CE `CEcheatMenu` 点 `.CE-close-btn` 后同样 `hidden`、`closeCalls:1`，两轮 0 pageerror。

### 17.7 1.8.5：关闭回归 1.7.0 + CE 原版外观守住（2026-12-04）

用户复核「还是没法」，并给出回归基线：**1.7.0 正常，1.7.7 适配 CE 后出现，连续多版未修好**。取证：
1. `git log -S'customOverlayClose' -- src/maplelantern-native.js`：1.7.14 `4890781` 首次在 JS 碰 `.customOverlayClose`；1.7.7 `cc29cd1` 首次引入 `installCeCloseGuard` / 右上角 110×110 兜底；1.7.0 完全不碰关闭键。
2. 1.7.0 的 `.customOverlayClose` 已是 44×44（CSS），关闭完全交给原版 inline `onclick="closeOverlay()"`，用户证言该路径正常。
3. 1.7.7 起 capture 阶段 `preventDefault` / `stopPropagation` 截断原生 click；1.7.14 起 `ceCloseButton` 直接认 `.customOverlayClose`，原生路径被替换。兜底只藏 `#customOverlay`，若面板是 CE 菜单或原生处理被截断，就表现为「点 ✖ 只变蓝、面板不动」。
4. 外观边界：1.8.2 已把 CE 的底色/纹理/边框/按钮/页签交还原版，靠 `data-mln-ce` / `data-mln-ce-content` 与直接子 `:has()` 排除。1.8.5 不能为了「恢复原版结构」把带 CE 内容的 `titleCheats` 判成纯原版页，否则 CE 深色面板会重新染回灯台米色。

修法：
1. 删除 `ceCloseButton` / `isTopRightCornerTap` / `closeCePanel` / `onCeClosePointer` / `onCeCloseKey` / `syncCeClose`；不再 `preventDefault`、`stopPropagation`、摘 inline、绑按钮级 handler。
2. `installCeCloseGuard` 只保留：capture 补 `T.tab`（`pointerdown`/`click`）与清系统返回键残留抬层标记；冒泡 `click` 命中 `.CE-close-btn` / `.customOverlayClose` 后**异步**检查，只有 overlay/容器/CE 菜单仍可见才 `hideCeLayers()`（同时收 `#cheat_extended_options`）。
3. `isOriginalCheatOverlay()`：`data-overlay="cheats"` + `#overlayTabs` + **不含任何 CE 节点**才返回 true；一旦出现 `#cheat_extended_options` / `#CE_settingsDiv` / `.CEtab` / `.CEbuttonBar` / `.CEDISPLAY` / `#mce-root`，`isCePanelActive` / `overlayHasCe` 继续按 CE 面板处理，写 `data-mln-ce*`，CE 外观原样保留。
4. 版本六源与测试字面量 `1.8.4` / `1\.8\.4` 全部升 1.8.5；`src\README.md` 打包条目同步，必须重打包。

验证：
- 全量 **416/416 PASS**（20 文件）；`native.test.js` 78 条，覆盖「原生 inline 保留」「CE onclick 保留」「普通页签不触发兜底」「纯原版页不标 CE」「嵌 CE 内容仍按 CE 面板让位」「系统返回键残留标记清理」。
- 真游戏探针（`ml-ce-repro`，360×800 / Edge headless）：原生 `data-overlay="cheats"` + `#overlayTabs` + `#CE_settingsDiv` 形态 `data-mln-ce="1"`、24px CE 原版 ✖ 保留 inline、点后 `hidden`、`closeCalls=1`、0 pageerror；纯原版形态 `data-mln-ce=null`；CE `CEcheatMenu` 形态点 `.CE-close-btn` 后 `hidden`、`mlnCe` 清空。
- 外观 A/B（1.7.0 vs 1.8.5，同一原版页）：`#customOverlay` 底色与纹理、`#customOverlayContent`、`#overlayTabs button` 的底色/文字/圆角/高度/字号逐项一致；1.8.5 只多出 1.8.2 已确认的容器壳（1px 边、8px 圆角、阴影）。

### 17.8 1.8.6：关闭键被事件链截断时的 window 捕获兜底（2026-12-05）

用户复报「又出现没法关闭」。1.8.5 的兜底只在 `document` 冒泡阶段；如果 CE 或宿主在 `document` 捕获阶段 `stopImmediatePropagation()`，事件走不到 ✖，原生 inline 不执行；若只因 `closeOverlay()` 抛错，冒泡兜底也不会被调用。另一种是 WebView 在 pointerdown/touchstart 被 `preventDefault` 后不再派发 click。

修法：
1. `window` 捕获 `click` → `onCeCloseSignal`：只判断 `ceCloseTarget(ev)` 并排一拍，绝不 `preventDefault` / `stopPropagation`；
2. 原生 handler 仍先执行；`onCeCloseClick` 在冒泡阶段同步撤抬层/让位标记，再排兜底；
3. `pointerup` / `touchend` 捕获 → `onCeCloseRelease`：click 被吞时留 120ms，仍按 DOM 实际可见性收层；
4. `settleCeClose()` 用 computed `display` 判层是否还开着（不能只信 `hidden` 类），仍开着才 `hideCeLayers()`；已经关干净只 `restoreCeStyle()`；
5. 卸载时清 `ceCloseTimer`，避免旧监听在新一轮重绑后误关。

验证：
- 全量 **418/418 PASS**（20 文件）；`native.test.js` 81 条，新增「document 捕获 stopImmediatePropagation 后 window 仍兜底」「click 被吞时 pointerup 兜底」。
- 真游戏探针 `_probe21.cjs`（360×800）：装 1.8.6，打开原版 `titleCheats` + `#CE_settingsDiv`，在 `document` 捕获注册 `stopImmediatePropagation` 后点 ✖，`closeOverlay` 调用 0 次，overlay/容器仍 `hidden`，`data-mln-ce` 清空，0 pageerror。
- 对照 `_probe17` / `_probe20`：无拦截时 360/390/516 三档原生 handler 各 1 次、面板 `hidden`；CE 原版外观 `data-mln-ce=1` 不变。

### 17.9 1.8.7：模组作弊页换页后不再翻回灯台（2026-12-05）

用户三张截图给出关键对照：同样打开「模组作弊」，原版深色页可以关；切到灯台主题样式、面板变大后关不掉。差别不在点击链路，而在面板归属被内容换页翻转。

真因链：
1. 原版 `titleCheats` 只有五个页签；秋枫白桦在末尾注入第六个「模组作弊」页签，点击执行 `<<replace #cheatsShown>><<maplebirchCheats>>`，把内容区整块换掉；
2. CE 的 `#cheat_extended_options` / `#CE_settingsDiv` 跟着被移除，`isOriginalCheatOverlay()` 从 false 翻成 true；
3. `isCePanelActive()` 随即 false，`normalizeCheatLayout()` 走 `restoreCeStyle()` 早退，撤掉 `data-mln-ce` / `data-mln-ce-content` / `data-mln-ce-host`；
4. 灯台 CSS 的 `#customOverlay:not([data-mln-ce="1"])` 规则重新命中标题层、页签与 `.customOverlayClose`，面板变回灯台几何，右上 ✖ 的触控区被改写。

修法：
1. 新增 `hasExtendedCheatTabs()`：`#overlayTabs` 去掉移动端 Close 按钮后页签数超过原版五个，或出现「模组作弊 / mods cheats」标签，即判定为第三方扩展；
2. `isOriginalCheatOverlay()` 先排第三方页签，再排 CE 节点；六页签页面不再因内容里暂时没有 CE 节点而判回原版；
3. `isCePanelActive()` 在 `tabs` 缺失时也认第三方页签，继续标 `data-mln-ce`；
4. `overlayHasCe()` 同步认第三方页签，CE 打开时容器不被搬去 body。

验证：
- 全量 **420/420 PASS**（20 文件）；`native.test.js` 83 条，新增「六页签 + CE 节点被换掉后仍保持 CE 面板」和「五页签 + Close 按钮不算第六页签」。
- 真游戏探针 `_probe23.cjs`（360×800）：装 1.8.7，打开原版六页签作弊页，初始 `mlnCe=1`；点「模组作弊」换页后仍 `mlnCe=1`，关闭键 24×24 / top 41 / right 12，点后 `hidden`、`closeOverlay` 1 次、0 pageerror。
- `_probe24.cjs`：手工移除内容区全部 CE 节点模拟最坏时序，`mlnCe` 仍为 1，关闭键保持 24×24 可点，点后 `hidden`、`closeOverlay` 1 次。

### 17.10 1.8.8：家具店 / 墙纸店同根因补漏（2026-12-05）

用户追问玩具店之外还有没有同样的问题。源码取证：游戏全文 `.shopBlock` 只有 4 处，分别落在 `#paperContainer`（2 处）、`#furnitureContainer`（1 处）、`#toyContainer`（1 处）；三处都是「图标 名称 | 价格 / 拿取链接」的同一行结构，1.8.5 只还原了 `#toyContainer`。

真页面复现（1.8.5 + 汉化，393×820）：家具店价格键被撑成 295×44 的深色卡片，商品行高 88px；墙纸店同样 295×44 / 88px。点击仍能扣款，说明购买逻辑没坏，坏的是行内键的几何。

修法：CSS 商店行规则从单一 `#toyContainer .shopBlock` 扩到 `#toyContainer` / `#furnitureContainer` / `#paperContainer`，统一把 `.shopBlock a.macro-link` 还原为 `display:inline`、`width:auto`、`min-height:0`，去掉边框、背景、阴影与位移，并覆盖 `:hover` / `:active`。JS 侧原有 `.shopBlock` 排除不变。

验证：
- 全量 **452/452 PASS**（含 `toy-shop-card.test.js` 3 条：玩具店、家具/墙纸 DOM、三容器 CSS）。
- 真游戏探针（1.8.8 + 汉化，393×820）：玩具行高 36 / 链接 30×19，money 100000→96000，toys 0→1；家具行高 36 / 链接 48×19，money 1000000→832000；墙纸行高 36 / 链接 39×19，money 1000000→986500；均 0 pageerror。
- 同一 CSS 在 360 / 1280 复验家具与墙纸购买成功；成人用品店 `Buy and wear` 未受影响。

### 17.11 1.8.9：“妙趣屋”玩具店异步网格空容器被正文卡片收尾删掉（2026-12-05）

贴吧反馈的“科学老师开的妙趣屋那个玩具店”不是购物中心玩具店，而是成人用品店的玩具区 `Adult Shop Menu`：该页霓虹标题 `Sex Toys` 在汉化后显示为“妙趣屋”。

源码取证：`Adult Shop Menu` 先输出空的 `#sexShopMenuContainer`，随后 `<<run window.sexShopGridInit()>>` 在 jQuery ready 后异步塞入 `.ssm_item`。正文选项卡片开启时，`tidyGroupGaps` 会清理 `.ml-option-group` 前后的空 `DIV`，把这个尚未填充的宿主连同 `#ssmDescPillContainer` 一起当空行删掉；网格初始化找不到容器，页面只剩“离开”，表现就是“无法购买玩具”。关闭正文选项卡片时不跑该收尾，12 个商品正常出现，进一步锁定因果关系。

修法：`tidyGroupGaps` 与 `adoptOrphanIcons` 的 `emptyBlock` 统一保留带 `id` 的宿主容器，并显式保留 `.ssm_gridContainer` / `.ssm_gridDescContainer`；空行清理不再碰 JS 稍后填充的槽位。

验证：
- 新增 `tests/sex-shop-grid.test.js`：先红（容器被删）后绿；全量 **453/453 PASS**。
- 真游戏探针（1.8.9 包 + 汉化，正文选项卡片开启）：393 / 360 / 1280 三档均 12 个 `.ssm_item`，点商品后“购买”可点，money 100000→95000，0 pageerror。
- 同一页面关闭正文选项卡片对照组同样 12 个商品，购买成功；证明修复只补宿主保留，不改变商店原逻辑。
- 当前已升版 **1.8.9** 并重打包；1.8.8 的发布资产保持原样，1.8.9 尚未发布。

### 17.12 1.8.10：战斗 UI 四条回归收口（2026-12-06）

贴吧反馈：战斗中嘴 / 胸 / 臀图层消失；长选项把美化布局撑宽，切行动模式后恢复；悬浮球拖到屏幕外后再切回原版布局会消失；变宽状态下打开灯台面板会被横向拉伸。

取证与修法：
- 战斗顶部预览：真实结构是 `.combat-close-mouth/chest/penis/vagina/arse` 里的 64×64 `<canvas>`，由 `<<selectmodel>>`/`<<animatemodel>>` 生成；正文里唯一的 `img.layer-sexmouth` 在错误调试页，不是战斗预览。通用 `<img>` 规则本来就不命中 canvas。此前“`#divsex` 是 512 `img.layer-*`”的判断是误判；`.layer-*` 例外仅保留作旧版/调试图层兜底，不能算嘴/胸/臀修复依据。Chromium 夹具：5 个预览 canvas 保持 64×64。
- 行动选项：截图确认顶部三档行动模式切换；`#listContainer` 内的 `radioControl` 被 `markRadioGroup` 强制双列，原版是单列。`markRadioGroup` 对 `#listContainer` 直接返回，只保留 `data-ml-radio-row` 卡片，不写 grid；`packIconOptions`/`adoptOrphanIcons` 与 `markPassages` 的链接标记循环也跳过 `#listContainer`，动作图标/链接不再被搬进正文卡片；长动作名不再撑宽。
- 原生食品列表：厨房/农产品/集市共用 `#itemList`，与 `.food_ui` 同一类原版排版；`packIconOptions`/`adoptOrphanIcons` 与 `markPassages` 的链接标记循环一并跳过，避免列表项被投影成整宽选项卡。`.passage #search` 的 `nowrap` 覆盖没有 `.food_ui` 外层的 `produceDisplay`。
- 悬浮球：`applyPassage()` 补 `placeOrb()`；`openPanel()` 先 `applyLayout()`；`computeSheet()` 改用本地视口，150% 缩放不再误判桌面浮层。

验证：
- 新增 / 更新回归：`dom` 3、`native-grid` 2、`dolsmartphone-compat` 1、`feedback-184` 6；全量 **470/470 PASS**。
- CSS 294,899 B（Windows CRLF；LF 288,485 B）/ 契约上限 294,912 B；版本升 1.8.10；图库保持 1.7.0；未发布。

### 17.13 图库 1.9.9：121 张背景按可见区重绘，前景维持边缘带并修 4 张越界（2026-12-10）

问题：1.9.7 的背景是整帧满幅构图，游戏 `#img` 视口只露 `x=32..247`、`y=0..191`，两侧各被裁 32px、底部裁 64px，画面主体常被切边；此前 1.9.8 用“把图裁成 216×192”解决，被否掉并 `revert`（`e0de047`）。

口径：画布仍是 `512×256`（双帧各 256×256），内容只画在每帧 `x=32..247 / y=0..193`（216×194），外围与底部 `y=194..255` 全透明。

重绘流程（逐张 `image_edit` 出图，不裁切、不量化）：
- 参考图取 `git show HEAD:` 的原图左帧 256×256，生成 864×776；
- `tools/redraw-content.py` 裁掉生成图四周留白、按 216:194 居中裁比例、LANCZOS 降到 216×194、饱和 1.08 / 对比 1.05，贴到帧内 `(32,0)`，复制成双帧；
- `tools/check-redraw.py` 用可见区 `corr ≥ 0.15 / hue < 0.13 / luma < 0.12` 做报警，数值只作提示，每批仍拼对照图肉眼复核；抓到的变景（室内改洞穴、水面改水下、丢棕榈/公寓、车厢改街景等）全部重跑。

结果：121 张背景全部重绘完成，`validate_background.py` 121/121 PASS；全彩 1× 图因此 `colors` 上万，`--strict-palette` 的 64 色门禁只作提示，不再当失败条件。

前景：121 张逐张量 alpha bbox，全部已落在 `x=32..85` / `x=238..247`（`validate_foreground.py` 的边缘带口径），本来就不存在满幅裁边问题，故保留原画；另修 4 张内容落在 `y=194..255` / `x=0..31` 因而在游戏里永远不可见的文件（`lake_rock`、`nightingale`、`soup_kitchen`、`starfish`），按 bbox 等比缩放进左带、底部对齐，`tools/fit-foreground.py`。

验证：前景 121/121 PASS；全量 **501/501 PASS**；图库包 1.9.9 为 244 条目 / 242 图 / 14,648,040 B，sha256 `8899fad06855a9a963884863dd91d11645b90430d8c78a45a6816747b4d24803`。未发布。

### 17.14 图库 1.9.10：242 张硬边化，解决手机 3× 放大后“发糊”（2026-12-10）

现象：手机上布景与前景看起来发糊，人物像素却很锐。

取证：游戏本体 CSS 已经对 `img, canvas` 设了 `image-rendering: pixelated`（`Degrees of Lewdity.html` L12419–12424），`#img` 视口 216×192、子元素 `left:-32px`（L14335–14346）。手机上 DPR 3，216 宽的图会被最近邻放大 3 倍；截图里人物是整齐的 3×3 色块，背景却在块内出现渐变，说明素材本身带大量抗锯齿中间色（3 万级 unique colors），最近邻放大后仍读作“软”。

处理：`tools/harden-pixelart.py`，逐帧 3×3 中值 → USM(1.2 / 140%) → 6bit（64 级/通道）色阶；不降分辨率、不改 alpha、不换构图。242 张全过一遍后 unique colors 从 3 万级降到 1.4–1.6 万级，文件从 21.5 MB（1.9.7）压到 10.0 MB。

界面侧：`src/deco.css` 给 `.ml-deco-thumb-img` / `.ml-deco-pick-thumb` / `.ml-deco-hero-img` 补 `image-rendering: pixelated`，布景面板里的预览不再被浏览器插值糊掉。

验证：背景 121/121 PASS、前景 121/121 PASS、全量 **501/501 PASS**；图库包 1.9.10 为 244 条目 / 242 图 / 10,054,094 B，sha256 `e782a5dd0cb289d0bf160c00bc16d1801d82ab85ede3aa6daef66f1998eb0a60`。未发布。

### 17.15 图库 1.9.11：撤掉硬边化，回到 1.9.9 画风 + 全局降饱和（2026-12-10）

结论：1.9.10 的中值硬边化被否（"更加模糊了"），此后试的两条 AI 硬边路线也全部被否，最终采纳"1.9.9 原样 + 饱和度 ×0.92"。

被否的三条路线与证据：
1. **中值 + USM + 6bit**（1.9.10）：3×3 中值吃掉 1px 细节，DPR3 下反而更糊；unique colors 3 万→1.4 万，包体 21.5→10.05 MB。
2. **AI 硬边重画 + 10:1 最近邻**：色块边界确实硬，但平涂把中景并成大色块，用户判"像素块太大"。
3. **AI 细密重画 + 两段式众数降采样**（2160 → BOX 432 → 2:1 众数，混 20% LANCZOS、gamma 0.93、饱和 0.92）：锐度与细节都优于前两条，仍被判"这样并不好"。

最终口径：`git checkout a3a3797 -- imagepack/img/decorations/ml`（回到 1.9.9 的 242 张），再对 121 张背景执行 `tools/desaturate.py --factor 0.92`——只改 RGB 饱和度，alpha 逐像素校验不变（`desaturate.py` 内置 `ImageChops.difference` 断言），不缩放、不重采样、不量化。

版本策略：图库包 1.9.11 独立于本体 1.9.10。依赖下限写 `>=1.9.10`（需要的是带 `image-rendering: pixelated` 补丁的本体），不再是"必须等于图库版本"；`tools/version-check.js` 改为校验"图库依赖下限 ≤ 本体版本"，避免图库版本号反压本体、让老本体装不上。

验证：背景 121/121 PASS、口径 216×194 不变；图库包 1.9.11 为 244 条目 / 242 图 / 14,627,027 B，sha256 `26f99869bc60e2d9990ac4766796fa57fc1e41a0c7444be0839c342ff8f916c1`。

经验：素材本身是"软像素"（3 万级中间色）时，任何后处理都是在"糊"和"块"之间做取舍；要根本解决只能提高画布像素密度（2×/3× 素材 + CSS 锁显示尺寸），代价是包体 14.6 MB → 约 35/70 MB，目前未采纳。

### 17.16 本体 1.9.12：弹层关闭链改成自愈（2026-12-10）

现象：原版作弊页关掉后，再开属性/社交，✕ 与面板外暗区都关不掉，也不报错。

取证（真实 0.5.13.8 + 灯台 src 注入 chromium）：
1. 原版 `closeOverlay()` 只有一条直线：`wikifier → updateOptions → T.buttons.reset() → $("#customOverlay").addClass("hidden").parent().addClass("hidden") → trigger(:oncloseoverlay) → delete T.currentOverlay/V.tempDisable`。任何一步抛错或空转，面板就停在原地，之后再点只会重复同一条路。
2. `T.buttons` 是 passage 渲染时新建的 `Tab`；换 passage 后若被清掉，`T.buttons.reset()` 是唯一可能 undefined 的一步。
3. 灯台原有兜底只认「关闭键或它的矩形」（`ceCloseTarget`），背景点击走的是 `#customOverlayContainer onclick="closeOverlay()"`，一条都不覆盖 —— 这就是「点暗区也关不掉」的代码解释。
4. 另有一类静默失败：`$("#customOverlay")` 只命中第一份；同 id 出现第二份残留时，原生关的是不可见的那份，用户看到的面板纹丝不动。

本版改法（都不改原生调用顺序，先让原版跑，跑不动才接管）：
- `ensureOverlayButtons()`：`T` 在、`buttons` 缺失或没有 `.reset` 时补一个空 Tab；
- 包装全局 `closeOverlay`：抛错收口、跑完没关层也收口；
- 关闭意图扩到「关闭键 + 面板外暗区」（`isCloseIntent`）；
- `hideCeLayers/clearHardHidden/settleCeClose` 按 `querySelectorAll` 处理同 id 多节点；
- 失败原因记到 `MapleLanternNative.lastCloseError()`，正常开层即清空。

验证：新增 `tests/feedback-close-backdrop.test.js` 7 项（抛错/缺 T.buttons/空函数/正常关闭/异常后重开/同 id 第二份/关着时刷新）；全量 508 项 PASS；真实页面走「作弊开关 → 属性开关 → 社交开关」「手机页签条 Close」「同 id 第二份」三条路径均正常收层，且重开可见。

经验：这类"点了没反应"优先怀疑「原生那条链没跑完」，而不是灯台自己的控件；兜底要按"用户可感知结果"（层是否还看得见）判定，不能只看类名或只认某个按钮的矩形。

发布（2026-12-10）：`main` 推到 GitHub，Release `v1.9.12` 挂双附件——`MapleLantern-1.9.12.mod.zip`（299,618 B / 21 条目 / sha256 `cc32533149e8f677137ab5b607cf35f5f53ddb92b21143bf83828bd697d3a097`）与 `MapleLantern-ImagePack-1.9.11.mod.zip`（14,627,027 B / 244 条目 / sha256 `26f99869bc60e2d9990ac4766796fa57fc1e41a0c7444be0839c342ff8f916c1`）。远端 `main` 树 = 本地 1.9.12 树 `d2b7442`；本地 1.9.0 之后的 26 个提交此前从未推送，本次与 Windows 侧 1.9.1–1.9.4 历史在 `05171f8` 处分叉后合并（`a086fba`，保留 1.9.12 的树）。

### 17.17 本体 1.9.13：QQ 群手机端四条反馈（2026-12-11）

反馈原文（繁中，随截图）：① 時間顯示上有點不完全 ② 狀態欄數字會和狀態條重疊 ③ 戰鬥時文字會重疊 ④ 正文最小只能 80%，希望到 60%。

取证环境：真实 0.5.12.13 页面（headless chromium + CDP，`Emulation.setDeviceMetricsOverride 390×844×3`），把 `src/` 的 CSS/JS 以字符串注入，先点 `Start Game!` 再量几何。

- ① 根因确认：原版 `#style-module-clock` 给 `.clockContainer` 写了 `transform: scale(1.3)`。四格布局按 10px 钟面排版，视觉放大到 15.6px 后左溢 3.5px，格子的 `overflow: hidden` 正好切在钟面左缘（实测 `chip.left - clock.left = -3.5`）。修法：四格模式下 `.clockContainer` 复位 `transform: none / scale: 1` 并 `flex: 0 0 auto`。修后实测钟面距格左 5.3px，完全可见。
- ② 根因确认：状态卡读数用 `::after` 绝对定位，靠 `padding-right: 68/70px` 预留位置；`7244.44/10000` 实测宽 75.6–78.3px，超出的部分直接压在进度条上。修法：读数改成 grid 第三列（`max-content`），条宽让位。实测 250px 行宽下条右缘 152.4、读数左缘 161.7，重叠 0。
- ③ 未定位：截图里的战斗正文是两套不同措辞的句子叠在同一行（「興奮」/「熟練」），更像第三方战斗文本层叠字，而不是 `.passage` 的 line-height 问题（全库 72 条 line-height 规则已核对，最小 1.0 且只作用于图标/数字）。灯台不改 `.passage` 的 display/position。要复现需要言灵战斗的存档或录屏；本轮不猜着改。
- ④ 下限 80 → 60（`dossier-panel.js` 滑杆、`dossier-core.js` 的 `clampStep` / `pickNum`）。同时把 `--mlc-font-scale` 真正落到正文：`custom.css` 里 `.passage` 用 `calc(15px * var(--mlc-font-scale, 1))`，选项改 `1em` 继承，避免两处各乘一次变成平方（60% 会变 36%）。100% 时与旧版逐像素一致。

验证：`node --test tests/custom.test.js tests/contract.test.js` 124/124；全量 **509/509** PASS（290s）；`node tools/version-check.js` PASS 1.9.13；真实页面复测（同注入法）时钟左缘由 −3.5px 变为 +5.3px、状态读数重叠由 5.6px 变 0。

打包：云主机没有 pwsh，`pack.ps1` 跑不了，改用同口径 Python 重打（路径排序、固定 1980-01-01 时间戳、条目集合等于 `src`、回读校验、禁 `..` 与反斜杠）。产物 `MapleLantern-1.9.13.mod.zip`：21 条目 / 295,498 B / sha256 `0f493e32f5d38192f34fbe915713e1659d7012ece7b912a904e69995cca67b3e`。与 .NET `Optimal` 的压缩字节不同（同树 1.9.12 重打为 295,098 B vs 发布件 299,618 B），条目与清单一致，属压缩器差异。该 Python 包仅作临时占位，正式发布改用 Windows `pack.ps1` 产物（见下）。

发布（2026-12-11）：Windows 侧 `pack.ps1 -Force` 正式打包（verify 4/4 PASS、全量 509/509、110 文件 / 源码哈希 `b53eab842138249c` / 校验指纹 `64baa29a…`），产物 `MapleLantern-1.9.13.mod.zip` **21 条目 / 301,059 B / sha256 `9ba5279aec786caeb95226cc1ad7d02d69c9b339823767da9c77751fd8bdc858`**；Release `v1.9.13`（id 478437902）挂双附件：本体上述包 + `MapleLantern-ImagePack-1.9.11.mod.zip`（14,627,027 B / 244 条目 / sha256 `26f99869bc60e2d9990ac4766796fa57fc1e41a0c7444be0839c342ff8f916c1`，与 1.9.12 附件同包，下载回读一致）。<https://github.com/TXF182/MapleLantern/releases/tag/v1.9.13>

### 17.18 本体 1.9.14：手机端额外状态行与选项字号（2026-12-12）

反馈（QQ 群，附截图）：① 状态条压在文字上，图上「你很平静」被条压住；② 正文已经缩小，但正文里的选项卡还是原大小。

- ① 取证：截图里「你很平静」是控制句（原生 `You are confident.`），原生 0.5.12.13 的 `#statmeters` 只有 7 行、没有这一行；它来自汉化/功能模组插入的独立行（自带条、无读数）。1.9.13 只按 `#statmeters > div[id$="caption"]` 收行，这条不在名单里；标签列固定 46px，4 个汉字 15px 约 60px，直接压到条上。修法：`#statmeters > div:not([id$="caption"]):has(.meter, .rightMeter)` 按同一张卡排版（标签列 `minmax(54px,max-content)`、窄屏 46px、`max-width:46vw` + 省略、不设读数列）。390px 实测：标签右缘 75 / 条左缘 83，重叠 0。
- ② 取证：`src/maplelantern-native.css` 的选项卡规则写死 `font-size: 14px`，`.passage` 上的 `calc(15px * --mlc-font-scale)` 穿不进去；60% 时正文 9px、选项 14px。修法：改 `calc(14px * var(--mlc-font-scale, 1))`。修后 60% 实测正文 9px / 选项 8.4px。
- 顺带：标准状态行标签列改 `minmax(54px,max-content)`（窄屏 46px），读数加 `padding-left:4px`，满条时数字不贴条；`.condensed` 残留的 68px 右留白改 10px。
- 验证：新增 1.9.14 契约 4 条（额外行选择器 / 标签省略 / 读数 4px / 选项 calc）；`node tools/version-check.js` PASS 1.9.14；全量 **510/510** PASS；真实页面 390px 注入 CSS 实测（额外行 + 满条读数）。
发布（2026-12-12）：PC 工作副本从 1.9.12 脏树 `git stash -u` 备份后快进到 `bc848bd`；Windows 侧 `pack.ps1 -Release` 正式打包（verify 13 PASS / 2 已知 WARN，干净树 + tag 门禁通过），产物 `MapleLantern-1.9.14.mod.zip` **21 条目 / 301,563 B / sha256 `c910542eb8f9743621292029d37b9aed647bcee96667377dbbc84c0406d54434`**；Release `v1.9.14`（id 478558022）挂双附件：本体上述包 + `MapleLantern-ImagePack-1.9.11.mod.zip`（14,627,027 B / sha256 `26f99869bc60e2d9990ac4766796fa57fc1e41a0c7444be0839c342ff8f916c1`，与 1.9.13 同包）。<https://github.com/TXF182/MapleLantern/releases/tag/v1.9.14>



### 17.19 本体 1.9.15：宽屏状态卡右侧 32px 空带（2026-12-12）

反馈（QQ 群，1920×1440 屏幕照片）：状态卡右侧有一大条空，卡片右缘与侧栏滚动条对不齐，玩家用黄圈标出。

- 取证：照片里浅蓝竖条是 `#storyCaptionContent` 的滚动条，不是卡片边框；卡片右缘到竖条约 130px。按 3 倍 DPR 折合约 43 CSS px，正好等于 `#statmeters` 旧规则 `width: calc(100% - 32px)` 的 32px 预留 + 外层 8px 内边距 + 1px 边框。设备 CSS 宽约 640px（1920÷3），刚越过 632px 断点，落到了宽屏规则；≤632px 的手机断点本来就是 `width: 100%`，所以手机上不明显。
- 读数并没有左对齐：`#statmeters > div[id$="caption"]::after` 是 `text-align: right`，右缘统贴卡片内容边（`padding-right: 10px`），照片的透视让上排数字看起来更靠右；空带的主因是卡片本身少了 32px。
- 修法：`#statmeters` 的 `width` / `max-width` 从 `calc(100% - 32px)` 收到 `calc(100% - 10px)`——8px 给滚动条、2px 呼吸。宽屏卡片右缘到滚动条剩 10px，读数整体右移 22px；手机断点 100% 规则不动。
- 验证：`tests/contract.test.js` 新增 1.9.15 两条断言（宽屏 10px 预留 / 手机断点仍 100%）；`node tools/version-check.js` PASS 1.9.15；全量 **511/511 PASS**；真实页面 1920×1440 与 390×844 几何探针复核（卡片右缘、滚动条间距、无横向溢出）。

### 17.20 本体 1.9.16：QQ 群四类手机反馈（2026-12-12）

反馈（QQ 群，五张截图）：① 正文字号缩小后，正文选项卡文字变小但卡片仍高，选项之间显得空；② 战斗动作文字不跟随字号滑杆；③ 侧栏状态卡里醉酒 / 药物 / 致幻三行只剩条和数值，没有标签；④ CE 1.20.6 状态页的数值步进器上下过高，怀疑手机端。

- 取证方法：云主机 Chromium + Playwright 加载真实 DoL `0.5.12.13` 页面；把 1.9.15 的 `src` 现场压成临时 mod zip，用 `page.addInitScript` 注入 `modDataValueZipList`，在 `390×844 / DPR3` 视口启动游戏。先量 1.9.15 的 computed style，再换 1.9.16 源码复量；CE 1.20.6 未装进空白存档，按游戏原版 `.numberStepper` 源码、玩家截图命中链和合成 CE 子树复核，不冒充真机 CE。
- ① 1.9.15 实测：`--mlc-font-scale:.6` 时选项卡文字 8.4px，但卡片仍 `min-height:44px`、`padding:9px 12px`、`gap:10px`、`margin:4px 0`，高度 44px。修法：纵向几何随滑杆缩放，`min-height:calc(19px+25px*scale)`、`padding:calc(3px+6px*scale) calc(6px+6px*scale)`、`gap:calc(4px+6px*scale)`、`margin:calc(2px+2px*scale) 0`；100% 仍是 44px / 9×12px / 10px / 4px，60% 实测 34px / 6.6×9.6px / 7.6px / 3.2px。成组选项卡的外层卡、内层文字行和底纹模式同步缩放，避免只缩文字不缩卡。
- ② 1.9.15 实测：战斗 `label[data-ml-radio-row="1"]` 固定 13px，滑到 60% 仍是 13px；`#replaceAction > a` 与部位说明固定 12.5px。修法：三处分别改 `calc(13px*scale)`、`calc(12.5px*scale)`，动作标签的 `min-height` 同步改 `calc(19px+25px*scale)`；60% 实测 7.8px / 34px，100% 仍是 13px / 44px。
- ③ 1.9.15 实测：按游戏 `drunkcaption` / `druggedcaption` / `hallucinogencaption` 的真实结构注入三行，`showCaptionText=true` 时文案只在 `div:first-child > span` 里；灯台统一隐藏 span 的规则把整行标签抹掉，`display:none`，行内只剩条。修法：隐藏规则加 `:not(#drunkcaption):not(#druggedcaption):not(#hallucinogencaption)`，三行显式 `display:inline`；标签列本身有 `max-width:46vw` + 省略，长句不会压条。60% 实测三行标签可见，行高 27.8–28.8px。
- ④ 1.9.15 命中链：游戏原版 `.numberStepper` 固定宽 32px、零内边距、仅左分隔线；灯台通用 `#passages .passage > :not(#phone-wrapper) button` 给 CE 内容区的箭头按钮加了 `min-height:44px; padding:9px 14px`。CE 按钮被排除在“非 CE 按钮”规则之外，反而落进通用 44px，手机 DPR 放大后就是截图里的巨型箭头。修法：对 `#customOverlay #cheat_extended_options ~ *`、`#customOverlay #CE_settingsDiv`、`#customOverlay #mce-root`、`#mce-root` 下的 `.numberStepper` 恢复 32×32、零内边距、无圆角、仅左分隔线；通用 44px 正文按钮规则保留。
- 验证：`tests/contract.test.js` 新增 1.9.16 一条九断言（选项卡几何 / 成组卡 / 底纹模式 / 战斗字号与高度 / 切换胶囊 / 三行标签放回 / CE 步进器 / 44px 不误删）；`node --test tests/contract.test.js` 101/101 PASS；全量 `node tools/run-tests.js` **512/512 PASS**（291.3s）；`node tools/version-check.js` PASS 1.9.16；真实页面 390×844 复量如上。

### 17.21 本体 1.10.0 / 1.10.1：手机面板收口与配置导入修复（2026-12-13）

反馈承接：QQ 群截图指英文页签在手机面板互压、布景/设置按钮过小、外观组中英混排、设置页过长。1.10.0 用真实 DoL `0.5.12.13` + Chromium/Playwright 注入当前 mod zip 取证：390px 面板英文页签互相压字，379px 桌面面板同样；布景页 `Retry / Choose image / Clear / Import local image` 实测 30px，设置页 4 个“跟随中”26px；外观组英文界面残留中文；设置页约 8 屏高且无目录。修法：`fitTabs()` 按真实文字宽度切 4+3 两行；`@media (pointer: coarse)` 统一 44px 触控下限；`dossier-panel.js` 本地 zh/en 词典；设置页 sticky 四段目录；新增全量配置导出导入、一次性首次引导、身心趋势 sparkline / 五项阈值 / 快照导出。1.10.0 全量 **521/521 PASS**，真实页面 390/1280 复量通过。

1.10.0 复查又发现两个收尾缺陷，均用真实页面 + 配置导入/导出探针复现：

- **自定义外观导入不即时生效**：`importConfigText` 只把 `dossier.custom` 写进 `MapleLanternDossier.settings.v1`，没有调用 `MapleLanternCustom.setSettings` / `MapleLanternDossierTheme.apply`；导入后主题 jade、字号 130、语言 en 都变了，但 `--mln-accent` / `--mln-surface` 仍为空，颜色/纸面要刷新游戏才出现。
- **导入回执被重绘吞掉**：导入成功后 `renderActive()` 重建设置页，旧 `backupStatus` 节点被替换，`reader.onload` 仍写旧节点；状态停在“只恢复…”提示，玩家看不到成功回执。

1.10.1 修法：`src/render.js` 新增 `applyDossierConfig(custom)`，优先 `MapleLanternCustom.setSettings(next)`（写盘 + `Theme.apply`）；模块不在时写 localStorage 后调用 `MapleLanternDossierTheme.apply({ custom: next })`；`dossier:null` 用 `sanitizeCustom(null)` 清回默认外观。`importConfigText` 增加 `hasDossier` 判断，`dossier` 非对象且非 null 时拒绝；有 `dossier` 字段就调用 `applyDossierConfig`，导出的无外观配置也能清旧色。`downloadConfig()` 返回 `saveTextFile` 真实结果。`renderSettings` 备份区新增 `paintBackupStatus()`，每次查询重绘后的 `#ml-settings-backup p[role=status]` 新节点，成功/失败回执不再丢；导出走剪贴板兜底时显示“已复制配置 JSON”。

验证：`tests/polish-1100.test.js` 增至 10 条，真实 `FileReader` 导入配置断言 `--mln-accent=#ff0000`、`--mln-surface=#000000`、新状态节点出现“配置已导入”、字号 115 落盘；再导入 `dossier:null` 断言旧强调色撤掉。1.10.1 全量 **522/522 PASS**（298.3s）；`node tools/version-check.js` PASS 1.10.1。最终 PC 包用真实页面复量：导出 827 B / schema `maplelantern.config`；导入后 jade、字号 130、en，`--mln-accent=#ff0000`、`--mln-surface=#000000`，回执 “Config imported: base settings and custom appearance restored”，外观组 CJK 0；快照 1,716 B / schema `maplelantern.vitals-snapshot`；390→320 resize 后 body/client 306、无横向溢出。

打包（2026-12-13，**未发布**）：PC `pack.ps1` 本地包验证 4/4 PASS（全量 522/522、宿主装配 PASS、111 文件 / 源码哈希 `506eb319a6fa14ec`、指纹 `0f36c561732dc1928739b000350a3386018ebd8bc11c2050a14404d99b1388ba`）；产物 `MapleLantern-1.10.1.mod.zip` **21 条目 / 314,897 B / sha256 `d17c3700988e9587672528e437dd5c1def2ee0c18cc6a2ab4351227036ee6a61`**；无 tag、无 Release。

### 17.22 本体 2.0.0：Degrees of Lewdity 0.5.14.x（Quietus）适配（2026-12-16）

取证材料：本机官方无 ModLoader 单文件 `DoL-Project\game-05144\Degrees of Lewdity.html`（0.5.14.4 / Quietus / SugarCube 2.36.1 / 17,629 passages / 56,727,460 B / SHA256 `148B1165CE14647A2D26D7D752C810E27014BE2CC0ACBD7A746E92C351DFB1AC`）。用 Edge 159 无头 + CDP 注入 1.10.1 CSS/JS 复现，真实页面暴露以下问题并逐条修复：

- **商店分类不配对**：0.5.14 服装店首层的 `img.icon + a.macro-link` 直接挂在 `#clothingShop-div` 下；换 passage 时 MutationObserver 交来的脏根是祖先节点（如 `.passage`），`scopedNodes(dirty, shop, sel)` 因 `shop.contains(ancestor)` 为 false 整批跳过，首拍 `0` 个 `.ml-shop-cat` 且之后不再补。修法：`scopedNodes` 对 `r === root` / `root.contains(r)` 照旧，新增 `r.contains(root)` 时把扫描基准换成 `root` 整棵子树。
- **筛选菜单被裁**：`src/maplelantern-native.css` 通用 `details` 规则带 `overflow:hidden`，命中原版 `details.clothingFilterDropdown` 后，绝对定位的 `.clothingFilterMenu` 被裁掉。修法：在通用 details/radio 规则之后（战斗界面块之前）追加 0.5.14 覆盖，`details.clothingFilterDropdown` 设 `overflow:visible !important`、透明无边框；并给筛选摘要、面板按钮、清空按钮、搜索框、分页按钮、筛选面板/菜单、筛选分节/范围/色块逐项接主题；新规则不用 `:has()`。
- **筛选 radio 被误标设置卡**：`markRadioRows` 只跳过衣柜列表与手机岛，0.5.14 的 `.clothingFilterMenu/.clothingFilterPanel/#hairContainer/#hairGrid/.hairGrid` 内 radio label 被打成 44px 单选卡。修法：跳过选择器补齐这五类。
- **衣柜行 ⋯ 菜单消失**：`packWardrobeRows` 把 `.wardrobeMenuButton` 搬进 `.ml-ward-body`，但行未标菜单，且 `.wardrobe-action` 的 `padding:2px 4px !important` 覆盖了原版为 ⋯ 预留的 36px。修法：`packWardrobeRows` 检测 `.wardrobeMenuButton` 写 `data-ml-ward-has-menu="1"`，`unpackWardrobeRows` 清理；CSS 给带菜单行 `padding-right:34px !important`，菜单按钮与内部 `a` 固定 32×32、`min-height:0`。
- **衣柜固定行溢出**：0.5.14 `#wardrobeFixedRows` 的 `.wardrobeItem.wardrobe-action` 受原版 `min-width:200px` 与灯台 50% 宽叠加，两枚并排右侧被裁；改为 `width:100% !important`、`min-width:0`、内层链接整行 44px。
- **衣柜分类页签斜切**：0.5.14 分类栏移到 `.wardrobeTabsBlock .shop-category-tabs`（无 `#shopCategories` id），原 `skewX(-30deg)` 未被覆盖；补 44×44 格、去 transform、active 边框与浅色主题图标反相。
- **衣物套网格挤压**：新增 `#clothingSetGrid`/`.clothingSetCell`/拖拽柄/菜单按钮两列网格与主题底，按钮重置 38px 高；`#listoutfits #outfitName` 输入框整宽接主题。
- **空白衣柜消息**：0.5.14 以 `#wardrobeMessage` 替代 `#wardrobewear`，空消息节点仍含数十个空格导致 `:empty` 不命中；`markWardrobeMessage` 按去空白文本写 `data-ml-empty="1"`，CSS 同时隐藏 `:empty` 与该标记。
- **暖度指示图类名变更**：0.5.14 移除 `#warmthIndicator` / `#warmthIndicatorNew`，改为 `.warmth-indicator` 与 `.warmth-indicator-arrow`（原版 30px 大图 / `bottom:32px` 箭头）；灯台 16px 暖度条容器会裁切。CSS 补 `.warmth-indicator` 18×18 居中、`.warmth-indicator-arrow` 10×10 贴顶，测试补两条断言。

TDD：先建 `tests/ui-compat-0514.test.js` 7 条（初跑 0/7 PASS，补暖度类断言后 7/7 PASS）；既有测试版本断言同步到 2.0.0 与 `>=0.5.12.13 && <0.5.15.0`，CSS 体积门禁 306KB → 324KB（实测 331,534 B ≈ 323.8KB）。`node tools/version-check.js` PASS 2.0.0；`pwsh tools\verify.ps1` 全绿 **529/529 PASS**（40 测试文件 / 112 文件源码哈希 `0456ecdbbb024ea6` / 指纹 `3abe2b2b09599f0035055ac3225db2387ba31d112d5d5881ba751e5a4db3a826`；宿主探针首次因 `%TEMP%\moli_host_probe_8801` 残留损坏 profile 报 IndexedDB 格式错误，清理该临时 profile 后重跑 PASS）。

真实 0.5.14.4 页面复测（Edge 159 无头 + CDP 注入源码，390×844，无横向溢出）：

- 商店首层：`ml-shop-cat` 17 组；列表页筛选下拉 `overflow:visible`，菜单 210×280、`elementFromPoint` 命中菜单内部，面板 326×2090、底色 `rgb(11,16,32)`，搜索框高 38，分页按钮接主题；筛选面板/菜单内 `label[data-ml-radio-row]` 0 个。
- 衣柜：分类页签 12 格 44px、`transform:none`；固定行动作 3 枚均宽 326、右缘 374（视口 390）不溢出；衣物套 5 格两列 `160px 160px`、主题底 `rgb(11,16,32)`；衣物行 ⋯ 按钮 32×32、行 `padding-right:34px`、`scrollWidth=clientWidth=324`；`#wardrobeMessage` 标记 `data-ml-empty="1"` 且 `display:none`。
- 发型页：Filters `details.clothingFilterDropdown` `overflow:visible`，菜单 210×390 命中内部，`#hairContainer` 内误标 radio 0 个。
- 页面异常仅 1 条 `Event`，无模组基线页面同样复现，非灯台引入。
- 暖度条（2.0.0 收尾）：真实 0.5.14.4 页面注入 2.0.0 CSS 后，`.warmth-scale-container` 302×18 / `overflow:hidden`，`.warmth-indicator` 18×18 居中（`top:8px` / `translate(-50%,-50%)`），`.warmth-indicator-arrow` 10×10 贴顶（`top:-1px`），无新增页面异常。

地点覆盖：`ML_GAME=game-05144 ML_OLD_GAME=game-05138 node tools\location-coverage.js` → 原版地点 107、可达无图 0、未使用仅 `plains`；0.5.14.4 新增 passage 1,178 个，`addedMapped=0`、`addedUnmapped=1,178`，全部沿既有图链显示，图库保持 1.9.11 不升版不补键。

发布（2026-12-16）：PC `pack.ps1 -Force` 校验 13 PASS / 2 WARN / 0 FAIL（WARN 为 GameVersion 区间放宽与未声明 StoneFreeHost，同 1.10.1 既有口径）；主包 `MapleLantern-2.0.0.mod.zip` **21 条目 / 318,280 B / sha256 `4a23b59a3746fa9c45f6723f47c0818cfb9bf9b068fbe47a4879701da2764391`**，`check_ui_mod.py` 13 PASS / 2 WARN / 0 FAIL。已推 `main` 至 `667361f` 并建 tag `v2.0.0`；Release `v2.0.0`（id 484952222）挂双附件：本体上述包 + `MapleLantern-ImagePack-1.9.11.mod.zip`（14,627,027 B / sha256 `26f99869bc60e2d9990ac4766796fa57fc1e41a0c7444be0839c342ff8f916c1`，与 1.9.14 同包）；两资产 digest 与下载回读全等。<https://github.com/TXF182/MapleLantern/releases/tag/v2.0.0>

## 18. 主题调色与收尾（2.0.1，2026-12-18）

八套既有主题保留 id、名称、顺序、默认主题与版本号，只重调色板及相关 CSS 落点；同步到 `src/core.js`、`src/style.css`、`src/effects.css`、`src/ornaments.css`、`src/maplelantern-native.css`、`src/custom.css`、`src/ui-kit.css`、`src/render.js` 与预览卡。

| 主题 | 底色 | 主文字 | 强调 | 说明 |
|---|---|---|---|---|
| 赛博朋克 `cyberpunk` / `auto` 回退 | `#07111F` | `#E7F0FF` | `#5B8DEF` | 宝石蓝主光，冰青 `#5FD4D0` 与豆沙粉 `#E38FA8` 副光 |
| 琥珀 `amber` | `#100E0A` | `#F1E9D8` | `#E8C27A` | 暖金纸纤维 |
| 青瓷 `jade` | `#08211D` | `#E4F8F3` | `#5FE0C4` | 薄荷青釉面 |
| 星空 `star` | `#150F1C` | `#F0E9F8` | `#B68AEF` | 葡萄紫星云 |
| 雾港 `fog` | `#0B1A1C` | `#EDF4EE` | `#E8C27A` | 深湖青底配天湖金灯光 |
| 旧校舍 `school` | `#12140C` | `#ECEBD8` | `#A8B45A` | 橄榄绿粉笔与旧木 |
| 纸灯 `paper` | `#F7F1E5` | `#33291F` | `#AD3E65` | 椰奶白宣纸配樱花粉，语义色保留深墨 |
| 绿茵 `grass` | `#E6F2E2` | `#1F3327` | `#236A5D` | 薄荷青草场，暖白高光与青绿描边 |

- 可读性：`text` / `muted` / `faint` / `accent` / `jade` / `rose` / `danger` 对底色与 `accentInk` 对 `accent` 全部 ≥4.5:1；原生层按钮悬停底 `--mln-surface-3` 同样过线（赛博朋克压深至 `#142843`，纸灯提亮至 `#F2E9DA`）。复查补调：纸灯 `accent` 由 `#B1426A` 压深至 `#AD3E65`，使 `--ml-bg-soft` 上的强调文字达到 4.61:1（原 4.36:1）。
- 附带修复：青瓷与星空补齐 `--ml-line` / `--ml-line-strong` / `--ml-track`，避免继承根琥珀金线；通用分段选中态不再硬编码旧琥珀描边；`custom.css` / `ui-kit.css` / `render.js` 旧琥珀兜底同步到新色板；赛博朋克旧荧光青/洋红装饰与进度条统一降饱和为宝石蓝、冰青、豆沙粉；复查清除赛博朋克侧栏/弹层、旧校舍侧栏阴影、琥珀进度条与自动预览残留旧色值，并同步侧栏状态色描边。
- 验证：`node --test tests\*.test.js` 全量通过；`pwsh -NoProfile -File tools\verify.ps1` 通过；版本 2.0.1，已纳入 2.0.1 发布包。
- 发布（2026-12-18）：`node tools/version-check.js` PASS 2.0.1（六源 + 图库依赖 + 文档）；`tools\verify.ps1` 4/4 PASS（529/529、宿主 PASS、112 文件 / `fd21e45d2e685ca8` / stamp `7ed033d88eca1bb5846293c97a5cbb3200279f52c895c5596afd05998f1699cf`）；`pack.ps1 -Release` 13 PASS / 2 WARN / 0 FAIL，主包 `MapleLantern-2.0.1.mod.zip` **21 条目 / 318,398 B / sha256 `bcebce4380b9a0f306027a7f5175b07248106e4b8271e1306e08ad4653bd1b19`**。已推 `main` 至 `cf59c3a` 并建 tag `v2.0.1`；Release `v2.0.1`（id 487453439）挂双附件：本体上述包 + `MapleLantern-ImagePack-1.9.11.mod.zip`（14,627,027 B / sha256 `26f99869bc60e2d9990ac4766796fa57fc1e41a0c7444be0839c342ff8f916c1`，与 1.9.14 同包）；两资产 digest 与本地 SHA256 全等。<https://github.com/TXF182/MapleLantern/releases/tag/v2.0.1>

## 19. 2.0.2 作弊面板版式回归与主题改名（2026-12-18）

**现象**：纸灯主题手机 440 CSS px（880/DPR2）下打开七页签作弊面板，「状态 → 转化」区八行「设置/清除」挤成一段连体文字，数值步进器被放大成米色圆角大按钮、`|<` 箭头粘成 K 形；同一版式在 393 / 360 探针下正常，玩家机型却能复现。

**根因（逐条对应实测）**：

| # | 根因 | 证据 | 修法 |
|---|---|---|---|
| 1 | `markCheatSegments` 把 CE 的 `|` 分隔符误判为「分段控件」，给转化行加 `data-ml-seg` 并按分段样式排版 | 440px 下转化区 `[data-ml-seg]` 命中数 >0，原版为 0 | 只认 CE 自身容器，转化区不再进入分段分支 |
| 2 | 通用「44px 大按钮」规则命中 `numberStepper` 的两半，把 32px 分段控件撑成两个 44px 胶囊 | 440px 步进器 height 44 / 原版 32；`|<` 负边距叠成 K | 44px 规则改为 `:not(.numberStepper *)`，步进器回 32px |
| 3 | `packCheatSeparators` 把「设置/清除」之间的竖线当冗余空白一并隐藏，八行粘成一段 | 隐藏后文本流无分隔，与原版逐行失配 | 保留动作竖线，只折叠真正的重复分隔 |
| 4 | 作弊面板探针只测 393 / 360 两档，440 与 320 未覆盖，历史「PASS」为假绿 | 探针 `WIDTHS` 仅两档 | 改为 `[440, 393, 360, 320]`，三处循环统一吃 `WIDTHS` |
| 5 | 探针在页面里注入 `<style>` 后被正则提取写坏，读到的是残片 | 历史假 PASS | 提取正则修正 + 断言与浏览器实际计算样式比对 |
| 6 | CE 1.20.6 的 overlay 结构与旧版不同，通用选择器命中 CE 自身按钮 | 状态页步进器 590×757 实拍偏大 | 加 `[data-mln-ce]` 排除，CE 自身控件不再吃灯台通用规则 |
| 7 | 32px 窄档下 `|‹` 贴成 K 是**原版自身字形**（`doubleIcon` 负边距 62% 重叠） | 320px 原版基线同形；灯台重叠 0.602 / 原版 0.621，中心偏差 0.5px，对比度 10.89:1 | 不改字形，只保证与原生版同形 |

**主题改名（显示名，标识不动）**：

| 标识 | 旧名 | 新名 | 依据（实测 HSL） |
|---|---|---|---|
| `jade` | 青瓷 | **翡翠** | 底 `#08211D` 170° 墨绿 + 强调 `#5FE0C4` 167° 薄荷，与「青瓷」釉色语义不符 |
| `star` | 星空 | **紫夜** | 底 `#150F1C` 268° 紫黑 + 强调 `#B68AEF` 266° 薰衣草，原本并非夜空蓝 |

其余七套（自动 / 赛博朋克 / 琥珀 / 雾港 / 旧校舍 / 纸灯 / 绿茵）名字与配色一致，保持不变。`theme.jade` / `theme.star` 键名、`data-theme` 值、`data-theme-preview` 值全部不动，存档里的 `theme` 值零迁移；上一节 §18 表格保留旧名，作为 2.0.1 的历史记录。

**验证**：`node tools/version-check.js` PASS 2.0.2；`tools\verify.ps1` 4/4 PASS；作弊面板探针 440/393/360/320 四档全绿（原版基线 4、灯台 16、纸灯 4）。

**发布（2026-12-18）**：HEAD `2ee35e5`，tag `v2.0.2`；`verify.ps1` 4/4 PASS（531/531、宿主 PASS、112 文件 / `fd2e3b50c7f5f7fd` / stamp `a79f8ce76416d98f2efb663f775fcb96148f701ba6d8a329c2c0299eed20bcb4`）；`pack.ps1 -Release` 产物 `MapleLantern-2.0.2.mod.zip` **21 条目 / 320,185 B / sha256 `77b8b3db262f4b911dbe4f17eb8447252e1913f6b6a9ae25b69510b0d01c41e3`**。Release `v2.0.2`（id 487809785）挂双附件：主包 + `MapleLantern-ImagePack-1.9.11.mod.zip`（14,627,027 B / `26f99869bc60e2d9990ac4766796fa57fc1e41a0c7444be0839c342ff8f916c1`）；两资产服务端 digest 与本地 SHA256 全等。**注**：本机 hosts 曾把 `api.github.com` / `codeload.github.com` 一起指向 `20.27.177.113`，该 IP 对两者都回 301 到网页，API 直接调用必 404/406。发布时先用 `--resolve api.github.com:443:20.205.243.168` 固定正确 IP 完成；随后已改 hosts：api → `20.205.243.168`、codeload → `20.247.166.65`，改前备份 `hosts.bak-20261218-195049`，刷 DNS 后直连实测两者均 200。CDN `release-assets.githubusercontent.com` 当前网络仍不可达，下载回读未完成，以服务端 digest 为准。<https://github.com/TXF182/MapleLantern/releases/tag/v2.0.2>

## 20. 2.0.3 三条玩家反馈（2026-12-19）

**现象（贴吧 57 楼）**：① 设置了页面背景后，神殿的恩典条会消失；② 关闭「原生弹层/属性卡」时，侧栏有时候点不动。

**根因与修法**：

| # | 根因 | 修法 |
|---|---|---|
| 1 | `#mlc-bg` 页面背景层 `z-index:-1`，比原版负 z 内容（`.layer-behind` -100、`.meter/.rightMeter` -10、灯台布景背景层 -30…-15）更高，把恩典条等条状读数盖住；只有「主题边饰」关闭（`data-ml-orn="0"`，`.passage` 不再是层叠上下文）时才暴露 | `src/custom.css` 的 `#mlc-bg` `z-index` 改为 `-101`，压在原版所有负 z 内容之下 |
| 2 | 1.9.0 给 `liftOverlay()` 加了「关原生弹层/属性卡就 restoreOverlay 退回 passage」分支；退回后宿主被 `.passage` 上 `z-index:1` 的边饰层叠上下文锁住，fixed 弹层压到 `#ui-bar`（z 30）之下，卡片开着时侧栏看得见却点不动 | 删掉 `optOverlay===false` 分支：该开关只管换不换皮，宿主始终留在 body；`data-ml-overlay-covered` 随之不再置 1 |
| 3 | 换 passage 时 SugarCube 的 PassageFooter 在新的 `.passage` 里再生成一份同 id 的 `#customOverlayContainer`，被抬到 body 的旧壳无人清理：真机连翻 4 页 body 上累积 5 份同 id 容器，`getElementById` 命中排在最前的旧壳，点属性/社交亮的是最初那份 | 新增 `purgeOverlayHosts(keep)`：每次 `liftOverlay()` 把 `body > #customOverlayContainer` 中非当前的一份清掉；`restoreOverlay()` 先校验 `overlayHome.parent` 仍在文档内（旧 passage 已被换掉时不再把容器搬进死树），`insertBefore` 的参照节点也须同父 |

**测试**：`tests/regression-p0-p3.test.js` P0 前两条改为「关掉原生弹层/属性卡，宿主仍在 body、covered 为 null」；`tests/feedback-186.test.js` ③ 改为「只撤换皮、容器留 body」；`tests/contract.test.js` 增「页面背景层必须压在原版负 z 内容之下」；新增 `tests/feedback-overlay-leak.test.js`（换页只留一份宿主；旧 home 脱链不搬死树）。全量 **534/534 PASS**（Windows 与云电脑双端）。

**jsdom 24 兼容**：云电脑侧（jsdom 24.1.3）`getElementById` 在同 id 新旧节点并存时不跟树序、一直返回旧节点（`tests/cheat-panel.test.js` 第 1 条在干净 3ee1707 上同样失败）。弹层相关 id 读取统一收敛到 `overlayEl(id)`：先 `doc.querySelector("#" + id)` 按树序取第一个（与真实浏览器 `getElementById` 语义一致），异常时退回 `getElementById`，真实浏览器行为不变。


**发布（2026-12-19）**：HEAD `7d23dfd`，tag `v2.0.3`；`verify.ps1` 4/4 PASS（534/534、宿主 PASS、113 文件 / `8d0a586b6665b06a` / stamp `0438d6ada3007ac06f327ef49b44f331d25c3ea8410620d692904c735686dfe9`）；`pack.ps1 -Release` 产物 `MapleLantern-2.0.3.mod.zip` **21 条目 / 321,234 B / sha256 `eece330e9d76ec731bd3391da965425f24fac98937c21ddef7ccd513274e4ad7`**。Release `v2.0.3`（id 489119744）挂双附件：主包 + `MapleLantern-ImagePack-1.9.11.mod.zip`（14,627,027 B / `26f99869bc60e2d9990ac4766796fa57fc1e41a0c7444be0839c342ff8f916c1`，与 2.0.2 同包）；两资产服务端 digest 与本地 SHA256 全等，主包下载回读 SHA 一致。<https://github.com/TXF182/MapleLantern/releases/tag/v2.0.3>

## 21. 2.0.4 选项加成 / 战斗排版 / 继续按钮 / 移动端贴底（2026-12-20）

**现象与根因**：

| # | 根因 | 修法 |
|---|---|---|
| 1 | DoL 把属性/好感/露出癖提示以 `"\|"` + 彩色 span 写在选项链接之后（`statDisplay.statChange`），灯台把链接打包成卡后提示留在卡外 | `packOptionEffects` 只收养以「\|」开头的提示段并放进 `.ml-option-effects`；无图标选项包 `.ml-option-plain`，`unpackOptions` 对称还原；衣柜衣物元数据不参与 |
| 2 | 战斗动作难度片段在无线电模式追加 `"\|\xa0"`，`stripRadioChrome` 不进 label；选中 radio 无独立高亮 | `tidyCombatLabels` 清 label 文本节点首尾竖线，`syncCombatChecked`/`onRadioChange` 同步互斥组选中态，难度列 nowrap、长动作名换行 |
| 3 | 战斗「继续」来自框架按钮（如 `(1) 继续`），无 `#next` 样式 | `markCombatNext` 先 `#next` 后按去序号文本匹配继续/continue/next，标 `data-ml-combat-next` 整行主按钮 |
| 4 | 继续按钮自由移动需求 | 设置新增 `optFloatNext`（默认 false）+ 复位按钮；`.ml-option-effects` 旁同源；拖拽 10px 阈值、视口钳制、`MapleLantern.nextPos.v1` 记忆、450ms 拖后误触屏蔽。悬浮态样式需高优先级覆盖选项卡 `width/margin`（真实 Chromium 探针发现整行 390px 问题并修复） |
| 5 | 布景地点胶囊在 `(pointer: coarse),(hover:none)` 被 44px 规则撑大；独立外观移动端视口被算宽时走桌面浮窗 `bottom:92px` | `deco.css` 胶囊改 30px/×20px + `::after inset:-10px` 透明触控外扩；`computeSheet` 补 `screen.width<=600` 与粗指针回退，`style.css` `@media(max-width:600px)` 强制面板贴底 88% |

**验证**：`tests/native-204.test.js` 8 条（选项加成/拆组、战斗竖线/选中、继续按钮、拖动/记忆/误触、开关与复位、抽屉回退、CSS 契约）；真实 Chromium 390×844 量测：选项组 342×74、加成一排 21px；长动作名难度列单行 46×18；悬浮继续按钮 220×52 固定右下，拖动位移与指针一致、重渲染恢复位置；窄屏兜底 `bottom:0`、高 742.72px；触屏胶囊 30px、× 20px。全量 **542/542 PASS**，版本门禁 2.0.4 通过；图库保持 1.9.11，不发布 Release。

## 22. 2.0.5 悬浮继续按钮尺寸与开关置顶（2026-12-20）

**现象**：战斗页悬浮的「(1) 继续」按钮被 `min-width: min(220px, 62vw)` 拉成长条；「战斗继续按钮可拖动」开关埋在开关页后面，且不能调大小。

**改动**：

| # | 点 | 说明 |
|---|---|---|
| 1 | 开关置顶 | `renderSwitches` 首项改为 `optFloatNext`；其下嵌 `.ml-next-size[data-next-size="1"]`，开关关闭时整块隐藏（`hidden`），打开才展开尺寸滑杆 |
| 2 | 尺寸可调 | 新增 `nextWidth`（100–240，步进 5）与 `nextHeight`（100–200，步进 5），`sanitizeSettings` 夹紧、5% 吸附；100% 即原尺寸，低于 100 回夹到 100 |
| 3 | 默认收紧 | 悬浮继续最小宽度从 `min(220px,62vw)` 改为 `calc(6.5em * var(--ml-next-w,1))`，高度 `calc((30px + 22px * var(--mlc-font-scale,1)) * var(--ml-next-h,1))`；`applySettings` 把比例写到根节点 `--ml-next-w/--ml-next-h`，滑杆提交时 `syncNative()` 重新钳制拖动位置 |
| 4 | 滑杆复用 | `render.js` 抽出 `makeRangeControl`，设置页与其上尺寸区共用；拖动即时写变量、松手/键盘/预设提交落盘 |
| 5 | 测试/文档 | 新增 `tests/native-205.test.js` 2 条；版本六源与 README/矩阵/图谱/上游矩阵同步到 2.0.5；图库保持 1.9.11 不升版 |

**验证**：`node tools/version-check.js` PASS 2.0.5；全量 `node tools/run-tests.js` **544/544 PASS**（43 文件）。真实 Chromium 390×844 探针（`/usr/local/bin/chromium`）：默认悬浮按钮 **97.5×52**（原 220×52），150%/150% → **146.25×78**，240%/200% → **234×104**，`pageerror` 0。确定性 Python 重建 `dist/MapleLantern-2.0.5.mod.zip` **21 条目 / 324,132 B / sha256 `3fc706f59085c8b974e8fe02eab0dc40a1b03594bada06526d645c7b768041e2`**（双次构建哈希一致、逐条目回读全等），`dist/SHA256.txt` 顶部已更新；不发布 Release。


## 23. 2.0.6 日常快捷按钮 + 两类悬浮按钮共用拖拽/尺寸/关闭角标（2026-12-20）

**需求与参考**：战斗悬浮「继续」只覆盖战斗页；普通 passage 的高频内联选项（离开/继续/返回等）需要同样可点击的悬浮快捷入口。参考「原版优化 OPT」v1.1.2.1 的快速继续逻辑（只在没有 `#next` 的普通 passage 扫描 `.passage` 内 `a[role=link]`，右侧镜像按钮并 `source.click()` 转发，带关键词/黑名单/关闭隐藏），按已确认清单扩大到两类按钮共用拖拽、尺寸记忆与防误触。

**改动**：

| # | 点 | 说明 |
|---|---|---|
| 1 | 设置与词表 | `core.js` 把 `optFloatNext`/`optQuickNext` 默认设为 true（非布尔值回退 true，复位按钮仍挂在总开关卡），并新增 `optQuickNext`、`quickNextRules`（默认「离开/继续/返回/出去/大厅/拒绝/关上衣柜/专注课程/去上/加入/Leave/Continue/Back/Return/Exit/Hall」，行序优先、最多 30 条/20 字、忽略大小写去重）与 `quickNextBlacklist`（最多 100 条/80 字）；`cleanQuickRules/cleanQuickBlacklist` 允许显式空数组；中英文 `STRINGS` 与配置导入导出覆盖新字段 |
| 2 | 开关页 UI | `render.js` 顶部 `optFloatNext` 卡内新增日常子开关、关键词/黑名单 textarea、恢复默认/清空黑名单按钮；总开关关闭时整块随尺寸区收起；公共 API 增 `MapleLantern.updateSetting(key,value)` |
| 3 | 日常按钮生成 | `maplelantern-native.js` 新增 `currentPassageKey/findDailyQuickCandidate/optQuickContinueActive/markDailyQuick` 等：仅 `nativeOn && optFloatNext && optQuickNext`、无 `#next/#nextButton/#listContainer/#replaceAction`、OPT 快速继续未启用时扫描当前 passage 的 `a[role=link], a.link-internal, a.macro-link`；过滤隐藏/禁用/外链/弹层/侧栏/自身/否定前缀（不离开/无法离开等），文本去序号与时长，按规则行序取一个候选生成 `.ml-quick-next[data-ml-quick-next="1"]`；点击转发 `source.click()`，源链接重建时同文字重扫，否则移除 |
| 4 | 共用拖拽与关闭 | 日常壳带 `data-ml-next-float="1"`，与战斗继续共用 `onNextDragStart/Move/End`、450ms 防误触、`MapleLantern.nextPos.v1` 位置记忆与 `--ml-next-w/--ml-next-h` 尺寸变量；`ml-quick-next-close` 不触发拖动，首次仅本页本次临时隐藏并 toast，再次关闭写入 `quickNextBlacklist` 持久化并 toast，清空黑名单即时恢复 |
| 5 | CSS 与尺寸封顶 | 新增日常壳/关闭角标/toast 规则；关闭角标默认 26×26、粗指针 30×30。通用正文 `#passages .passage > :not(#phone-wrapper) button` 会把壳内 `<button>` 一并套上 44px 最小高，因此壳内动作与角标改用 `role="button"` 的 `span`（保留键盘 Enter/Space 激活），不修改既有通用按钮规则；战斗与日常悬浮按钮宽高用 `min(calc(...), calc(100vw/100vh - 24px))` 覆盖封顶，320 窄屏 + 140% 字号 + 240%×200% 时 296×121.6 仍留在屏内 |
| 6 | 测试/文档 | 新增 `tests/native-206.test.js` 9 条（设置/清洗、开关页编辑、配置导入导出、候选优先级、否定词与排除、幂等/源重扫、拖拽防误触/关闭角标、两次关闭进黑名单、CSS 契约）；版本六源与 README/功能矩阵/知识图谱/上游矩阵同步 2.0.6；图库保持 1.9.11 不升版 |

**默认开启调整**：`optFloatNext` 与 `optQuickNext` 默认值改为 true；`sanitizeSettings` 非布尔值回退 true；`renderSwitches` 移除 `defaultOn:false` 分支、复位按钮仍挂在 `optFloatNext` 卡。核心/开关页/2.0.4/2.0.5/2.0.6 相关测试同步断言默认开启，并保留显式关闭后不悬浮/不生成、关闭总开关收起设置区、关闭子开关收起详情的回归。

**验证**：`node tools/version-check.js` PASS 2.0.6；全量 `node tools/run-tests.js` **553/553 PASS**（44 文件）。真实 Chromium 探针（`/usr/local/bin/chromium`）：390×844 默认日常按钮 **97.5×52**、关闭角标 30×30、拖动位置写入 `{x:189,y:576}`、点击转发 1 次、首次关闭 toast「本页本次已隐藏」且无横向溢出；200%×150% → **195×78**；320×568 + 140% 字号 + 240%×200% → **296×121.6**（x=10/right=306，`scrollWidth=320`，角标 30×30）；战斗页仅生成战斗继续按钮、日常按钮不生成，320 最大尺寸同样封顶 296×121.6；`pageerror` 0。确定性 Python 重建 `dist/MapleLantern-2.0.6.mod.zip` **21 条目 / 330,995 B / sha256 `75196fdd076438fbb39b8b335b6a1180f6cfe7204a80f1137c8b3503e5bec367`**（与 2.0.5 同法：ASCII 排序、`date_time=(1980,1,1,0,0,0)`、`ZIP_DEFLATED` 默认 6、`create_system=0`、`external_attr=0o600<<16`；双次构建哈希一致、逐条目回读全等），`dist/SHA256.txt` 顶部已更新。

**发布（2026-12-20）**：tag `v2.0.6`；挂本体包与未改动的图库 `MapleLantern-ImagePack-1.9.11.mod.zip`（`26f99869bc60e2d9990ac4766796fa57fc1e41a0c7444be0839c342ff8f916c1`）。<https://github.com/TXF182/MapleLantern/releases/tag/v2.0.6>


## 24. 图库 1.9.12：前景统一收进内容矩形（2026-12-20）

**现象**：用户指出 121 张背景都只画在内容矩形 `x=32..247 / y=0..193`，但部分前景仍有像素落在这个矩形之外（`x=0..31`、`y=194..255`）；旧 `validate_foreground.py` 只检查中央安全区 `x=86..237` 与透明占比，没检查内容矩形，边缘带口径仍写着 `x=0..85` / `x=238..255`，因此漏检。

**取证（1.9.11 现场，逐帧 alpha>0 与内容矩形求交）**：
- 背景 121 张：alpha bbox 全部为 `(32,0,247,193)`，内容矩形口径一致。
- 前景 121 张：102 张已完全落在内容矩形内；19 张存在矩形外像素，其中 4 张完全在矩形外（`barb` 3004px、`bus_station` 6403px、`cliff` 3786px、`high` 1352px，左帧计数），其余 15 张部分越界。19 张全部仅占左侧带、两帧完全一致：`barb`、`bus_station`、`cliff`、`cliff_dock`、`connudatus`、`danube`、`domus`、`elk`、`farmroad1`、`harvest`、`high`、`hotel`、`mer`、`mer_pier`、`orphanage`、`oxford`、`police_back_office`、`underground_dance`、`wolf`。
- 说明：§17.13 当时只人工发现 4 张完全不可见（`lake_rock`、`nightingale`、`soup_kitchen`、`starfish`）并修掉，旧校验器未覆盖内容矩形，因此这 19 张部分越界一直未被拦截；本轮补全门禁。

**改动**：
1. 对 19 张越界前景运行 `tools/fit-foreground.py`：按 alpha bbox 裁出本体，等比缩放（不放大）至左侧可见带 `x=32..85`、高 194，底部对齐 `y=193`，清除 `alpha<8` 与透明区 RGB，再复制为两帧 512×256 RGBA。全部 19 张输出 bbox 均落在 `(32,*,*,193)` 内，无越界像素。
2. `docs/foreground-style/validate_foreground.py` 新增 `CONTENT_X0=32 / CONTENT_X1=248 / CONTENT_Y0=0 / CONTENT_Y1=194` 内容矩形门禁：任一行/列若有 `alpha>0` 落在 `x=0..31`、`x=248..255`、`y=194..255`，直接 FAIL；左右带统计改为只统计内容矩形内 `x=32..85` / `x=238..247`。`test_validate_foreground.py` 测试夹具同步到新口径，新增 6 个越界点拒收断言，单测 10/10 PASS。
3. 文档：`docs/FOREGROUND-STYLE.md` 重写区域表与槽位允许区域（内容矩形 `x=32..247,y=0..193`、左带 `32..85`、右带 `238..247`、底部 `146..193`）；`docs/background-style/BACKGROUND-STYLE.md` 将前景收口改为与背景同一内容矩形；`imagepack/README.md` 记录 1.9.12 修复；`tools/fit-foreground.py` 注释改为 19 张旧前景场景。
4. 版本与包：图库 `imagepack/boot.json` 从 `1.9.11` 升到 `1.9.12`，依赖 `MapleLantern >=1.9.10` 不变；本体 2.0.6 不改、不升版。`node tools/pack-imagepack.js` 重建 `dist/MapleLantern-ImagePack-1.9.12.mod.zip`：244 条目 / 242 图 / 14,524,483 B，sha256 `a5fbb497ae6f213274dc2f466008e4f022e9add9462943c0b8fd37a17ed7e7d9`，`dist/SHA256-decor.txt` 已更新。

**验证**：
- 前景校验 `python3 docs/foreground-style/validate_foreground.py --animated-allow ... imagepack/.../foreground1/*.png` → **121/121 PASS**；逐张 bbox 极值 `minx=32, miny=0, maxx=247, maxy=193`。
- 背景校验 → **121/121 PASS**。
- 校验器单测 → **10/10 PASS**。
- 版本门禁 `node tools/version-check.js` → PASS 2.0.6（图库版本独立，依赖下限 1.9.10 ≤ 2.0.6）。
- 全量测试 `node tools/run-tests.js` → **553/553 PASS**（44 文件，355,048 ms）。
- 图库 1.9.12 包二次强制重建 sha256 一致，`zipfile.testzip()` 无坏条目，244 条目逐字节回读与 `imagepack/` 源文件全等，背景 121 / 前景 121。

**相合度复核（2026-12-20，未再改图）**：
- 方法：Pillow 按 1:1 将 121 张背景与同名前景叠合（内容矩形 216×194），生成 5 张全量总览、4 张 19 张修正图三列对照（背景 / 前景 / 叠合）与 10 张 2× 放大图逐张目检；另用 CIELAB 16-bin 直方图重合度与均值色差做辅助筛查。
- 结论：121 组文件名一一对应、无缺图；全部 121 组叠图主题、透视、色温与前景边缘位置协调，19 张收边图未出现悬空、错位、遮挡中央安全区或画风跳脱；`cliff` / `connudatus` 等仅露画框边缘的棚角属前景框景元素，`farmroad1` / `mer_pier` / `barb` 等体量小但位置自然，无需再改。
- CIELAB 低重合项（如 `island` 0.11/ΔE 50.2、`dilapidated_shop` 0.06/ΔE 14.6、`moor` 44.0）来自深色前景树干/岩石与明亮背景整体色板的正常反差，目检未发现颜色冲突，不作为改图依据。
- 复核后复跑：前景 121/121 PASS、背景 121/121 PASS、版本门禁 PASS 2.0.6；`dist/MapleLantern-ImagePack-1.9.12.mod.zip` sha256 仍为 `a5fbb497ae6f213274dc2f466008e4f022e9add9462943c0b8fd37a17ed7e7d9`，与 `dist/SHA256-decor.txt` 一致。

## 25. 2.0.6 工作区修复：日常关键词汉化核对与软键盘编辑失焦（2026-12-20）

**现象（用户截图）**：手机端 0.5.13.8 + 灯台 2.0.6，「开关」页日常快速按钮关键词列表出现 `去上 / 加入 / Leave / Continue / Back / Return`；用户询问关键词是否正确、游戏里是否存在、部分未翻译；同时点输入框唤起软键盘后面板立即关闭，无法编辑。

**取证**：
- 游戏原生/汉化数据：本机 `ModI18N-0.5.12.13-chs-1.0.1b` 的 `work/i18n/i18n.json`（`boot.json` 名 ModI18N 1.0.1a），`typeB.TypeBInputStoryScript` 共 190,234 条脚本、解析出 8,942 个不同链接标签、37,842 个链接；用 `tools/check-quick-rules.js` 逐词统计默认词表。
- 原 10 个中文词均有命中：`离开` 158 标签/1,427 链接、`继续` 175/16,968、`返回` 32/192、`出去` 27/83、`大厅` 12/79、`拒绝` 61/984、`关上衣柜` 1/2、`专注课程` 1/7、`去上` 11/60（均为 `去上历史课 (0:01)` / `去上科学课` 等前缀，不是错字）、`加入` 33/56。
- 原 6 个英文词 `Leave / Continue / Back / Return / Exit / Hall` 在汉化版链接标签中命中均为 **0**（它们只对应原版英文，中文界面里属于未翻译且永远匹配不到的占位）；对应中文已由 `离开 / 继续 / 返回 / 出去 / 大厅` 覆盖。
- 软键盘根因：`render.js` 的 `window.resize` 走 `onResize()` 150ms 防抖 → `applySettings/applyLayout` 后无条件 `renderActive(false)`；设置页整块重建把正在聚焦的 `textarea` 从 DOM 移除，Android WebView 随即将输入法收起，所以表现为“点输入框键盘闪退”。jsdom 复现：`resize` 后原 textarea `isConnected=false`、activeElement 丢失。

**改动**：
1. `src/core.js`：`QUICK_NEXT_RULES` 收敛为 10 个汉化版实有中文选项（保留原有顺序：`离开 / 继续 / 返回 / 出去 / 大厅 / 拒绝 / 关上衣柜 / 专注课程 / 去上 / 加入`）；新增 `LEGACY_QUICK_NEXT_RULES` 与 `sameStringList`，`sanitizeSettings` 遇到与旧 16 项默认完全一致的词表自动迁移到新默认，用户自定义词表原样保留；中英文 `quick.rulesHint` 补充「可写选项名的一部分（如『去上』匹配『去上历史课』）」。
2. `src/render.js`：新增 `panelEditing()`（焦点在面板内 `INPUT/TEXTAREA/SELECT/contentEditable` 时返回 true）；`onResize` 只在非编辑态调用 `renderActive(false)`，编辑态仍重算 `applyLayout/syncPanelOrigin/fitTabs/syncTabGlint`，不替换 DOM；`mount()` 检测到 `state.repaired` 时先 `saveSettings()` 写回修复/迁移结果，避免旧默认词表每次启动重复迁移与重复弹修复提示。
3. `tests/native-quick-edit.test.js`：新增 3 条回归（新默认词表 + 旧默认自动迁移/自定义保留；`resize` 后 textarea 仍是同一节点、保持焦点与未提交内容、面板保持打开；迁移结果写回且第二次启动不重复弹修复提示）。
4. `tools/check-quick-rules.js`：从 `i18n.json` 解析 `<<link/linkreplace/button>>` 标签并逐个核对 `QUICK_NEXT_RULES`，0 命中退出码 1。

**验证**：
- `node tools/check-quick-rules.js .../work/i18n/i18n.json` → 10/10 PASS（数字见上）。
- `node --test tests/contract.test.js tests/native-quick-edit.test.js` → **105/105 PASS**。
- 全量 `node tools/run-tests.js` → **556/556 PASS**（367,667 ms）。
- 未改版本号（仍 2.0.6）、未重新打包/未发布；图库 1.9.12 未受影响。

## 26. 2.0.7 / 图库 2.0.0：升版与确定性双包（2026-12-20）

**需求**：用户要求本体升 **2.0.7**、布景图库升 **2.0.0** 并发布；已完成升版、文档、全量验证、确定性双包与 GitHub Release 发布（commit `7484b63` / tag `v2.0.7`）。

**改动**：
1. 本体版本六源（`package.json`、`package-lock.json`、`src/boot.json`、`src/core.js`、`src/dossier-core.js`、`src/deco-core.js`）由 2.0.6 升到 **2.0.7**；`README.md`、`src/README.md`、`docs/FUNCTION-MATRIX.md`、`docs/KNOWLEDGE-GRAPH.md`、`docs/UPSTREAM-MATRIX.md` 当前版本头同步，测试内版本断言（含正则转义形式）同步到 2.0.7 / 图库 2.0.0。
2. 图库 `imagepack/boot.json` 从 1.9.12 升到 **2.0.0**；`imagepack/README.md` 标题与 2.0.0 说明同步；`MapleLantern` 依赖下限保持 `>=1.9.10`（图库实际不依赖 2.0.7 新 API，不抬高安装门槛）。
3. 本体用同口径 Python 确定性重打（`src/` 21 条目，README.md 在根，mtime 1980-01-01，正斜杠，`ZIP_DEFLATED` 默认 6，`create_system=0`，`external_attr=0o600<<16`）；图库用 `node tools/pack-imagepack.js --force` 重建。`dist/SHA256.txt` 记录本体 2.0.7，`dist/SHA256-decor.txt` 记录图库 2.0.0。

**验证**：
- `node tools/version-check.js` → PASS 2.0.7（六源 + 图库依赖 + 文档）。
- 全量 `node tools/run-tests.js` → **556/556 PASS**（44 文件，362,381 ms，fail 0 / cancelled 0 / skipped 0）。
- 前景校验 121/121 PASS、背景校验 121/121 PASS、校验器单测 10/10 PASS。
- 本体包二次构建 sha256 一致，zip 回读 21 条目与 `src/` 逐字节一致；图库包 244 条目与 `imagepack/` 逐字节一致，242 图（121 背景 + 121 前景）。

**产物**：
- `dist/MapleLantern-2.0.7.mod.zip`：21 条目 / 332,118 B / sha256 `4c280c9e4c65056bc2997ef13c3d945c900d44066230d3645bf2bf6d7eda2e06`。
- `dist/MapleLantern-ImagePack-2.0.0.mod.zip`：244 条目 / 242 图 / 14,524,582 B / sha256 `8a5f469a050789bd351edc372b704b977bd3ebbea2e7c106713bf8d399b8afc1`。
- **发布**：tag `v2.0.7` 指向 commit `7484b63`，Release 挂上述双附件；从 GitHub 下载回读 sha256 与本地全等。<https://github.com/TXF182/MapleLantern/releases/tag/v2.0.7>

## 27. 2.0.8：贴吧反馈修复与升版发布（2026-12-21）

**需求**：收 dol吧 反馈（选项加成 / 难度提示漏出卡片、跳舞单选组半宽过长、加成与侧栏恢复原版语义色、提示与选项同行）；修复并增强后按用户指令升 **2.0.8** 并发布；图库未改保持 **2.0.0**。

**改动**：
1. `src/maplelantern-native.js`：选项后 `技能：难度` 多节点提示与 `Success Chance: N%` 完整收进选项卡；扩展 `lewd/lblue/brown/anxious/light-pink/lime-green/pale-tangerine/pale-yellow/tangerine/rose-gold/hospital-pink` 等原版颜色类并移除无效 `secondary`；`unpackOptions` 按 ` | ` 完整还原；`cleanRadioLabelPipes` 把竖线替换为空格而非整段删除；passage 级单选组（`.dance_box` 等）恢复整行单列。
2. `src/maplelantern-native.css`：选项提示改为标题行内流，去掉独占第二行网格与胶囊边框；选项链接补 `align-content:center` 保持整卡热区且垂直居中；侧栏 `#mobileStats .stat` 恢复 DoL 原版 `.green/.teal/.lblue/.pink/.red/...` 语义色，删除暗色 / cyberpunk 主题固定粉彩覆盖，保留 paper / grass 亮底深墨映射。
3. 新增 `tests/native-208.test.js` 7 条，更新 `tests/native-204.test.js`、`tests/native-grid.test.js` 与版本断言；全量 **563/563 PASS**（46 文件，383s）。
4. 本体版本六源（`package.json`、`package-lock.json`、`src/boot.json`、`src/core.js`、`src/dossier-core.js`、`src/deco-core.js`）由 2.0.7 升到 **2.0.8**；README、src/README、FUNCTION-MATRIX、KNOWLEDGE-GRAPH、UPSTREAM-MATRIX、tests/README 与 imagepack/README 配套包名同步；图库 `imagepack/boot.json` 保持 2.0.0，不重打图库包。

**验证**：
- 真实 Chromium 页面复核：选项卡片 44px，标题 / 提示中线与卡片中心偏差 ≤0.7px；`.dance_box` 宽 294 与 passage 内容同宽，选项标签句子已正常分隔；侧栏计算色 `green rgb(56,178,10)`、`lblue rgb(85,155,192)` 与 DoL 原版 CSS 变量一致。
- `node tools/version-check.js` → PASS 2.0.8（六源 + 图库依赖 + 文档）。
- 全量 `node tools/run-tests.js` → **563/563 PASS**（46 文件，383s，fail 0 / cancelled 0 / skipped 0）；定向回归 194/194 PASS。
- 本体包按 2.0.7 同口径 Python 确定性重打（`src/` 21 条目、mtime 1980-01-01、正斜杠、`ZIP_DEFLATED` 默认 6、`create_system=0`、`external_attr=0o600<<16`），二次构建 sha256 一致，zip 回读 21 条目与 `src/` 逐字节一致。

**产物**：
- `dist/MapleLantern-2.0.8.mod.zip`：21 条目 / 333,570 B / sha256 `23da8393a89be5acc046335052880c03fef9389120afc54b871d58040ad43f29`。
- **发布**：tag `v2.0.8` 指向 commit `169cda4`，Release 挂本体附件；从 GitHub 下载回读 sha256 `23da8393a89be5acc046335052880c03fef9389120afc54b871d58040ad43f29` 与本地全等。<https://github.com/TXF182/MapleLantern/releases/tag/v2.0.8>

## 28. 2.0.8 后工作树：选项胶囊、左轨认键与设置单源（2026-12-21，未升版）

**改动**：
1. `src/core.js`：新增 `OPTION_SWITCHES`（开关唯一声明表，含 `optOptionPills` 与嵌套 `optQuickNext`）、由声明表派生的 `OPT_ATTRS`、`optionDefault()`、`optionEnabled()`；`DEFAULTS`、`sanitizeSettings` 改由声明表生成。
2. `src/render.js`：`renderSwitches` 的开关顺序/文案 key/默认值改从 `C.OPTION_SWITCHES` 派生；`applySettings` 的 `data-ml-opt-*` 改走 `C.OPT_ATTRS`。
3. `src/maplelantern-native.js`：`setModuleAttrs` 复用 `C.OPT_ATTRS` / `C.optionEnabled`，原生层关闭时清空全部 `data-ml-opt-*`；左轨百分比改为按条目自身缩写/中文单字/提示文字认键（含天真/创伤分支、醉酒/药物/致幻），未知扩展保持空条，修复低值条目被省略后“创=0 却满条”的错位。
4. `tests/core.test.js`、`tests/native-208.test.js`：补设置单源、开关页顺序、根属性默认/清空、侧栏错位与语义认键回归。
5. 新增 `docs/OPTIMIZATION-BACKLOG.md`：汇总外部参考与后续优化清单。

**验证**：`node --check` 三个改动 JS 通过；核心/契约/原生定向回归 **288/288 PASS**；版本六源仍为 2.0.8，未重打包、未发布。

## 29. 2.1.0 内容：状态反馈、可读性、预设与性能面板（2026-12-21，未升版）

**需求**：按“全做了”把 `docs/OPTIMIZATION-BACKLOG.md` 的优化项落地，目标“精美、直观、性能”。

**改动**：
1. `src/core.js`：`MOTION_LEVELS`（calm/subtle/full）、`CONTRAST_MODES`（auto/high）、`PRESETS` + `presetPatch()`、`motionLevelOf()`、`diffVitals()`；`DEFAULTS` 增 `motionLevel/contrast/colorBlind`；`sanitizeSettings` 做旧布尔 → 档位迁移，`motion` 恒由档位派生；新增 20 余条中英文案键。
2. `src/render.js`：根节点与 `documentElement` 同步 `data-motion-level` / `data-contrast` / `data-cb`；`observeInsights` 返回上一步差分并写入 `state.deltas`；`sparkline` 增阈值虚线、峰谷点与当前点；“此刻”页加本步变化条（最多 3 条 + 其余收起）；身心行加行内浮签（第 4 列，不换行）；阈值提醒改“过一次脉冲一次”（`state.lastAlerts` + `is-new`）并带 `!` 符号；设置页加视觉预设、动效三档、对比度、色弱；系统页加本地性能面板（可清零）；`lastRenderMs` 记面板渲染耗时。
3. `src/maplelantern-native.js`：新增 `perfSnapshot()` / `resetPerf()` 并挂到 `window.MapleLanternNative`。
4. `src/style.css` / `effects.css` / `maplelantern-native.css`：差分条、浮签、阈值线/峰谷、预设、性能面板、高对比 token 覆盖、色弱刻度、动效三档与 280px 边界；keyframes 按契约放 `effects.css`。
5. `tools/bench-budget.js` + `tests/budget.test.js`：启动负载 gzip 预算门禁（含 early 注入文件），并挡“新增文件漏进 `boot.json`”。
6. 测试：`tests/core.test.js` +3、`tests/dom.test.js` +7，覆盖差分方向/排序、预设非污染、档位迁移自洽、一次脉冲、阈值虚线与峰谷、280/根属性持久化、性能面板。

**验证**：
- `node --check` 三个改动 JS 通过；定向回归 core 28/28、dom 63/63、契约 102/102。
- 真实 Chromium（390×844 与 280×844，DPR 2）：预设 4 列 / 2×2、差分条、性能面板、色弱刻度均正常，量测无横向溢出（panel 内元素 `right` 全部 ≤ 面板右缘），无 pageerror。
- `node tools/bench-budget.js --check` → PASS 301,090 B（js 202,431 / 217,000；css 98,659 / 107,000）。
- 版本六源仍 2.0.8（未升版、未重打包、未发布）。

## 30. 2.1.0 巡检补丁：预设不跳顶、系统减动效、意志差分（2026-12-21，未升版）

**检查方法**：`node --check` 全改动 JS → 定向套件 → Playwright（Chromium，390×844 / 280×844，DPR 2）逐项量测 DOM 几何与实际计算样式，不靠肉眼判断。

**查出的三处真问题**：
1. 点视觉预设后整页重建，`scrollTop` 从任意位置跳回 0、焦点掉到 `body`——手上还按着按钮，页面先跳走了。改为 `renderActive(false)` 保滚动，并从常驻的 `els.body`（而不是已脱离文档的旧 pane）里找回同 `data-preset` 按钮重新聚焦。
2. 系统开“减少动态效果”时，档位显示仍是玩家选的“完整/克制”，实际动画却已被压掉，界面与实际不一致。改为 `applySettings` 把真实生效档位写进根属性（reduce → `calm`），设置页与系统页各写一行“系统已要求减少动效”，不改写玩家设置值。
3. 「本步变化」只覆盖五项趋势状态，意志力掉了看不到。改为差分基于全量可见身心项（趋势点仍只存 5 项，控制存档体积），意志变化按幅度参与排序。

**顺带补的两处优化**：
- 变化条右端加“看趋势 ›”，一键跳身心页（清单原设计里的交互，之前只做了展示）。
- 系统页性能面板文案由“面板渲染”改为“上次渲染”（该值在渲染结束后才写入，原标签会误导）。
- 原生层高对比补 `--mln-border` / `--mln-border-strong` / `--mln-muted` / `--mln-faint` 覆盖，只提描边与次级文字，不动布局与语义色。

**验证**：
- 定向：dom 67/67、contract/native/feedback-187/native-208 共 201/201、budget PASS 301,095 B。
- Chromium 实测：预设点击后 `scrollTop 320 → 320`、焦点回 `readable`、`data-contrast=high`；系统 reduce 下根档位 `calm`，两页均出现提示文案；意志 `↓35` 排在压力 `↑22` 之前；280px 趋势标签与数据线无重叠（kRight 78 / sLeft 86）。
- 原生层：`--mln-border` 由 `#223D5C` 变为 `color-mix(... 46% ...)`，左轨刻度背景与 7px 条高均实际生效。

## 31. 2.1.0 二次巡检：280px 速览截断与契约补齐（2026-12-21，未升版）

**查法**：390×844 / 280×844 两档 Chromium 全页走查，逐项量 `scrollWidth > clientWidth` 判截断，不靠肉眼。

**查出**：280px 下「此刻」页身心速览仍是三列，`Willpower` / `Trauma` 被 `text-overflow: ellipsis` 截成 `Willp… / Trau…`——数值看得见、标签认不出，等于三格全废。

**修**：280px 媒体查询内 `.ml-quick-grid` 由三列改两列（2 + 1 排布），`.ml-quick-k` 解除 `nowrap` 与省略号，标签完整显示；能量条不受影响。

**顺带**：`tests/dom.test.js` 归一为 CRLF（此前局部 LF 造成混合行尾），diff 仍为 +223 / −1，未产生整篇假 diff。

**验证**：
- Chromium 280×844：三格标签 `Willpower / Stress / Trauma` 全部 `clipped=false`，截图复核 2+1 排布整齐。
- 新增契约断言（280px 媒体查询内速览两列、预设 2×2、身心行标签跨列），contract 103/103。
- 定向组合 304/304 PASS；全量 `node tools/run-tests.js` 584/584 PASS（372.7s）；budget PASS 302,713 B；版本六源仍 2.0.8。

## 32. 2.1.0 本地化巡检：把引擎黑话换成玩家话（2026-12-21，未升版）

**取证方法**：不用肉眼看截图。先从 core / deco-panel / dossier-panel 三套字典里按 zh、en 两侧求键集与值，比对称性；再用 Chromium 逐页签（now / vitals / worn / deco / system / switches / settings）遍历 `#ml-root` 文本节点与 `aria-label` / `title` / `placeholder`，双向筛：中文界面里的拉丁字母残留、英文界面里的中文残留。

**结论**：三套字典键完全对称（core 249/249、deco 125/125、dossier 88/95 差异全为解析噪声），不是缺条目；漏的是**没走字典、或字典值直接暴露内部标识**的地方。

**修掉五处**：
1. 系统页视口行 `390 × 844 · sheet`：把 `· sheet` / `· float` 写死在 render.js，中文玩家看到英文模式名。新增 `sys.sheet` / `sys.float`（全屏面板 / 浮层，英文 Sheet / Float），改为取字典。
2. 开关页黑名单说明里的 `passage`：改为“每行一个剧情页名”，英文侧保留 passage（作者用词）。
3. 布景页图层名：未选图时直接把内部值 `none` 印成图层名。改为走 `t("none")`（无 / None）。
4. 布景页“宿主 Renderer 尚未就绪”：改为“还没读到游戏的渲染接口；进入游戏后会自动重试”。
5. 档案页导入/应用失败回执：原本 `(e && e.message) || 中文`，浏览器英文异常会整句顶掉中文。改为中文主句 + 括号附原始异常。

**顺带**：图库提示里的 `GameVersion 0.5.12.13–0.5.14.x 与 ImageLoaderHook 2.3+` 改写为“游戏需…，图库加载插件需 2.3 以上”；本地图提示去掉 PNG 参数堆砌，改成“带透明通道的 PNG，512×256 最合适”。

**新增门禁**（防回退）：
- core：中文值去掉 `{占位符}` 后不得出现英文单词（白名单只留品牌/格式/引擎名/语言自名），并单独断言 `sys.sheet` / `sys.float` 无拉丁字母、黑名单说明不含 passage。
- dom：zh 下系统页不得出现 `· sheet` / `· float`，须有“全屏面板”或“浮层”；en 下须是 `· Sheet` / `· Float`。
- deco：九层图层名不含 `none`，且中文界面至少一个“无”。
- 演示页 `prototype/index.html` 默认语言改为 zh（带 `?lang=` / 量测参数时按参数走），避免中文用户打开先看到英文。

**顺带（性能面板）**：`页扫` → `页面扫描`、`选项排版` → `选项卡片化`，计数表读起来是中文短语而不是缩写。

**验证**：core 29/29、dom 69/69、deco+deco-panel 65/65、contract 103/103、全量 589/589 PASS（388s）、budget PASS 302,843 B；Chromium 逐页签复扫后，中文界面只剩品牌 LANTERN、版本号、引擎名 SugarCube、语言自选项 English 与游戏自带数据名（mock 的 School Hallway / knit cap）；英文界面只剩规则示例里的中文选项（有意保留）。

## 33. 2.1.0 升版与打包（2026-12-21，未发布）

**范围**：2.0.8 之后工作树里的全部改动（胶囊/左轨认键、设置单源、视觉预设、动效三档、高对比/色弱、本步变化条、阈值脉冲、趋势标注、性能面板、负载预算门禁、280px 边界、中文文案本地化）一次收口到 **2.1.0**；图库未改，保持 **2.0.0**。

**升版动作**：
- 六源同改：`package.json`、`package-lock.json`（2 处）、`src/boot.json`、`src/core.js`、`src/dossier-core.js`、`src/deco-core.js` → 2.1.0。
- 文档同步：`README.md`（顶部版本 + 新增「2.1.0 重点」段）、`src/README.md`（标题 + 2.1.0 条目）、`docs/FUNCTION-MATRIX.md`（头部版本 + 2.1.0 增量行）、`docs/KNOWLEDGE-GRAPH.md`（头部版本 + 2.1.0 新增节点方向）、`docs/UPSTREAM-MATRIX.md`（标题）。
- 测试断言：`contract` / `core` / `custom` / `native-206` / `ui-compat-0513` / `ui-compat-0514` 里的 `"2.0.8"` 与正则 `2\.0\.8` 全部改 2.1.0；`tests/native-208.test.js` 的 2.0.8 字样是历史回归描述，保留。
- `node tools/version-check.js` → **PASS 2.1.0**（六源 + 图库依赖 + 文档）。

**检验（Linux，无 pwsh，等价替身）**：
- `node --check src/*.js` 全绿；`node tools/bench-budget.js --check` → PASS 302,838 B（js 203,327 / 217,000；css 99,511 / 107,000；单文件上限 74,000）。
- 全量 `node tools/run-tests.js` → **589/589 PASS / 47 文件 / 373s**（fail 0 / cancelled 0 / skipped 0）。
- 宿主装配探针：用 Chromium 打开 `tests/custom-host.html` 并 evaluate `tools/host-probe.js`（替代 `host-probe.ps1`：版本双源、四个全局、九层布景、图库 121、card/bg 键）；结果 `version=2.1.0`、`bad=[]`、无 pageerror。
- 页面冒烟：Chromium 390×844 / 280×844（DPR 2）逐页签切 7 次，`v2.1.0` 显示正确、无越界元素、无横向滚动溢出、无 pageerror。

**打包**：新增 `tools/pack.py`（Linux 可用的确定性打包，替代只能在 Windows 跑的 `pack.ps1`）。规则与 2.0.8 产物一致：条目=src 全部 21 文件、扁平正斜杠、按名排序、mtime 固定 1980-01-01、deflate level 9、`external_attr=0o600<<16`、必含根 `boot.json`；同名产物已存在默认拒绝（`--force` 才覆盖）。连打两次哈希一致（`f6ed0d2d…`），产物 `dist/MapleLantern-2.1.0.mod.zip`（343,823 B），`dist/SHA256.txt` 记录 sha256/bytes/entries/verify/built。

**未做**：未 commit、未打 tag、未发布 Release（等用户明确指令）；图库包不重打。

## 34. 六项遗留的取证与三项落地（实底模式 / 两套门禁）

用户点名的六项：主题全量 token 化、拆 CSS/JS + 延迟初始化、运行时耗时门禁、不透明模式、主题瓦片微缩预览、时段/场景联动主题。做法是先取证再动手，结论分三类。

**取证方法**：CSS 用规则级扫描（逐条声明判定，`--xxx:` 是 token 值合法、普通属性里的色值才算漏点，注释先剥），运行时用 Chromium 390×844 DPR2 真渲染。两者都写成可重复跑的脚本，而不是一次性人工数数。

**已落地四项**：

1. **运行时耗时门禁**：`render.js` 八段打点（settings/root/chrome/apply/layout/passage/bind/native）+ 长任务账（`PerformanceObserver` 有则注册，try/catch 兜底），`MapleLantern.perf()` 暴露，系统页性能面板加“启动分段 / 长任务”两行并随清零归零。`tools/bench-runtime.js --check` 判定 boot.total / 单段 / 200 选项 p95 / 长任务次数与最大值，走 2 轮预热再取样（冷启动那两发含 JIT 与首次样式计算，量的是引擎不是模组；不预热时 p95 会从 49 虚高到 107 而误报）。
2. **主题 token 门禁**：`tools/check-theme-tokens.js` + `tools/theme-token-baseline.json`，基线锁定普通属性硬编码色 **353** 处（style 277 / effects 61 / custom 7 / deco 7 / ui-kit 1），只许减不许增。判定按声明而不是按选择器：天气/环境光/UI 尺寸这些变量块也属于定义，不该算漏点。
3. **实底模式（solid）**：设置页一键把面板/卡片/弹层收成不透明实底——alpha=1、blur=0、去 `--ml-tex-*`、去凝光、描边加深。变量覆盖必须写在 `html[data-ml-solid="1"] #ml-root`，特异性 (1,2,1) 才压得住 CE 背景段的 `html[data-mlc="on"] #ml-root` (1,1,1)；内联 `--ml-surface-alpha` 用样式表压不过，所以 `applySettings` 在实底时直接把内联值写成 1。实测 200 选项换页中位 **33ms**（玻璃档 44ms）——不透明反而更快，因为省掉 `backdrop-filter`。

**结论化两项（不做）**：

- **拆 CSS/JS**：`boot.json` 全量静态加载，拆文件只多请求不减首帧；而且“延迟初始化”本来就有——`mount()` 不建面板内容，`openPanel→renderActive` 才建。所以不拆，改做首帧分段可观测 + 定点优化。
- **主题瓦片微缩预览**：现有瓦片已经是“渐变场景 + 三行文字线 + auto 四色斜带与 A 标识 + 选中 ✓”，不是纯色块，不重复造。

4. **主题跟随时段（themeMode: fixed|phase）**：默认 `fixed`，不改变任何人既有观感。开启后按宿主 `Time.dayState`（dawn/day/dusk/night）映射 paper/grass/amber/star；映射是纯函数 `C.themedFor(settings, phase)`，放在 core 便于单测。三条约束：① 只在时段**真的变了**才换（同一 passage 反复 passageend 不抖）；② 未知时段回落玩家选的固定主题，不乱换；③ 玩家手动点主题时 `setSetting` 立刻把 `themeMode` 拨回 `fixed` 并给一句回执——否则会出现“我选的主题被系统换掉”。实现上主题属性写 `themedFor(...)` 的结果，`data-theme-mode` 记录模式便于排错。

**一个实测坑**：面板 `background-color` 带过渡，切换后立刻读 computed 拿到的是中间帧（0.92），要等约 600ms 才是 `rgb(…, 1)`；否则会误判“实底没生效”。

## 35. 布局读取缓存与单步渲染指标（2.1.1 迭代）

**问题**：`applyLayout` 一次要问三次左侧安全带（算 left、写 `--ml-left-safe`、算右边距），`safeInset` 每次都 `getComputedStyle(els.root)`，`leftSafe` 每次还多一次 `getComputedStyle(#ui-bar)` + `getBoundingClientRect`；`placeOrb` 又读 `offsetWidth`。每步 passageend 都在跑这条路径。

**做法**：加「布局读取缓存」——`beginLayoutFrame()` 在 `applyLayout` 开头建 `{l,r,left}` 三个槽，`safeInset`/`leftSafe` 先查槽再读样式，`endLayoutFrame()` 在 `finally` 里清空（异常也不会漏脏缓存）。球宽同理：`orbSize()` 读一次存 `state.orbSize`，`applySettings`（缩放可能改实际宽度）时置 0 重测。

**实测（Chromium 390×844 DPR2，bench-runtime，7 次预热后取样）**：boot.total 42.3 → **16.5ms**，layout 15.9 → **6.6ms**，opt200 p95 49 → **33ms**，宿主最长长任务 145 → **67ms**。阈值同步收紧（boot 80→60、单段 40→30、p95 100→60、长任务 400→250），并加一条测试锁住阈值只许收紧。

**新增指标 `step.p50`**：普通页面（6 选项）刷新一次的纯渲染耗时，取模组自己记的 `lastRenderMs`。**不能用墙钟**——walclock 里含两次 rAF 等待（约 33ms），量到的是帧率不是模组开销；第一版就是踩了这个坑，得到 32ms 的假数据。实测 0.5ms，阈值 8ms。

**一次失败的测试尝试（留档）**：本想用「替换 `window.getComputedStyle` 计数」验证缓存生效，但 jsdom 里 resize 不触发 `applyLayout`（视口没变直接 return），即使把缓存关掉也照样 ≤4 次，测试没有区分力，已删除。缓存收益以 bench-runtime 的实测数字为准，不硬凑断言。

**token 首批收敛**：`--ml-warn` / `--ml-ok` / `--ml-caution` / `--ml-shadow-card` 四个语义色原本根本没有 token（靠 `var(--ml-warn, #c68a2e)` 的硬编码 fallback 活着），提到 `#ml-root` 基础块；`--ml-danger` 各主题早已定义，直接复用不重复声明。基线 353 → **346**。

## §36 巡检：触摸端两处热区不足（2026-12-21）

巡检口径：Chromium 真渲染 `hasTouch:true, isMobile:true`，390×844 与 280×844 两视口逐页签量 DOM 几何与触控尺寸。**用 `pointer:fine` 口径量会误报一堆**——`ml-btn-sm`(30)、`ml-setnav-btn`(36)、`ml-trend-snap`(36) 在 coarse 媒体块里早已抬到 44，非触摸环境读到的是桌面值。

真问题两处，均已修：

- `.ml-delta-go`（「看趋势」文字链）14px 高。它是差分条尾部链接，撑高会把整条挤变形 → 保持视觉 14px，用 `position:relative` + `::after{inset:-15px -8px}` 透明外扩热区。`elementFromPoint` 在中心上下 12/20px 处均命中，热区约 60×44。
- `.ml-preset`（视觉预设按钮）38px。触摸端抬到 44px。**第一版写进了 2345 行的 coarse 块没生效**——`.ml-preset` 基础规则在 2547 行，同特异性下后写者胜，coarse 规则被 `min-height:38px` 直接盖掉。修法：把 coarse 规则紧跟在基础定义之后。settings 面板高 3215→3221（+6px）符合预期。

契约测试落在 `tests/contract.test.js`：断言 `::after` 外扩存在、`position:relative` 存在、且 preset 的 coarse 规则索引必须大于基础规则索引（这条能防住同类覆盖回归）。

复核数字：全量 **610/610 PASS**、version-check 2.1.0 PASS、token 346/346 PASS、体积 307,134 B PASS、runtime boot.total 15.1ms / step.p50 0.5ms / opt200.p95 35ms 全 PASS。

## §37 测试审计与清理（2026-12-22）

**口径**：静态扫描 `tests/*.test.js`（标题、断言行、正则、helper）+ `node tools/run-tests.js` 全量实跑（vm/Linux，HEAD `13dfc76`，清理前 610/610 PASS、410s 内无失败，0 标题重复、0 恒真断言）。

**真重复三组**：
- 版本六源断言三处重复：`ui-compat-0513.test.js`、`ui-compat-0514.test.js`、`contract.test.js` 各自断言 `boot.version`/`dossierCore`/`decoCore`/`GameVersion`，0513/0514 还各复制一份 `satisfiesGameRange`；`tools/version-check.js` 也查同一批——升一次版本要改 4 处测试。
- `feedback-183.test.js` ④ 与 `wardrobe-card.test.js` 重复 5 条 CSS 断言（`inline-flex`、`width:47%`、`padding:2px 4px`、`border-radius:8px`、图标 30px）。
- `contract.test.js`“三套主题动效”与 `perf-layer.test.js` 重复断言侧栏 `background-image` / `background-size` / `@keyframes mln-bar-drift`。

**已清理**：
1. 版本断言收口：删 0513 版本用例（原 5 个测试→4）；0514 仅留图库提示文案 1 条；`contract.test.js` 不再硬编码版本号（格式 + `dossierCore`/`decoCore` 与 `boot.version` 相等）；`core.test.js` / `custom.test.js` / `native-206.test.js` 改为与 `boot.json` 动态比对。`tools/version-check.js` 补齐 `package.json`、`package-lock.json` 与图库 `GameVersion` 区间校验，成为六源唯一门禁。
2. 删 `feedback-183.test.js` 5 条重复 CSS 断言（保留图标格 30px 高、排序容器两列、600px 回 100%）；删 `contract.test.js` 中与 `perf-layer.test.js` 重复的 3 行侧栏光带断言。
3. 公共 helper 抽到 `tests/helpers.js`（`ICON`、`makeTick`、`shell`、`makeRuleBodies`），26 个测试文件收敛（+57/−135 行，默认延时 30/40/60/80/120ms 原样保留）。
4. 删除 20 个不再可运行的旧取证探针/夹具（`_diag_*.py`、`_probe_bg_src.py`、`perf-pause-probe.py`、`sexdiagram_probe.py`、`ce_settings_probe.py`、`custom_host/viewports/formats.py`、`ce_overlay_mobile_probe.mjs`、`cheat_panel_probe.mjs` 及 3 个配套 `*-host.html`）；只留 `tests/custom-host.html` 供 `tools/host-probe.ps1`。`tests/README.md` 重写，`docs/FUNCTION-MATRIX.md`、`docs/KNOWLEDGE-GRAPH.md`（KG-VLD-TESTS、KG-VER-2122-TESTCLEAN）、本文件 §5/§7.3 的计数与命令口径同步。
5. 回归测试套件（`feedback-*` 53 条、`native*` + `ui-compat` + `regression-p0-p3` 157 条）每条对应历史 bug，未删。

**复核数字**：`node tools/run-tests.js` → **609/609 PASS**（51 文件，410.0s，fail 0 / cancelled 0 / skipped 0）；`version-check` 2.1.0 PASS（六源 + 图库依赖 + 文档）；token 346/346 PASS；budget 307,134 B PASS。未改版本号、未打包、未发布。

## §38 核查与优化轮：趋势读数 / 图库长列表 / 曲线 token（2026-12-23）

**核查口径**：读当前工作树（HEAD `707cde6`，版本六源 2.1.0）+ 跑四项门禁与 Chromium 390×844（DPR2、触摸环境）真渲染；同时对照 `docs/OPTIMIZATION-BACKLOG.md` 逐项判定已完成/待做/已否决，清掉旧清单里 2.0.8 基线与半做项残留。

**核查结果**：`version-check` PASS 2.1.0；`check-theme-tokens` PASS（基线 346）；`bench-budget --check` PASS 307,134 B；`bench-runtime --check` PASS（boot.total 21.5ms / step.p50 0.5ms / opt200.p95 31ms / longTask.max 87ms）；旧清单里的「运行时门禁 / 不透明模式 / 时段主题」已在代码落地，只有「趋势悬浮读数」确为半做，本轮补齐。

**本轮落地**：
1. `src/render.js` `sparkline()` 增整条命中区 `.ml-spark-hit`、竖向游标 `.ml-spark-cursor-line` 与游标点 `.ml-spark-cursor`；鼠标 `pointermove`、触摸 `pointerdown` 按最近点调用 `onPick`，`pointerleave/pointercancel` 恢复默认说明。趋势区新增底部读数行（默认「最近 N 次换页 · 只存本地 · 轻点或悬停曲线查看单步读数」→ 命中时「压力 72% · 第 3/4 次换页」），`series` 保留真实步号，过滤缺失值不改变步号。
2. `src/core.js` 新增双语键 `trend.hint` / `trend.readout`。
3. `src/style.css`：`.ml-spark { cursor: crosshair; touch-action: pan-y; }`、命中区透明、游标 `pointer-events:none`；`--ml-tired` / `--ml-pain` 收口两处曲线色（4 个使用点），纸灯/绿茵主题加深为 `#2E6CA8` / `#9A4B2A`（对底色 4.75–5.47:1，原值仅 2.14–2.55:1）；token 基线 346 → 342（`tools/theme-token-baseline.json` 同步）。
4. `src/deco.css`：`.ml-deco-pick` 加 `content-visibility: auto; contain-intrinsic-size: 88px 84px;`，121+ 项图库选择器跳过视口外渲染。
5. `docs/OPTIMIZATION-BACKLOG.md` 重写为 2026-12-23 核查版：纠正旧状态，列出本轮落地、已落地、待办（P1/P2）、候选功能池、已否决项与设计约束。

**验证**：
- 定向：`core` 29/29、`dom` 70/70、`contract` 107/107 PASS；新增 4 条测试（趋势读数 DOM 1 条、趋势读数契约 1 条、图库长列表契约 1 条、曲线 token 对比度 1 条）。
- Chromium 390×844 触摸环境：悬停读数 `active=1` / `压力 72% · 第 3/4 次换页` / 游标显示；图库 `count=122`、`contentVisibility=auto`、`containIntrinsicSize=auto 88px auto 84px`、`gridScrollable=true`；无 pageerror。
- 门禁：`version-check` PASS 2.1.0；`check-theme-tokens` PASS 342/342；`bench-budget --check` PASS 308,256 B（js 207,194 / css 101,062）；`bench-runtime --check` PASS（boot.total 21.5ms / step.p50 0.5ms / opt200.p95 31ms / longTask.max 87ms）。
- 全量 `node tools/run-tests.js` → **613/613 PASS**（51 文件，407.4s，fail 0 / cancelled 0 / skipped 0）。

未改版本号（2.1.0），未打包，未发布。

## §39 第二轮迭代：状态条合成层 / 图库减负 / 140% 排版 / 重场景门禁（2026-12-23）

**核查**：离线复测上一轮结果（613/613 PASS，token 342，budget 308,256 B），对照 `docs/OPTIMIZATION-BACKLOG.md` 的 P1 待办：状态条仍过渡 `width`，140% 字号只做过 100%/280px 走查，`bench-runtime.js` 只覆盖 200 选项；另发现图库 122 项每张缩略图各建一只 `IntersectionObserver`，打开时同步创建 122 只观察器与 122 个 click 闭包。

**本轮落地**：
1. **状态条合成层动画（宿主 + 自绘）**：`maplelantern-native.css` 的 `#statmeters :is(.meter,.rightMeter) > div`（含第三方额外行）改 `width:100% !important; transform-origin:left center; transform:scaleX(var(--ml-meter-pct,0)); transition:transform 180ms ease`；`maplelantern-native.js` 新增 `syncMeterFills(host)`，在 `markStatmeters()` 里按宿主 inline width 写三位小数 `--ml-meter-pct`（**不覆盖 inline width**，`readPercent` / 读数仍读它）。`style.css` 的 `.ml-bar-fill` 改 `width:100%; transform:scaleX(var(--ml-bar-scale,0)); transition:transform .22s ease`，`render.js` 新增 `setBarFill()` 写 `--ml-bar-scale`。
2. **图库 122 项减负**：`deco-panel.js` 把逐图 `IntersectionObserver` 改为共享 `thumbObserver()`（进入视口即 `unobserve`，列表重建时 `pruneThumbObserver()` 摘掉已删节点），每项 click 闭包改为网格级事件委托，逐项 `appendChild` 改为 `DocumentFragment` 一次插入。`tests/deco-panel.test.js` 断言 122 项共 1 只观察器、触发单张只加载 1 张。
3. **140% 字号与 320 边界**：`style.css` `.ml-stat-v` / `.ml-slot-v` 改 `white-space:normal; overflow-wrap:anywhere; line-height`，金额主卡 `.ml-stat.is-accent .ml-stat-v` 保持 nowrap；`.ml-head` 加 `overflow:hidden` 裁掉 `::after` 打开扫光造成的横向溢出。
4. **运行时门禁扩展**：`tools/bench-runtime.js` 增加 `decoOpenMs:80`、`galleryOpenMs:240`、`galleryScrollMs:20`、`passageLongMs:200` 四个预算与对应 p95 指标；图库场景同时校验 `.ml-deco-pick` 数量 122、`content-visibility:auto`、`gallery.scroll` 12 步强制布局；`longTask.count` 保持首帧+opt 阶段口径，`longTask.max` 覆盖全阶段。`tests/runtime.test.js` 同步锁定阈值上限。
5. **文档**：`docs/OPTIMIZATION-BACKLOG.md` 新增第二轮落地章节，P1 状态条 / 140% 走查 / 门禁扩展勾选完成；剩余 P1 为主题全量 token 化与主题矩阵视觉基线。

**验证**：
- 定向：`native-round2` 17/17、`deco-panel` 17/17、`dom` 71/71、`contract` 109/109、`runtime` 5/5、`theme-token` 2/2 全 PASS；本轮新增 4 条测试（native 状态条 1、contract 状态条 1、contract 排版 1、dom 自绘条 1），更新图库观察器断言。
- Chromium 390×844 DPR2 触摸环境：注入 `#stresscaption` 70% 宿主条，`--ml-meter-pct=0.700`、computed transform `matrix(0.7,0,0,1,0,0)`、fill/track 32/46≈0.70、`transition-property: transform`；宿主宽改 25% 后 `0.250` 且读数 `25%`。
- Chromium 390×844 / 320×700、`scale=140` 逐 7 个页签：`badCount=0`，无可见元素越界与省略号截断；面板 `scrollWidth==clientWidth`（372/372、302/302），点击页签后不再出现 818/664 的横向滚动宽度；`School Hallway` 与 `checkered scarf` 确认折成两行。
- 门禁：`version-check` PASS 2.1.0；`check-theme-tokens` PASS 342/342；`bench-budget --check` PASS **309,296 B**（js 208,168 / css 101,128）；`bench-runtime --check` PASS（boot.total 34.3ms / step.p50 1.0ms / opt200.p95 32ms / longTask.max 216ms / deco.open.p95 26.7ms / gallery.open.p95 134ms / gallery.scroll.p95 0ms / passage.long.p95 103ms）。
- 全量 `node tools/run-tests.js` → **617/617 PASS**（51 文件，401.9s，fail 0 / cancelled 0 / skipped 0）。

未改版本号（2.1.0），未打包，未发布。

## §40 2.1.1 升版与发布（2026-12-23）

**范围**：2.1.0 之后累计两轮迭代（趋势读数 / 图库长列表 / 曲线 token；状态条合成层 / 图库观察器与事件委托 / 140% 字号与 320 边界 / 重场景运行时门禁），一次收口到 **2.1.1**；图库未改，保持 **2.0.0**，不重打图库包。

**升版动作**：
- 六源同改：`src/boot.json`、`src/core.js`、`src/dossier-core.js`、`src/deco-core.js`、`package.json`、`package-lock.json` 顶层与根包版本 → **2.1.1**（`es-set-tostringtag` 依赖版本不动）。
- 文档同步：`README.md`（当前版本 + 2.1.1 重点）、`src/README.md`、`docs/FUNCTION-MATRIX.md`（头部版本 + 两轮增量行标为 2.1.1）、`docs/KNOWLEDGE-GRAPH.md`（头部版本 + 节点标为 2.1.1）、`docs/UPSTREAM-MATRIX.md`、`docs/OPTIMIZATION-BACKLOG.md`（基线 2.1.1、实测数字）。
- `node tools/version-check.js` → **PASS 2.1.1**（六源 + 图库依赖 + 文档）。

**验证**：
- 全量 `node tools/run-tests.js` → **617/617 PASS**（51 文件，405.0s，fail 0 / cancelled 0 / skipped 0）。
- `node tools/check-theme-tokens.js` → PASS 342/342；`node tools/bench-budget.js --check` → PASS **309,294 B**。
- `node tools/bench-runtime.js --check` → PASS：boot.total 32.7 / step.p50 0.8 / opt200.p95 31 / longTask.max 158 / deco.open.p95 32.6 / gallery.open.p95 96 / gallery.scroll.p95 1 / passage.long.p95 133。
- Chromium 390×844 / 320×700（DPR2，140% 字号）：7 页签无横向溢出、pageerror 0；图库 122 项 `content-visibility:auto` 可滚动；状态条 70% → `matrix(0.7, 0, 0, 1, 0, 0)`、`transition-property: transform`、宿主 inline width 保留、额外行 0.350；趋势悬停读数显示并可恢复。

**打包**：`python3 tools/pack.py --force`（Linux 确定性口径：POSIX 排序、固定 1980-01-01、deflate level 9），连打两次 sha256 一致。产物 `dist/MapleLantern-2.1.1.mod.zip`：**21 条目 / 350,577 B / sha256 `f70baf74de08efb27226ca08c1edb90dae5e458c82eff378d2c4ebfa4823102d`**；zip 回读 21 条目与 `src/` 逐字节一致。

**发布**：tag `v2.1.1`，Release 挂本体包；图库包保持 2.0.0。发布地址：<https://github.com/TXF182/MapleLantern/releases/tag/v2.1.1>

## §41 第三轮迭代：非 style 主题 token 清零 + 主题矩阵视觉基线（2026-12-23）

**范围**：2.1.1 已发布后继续做 P1 底座，不动版本号、不打包、不发布。本批把 `custom.css` / `effects.css` / `deco.css` 的 69 处普通规则硬编码色收进 token，并补上 9 主题视觉基线，供后续 `style.css` 剩余 273 处分批 token 化时做前后判据。

**本轮落地**：
1. **`custom.css`（7 → 0）**：`html[data-mlc="on"]` 根块新增 `--mlc-btn-sheen`（按钮三段高光）与 `--mlc-card-sheen`（舞台卡片高光），正文选项、`.ml-option-group`、舞台选项、舞台卡片四处 `background-image` 改 `var()`。
2. **`effects.css`（61 → 0）**：`:root` 新增 `--ml-mask-ink: #000`，全部 24 处遮罩 `#000` 改 `var(--ml-mask-ink)`；`cyberpunk / amber / auto / jade / star / fog / school / paper` 的 `.ml-ambient::before/::after` 背景渐变分别收进作用域内 `--ml-fx-layer-bg`；`auto` 天光去掉 `var(--ml-sky-*, rgba(...))` 中已有主题兜底的 fallback。逐个主题用 Chromium 1280×900 读取 `::before/::after` 的 `backgroundImage` / `webkitMaskImage` 与改前比对，9 主题 0 差异。
3. **`deco.css`（1 → 0）**：去掉 `.ml-deco-external` 在 `color-mix` 前重复的静态 `rgba(198,138,46,.12)` fallback，正式值仍为 `color-mix(in srgb, var(--ml-warn) 10%, var(--ml-bg-soft))`。
4. **主题矩阵视觉基线**：新增 `tools/theme-matrix.js`（`--update` / `--check`），Chromium 390×844 DPR1，固定禁用动画/过渡，9 主题 × 设置/此刻两页；基线 `tests/visual-baseline/theme-matrix/` = 18 张 WebP(q85) + `manifest.json`（约 480 KB），`--check` 在 Chromium canvas 内做与 pixelmatch 同口径的 YIQ 像素差（threshold 0.12，单图阈值 0.3%）并校验主题顺序、面板宽度、页面无横向溢出、pageerror；不依赖 sharp/pixelmatch 包。
5. **测试**：`tests/theme-token.test.js` 加第一批收敛断言（effects/custom/deco 清零、总量 ≤273 且全在 style）；`tests/theme-matrix.test.js` 加视觉基线清单、18 图哈希、指标与 pixelmatch 工具断言。

**验证**：
- 定向：`node --test tests/theme-token.test.js tests/theme-matrix.test.js tests/contract.test.js` → **118/118 PASS**；`node tools/theme-matrix.js --check` → **PASS（9 主题 / 18 张，0.000% 差异）**；`node tools/check-theme-tokens.js` → PASS，普通规则硬编码色 **342 → 273**（style 273 / 其余 0）。
- 全量：`node tools/run-tests.js` → **619/619 PASS**（51 文件，419.97s，fail 0 / cancelled 0 / skipped 0）。
- `version-check` → PASS 2.1.1；`bench-budget --check` → PASS **309,462 B**（js 208,166 / css 101,296）；`bench-runtime --check --runs 7` → PASS（boot.total 37.4ms / step.p50 0.8ms / opt200.p95 48ms / longTask.max 218ms / deco.open.p95 25.6ms / gallery.open.p95 121ms / gallery.scroll.p95 1ms / passage.long.p95 65ms）。
- 9 主题环境层 computed style 改前/改后逐项比对 1280×900（`::before/::after` 的 backgroundImage / maskImage）：0 差异；390×844 主题矩阵 18 张全过。

未升版（仍 2.1.1），未打包，未发布；GitHub 新 PAT 已验证可用（`TXF182`），本轮未做远端写入。

## §42 第四轮迭代：style.css 全量 token 化（2026-12-23）

**范围**：2.1.1 已发布后继续收口 P1 底座，不动版本号、不打包、不发布。目标：把 `style.css` 剩余 273 处普通规则硬编码色全部收进 token，并用既有 9 主题视觉矩阵 + 全 DOM / 合成状态计算样式对比守住视觉一致性。

**取证与做法**：
1. **先对比后改**：改动前临时备份 `style.css`（验证后删除），后续以旧样式覆盖新样式逐元素比 25 个计算样式属性；`tools/theme-matrix.js --check` 作像素级回归。
2. **基础语义 token**：`#ml-root` 基础块新增 `--ml-cool` / `--ml-bar-{cool,jade,amber,danger,rose}`、`--ml-scrim-bg`、`--ml-toast-bg/shadow`、`--ml-scroll-thumb`、`--ml-head-bg/sweep`、`--ml-tab-hover-bg`、`--ml-panel-border/shadow/sheen`、`--ml-sheet-top`、`--ml-picker-shadow`、`--ml-solid-shadow`、`--ml-card-shadow`、`--ml-btn-shadow`、`--ml-seg-checked-border/shadow`、`--ml-stat-accent-bg/border/shadow`、`--ml-mark-face/shadow`、`--ml-orb-face/face-border/face-shadow/ring-rest/ring-glow/flame-bg/flame-glow/active-shadow`、`--ml-ring-shadow/core`、`--ml-chip-night-*` / `--ml-chip-dusk-*`、`--ml-color-dot-highlight/wheel/wheel-ink/wheel-shadow`、`--ml-slider-focus`、`--ml-switch-on-border`、`--ml-pressed-shadow`、`--ml-coach-shadow`、`--ml-cb-edge`、`--ml-pv-scene-shade/inset-highlight/tile-ring` 等。
3. **主题块补齐与规则收敛**：`amber / cyberpunk+auto / jade / grass / star / paper` 主题块新增对应 `--ml-panel-border`、`--ml-panel-shadow`、`--ml-mark-face`、`--ml-mark-shadow`、`--ml-card-shadow`、`--ml-seg-checked-*`、`--ml-orb-face*` 覆写；赛博块新增 `--ml-cy-*` / `--ml-panel-stripe*` / `--ml-seg-checked-*` / `--ml-cy-bar-*` / `--ml-cy-btn-*` / `--ml-cy-flame-*`。删除各主题重复的 `.ml-mark` / `.ml-panel` / 强调卡阴影 / 分段选中 / orb 覆写规则块，统一由基础规则引用 token。
4. **中途发现的回归与修法**：合成状态对比发现 `cyberpunk/auto` 在 `[data-sheet="1"]` 抽屉模式下主题纹理被抽屉顶部渐变覆盖（删旧 `.ml-panel` 高阶规则后的优先级回退）。补回 `#ml-root:is([data-theme="cyberpunk"], [data-theme="auto"]) .ml-panel { background-color: var(--ml-panel-bg); background-image: var(--ml-tex-panel); }`，复验 180 个状态 0 差异。
5. **预览与原生**：9 个 `[data-theme-preview="..."] .ml-theme-scene` 背景移入局部 `--ml-pv-scene-bg`，auto 卡中心 A 用 `--ml-pv-auto-*`；`html[data-ml-native="on"][data-ml-theme="paper"]` 增加 `--mln-paper-goods-*`，便利店商品字色改引用；`.ml-native-entry-wrap` 增加 `--mln-entry-line/bg/ink/bg-hover`。
6. **零散项**：orb 四相位火焰在相位规则里设局部 `--ml-orb-flame-*`；chip、toast、coach、scrim、sheet、switch、slider 焦点、vdelta/delta-chip 冷色、color-dot、按压态、orb active、solid 阴影、凝光层、ring、head/body 滚动条、旧的 `box-shadow` fallback 等均改为变量。
7. **门禁与测试**：`tools/theme-token-baseline.json` → `total: 0`、六源 perFile 全 0；`tests/theme-token.test.js` 改为「全量收敛锁定：六源普通规则硬编码色清零」；`tests/contract.test.js` 4 条旧字面量断言改守 token 语义（紫夜 `--ml-mark-face` + `--ml-panel-shadow` 40px 内光；强调卡 `--ml-stat-accent-shadow` 26px/-8px；纸灯 `--mln-paper-goods-ink: #E8DFD2` 且商品卡声明消费该 token；凝光 `--ml-panel-sheen` 径向渐变 + `background-image: var(--ml-panel-sheen), var(--ml-tex-panel)`）。

**验证**：
- `node tools/check-theme-tokens.js` → PASS，普通规则硬编码色 **273 → 0**（style/ui-kit/effects/custom/deco/ornaments 全 0；主题定义块色值 715）。
- `node tools/theme-matrix.js --check` → PASS，9 主题 / 18 张，全部 **0.000%**。
- 全 DOM 计算样式对比（9 主题 × 设置/此刻，全部元素与伪元素 25 属性）：**0 差异**。
- 合成状态对比（9 主题 × 实底/抽屉/色盲/原生 × 悬浮球 4 相位，32 个关键选择器，180 状态）：修复赛博抽屉优先级后 **0 差异**。
- 定向 `node --test tests/theme-token.test.js tests/theme-matrix.test.js tests/contract.test.js` → **118/118 PASS**。
- 全量 `node tools/run-tests.js` → **619/619 PASS**（51 文件，404.2s，fail 0 / cancelled 0 / skipped 0）。
- `node tools/version-check.js` → PASS 2.1.1；`node tools/bench-budget.js --check` → PASS **310,419 B**（js 208,166 / css 102,253）。
- `node tools/bench-runtime.js --check --runs 7` → PASS：boot.total 29.8ms / step.p50 0.7ms / opt200.p95 49ms / longTask.max 181ms / deco.open.p95 26.3ms / gallery.open.p95 106ms / gallery.scroll.p95 1ms / passage.long.p95 73ms。

未升版（仍 2.1.1），未打包，未发布。

## §43 第五轮迭代：主题可访问性、区分度与说明预览（2026-12-23）

**范围**：2.1.1 已发布后按用户「除了新增主题，其他全做了」落地 v2 主题优化清单：不改存档格式、不新增第 10 套主题、不删除既有主题；版本仍 2.1.1，未打包、未发布。

**改动**：
1. **三层表面 AA**：`PALETTES`（`src/core.js`）与 `style.css` 各主题块、`maplelantern-native.css` 同步修色，重点补 `--ml-faint`、`--ml-jade`、`--ml-rose`、`--ml-danger` 在 `bg / bgSoft / bgRaise` 上的可读性；`paper` faint `#695B4E`、`grass` faint `#4C6555`、`jade` faint `#8BB6AA`、`star` faint `#A594B9`、`amber` faint `#9D917C`、`cyberpunk` faint `#7F98B8`、`fog` faint `#92ABA5`、`school` faint `#889E90`。原生 `--mln-surface-3` 同步压深（amber `#221C13` / jade `#173D34` / fog `#18353A` / school `#223227`），四层表面全部 ≥4.5:1。全主题最低对比度 `paper rose on bgSoft = 4.55:1`。
2. **区分度**：`fog` 强调色从琥珀金改为冷雾蓝 `#9DC4DA`（与 amber 强调色 ΔE 57.8、jade 30.5）；`school` 从暖黑褐改为绿黑板 `bg #101A14 / bgSoft #17251D / bgRaise #203126` + 粉笔灰绿 `accent #AFC29A`，语义 jade 改 `#7FB0FF`、rose `#D99A86`、danger `#F2788A`；与 amber 强调色 ΔE 29.7、整套色板平均 ΔE 18.5。测试新增语义色（accent/jade/rose/danger）两两 ΔE ≥18 护栏，实测最低 21.2。
3. **auto 改名与宿主色校验**：`auto` 中文显示名「自动」→「跟随游戏」、英文 `Follow Game`，`reset.theme` 同步；预览卡字形 `A` → `↻`。`core.js` 新导出 `cssColorToHex`（支持 `#RGB/#RRGGBB/rgb()/rgba()`；alpha<1 与命名色返回 null）与 `hostAccentColor`：宿主色需对 `bg/bgSoft/bgRaise/accentInk` 均 ≥4.5:1，否则回退 `#5B8DEF`。`render.js` 新增 `hostTokenValue`（读 documentElement→body 计算样式）与 `applyThemeSurface`：仅 auto 写校验后的 `--ml-accent`，`CSS.supports` 支持时写 `color-mix` 到 `--ml-accent-soft`，转发 `radius/cardRadius`，离开 auto 清掉内联覆盖。
4. **色弱非颜色线索 + 角色 token**：根块新增 `--ml-success/arousal/trauma/focus` 语义别名，原生根块同步 `--mln-*`；趋势线、快捷状态点、趋势提醒、vdelta/delta-chip 改消费别名；`[data-cb="1"]` 下趋势线按 key 区分虚线型（stress `5 2`、trauma `1 3`、tiredness `6 2 1 2`、arousal `2 2`、pain `8 3`），快捷状态点改形状（方块/三角/菱形/胶囊/空心圈），趋势提醒边框改虚线。
5. **主题说明与预览/撤销**：`THEME_META` 9 项新增 `descKey`，中英文各一句说明；新增 `settings.themeHint` / `theme.previewing` / `theme.undo` / `theme.undoHint`；设置页主题卡下方新增 `.ml-theme-meta`（名称、说明、预览标记、撤销按钮）；鼠标悬停与键盘聚焦临时预览不写设置、触屏忽略；点击落盘后显示撤销，撤销恢复原主题与原 `themeMode`（含跟时段）；`themeMode=phase` 时点当前基准主题也强制固定并 toast。主题列表改用 `C.THEME_META.map(...)`。
6. **取证过程中修掉的问题**：① `cssColorToHex("#abc")` 初版未扩展三位十六进制 → 支持 `#RGB` 扩展；② jsdom 下宿主 CSS 变量若在挂载后才注入，宿主色已在 DOMContentLoaded 挂载时读定为空 → `tests/env.js` 新增 `hostCss` 钩子，在挂载前注入 `:root{--dgu-accent:…}`，DOM 测试真实覆盖采用/回退两条路径；③ 旧 DOM 断言要求 `--ml-accent` 保留 `var(--dgu-accent)`，与新「先校验再落值」契约冲突 → 改为断言回退 `#5B8DEF` + radius/cardRadius 转发；④ 焦点停在 A 卡、鼠标掠过 B 卡再移开时，旧逻辑因「焦点在主题组内」直接 return 把 B 的预览留在屏上 → `restoreAfterPointer()` 回到焦点卡预览，无焦点卡则回已保存主题；⑤ 跟时段模式下悬停基准主题卡时旧逻辑误判为当前主题直接还原（屏上仍是时段主题）→ `previewThemeSurface()` 在 phase 模式始终预览目标卡，固定模式才跳过当前主题。

**验证**：
- `node tools/check-theme-tokens.js` → PASS（普通规则硬编码色 0；主题定义块合法色值 777）。
- `node --test tests/core.test.js tests/theme-matrix.test.js tests/theme-token.test.js` → 41/41 PASS。
- `node --test tests/contract.test.js` → 109/109 PASS；`node --test tests/dom.test.js` → 74/74 PASS。
- `node tools/theme-matrix.js --update` → 9 主题 / 18 张重建；`--check` → PASS（18/18 0.000%，0 pageerror）。
- 全量 `node tools/run-tests.js` → **625/625 PASS**（51 文件，404.2s，fail 0 / cancelled 0 / skipped 0）。
- `node tools/version-check.js` → PASS 2.1.1；`node tools/bench-budget.js --check` → PASS **314,121 B**（js 210,995 / css 103,126）；`node tools/bench-runtime.js --check --runs 7` → PASS（boot.total 35.3ms / step.p50 0.8ms / opt200.p95 44ms / longTask.max 152ms / deco.open.p95 29.9ms / gallery.open.p95 89ms / gallery.scroll.p95 1ms / passage.long.p95 82ms）。
- 视觉目视：9 主题设置页 390×844 拼接图检查，说明行、预览标记与撤销按钮排版正常、无溢出（临时拼图已删除）；Chromium 280×844 实测 `.ml-theme-meta` 宽 238px、右缘 259px 在面板右缘 272px 内，撤销按钮 43×32 不越界，页面 `scrollWidth=280`，真机鼠标悬停/离焦预览 `jade→paper` 还原正确。

**2026-12-24 交付复核与修补**：
- 复核范围：git 工作区（19 个已改文件 + 未跟踪主题矩阵工具与 18 张基线）、fog/school/grass/paper/jade/star 的 `style.css` 主题块与原生主题块旧色残留、`cssColorToHex`/`hostAccentColor`/`hostTokenValue`/`applyThemeSurface` 实现、9 套中英文说明、主题预览/撤销与主题模式控件交互。
- 修补 ①：主题卡点击落盘后接着手动切「主题跟随时段（固定/跟时段）」，旧撤销按钮仍保留且会连同后来切换的模式一起回滚。`render.js` 主题模式 `segmented` 回调先 `clearUndo()` 再 `setSetting("themeMode", v, false)`；补 DOM 回归用例「切换跟时段模式后清掉旧撤销，避免撤销回滚后来的模式选择」。
- 修补 ②：跟时段模式下点新主题时 `setSetting("theme", v)` 会把 `themeMode` 自动切回 `fixed`，但隐藏的旧实现提前改写 `themeMode`，导致页面上的主题模式分段控件仍显示「跟时段」且没有关闭提示。现改为：换新主题走 `setSetting` 的统一路径（自动固定并 toast），点当前基准主题保留显式固定 + toast；主题卡点击与撤销后都调用 `syncModeControl()` 同步模式控件选中态；补 DOM 回归用例「主题跟时段：点别的主题自动固定、模式控件同步、提示关闭时段跟随」。
- 复核验证：`node --test tests/dom.test.js` → **76/76 PASS**；`node --test tests/core.test.js tests/theme-matrix.test.js` → 38/38 PASS；`node --test tests/theme-token.test.js` → 3/3 PASS；`node --test tests/contract.test.js` → 109/109 PASS；全量 `node tools/run-tests.js` → **627/627 PASS**（51 文件，403.5s，fail 0 / cancelled 0 / skipped 0）；`node tools/theme-matrix.js --check` → PASS（18/18 0.000%）；`node tools/check-theme-tokens.js` → PASS（普通规则硬编码色 0）；`node tools/bench-budget.js --check` → PASS **314,755 B**（js 211,629 / css 103,126）；`node tools/bench-runtime.js --check --runs 7` → PASS（boot.total 31.2ms / opt200.p95 32ms / longTask.max 176ms / gallery.open.p95 107ms / passage.long.p95 71ms）；`node tools/version-check.js` → PASS 2.1.1。

未升版（仍 2.1.1），未打包，未发布。

## §44 2.1.2 升版与发布（2026-12-24）

**范围**：2.1.1 之后累计第五轮主题可访问性优化（三层表面对比度、雾港/旧校舍区分度、`auto` 改名「跟随游戏」与宿主强调色校验、色弱非颜色线索、9 套主题说明与预览/撤销）、第三至四轮 CSS 全量 token 化与 18 张主题矩阵视觉基线，以及交付复核修补（模式控件同步、旧撤销清理）；一次收口到 **2.1.2**；图库未改，保持 **2.0.0**，不重打图库包。

**升版动作**：
- 六源同改：`src/boot.json`、`src/core.js`、`src/dossier-core.js`、`src/deco-core.js`、`package.json`、`package-lock.json` 顶层与根包版本 → **2.1.2**。
- 文档同步：`README.md`（当前版本 + 2.1.2 重点）、`src/README.md`、`docs/FUNCTION-MATRIX.md`（头部版本 + 2.1.2 收口行）、`docs/KNOWLEDGE-GRAPH.md`（头部版本 + 2.1.2 发布增量）、`docs/UPSTREAM-MATRIX.md`、`docs/OPTIMIZATION-BACKLOG.md`（基线 2.1.2）。
- `node tools/version-check.js` → **PASS 2.1.2**（六源 + 图库依赖 + 文档）。

**验证**：
- 全量 `node tools/run-tests.js` → **627/627 PASS**（51 文件，404.5s，fail 0 / cancelled 0 / skipped 0）。
- `node tools/check-theme-tokens.js` → PASS（普通规则硬编码色 0）；`node tools/theme-matrix.js --check` → PASS（9 主题 / 18 张，0.000%）；`node tools/bench-budget.js --check` → PASS **314,757 B**（js 211,631 / css 103,126）；`node tools/bench-runtime.js --check --runs 7` 在 2.1.1 同源码上 PASS（版本串变更不影响逻辑）。

**打包**：`python3 tools/pack.py --force --verify-note "version-check 2.1.2 + 627 tests + budget/runtime PASS"`（Linux 确定性口径：POSIX 排序、固定 1980-01-01、deflate level 9），连打两次 sha256 一致；zip 回读 21 条目与 `src/` 逐字节一致。产物 `dist/MapleLantern-2.1.2.mod.zip`：**21 条目 / 356,210 B / sha256 `c0ed56182a9f9334e9fabb29ce28421db8fb7ae5910c98f606221c3475bee1f8`**。

**发布**：tag `v2.1.2`，Release 挂本体包；图库包保持 2.0.0。发布地址：<https://github.com/TXF182/MapleLantern/releases/tag/v2.1.2>

## §45 2.1.3 全量代码审查落地（2026-12-27，未升版）

**范围**：按 `MapleLantern-2.1.3-代码全量审查.md`（8 分区：core/render、native、deco、dossier、small、css、tests-tools、cross）与 `docs/OPTIMIZATION-BACKLOG.md` §3.D 主题专项，用户拍板「该修的全修」：P1×6 全修、可闭环 P2 尽量全修、P3 低风险清理 + §3.D P1×3/P2×4。版本仍 **2.1.3**，未打包、未提交、未发布，图库 2.0.1 未动。文件级落地明细见 `docs/OPTIMIZATION-BACKLOG.md` §7 与 §3.D.1。

**主要改动**：
1. **core.js / render.js**：`sanitizeSettings` 补 `themeMode/solid` 默认；`openThirdParty` 延迟 click 加 disposed + isConnected 守卫并入 state timer；`PerformanceObserver` 句柄入 state 并 destroy 断开；destroy 从 `els.body` 摘 scroll；`renderActive` 支持传入已构建 model；insights 脏检查；配置/历史/文件 256KB 上限；`normalizeHex` 支持 3 位 hex；`fitTabs` 批量读；`mount` disposed 守卫与 timer/DOMContentLoaded 回收；`passageName` 兼容对象形态；删未消费 `penetrate`；词典补 `compat.*.action`×6、`assets.err.*`×8、`toast.settingsReset`；英文 `worn.note` 修正。
2. **maplelantern-native.js**：删 4 个死函数；商店工具/统计合并/统计折叠行/CE 分隔壳/单选属性补还原逆操作；`featsTimer` 与 `later()/clearLateTimers` 调度器收编 onClick setTimeout；resize 120ms 防抖（zoom 观察器 immediate）；`mount` disposed 守卫；`applyFloatPosition` 缓存尺寸；`table` 白名单精确化；`persistQuickBlacklist` 走 `sanitizeSettings`；金额保留前后缀；适配器加 `actionKey`；**overlayFinder 观察目标评估后保持 `doc.documentElement`**（`#customOverlay` 可能在 `#story` 外，收窄会漏换代，contract 1.3.1 同口径）。
3. **deco**：`bgExcluded` 导出与旧 `bgOff/fgOff` 迁移；预设走 sanitize；缺图落 missing 缓存 + retryPack 清；`deco.css` 补 hidden/删死规则/color-mix 兜底/pixelated 前缀；删 packCount/packTotal/timer；失败落库补 drop；`lang()` 缓存；`detectExternal` 清单缓存；`catalogHas` 哈希；`cloneObject` 深拷贝兜底；滑杆 rAF 合并；本地缩略图 onerror。
4. **dossier**：`pane.contains(existing)` 复用判定；destroy 清 timer/拖动监听/drag/img 并回收 Theme（未销毁才调）与 Assets；Assets 新增 `destroy()`、IDB 失败可重试 + `dbState()`；无 PointerEvent 走 touch+mouse；commit base `draft || readSettings()`；开关失败回刷 aria；`getSettings` 空值回落；损坏设置留痕 `consumeSettingsReset()` + 面板提示一次；IDB 成功清 memory；toBlob 定时器清理；非图片早校验；错误统一 `{code, detail?}` + `errText` 查 `assets.err.<code>`（词典回落主 core，不再双份）；观察器收窄 `#ml-pane`；删 `urlFor/releaseAll/hasColors/RESET_GROUPS.veil`；clone 浅拷贝；IDB 记录 `RECORD_VERSION=1` + 校验；魔法数提常量。
5. **tools / CI**：CI 接 `bench-runtime` + `theme-matrix`（Node 20/22）；两脚本 `--allow-missing-browser` 在 CI 打 SKIP；`check-theme-tokens` 纳入 native.css + 主题作用域色值规则；`pack*.ps1` git 走 PATH；`pack-image` 白名单；`run-tests` 透传 spawn error + 超时；`cheat-panel` settle 超时抛错；`version-check` 核对主 README 图库版本。
6. **CSS 主题专项**：forced-colors 两处（native 块置于 CE 主题段前，避免被 `feedback-187` 切片误纳）；新增 `--ml-line-ctl` 控件边界 token（8 主题 alpha，三表面 ≥3.0；`--ml-line-strong` 因 contract 钉死 grass .46 未全局抬亮）；`prefers-contrast: more` 仅 `#ml-root[data-contrast="auto"]`；`color-scheme`（paper/grass light）；`::selection` 主题感知；新 `tools/check-theme-a11y.js`（APCA Lc，默认 exit 0，`--check` 仅 muted<60/faint<40 失败）+ `tests/theme-a11y.test.js`；`:focus-visible` 收口、`-webkit-backdrop-filter` 伴生、`color-mix` 兜底、hover 收口到 `@media (hover: hover) and (pointer: fine)`、`100vh` 走 `--ml-vh`。

**集成修正**：contract 1.3.7 断言改 `panelBody.removeEventListener`；`dossier-panel.destroy` 仅在 Theme 未销毁时调 `Theme.destroy()`（修复 dom 级联 `['native','theme','panel']` 双调）；`native-206` 断言接受 `var(--ml-vh, 100vh)`；`feedback-187` 切片纯净（forced-colors 块前移）；`perf-layer` 侧栏光带 5 档 `background-size` 恢复（拆成 2 档会让纹理层跟 230% 放大）；`dolsmartphone` X 线颜色断言更新为 `var(--mln-text, CanvasText)`。

**预算收敛**：初测 js 220,157（超 3,157）。先删本轮新增行内注释（净省 ~2,100），再 dossier 词典去重（−333）、删死函数 `Core.oneOf` / `deco-panel.folderReady`、radio 属性名表生成 selector。**预算数字未改**。终值：**js 216,645 / 217,000（余 355）**、**css 104,646 / 107,000（余 2,354）**、**all 321,291 / 322,000（余 709）**。

**新增测试**：`review-core-render`（14）、`review-native`（17）、`review-deco`（16）、`review-dossier`（18）、`review-tools`（14）、`theme-a11y`（41 断言）。既有测试同步：`contract`（1.3.7）、`native-206`、`core`（英文词白名单 +apiVersion/customOverlay）、`theme-token`（七源口径）、`dolsmartphone-compat`。

**验证**：
- 全量 `ML_TEST_BATCH=8 node tools/run-tests.js` → **764/764 PASS**（61 文件，8 批，fail 0）。
- `node tools/version-check.js` → PASS 2.1.3；`node tools/check-theme-tokens.js` → PASS（基线 112，当前 105）；`node tools/check-css-classes.js --check` → PASS（318 class，unused 0）；`node tools/bench-budget.js --check` → PASS 321,291 B；`node tools/bench-runtime.js --check --runs 5` → PASS（boot.total 28.9ms / step.p50 0.6ms / opt200.p95 27ms / longTask.max 149ms / deco.open.p95 17.8ms / gallery.open.p95 89ms / passage.long.p95 57ms）；`node tools/theme-matrix.js --check` → PASS（9 主题 / 18 张，0.000%）。

**未做 / 留待拍板**：APCA 深色 muted/faint 低于 Lc 60 的调色（会动 18 张视觉基线）；native 三处壳逆操作（需真机）；`:has()` 正向改写、effects 死 keyframes、`.dol-shadow` blur（contract 钉死或需 JS 打标）；themeMode 第三模式 `system`；Python pytest 入 CI；playwright 进 devDependencies；ps1 在 Linux 实跑。详见 `docs/OPTIMIZATION-BACKLOG.md` §7.3。

未升版（仍 2.1.3），未打包，未提交，未发布。

## §46 第二轮收口：APCA 调色 + 静态兼容项闭环（2026-12-28，未升版）

**范围**：§3.D.1 与 §7.3 中能静态闭环的项；版本仍 **2.1.3**，未打包 / 未提交 / 未发布，图库 2.0.1 未动。明细见 `docs/OPTIMIZATION-BACKLOG.md` §7.5。

**已闭环**：
1. **APCA 深底 muted 调色**：6 套深底主题 muted 提亮至三层表面 Lc≥60（faint 实测已 ≥45，未动）。映射：cyberpunk `#97ADC8→#9FB4CE`、amber `#A99D87→#BBB09B`、jade `#9BC2B8→#9FC5BB`、star `#B6A4C8→#BCABCD`、fog `#A5B9B2→#A9BCB5`、school `#A6B8A9→#A9BBAC`。三处同步：`core.js` PALETTES（权威源，工具与 `core.test.js` 读它）、`style.css` `--ml-muted`、`maplelantern-native.css` `--mln-muted`；`custom.css` / `ui-kit.css` 兜底字面量跟随。候选 hex 先用复用 `check-theme-a11y.js` APCA 口径（0.0.98G）的本地脚本验算：muted 三层 Lc≥60、faint≥45、WCAG ≥4.5:1 同时满足，再落库。未新增第 10 套主题。
2. **statmeters 额外行 `:has()` attr 兜底**：`maplelantern-native.js` `markStatmeters` 遍历 `host.children`，对无 id 且含 `.meter/.rightMeter` 的第三方行打 `data-mln-meter-row="1"`；销毁遍历选择器与 `removeAttribute` 同步清标。CSS 5 条 attr 独立规则与 `:has` 规则双轨——`contract.test.js` D3 禁止选择器列表混排平铺成员与 `:has` 成员（旧 WebView 会整条丢弃），所以两套规则各自完整，未合并。
3. **effects 死 keyframes 清理**：删 `ml-tabline`、`mln-passage-in`（全 src / prototype 无 animation 引用，README 仅历史记述）；`contract.test.js` 必需名单去掉两项，原 B1「入场不得含 transform」用例改写为「两个死 keyframes 不得复现」回归守卫。

**复核确认上一轮已闭环**：digit-led `--400/--800/--550/--700` 均有字面量兜底；effects `min(32vmax,440px)` 前有 `width:32vmax` 基声明；ui-kit 三 token 回退链完整；侧栏 stats backdrop 已收至 `blur(6px) saturate(1.08)`。

**未做 / 留档**：
- `.dol-shadow` blur：contract 钉死 `blur(6px)`，现状即 6px，不再降半径、不改契约。
- themeMode=system：跨 core（themedFor/sanitize/DEFAULTS/词典）、render（分段控件第三项、OS 明暗解析、data-theme-mode、手选回拨、matchMedia 监听）与测试；二轮 js 余 245 B gzip，装不下，留档。
- pytest 入 CI、playwright 进 devDependencies、ps1 Linux 实跑：镜像缺依赖 / 避免锁文件大改 / 需 Windows 环境，仅文档留理由。
- native 三处壳逆操作（`.mln-ce-locs` / 裸竖线 `<br>` / `markShopCats`）：需真机样本，不造假还原。
- 其余 overlay 守卫 `:has()`（363 处）由 JS `data-mln-ce` / `data-overlay` 主标记兜底，不全量拆；`:is()` 分组选择器旧内核降级改动面大，留档。

**预算（未改预算数字）**：js **216,755 / 217,000（余 245）**、css **104,591 / 107,000（余 2,409）**、all **321,346 / 322,000（余 654）**。

**验证**：全量 `ML_TEST_BATCH=8 node tools/run-tests.js` → **765/765 PASS**（61 文件，8 批，fail 0）；`version-check` PASS 2.1.3；`check-theme-tokens` PASS（105）；`check-css-classes --check` PASS（unused 0）；`bench-budget --check` PASS 321,346 B；`bench-runtime --check --runs 5` PASS（boot.total 28.4ms / opt200.p95 29ms / longTask.max 127ms / gallery.open.p95 85ms / passage.long.p95 52ms）；`theme-matrix --check` PASS（9 主题 / 18 张，0.000%，基线已 `--update` 重建）；`check-theme-a11y.js --check` exit 0。
