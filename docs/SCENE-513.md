# DoL 0.5.13.8 新场景图库取证

> 1.9.4 仅修角色创建长说明选项布局，场景映射与图库未变；本文 1.9.3 的实机记录仍是场景基线。

> 对照材料：`DoL_0.5.12.13_vs_0.5.13.8_差异报告`（整合包为 `0.5.13.8 + 中文汉化 + goose-f + mysterious`，版本页显示 SNEAKY BUILD，无法严格区分官方与 goose/mysterious 改动）与 `DoL-ModLoader-Neo-0.5.13.8-v1.0.7.html`（66,808,443 B，SHA256 `5793c52633e264081c6af0e82f6458e6c965923e5e04019844af1ed64b42be1d`）。从 HTML 提取全部 `<tw-passagedata>` 得 16,456 条 passage、32,885,988 字符；`$location` 共 72 个取值，没有新增 `mine` / `scriptorium` / `library` / `helicopter` 独立 location，因此新场景大多要靠 passage 名接线。

## 新增图库键

| 图库键 | 场景 | 关键原文 | passage 前缀 |
|---|---|---|---|
| `mine_gate` | 矿洞入口 / 铁门 / 警戒带 | `Mine Return`：金属门、警察胶带、撕开后走下楼梯、陈旧空气 | `mine intro*` / `mine return*` / `mine revolt gate*` |
| `mine_tunnel` | 工作隧道 / 矿车 / 镐 / 合唱 | `Mine Job Mining`：隧道、镐击岩壁、看守盯着、锁链；`Mine Job Mining Song` 有矿工合唱 | `mine *` 兜底（除下列具体键） |
| `mine_quarters` | 看守宿舍 / 清洁工作 | `Mine Job Cleaning`：`You're in the guards' quarters. Rough figures enter and leave.` | `mine job cleaning*` / `mine birth*` |
| `mine_pit` | 惩罚坑 / 史莱姆 / 蜘蛛 / 触手 | `Mine Punishment` 被拖过隧道；`Mine Punishment Pit *` 多个盖着防水布的坑 | `mine punishment*` |
| `mine_maze` | 逃脱迷宫 / 提灯 / 木梯 | `Mine Escape Maze`：小洞穴、多条分支隧道、提灯火焰指向方向后熄灭、中央木梯通向上方洞口 | `mine escape maze*` / `mine escape victory*` |
| `mine_holding` | 奴隶营地 / 铁栅门 / 薄毯 | `Mine Night`：`You are in a small cave. The walls are bare. With all the other people in here, it's quite cramped.` | `mine night*` / `mine rest*` / `mine sleep*` / `mine passout*` |
| `scriptorium` | 神殿缮写室 / 高书架 / 卷轴 / 木梯 | `Temple Scriptorium`：`Tall shelves disappear into the dark above, laden with scrolls. A voiceless pushes a wooden ladder in eerie silence.` | `temple scriptorium*` / `temple scribe*` / `temple calligraphy*` |
| `library_forbidden` | 图书馆禁书室 / 暗门 / 纸箱 | `Library Altar Forbidden`：跟着悉尼穿过书架，到一扇与墙同色、无标记的门；门后漆黑，开灯后是纸箱堆和书 | `library altar forbidden*` |
| `park_pumpkin` | 公园南瓜雕刻赛 / 万圣节 | `Park Pumpkin`：南瓜雕刻桌、草地橙色碎屑、10 月 30 日比赛、冠军 £1000；`Park Pumpkin Competition` 有舞台与人群 | `park pumpkin*` |
| `kylar_tape_room` | 凯拉尔房间 / 录像带 / 电视 | `Manor Tape`：录像里是镇政厅舞台、满座观众视角、年幼凯拉尔紧张；现在的凯拉尔崩溃、躲进被子 | `manor tape*` |
| `helicopter` | 艾弗里直升机机舱 | `Avery Helicopter`：爬梯、坐进机舱、系安全带、隔着玻璃看到飞行员；问 `Where shall I have you dropped off?` | `avery helicopter*` |
| `museum_breeding` | 博物馆 Bleeding Ward 展区 | `Museum Breeding Ward`：再次找到 `Bleeding Ward` 画作，红色月亮在天空翻涌、下方水面闪光 | `museum breeding ward*` |
| `bus_ride` | 公交内景 / 通勤 / 恶棍 | `Bus seat`：拥挤的学生公交、雨打车窗；`Bus Thug *` 有贝利恶棍上车检查 | `bus ` 兜底，`bus station*` 与 `bus stop*` 优先 |
| `thug_street` | 雨夜后街 / 恶棍跟踪、巡逻、示众、对峙 | `Thug Exhibition Alley`：后街、湿砖墙、铁丝网、面包车车头灯；`Thug Patrol Walk` 在街上巡逻 | `thug *` 兜底（`thug rent` 精确走 `orphanage`，伏击/上车/转移优先走车厢） |
| `thug_van` | 面包车车厢 / 被塞进车、押运、转移 | `Thug Ambush Comply` 被塞进面包车；`Thug Trap Car Run` / `Thug Hound Transfer` 在车厢内 | `thug ambush*` / `thug trap car*` / `thug hound transfer*` / `thug rent intro 3*` |

## 接线口径

- 图库键加入 `src/deco-core.js` 的 `CATALOG`，自动背景/前景的选择器才能看到。
- `PASSAGE_PREFIX_MAP` 按最长前缀匹配：具体场景排在 `mine ` / `bus ` 之前；`Bus Station*` 命中 `bus_station`，`Bus Stop Alley*` 回退城镇街图，`Bush*` 不会被 `bus ` 误伤。
- 新图只在玩家显式加入自动名单后参与自动布景；`一键添加所有地点` 会按 121 个 `CATALOG` 键补齐。

## 资产规格

- 背景：512×256 RGBA，两帧 256×256 逐像素一致；内容矩形 `x=32..247, y=0..193`，外圈透明，底部 62px 留给人物。
- 前景：512×256 RGBA，两帧一致；人物绝对安全区每帧 `x=86..237` 全高 alpha=0；仅左带 `32..85` 与右带 `238..247` 可有像素；本批 15 张不透明占比 2.93%–18.62%，低于 30% 硬上限。
- 校验：`docs/foreground-style/validate_foreground.py` 全库放行口径 **121/121 PASS**；严格静态口径 **117/121 PASS**（4 张既有动画帧按白名单）。

## 真实加载验证（2026-12-09）

- 环境：`DoL-ModLoader-Neo-0.5.13.8-v1.0.7.html` + 临时 `file://` profile；用 Neo 的 `addModIndexDB` 依次装入 `MapleLantern-1.9.3.mod.zip` 与 `MapleLantern-ImagePack-1.9.0.mod.zip`，重载后检查。
- 本体 `MapleLanternDeco.VERSION = 1.9.3`，`CATALOG.length = 121`；Scenery 页状态条 `Gallery connected · Background 121 / Foreground 121`，`data-deco-pack-status` 为 `is-ready`。
- 背景/前景各取 `mine_gate` 与 `thug_street` / `thug_van` 缩略图，均从图库包解码为 `512×256` 的 `data:image/png`，`data-thumb-state="ready"`。
- 自动布景实测：`Mine Intro → mine_gate`、`Mine → mine_tunnel`、`Mine Job Cleaning → mine_quarters`、`Mine Night → mine_holding`、`Mine Punishment Pit Slimes → mine_pit`、`Mine Escape Maze → mine_maze`、`Temple Scriptorium Altar 3 → scriptorium`、`Library Altar Forbidden 2 → library_forbidden`、`Park Pumpkin Competition 3 → park_pumpkin`、`Manor Tape 4 → kylar_tape_room`、`Avery Helicopter Gossip → helicopter`、`Museum Breeding Ward Joke → museum_breeding`、`Bus Chikan Start → bus_ride`、`Thug Ambush Comply → thug_van`、`Thug Trap Car Run → thug_van`、`Thug Patrol Walk → thug_street`、`Thug Rent → orphanage`、`Nightmare Mine → mine_pit`；背景与前景同时命中，且 `background_image1` / `foreground_image1` 均落到目标键。
- `pageerror`：安装阶段 1 条，首次重载 1 条，再次重载 1 条；只装本体基线为每次重载 1 条（均为 `Uncaught (in promise) Event`），图库包没有抬高重载期错误数。

## 覆盖复核（2026-12-09）

以 `0.5.12.13` 与 `0.5.13.8` 的 passage 名精确比对，新增 **424** 页；其中 **354** 页（83.5%）命中 15 个新场景键，**70** 页（16.5%）没有专属新图，仍沿原地点图链显示：

- `Thug*` **70** 页已全部接上：`thug_street` 52 页、`thug_van` 17 页、`orphanage` 1 页（`Thug Rent`）。
- `Widgets*` 17 页、`SV*` 5 页：UI 组件/场景回放，不参与自动布景。
- `Street*` 7、`Sewers*` 6，以及 Library / Museum / Temple / Whitney / Forest / Home 等零散页：都落在已有地点图上。

完整逐页统计见 `docs/COVERAGE.md` 的「0.5.13.8 新增 passage 覆盖」。
