# 灯台 · 布景图库（MapleLantern-ImagePack 1.9.0）

本包提供布景九层使用的 **121 张背景 + 121 张前景**，和灯台本体分开发布、分开更新。

- 背景目录：`img/decorations/ml/background1/`
- 前景目录：`img/decorations/ml/foreground1/`
- 全部 242 张统一为 **512×256 RGBA 全彩**：背景不做 256 色调色板量化，渐变与暗部不再出现色带；前景保留原软 alpha 与两帧呼吸微差。整包约 15.81 MB（15.07 MiB）。
- 本包为 1× 主包；游戏主画布最终按 256 高渲染，移动端建议使用 1×。
- 两个目录严格分开：背景选择器只读 `background1`，前景选择器只读 `foreground1`，不会把不透明背景图误放进前景槽。
- `hotel` / `bus_station` / `soup_kitchen` / `police_back_office` 4 张前景是两帧呼吸微差（宿主 `idle` 动画每帧 1000ms 循环），其余前景两帧完全一致；差异只在左右装饰带，中央人物区始终透明。
- 1.8.0 新增 13 组 DoL `0.5.13.8` 场景：矿洞入口 / 工作隧道 / 看守宿舍 / 惩罚坑 / 逃脱迷宫 / 奴隶营地、神殿缮写室、图书馆禁书室、公园南瓜赛、凯拉尔录像带房、艾弗里直升机、博物馆 Bleeding Ward、公交内景。
- 1.9.0 新增 `thug_street`（雨夜后街）与 `thug_van`（面包车车厢）两组，覆盖 `0.5.13.8` 的 70 页 `Thug*` 追债/绑架线；`Thug Rent` 仍走既有 `orphanage` 图，`Thug Ambush*` / `Thug Trap Car*` / `Thug Hound Transfer*` 走车厢，其余 `Thug*` 走街景。顺带把 5 页 `Nightmare Mine*` 接回 `mine_pit`。
- 需要先安装 `MapleLantern-1.9.3.mod.zip`，再导入本包；两个包都刷新页面后生效。
- 只装灯台本体不装本包时，布景功能仍然存在，但图库缩略图与自动背景/前景没有图可读。
