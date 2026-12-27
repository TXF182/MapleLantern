# 图库全库重生成计划（2026-12-26 起）

> 目标：121 背景 + 121 前景按参考画风（干净平涂 / 单一明确光源 / 大块面配色 / 细线条 / 中央留简）重新生成。不新增、不删除地点键；不改存档、不改 CATALOG/boot.json 计数。新图先落 `imagepack/_draft/`，门禁全过后再替换 `imagepack/img/`。

## 1. 已定口径（与 validate 脚本一致）

- 画布 512×256 RGBA，两帧各 256×256，静态双帧逐像素一致。
- 内容矩形 x=32..247, y=0..193；矩形外与底部 y=194..255 透明；透明像素 RGB 清零防白边。
- 背景：场景落 216×194 内容矩形；中央人物安全区 x=86..237 压低反差/纹理；不画人物动物主体、无文字 Logo 水印。
- 前景：只落左带 x=32..85 / 右带 x=238..247，中央 x=86..237 全透明；不透明占比 ≤30%；软 alpha 只在装饰带边缘。

## 2. 管线（已跑通）

- 背景：文生图（1024×512）→ `python3 tools/redraw-content.py <src> <out.png>` → `python3 docs/background-style/validate_background.py <out>`。
- 前景：透明底装饰（seedream 5.5, transparent）→ `python3 tools/foreground-band.py <src> <out.png> --side left|right`（或左右双素材）→ `python3 docs/foreground-style/validate_foreground.py <out>`。
- 门禁：背景规格 FAIL 项必须清零；色数 >64 为既有 WARN（全彩 1× 口径，不 FAIL）。前景 opaque ≤0.30、中央带 0 像素。
- 叠图复核：背景 + 前景合成到中性灰底，查中央轮廓、白边、装饰越带。

## 3. 家族分组与进度（背景）

**当前总览（2026-12-27，B 方案）**：背景 121 已落正式目录，前景保留旧 120 张 + 重画 school 一张；正式目录门禁 121/121 + 121/121 PASS，测试 627/627 通过。**未升版、未打包、未发布**，等明确指令再升 ImagePack 版本与打包。

状态：⬜ 未生成 / 🔄 生成中 / ✅ 门禁过 / ⚠️ 需复核

### 居家室内（9）✅ 9/9
- ✅ home, domus, estate, estate_cottage, alex_cottage, alex_farm, flats, cabin, chalets

### 餐饮商铺（16）✅ 16/16
- ✅ cafe, cafe_construction, cafe_renovated, pub, market, adult_shop, arcade, dilapidated_shop, shopping_centre, shopping_centre_roof, strip_club, brothel, spa, nightingale, forest_shop, forest_shop_garden

### 城镇街巷（18）✅ 18/18
- ✅ town, com_alley, res_alley, ind_alley, canal, promenade, docks, mer_pier, mer, coastpath, townhall, office, blitz, factory, landfill, drain, sewers, compound

### 学校公共（20）✅ 20/20
- ✅ school, school_rear_courtyard, oxford, dance_studio, pool, hospital, museum, asylum, temple, old_temple, churchyard, sepulchre, prison, police_station, police_back_office, orphanage, soup_kitchen, riding_school, studio, underground_dance

### 自然户外（30）✅ 30/30
- ✅ forest, oak, meadow, moor, bog, fields, farm, farm_manors, farmroad1, harvest, elk, wolf, wolf_cave, island, beach, sea, starfish, cliff, cliff_dock, lake, lake_ruin, lake_office, lake_rock, park, tentworld, pirate_ship, high, night_monster_lair, danube, pound

### 建筑奇观（12）✅ 12/12
- ✅ castle, tower, kylar_manor, kylarmanor_grounds, avery_mansion, avery_skyscraper, connudatus, barb, mines, underground, underground_farm, helicopter

### 0.5.13 批次（16）✅ 16/16
- ✅ bus_station, hotel, mine_gate, mine_tunnel, mine_quarters, mine_pit, mine_maze, mine_holding, scriptorium, library_forbidden, park_pumpkin, kylar_tape_room, museum_breeding, bus_ride, thug_street, thug_van

## 4. 前景策略（B 方案，2026-12-27 定稿）

### 4.1 结论：保留旧前景 120 张，仅重画 school 一张
- 核查方法：把旧正式前景逐张叠到新背景上，分 7 张总览板 + 室内/户外/建筑矿洞 3 张放大板共覆盖 121 键；再用脚本算每张前景的 opaque 占比、左右带分布，以及同名背景/前景的明度差。门禁 `validate_foreground.py` 121/121 PASS。
- 结果：120 张旧前景物件类型、材质、光源与新背景对应，保留不动；仅 **school** 错位——旧前景是偏走廊的高竖储物柜/门框边，与教室（绿黑板+课桌+挂钟）不符，已重画为教室木窗框/讲桌侧边竖窄构件。
- school 返工记录：首版构件只占左下半腰、顶部 y=0–50 留空显得悬空；横伸横梁把 bbox 撑宽、被宽度约束压成小块。v3 改为竖窄贯通构件（y=0..193 上下裁断），并在落带脚本里先清 alpha<24 噪点再裁 bbox。v3 仍被指出构件没贴左边：取证按列算覆盖比，发现源图左侧 0–99 是仅顶部出现的横梁角、整高竖实体在 100–335；整体 bbox 把侧角算进宽度，缩放后竖实体偏右、左留灰缝。v4 先裁掉低覆盖侧角、只留贯通竖条再落带，实体贴死左缘 x=32，opaque 7.47%，门禁 121/121 PASS。整帧后平移回贴已验证不可行（实体列被切散、覆盖只剩部分行），弃用。
- 旧库前景本就是轻边饰风格（opaque 中位 5.2%，无 >20%），体量偏轻是既有风格，不作为缺陷加重；配对明度差中位 −0.124，符合前景比背景暗 10–20% 的规范。
- 工具能力边界：`image_edit` 能带背景参考但不透明、剥不出透明构件；`image_gen` 能出透明底但无参考图字段；故前景只能用文字色卡锚定，不做"参考背景 + 透明构件"一步到位。

### 4.2 已废弃：第二轮母版复用路线（不再采用）
- 第一版母版被否：带柱头/柱础/底座的独立立柱，悬浮、与背景不相容；归类按颜色一刀切。
- 第二版贴边母版（`tools/fg-map.json` + `tools/build_foregrounds.py` + `_draft/fg-masters/`）仍被否：一套母版硬套 121 场景是突兀根源。B 方案不再复用母版，相关脚本仅留作落带工具参考；`_draft/foreground1/` 中除 school 外的 120 张 AI 母版产物为废弃中间稿，不进打包清单。

### 4.3 落盘状态（2026-12-27）
- 背景：`_draft/background1/` 121 张新背景已替换正式 `imagepack/img/decorations/ml/background1/`，门禁 121/121 PASS。
- 前景：正式 `imagepack/img/decorations/ml/foreground1/` 保留旧 120 张，school 替换为新定稿；门禁 121/121 PASS。
- 测试：contract/deco/custom 等 200 + 其余两批 213 + 214，共 627/627 通过；boot.json 242 条清单与磁盘一一对应、无遗漏无多余。
- 未升版、未打包、未发布，等明确指令。

## 5. 风险与约束

- AI 跨批风格漂移：统一风格前缀 + 后期饱和/明度收口；每批拼对照图肉眼复核。
- 键名不直观的场景（blitz 废墟、pound 犬舍、high 山坡镇、mer 港口、connudatus 骑楼、barb 运河、nightingale 公寓街、starfish 凉亭、domus 联排、chalets 木屋海景、estate 庄园、kylar_manor 暗红书房、avery_skyscraper 电梯厅）以现有原图为内容参照，不凭键名猜。
- 不跑 64 色量化/硬边化（历史已否决）；不做昼夜天气变体图。
- 全量替换前必须：121/121 背景 + 121/121 前景门禁 PASS，前后景配对齐全，对照图复核通过；再升 ImagePack 版本、打包、等发布指令。
