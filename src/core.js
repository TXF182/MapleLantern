/* ============================================================================
 * 灯台 · MapleLantern — core.js
 * 纯逻辑层：不做 DOM、不读全局、不写状态。可被浏览器（window.MapleLanternCore）
 * 与 node 测试（module.exports）同时加载。
 * 纪律：所有对外读取都是防御式的；任何异常都返回 null，不抛给游戏。
 * ========================================================================== */
/* 前置分号：防止与上一个模组脚本末尾缺少分号的函数表达式发生 ASI 连接。 */
;(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) { module.exports = api; }
  if (root) { root.MapleLanternCore = api; }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  var VERSION = "2.1.4";
  var STORAGE_KEY = "MapleLantern.settings.v1";
  var TAB_KEYS = ["now", "vitals", "worn", "deco", "system", "switches", "settings"];

  /* 主题唯一真源：id / 文案键 / 色板 / 预览 id / CSS 落点一次声明。
     THEMES 不再手写第二份；render.js 的主题选项也由这里生成。
     panel/native 用来让矩阵测试按“该主题应有哪些样式块”判定，而不是一刀切。 */
  var THEME_META = [
    { id: "auto", labelKey: "theme.auto", descKey: "theme.auto.desc", palette: "cyberpunk", preview: "auto", panelBlock: false, nativeTheme: "cyberpunk", ornament: false },
    { id: "cyberpunk", labelKey: "theme.cyberpunk", descKey: "theme.cyberpunk.desc", palette: "cyberpunk", preview: "cyberpunk", panelBlock: true, nativeTheme: "self", ornament: true },
    { id: "amber", labelKey: "theme.amber", descKey: "theme.amber.desc", palette: "amber", preview: "amber", panelBlock: true, nativeTheme: "root", ornament: true },
    { id: "jade", labelKey: "theme.jade", descKey: "theme.jade.desc", palette: "jade", preview: "jade", panelBlock: true, nativeTheme: "self", ornament: true },
    { id: "star", labelKey: "theme.star", descKey: "theme.star.desc", palette: "star", preview: "star", panelBlock: true, nativeTheme: "self", ornament: true },
    { id: "fog", labelKey: "theme.fog", descKey: "theme.fog.desc", palette: "fog", preview: "fog", panelBlock: true, nativeTheme: "self", ornament: true },
    { id: "school", labelKey: "theme.school", descKey: "theme.school.desc", palette: "school", preview: "school", panelBlock: true, nativeTheme: "self", ornament: true },
    { id: "paper", labelKey: "theme.paper", descKey: "theme.paper.desc", palette: "paper", preview: "paper", panelBlock: true, nativeTheme: "self", ornament: true },
    { id: "grass", labelKey: "theme.grass", descKey: "theme.grass.desc", palette: "grass", preview: "grass", panelBlock: true, nativeTheme: "self", ornament: true }
  ];
  var THEMES = THEME_META.map(function (meta) { return meta.id; });
  var DENSITIES = ["cozy", "compact"];
  var LANGS = ["auto", "zh", "en"];

  /* 服饰槽位：只展示服饰层，明确排除 butt_plug / genitals（成人内容最小化）。 */
  var WORN_SLOTS = [
    "over_head", "head", "face", "neck",
    "over_upper", "upper", "under_upper", "hands", "handheld",
    "over_lower", "lower", "under_lower", "legs", "feet"
  ];

  /* 主题色板：用于对比度计算与「非 auto」时的字面色。 */
  /* 时段联动主题只做“映射”，不改写设置：关掉 phase 模式就完全回到玩家选的固定主题。
     dawn/day/dusk/night 取自宿主 Time.dayState，未知时段一律回落固定主题。 */
  var PHASE_THEMES = Object.freeze({ dawn: "paper", day: "grass", dusk: "amber", night: "star" });

  function themedFor(settings, phase) {
    var base = (settings && typeof settings.theme === "string") ? settings.theme : "cyberpunk";
    if (!settings || settings.themeMode !== "phase") { return base; }
    return PHASE_THEMES[phase] || base;
  }

  var PALETTES = {
    cyberpunk: {
      bg: "#07111F", bgSoft: "#0C1B2E", bgRaise: "#12263F",
      text: "#E7F0FF", muted: "#9FB4CE", faint: "#7F98B8",
      accent: "#5B8DEF", accentInk: "#04101F", line: "rgba(91,141,239,.22)",
      jade: "#5FD4D0", rose: "#E38FA8", danger: "#E06B6B"
    },
    amber: {
      bg: "#100E0A", bgSoft: "#17140E", bgRaise: "#211C13",
      text: "#F1E9D8", muted: "#BBB09B", faint: "#9D917C",
      accent: "#E8C27A", accentInk: "#1C1405", line: "rgba(232,194,122,.18)",
      jade: "#6FC7A8", rose: "#D58E83", danger: "#D06558"
    },
    jade: {
      bg: "#08211D", bgSoft: "#0E2E28", bgRaise: "#153D35",
      text: "#E4F8F3", muted: "#9FC5BB", faint: "#8BB6AA",
      accent: "#5FE0C4", accentInk: "#041A16", line: "rgba(95,224,196,.20)",
      jade: "#A8E86A", rose: "#D48FA6", danger: "#F08B86"
    },
    star: {
      bg: "#150F1C", bgSoft: "#1E1528", bgRaise: "#2A1E38",
      text: "#F0E9F8", muted: "#BCABCD", faint: "#A594B9",
      accent: "#B68AEF", accentInk: "#160D24", line: "rgba(182,138,239,.22)",
      jade: "#72C9BE", rose: "#E6A56A", danger: "#EE7F8C"
    },
    fog: {
      bg: "#0B1A1C", bgSoft: "#102629", bgRaise: "#163236",
      text: "#EDF4EE", muted: "#A9BCB5", faint: "#92ABA5",
      accent: "#9DC4DA", accentInk: "#0B1A1C", line: "rgba(157,196,218,.22)",
      jade: "#6FC7B0", rose: "#D69A70", danger: "#EE7388"
    },
    school: {
      bg: "#101A14", bgSoft: "#17251D", bgRaise: "#203126",
      text: "#E8EEDF", muted: "#A9BBAC", faint: "#889E90",
      accent: "#AFC29A", accentInk: "#141A0D", line: "rgba(175,194,154,.20)",
      jade: "#7FB0FF", rose: "#D99A86", danger: "#F2788A"
    },
    paper: {
      bg: "#F7F1E5", bgSoft: "#EFE5D4", bgRaise: "#FFFBF2",
      text: "#33291F", muted: "#6F6153", faint: "#695B4E",
      accent: "#AD3E65", accentInk: "#FFF7FA", line: "rgba(51,41,31,.14)",
      jade: "#2D627E", rose: "#9A5525", danger: "#A63F37"
    },
    grass: {
      bg: "#E6F2E2", bgSoft: "#DCECDB", bgRaise: "#F4FAF1",
      text: "#1F3327", muted: "#526B5B", faint: "#4C6555",
      accent: "#236A5D", accentInk: "#F2FBF7", line: "rgba(35,106,93,.24)",
      jade: "#1F5E8A", rose: "#84464D", danger: "#AE3A28"
    }
  };

  var STRINGS = {
    zh: {
      "app.name": "灯台", "app.sub": "LANTERN", "app.readonly": "只读 · 不写入存档",
      "orb.label": "灯台：{date} {clock}，点击打开",
      "tab.now": "此刻", "tab.vitals": "身心", "tab.worn": "着装",
      "tab.deco": "布景",
      "tab.system": "系统", "tab.switches": "开关", "tab.settings": "设置",
      "now.progress": "今日已过", "now.money": "金钱", "now.scene": "场景", "now.phase": "时段",
      "now.quick": "身心速览",
      "bridge.title": "联动",
      "bridge.note": "只读第三方状态，不在这里改它们",
      "bridge.open": "打开设置",
      "bridge.openFail": "没找到对应设置入口，请从选项手动打开",
      "bridge.dyn": "极致动态",
      "bridge.deco": "前景背景",
      "bridge.dynMeta": "动态提醒 {flash} · 时段条 {bar} · 透明度 {opacity}%",
      "bridge.decoMeta": "前景 {fg} · 背景 {bg} · 自动背景 {auto}",
      "bridge.on": "开", "bridge.off": "关", "bridge.none": "无", "bridge.uninit": "待初始化",
      "now.clockHint": "本地日程", "now.noTime": "读不到时间",
      "phase.night": "深夜", "phase.dawn": "清晨", "phase.day": "白昼", "phase.dusk": "黄昏",
      "phase.unknown": "未知",
      "vital.willpower": "意志", "vital.stress": "压力", "vital.trauma": "创伤",
      "vital.arousal": "兴奋", "vital.tiredness": "疲惫",
      "vital.pain": "疼痛", "vital.hygiene": "卫生", "vital.oxygen": "氧气",
      "vital.missing": "本存档缺少 {n} 项可读字段",
      "vital.none": "读不到状态字段，面板只保留时间与场景",
      "vitals.trend": "状态趋势", "vitals.trendEmpty": "多走几步后这里会出现状态曲线",
      "vitals.alert": "{name} {pct}% 已超过阈值 {limit}%",
      "vitals.alertNone": "当前没有超过提醒阈值",
      "vitals.snapshot": "导出快照", "vitals.snapshotOk": "状态快照已导出",
      "vitals.snapshotFail": "快照导出失败", "vitals.snapshotHint": "只导出当前读数与本地趋势，不写入存档",
      "vitals.trendNote": "最近 {n} 次换页 · 只存本地",
      "worn.title": "着装", "worn.count": "已记录 {n} / {total} 个槽位",
      "worn.empty": "无", "worn.note": "服饰名优先使用游戏汉化包的中文名，缺失时保留原值",
      "system.title": "系统", "system.copy": "复制诊断", "system.copied": "已复制到剪贴板",
      "system.copyFail": "复制失败，请手动选择文本",
      "system.compat": "第三方兼容", "system.compatHint": "只读检测；命中项显示选择器与让位方式。", "system.compatNone": "未检测到第三方模组", "system.canary": "启动锚点", "system.canaryOk": "必需锚点齐全", "system.canaryBad": "缺少必需锚点", "system.degraded": "降级原因", "system.selectors": "选择器", "system.hits": "命中",
      "sys.version": "模组版本", "sys.game": "游戏版本", "sys.host": "主 UI",
      "sys.layout": "视口", "sys.sheet": "全屏面板", "sys.float": "浮层", "sys.storage": "设置存储", "sys.motion": "动效",
      "sys.mode": "外观来源", "sys.sugar": "SugarCube",
      "host.none": "独立外观", "host.on": "已连接 v{ver}",
      "storage.ok": "可用", "storage.no": "不可用（本次生效）",
      "motion.system": "跟随系统", "motion.off": "已关闭",
      "motion.calm": "静默", "motion.subtle": "克制", "motion.full": "完整", "motion.reducedNote": "系统已要求减少动效，当前按静默运行",
      "motion.reducedShort": "静默（系统）",
      "settings.preset": "视觉预设", "settings.presetHint": "一键套用一组外观开关；套用后仍可逐项微调",
      "preset.saver": "流畅省电", "preset.default": "默认观感", "preset.readable": "高可读", "preset.showcase": "截图展示",
      "preset.applied": "已套用「{name}」预设",
      "settings.contrast": "对比度", "contrast.auto": "跟随主题", "contrast.high": "高对比",
      "settings.contrastHint": "高对比会加深描边与文字、压低玻璃反光；不影响布局",
      "settings.colorBlind": "色弱辅助", "settings.colorBlindHint": "状态条加纹理和符号，不只靠颜色区分高低",
      "now.delta": "本步变化", "now.deltaNone": "本步状态平稳",
      "delta.more": "另有 {n} 项",
      "system.perf": "本地性能", "system.perfHint": "只统计本次会话的渲染写入，不上传任何数据",
      "perf.applies": "原生刷新", "perf.writes": "真实写入", "perf.saved": "省去同值写入", "perf.sweeps": "页面扫描", "perf.boot": "启动分段", "perf.longTask": "长任务", "perf.settings": "读设置", "perf.root": "建壳", "perf.chrome": "页签", "perf.apply": "应用设置", "perf.layout": "布局", "perf.passage": "页面同步", "perf.bind": "绑定事件", "perf.native": "原生层",
      "perf.packs": "选项卡片化", "perf.ce": "面板规整", "perf.render": "上次渲染", "perf.reset": "清零", "now.deltaGo": "看趋势",
      "trend.threshold": "阈值", "trend.peakHigh": "峰", "trend.peakLow": "谷",
      "trend.hint": "轻点或悬停曲线查看单步读数", "trend.readout": "{name} {pct}% · 第 {step}/{total} 次换页",
      "mode.auto": "自动 / 跟随宿主", "mode.manual": "手动主题",
      "settings.title": "设置", "settings.theme": "主题", "settings.scale": "字号",
      "settings.lineHeight": "行距", "settings.paraGap": "段距",
      "settings.nav.general": "常规", "settings.nav.look": "外观", "settings.nav.backup": "备份", "settings.nav.reset": "复位",
      "settings.generalTitle": "常规", "settings.lookTitle": "灯台外观", "settings.backupTitle": "配置备份", "settings.resetTitle": "复位",
      "settings.export": "导出配置", "settings.exportHint": "导出基础设置与自定义外观为 JSON；不包含游戏存档，也不读取或写入存档变量",
      "settings.import": "导入配置", "settings.importHint": "只恢复灯台设置与自定义外观；不会改动游戏存档",
      "settings.importOk": "配置已导入：基础设置与自定义外观已恢复",
      "settings.importFail": "配置无效或版本不兼容，未做任何修改",
      "settings.exportOk": "配置已导出", "settings.exportCopy": "已复制配置 JSON",
      "settings.exportFail": "导出失败，请检查浏览器下载权限",
      "settings.alerts": "提醒阈值", "settings.alertsHint": "只在灯台里提示，不写入存档；到阈值时在“身心”页顶部显示",
      "settings.alertStress": "压力提醒", "settings.alertTrauma": "创伤提醒", "settings.alertTired": "疲惫提醒",
      "settings.alertArousal": "兴奋提醒", "settings.alertPain": "疼痛提醒",
      "onboard.title": "第一次用灯台？", "onboard.text": "选项 → 灯台 可随时打开；设置里能改字号、主题和外观。默认不占屏幕，只留一个入口。",
      "onboard.open": "打开灯台", "onboard.dismiss": "知道了",
      "deco.loading": "布景模块尚未就绪",
      "settings.glass": "通透度", "settings.density": "密度", "settings.motion": "动效", "settings.lang": "语言",
      "settings.position": "悬浮球位置",
      "settings.ornament": "主题边饰",
      "settings.ornamentHint": "正文四周的装饰花边，随主题换样式；关闭后正文恢复原宽度",
      "settings.textColor": "文字色",
      "settings.textColorHint": "只改故事正文与标题；选项、按钮和状态读数保持主题色",
      "settings.textColorInactive": "当前主题下对比度不足，正文暂时跟随主题；切回兼容主题会自动恢复",
      "textColor.auto": "跟随主题", "textColor.custom": "自定义",
      "toast.colorContrast": "这个颜色和背景太接近（低于 4.5:1），换一个更清楚的",
      "toast.colorInactive": "自定义文字色在当前主题下对比度不足，已暂时跟随主题；切回兼容主题会自动恢复",
      "settings.native": "原生卡片",
      "settings.panel": "悬浮灯台",
      "settings.thirdPartyNative": "美化页启用灯台 UI",
      "settings.nativeHint": "把原版侧栏、状态、正文选项和弹层统一换成卡片；关闭后恢复原版外观",
      "settings.panelHint": "关闭后不常驻悬浮球；仍可从选项里的「灯台」入口打开",
      "settings.thirdPartyNativeHint": "只有检测到第三方美化页时才让位；普通页面仍按「原生卡片」开关立即生效。打开后才会把灯台卡片套到美化页",
      "settings.glassHint": "0 更沉稳 / 100 更通透；只改表面与模糊，不改文字和按钮","settings.solid": "实底模式", "settings.solidHint": "面板与卡片改成不透明实底，关掉背景纹理与模糊；字最清楚，也不吃性能。",
      "settings.themeMode": "主题跟随时段", "settings.themeModeHint": "开启后按游戏内时间（清晨/白昼/黄昏/深夜）自动换主题；你手动选主题时会自动关掉这一项。",
      "themeMode.fixed": "固定", "themeMode.phase": "跟时段", "toast.themeModeOff": "已固定为你选的这个主题",
      "settings.motionHint": "静默不播任何过渡；克制只保留状态变化反馈；完整启用环境与装饰动效",
      "switches.note": "逐项控制原生 UI 优化。关掉某一项，只让该模块恢复原版显示，其他模块继续使用灯台样式。",
      "opt.stats": "顶部四格", "opt.statsHint": "金钱、时间、日期、开关四格卡片化；关闭回原版横排",
      "opt.money": "金额两位小数", "opt.moneyHint": "整数金额补 .00；关闭恢复原金额",
      "opt.railSkin": "手机左轨外观", "opt.railSkinHint": "胶囊、色条、描边；关闭回原版圆点/字母",
      "opt.railPct": "手机左轨百分比", "opt.railPctHint": "七项下方补当前值小条；关闭去掉小条",
      "opt.meterSkin": "状态大卡外观", "opt.meterSkinHint": "七行收进一张大卡，带颜色、发光、圆角；关闭回原版细条",
      "opt.meterValue": "状态卡数值", "opt.meterValueHint": "右侧「当前/上限 · 百分比」；关闭只留标签和条",
      "opt.options": "正文选项卡片", "opt.optionsHint": "整行卡片、图标分组与按压反馈；关闭回原版文字链接",
      "opt.optionPills": "选项加成胶囊", "opt.optionPillsHint": "把选项后的加成 / 难度提示显示为圆角胶囊标签；关闭后恢复与标题同行的原版语义色文字",
      "opt.sidebar": "侧栏按钮卡片", "opt.sidebarHint": "两列卡片与紧凑字号；关闭回原版纵向按钮",
      "opt.overlay": "原生弹层/属性卡", "opt.overlayHint": "圆角、留白、滚动、关闭按钮与属性页卡片；关闭回原版弹层与属性页",
      "opt.floatNext": "悬浮继续按钮可拖动", "opt.floatNextHint": "开启后战斗页「继续」与日常页快捷按钮都可拖动并记住位置；下方可调宽高，日常快捷按钮可单独设置",
      "quick.title": "日常快速按钮", "quick.hint": "扫描普通页面里的「离开」「继续」等内联选项，生成可拖动的悬浮按钮；与战斗按钮共用尺寸和位置",
      "quick.rules": "匹配关键词（每行一个，靠前优先）", "quick.rulesHint": "去掉空白后按包含匹配，可写选项名的一部分（如「去上」匹配「去上历史课」）；清空后不生成日常快捷按钮",
      "quick.resetRules": "恢复默认关键词",
      "quick.blacklist": "不显示的页面（黑名单，每行一个剧情页名）", "quick.blacklistHint": "清空后立即恢复；当前页关闭两次会加入这里",
      "quick.clearBlacklist": "清空黑名单",
      "quick.closeLabel": "隐藏当前页快速按钮", "quick.buttonLabel": "快捷选项：{name}",
      "quick.toastTemp": "本页本次已隐藏，再次关闭会加入黑名单", "quick.toastBlacklist": "已加入黑名单，可在开关页移除",
      "next.resetPos": "复位位置",
      "next.width": "按钮宽度", "next.height": "按钮高度", "next.sizeHint": "100% 为原尺寸，最小只能到原尺寸，可往上调大",
      "native.entry": "灯台",
      "native.entryHint": "打开灯台面板",
      "shop.filters": "筛选", "shop.options": "选项", "shop.legend": "图例",
      "theme.auto": "跟随游戏", "theme.cyberpunk": "赛博朋克", "theme.amber": "琥珀", "theme.jade": "翡翠",
      "theme.star": "紫夜", "theme.fog": "雾港", "theme.school": "旧校舍", "theme.paper": "纸灯",
      "theme.grass": "绿茵",
      "theme.auto.desc": "跟随游戏主界面配色与圆角；宿主强调色对比度不足时回退赛博蓝。",
      "theme.cyberpunk.desc": "深蓝夜色与霓虹蓝，信息密度高时最利落。",
      "theme.amber.desc": "暖黑与琥珀灯，像旧书房里的一盏台灯。",
      "theme.jade.desc": "墨绿底与薄荷青，清冷通透。",
      "theme.star.desc": "紫夜与星辉紫，低亮度下安静不刺眼。",
      "theme.fog.desc": "雾蓝灰底与冷雾蓝光，湿漉漉的港口清晨。",
      "theme.school.desc": "墨绿黑板与粉笔灰绿，旧校舍的安静。",
      "theme.paper.desc": "暖纸白与莓红印章，白天阅读对比更鲜明。",
      "theme.grass.desc": "浅草绿与深青，清爽有呼吸感。",
      "settings.themeHint": "悬停或聚焦主题卡可临时预览，点击立即切换；误点可撤销。",
      "theme.previewing": "预览", "theme.undo": "撤销", "theme.undoHint": "回到切换前的主题",
      "density.cozy": "舒适", "density.compact": "紧凑",
      "lang.auto": "自动", "lang.zh": "中文", "lang.en": "English",
      "pos.left": "左下", "pos.right": "右下",
      "reset.scale": "字号回 100%", "reset.glass": "通透度回 60", "reset.density": "密度回舒适",
      "reset.theme": "主题回跟随游戏", "reset.textColor": "文字色回跟随主题", "reset.pos": "复位位置",
      "misc.close": "关闭", "misc.untitled": "未知场景", "misc.degraded": "读取降级",
      "toast.storage": "设置只在本次生效（存储不可用）",
      "toast.repaired": "检测到旧设置，已逐项修复",
      "toast.settingsReset": "设置数据损坏，已恢复默认",
      "compat.host.action": "宿主 apiVersion 1 接管原生壳；灯台停止改写 #customOverlay 根",
      "compat.ce.action": "只让出作弊页内层排版；灯台外壳、页签和关闭键仍保留",
      "compat.mee.action": "随身衣物页解除全屏裁剪，左侧衣柜点击不拦截",
      "compat.basicneeds.action": "背包详情盒改右侧栏/底部抽屉；侧栏状态卡保留 8 行",
      "compat.smartphone.action": "手机子树不套正文标题/按钮规则，只保留弹窗关闭键回退",
      "compat.modloaderNeo.action": "让位：管理器和悬浮球不接管、不改写；抽屉按悬浮球位置预留安全带",
      "assets.err.no-file": "没有拿到文件",
      "assets.err.no-idb": "当前环境不支持本地图片存储",
      "assets.err.idb-blocked": "本地图片存储被浏览器阻止",
      "assets.err.not-image": "这不是图片文件",
      "assets.err.too-large": "图片超过 15 MB，换一张小点的",
      "assets.err.canvas-unavailable": "浏览器没有提供 2D 画布，换一个浏览器或关闭省电模式再试",
      "assets.err.decode-failed": "这张图打不开，换一张试试",
      "assets.err.encode-failed": "这张图压不出来，换一张试试",
      "a11y.panel": "灯台信息面板", "a11y.tabs": "灯台分类"
    },
    en: {
      "app.name": "Lantern", "app.sub": "MAPLELANTERN", "app.readonly": "Read-only · never writes saves",
      "orb.label": "Lantern: {date} {clock}, click to open",
      "tab.now": "Now", "tab.vitals": "Vitals", "tab.worn": "Worn",
      "tab.deco": "Scenery",
      "tab.system": "System", "tab.switches": "Switches", "tab.settings": "Settings",
      "now.progress": "Day elapsed", "now.money": "Money", "now.scene": "Scene", "now.phase": "Phase",
      "now.quick": "Vitals",
      "bridge.title": "Links",
      "bridge.note": "Read-only third-party status; change their settings there",
      "bridge.open": "Open settings",
      "bridge.openFail": "Settings entry not found; open it from Options manually",
      "bridge.dyn": "Dynamic",
      "bridge.deco": "Decorations",
      "bridge.dynMeta": "Alerts {flash} · Time bar {bar} · Opacity {opacity}%",
      "bridge.decoMeta": "Foreground {fg} · Background {bg} · Auto background {auto}",
      "bridge.on": "on", "bridge.off": "off", "bridge.none": "none", "bridge.uninit": "not initialized",
      "now.clockHint": "Local schedule", "now.noTime": "Time unavailable",
      "phase.night": "Night", "phase.dawn": "Dawn", "phase.day": "Day", "phase.dusk": "Dusk",
      "phase.unknown": "Unknown",
      "vital.willpower": "Willpower", "vital.stress": "Stress", "vital.trauma": "Trauma",
      "vital.arousal": "Arousal", "vital.tiredness": "Tiredness",
      "vital.pain": "Pain", "vital.hygiene": "Hygiene", "vital.oxygen": "Oxygen",
      "vital.missing": "{n} readable field(s) missing",
      "vital.none": "No state fields readable; only time and scene are shown",
      "vitals.trend": "Vitals trend", "vitals.trendEmpty": "Trend lines appear after a few passages",
      "vitals.alert": "{name} at {pct}% is over the {limit}% threshold",
      "vitals.alertNone": "No alert threshold crossed",
      "vitals.snapshot": "Export snapshot", "vitals.snapshotOk": "Vitals snapshot exported",
      "vitals.snapshotFail": "Snapshot export failed", "vitals.snapshotHint": "Exports current readings and local history; never writes a save",
      "vitals.trendNote": "Last {n} passages · local only",
      "worn.title": "Worn", "worn.count": "{n} / {total} slots recorded",
      "worn.empty": "None", "worn.note": "Item labels keep their original in-game name; Chinese pack names appear in the Chinese UI",
      "system.title": "System", "system.copy": "Copy diagnostics", "system.copied": "Copied to clipboard",
      "system.copyFail": "Copy failed; select the text manually",
      "system.compat": "Third-party compatibility", "system.compatHint": "Read-only detection; matched selectors and yield behavior are shown.", "system.compatNone": "No third-party mod detected", "system.canary": "Startup anchors", "system.canaryOk": "Required anchors present", "system.canaryBad": "Required anchors missing", "system.degraded": "Degraded reason", "system.selectors": "Selectors", "system.hits": "Hits",
      "sys.version": "Mod version", "sys.game": "Game version", "sys.host": "Main UI",
      "sys.layout": "Viewport", "sys.sheet": "Sheet", "sys.float": "Float", "sys.storage": "Settings storage", "sys.motion": "Motion",
      "sys.mode": "Appearance source", "sys.sugar": "SugarCube",
      "host.none": "Standalone look", "host.on": "Connected v{ver}",
      "storage.ok": "Available", "storage.no": "Unavailable (session only)",
      "motion.system": "Follow system", "motion.off": "Off",
      "motion.calm": "Calm", "motion.subtle": "Subtle", "motion.full": "Full", "motion.reducedNote": "Your system asks for reduced motion; running Calm",
      "motion.reducedShort": "Calm (system)",
      "settings.preset": "Visual presets", "settings.presetHint": "Applies a group of look switches at once; every item stays adjustable",
      "preset.saver": "Power saver", "preset.default": "Default", "preset.readable": "High readability", "preset.showcase": "Showcase",
      "preset.applied": "Preset applied: {name}",
      "settings.contrast": "Contrast", "contrast.auto": "Follow theme", "contrast.high": "High",
      "settings.contrastHint": "High contrast deepens borders and text and tones down glass gloss; layout is unchanged",
      "settings.colorBlind": "Color-vision aid", "settings.colorBlindHint": "Adds stripes and glyphs to state bars so level is not color-only",
      "now.delta": "This step", "now.deltaNone": "No vitals change this step",
      "delta.more": "{n} more",
      "system.perf": "Local performance", "system.perfHint": "Counts render writes for this session only; nothing is uploaded",
      "perf.applies": "Native refreshes", "perf.writes": "Real writes", "perf.saved": "Same-value writes saved", "perf.sweeps": "Sweeps", "perf.boot": "Boot steps", "perf.longTask": "Long tasks", "perf.settings": "Settings", "perf.root": "Shell", "perf.chrome": "Tabs", "perf.apply": "Apply settings", "perf.layout": "Layout", "perf.passage": "Passage sync", "perf.bind": "Bind events", "perf.native": "Native layer",
      "perf.packs": "Option passes", "perf.ce": "Panel normalizations", "perf.render": "Last render", "perf.reset": "Reset", "now.deltaGo": "Trend",
      "trend.threshold": "Threshold", "trend.peakHigh": "peak", "trend.peakLow": "low",
      "trend.hint": "Tap or hover the curve to inspect a step", "trend.readout": "{name} {pct}% · step {step} of {total}",
      "mode.auto": "Auto / follow host", "mode.manual": "Manual theme",
      "settings.title": "Settings", "settings.theme": "Theme", "settings.scale": "Text size",
      "settings.lineHeight": "Line height", "settings.paraGap": "Paragraph gap",
      "settings.nav.general": "General", "settings.nav.look": "Look", "settings.nav.backup": "Backup", "settings.nav.reset": "Reset",
      "settings.generalTitle": "General", "settings.lookTitle": "Lantern look", "settings.backupTitle": "Config backup", "settings.resetTitle": "Reset",
      "settings.export": "Export config", "settings.exportHint": "Exports base settings and custom appearance as JSON; no game save data is read or written",
      "settings.import": "Import config", "settings.importHint": "Restores only Lantern settings and custom appearance; game saves are untouched",
      "settings.importOk": "Config imported: base settings and custom appearance restored",
      "settings.importFail": "Invalid or incompatible config; nothing was changed",
      "settings.exportOk": "Config exported", "settings.exportCopy": "Config JSON copied",
      "settings.exportFail": "Export failed; check browser download permissions",
      "settings.alerts": "Alert thresholds", "settings.alertsHint": "Shown only inside the Lantern and never written to a save; crossed thresholds appear at the top of Vitals",
      "settings.alertStress": "Stress alert", "settings.alertTrauma": "Trauma alert", "settings.alertTired": "Tiredness alert",
      "settings.alertArousal": "Arousal alert", "settings.alertPain": "Pain alert",
      "onboard.title": "New to the Lantern?", "onboard.text": "Open it from Options → Lantern; Settings lets you change text size, theme and look. It stays out of the way by default.",
      "onboard.open": "Open Lantern", "onboard.dismiss": "Got it",
      "deco.loading": "Scenery module is not ready",
      "settings.glass": "Clarity", "settings.density": "Density", "settings.motion": "Motion", "settings.lang": "Language",
      "settings.position": "Orb position",
      "settings.ornament": "Theme ornament",
      "settings.ornamentHint": "Decorative frame around the story text; changes with the theme. Off restores full text width",
      "settings.textColor": "Text color",
      "settings.textColorHint": "Story text and headings only; options, buttons and stat readouts keep the theme colors",
      "settings.textColorInactive": "Too low contrast on this theme; story text follows the theme temporarily. Switch back to restore",
      "textColor.auto": "Theme", "textColor.custom": "Custom",
      "toast.colorContrast": "Too close to the background (below 4.5:1); pick a clearer color",
      "toast.colorInactive": "Your custom text color is too low-contrast on this theme; story text follows the theme until you switch back",
      "settings.native": "Native cards",
      "settings.panel": "Floating Lantern",
      "settings.thirdPartyNative": "Lantern UI on beauty pages",
      "settings.nativeHint": "Cards for the vanilla sidebar, status, passage options and overlays; off restores the original look",
      "settings.panelHint": "When off, no persistent orb; open it from the Lantern entry in Options",
      "settings.thirdPartyNativeHint": "Only steps aside when a third-party beauty page is detected; normal pages still follow the Native cards switch immediately. Turn on to apply Lantern cards there",
      "settings.glassHint": "0 calmer / 100 clearer; surface and blur only, text and buttons unchanged","settings.solid": "Solid surfaces", "settings.solidHint": "Opaque panel and cards, no texture or blur; easiest to read and cheapest to paint.",
      "settings.themeMode": "Theme by time of day", "settings.themeModeHint": "Swap theme with in-game time (dawn/day/dusk/night); picking a theme manually turns this off.",
      "themeMode.fixed": "Fixed", "themeMode.phase": "Follow clock", "toast.themeModeOff": "Locked to the theme you picked",
      "settings.motionHint": "Calm stops all transitions; Subtle keeps state-change feedback; Full adds ambient and decorative motion",
      "switches.note": "Control each native-UI upgrade independently. Turning one off restores only that module; the rest keep the Lantern look.",
      "opt.stats": "Top four cards", "opt.statsHint": "Money, time, date and toggle as four cards; off restores the original row",
      "opt.money": "Two-decimal money", "opt.moneyHint": "Whole amounts get .00; off keeps the original amount",
      "opt.railSkin": "Mobile rail skin", "opt.railSkinHint": "Pills, color bars and outlines; off restores dots/letters",
      "opt.railPct": "Mobile rail percent", "opt.railPctHint": "A value bar under each of the seven stats; off removes it",
      "opt.meterSkin": "Status card skin", "opt.meterSkinHint": "Seven rows in one card with color, glow and radius; off restores thin bars",
      "opt.meterValue": "Status values", "opt.meterValueHint": "Current/max · percent on the right; off leaves label and bar only",
      "opt.options": "Passage option cards", "opt.optionsHint": "Full-row cards, icon grouping and press feedback; off restores text links",
      "opt.optionPills": "Option effect pills", "opt.optionPillsHint": "Show stat and difficulty notes as rounded pills after the option; off restores inline original-color text",
      "opt.sidebar": "Sidebar button cards", "opt.sidebarHint": "Two-column cards and compact labels; off restores vertical buttons",
      "opt.overlay": "Overlay / attribute cards", "opt.overlayHint": "Radius, padding, scrolling, close button and attribute cards; off restores the native overlay and attribute page",
      "opt.floatNext": "Draggable floating Continue", "opt.floatNextHint": "Combat Continue and the daily quick button both float, drag and remember their position; adjust width and height below and configure the daily button separately",
      "quick.title": "Daily quick button", "quick.hint": "Scans ordinary passages for inline options such as Leave or Continue and shows a draggable floating button sharing size and position with the combat button",
      "quick.rules": "Match keywords (one per line, earlier wins)", "quick.rulesHint": "Trimmed substring match; a partial option label works too (e.g. 去上 matches 去上历史课); empty list disables the daily quick button",
      "quick.resetRules": "Reset keywords",
      "quick.blacklist": "Hidden passages (blacklist, one passage name per line)", "quick.blacklistHint": "Clear to restore immediately; closing the button twice on one passage adds it here",
      "quick.clearBlacklist": "Clear blacklist",
      "quick.closeLabel": "Hide quick button on this page", "quick.buttonLabel": "Quick option: {name}",
      "quick.toastTemp": "Hidden for this visit; close again to blacklist this page", "quick.toastBlacklist": "Added to blacklist; remove it in Switches",
      "next.resetPos": "Reset position",
      "next.width": "Button width", "next.height": "Button height", "next.sizeHint": "100% is the original size (minimum); enlarge as needed",
      "native.entry": "Lantern",
      "native.entryHint": "Open the Lantern panel",
      "shop.filters": "Filters", "shop.options": "Options", "shop.legend": "Legend",
      "theme.auto": "Follow Game", "theme.cyberpunk": "Cyberpunk", "theme.amber": "Amber", "theme.jade": "Emerald",
      "theme.star": "Violet Night", "theme.fog": "Fog Harbor", "theme.school": "Old School", "theme.paper": "Paper Lantern",
      "theme.grass": "Meadow",
      "theme.auto.desc": "Follows the game UI colors and radius; falls back to cyber blue when host accent contrast is too low.",
      "theme.cyberpunk.desc": "Deep navy and neon blue; crisp for dense readouts.",
      "theme.amber.desc": "Warm black and amber lamplight, like an old study.",
      "theme.jade.desc": "Ink green with mint cyan; cool and clear.",
      "theme.star.desc": "Violet night and starlight; quiet in low light.",
      "theme.fog.desc": "Foggy blue-grey with mist-blue light; a damp harbor morning.",
      "theme.school.desc": "Green chalkboard and sage chalk; a quiet old schoolroom.",
      "theme.paper.desc": "Warm paper white with berry-red ink; high contrast by day.",
      "theme.grass.desc": "Soft meadow green with deep teal; airy and fresh.",
      "settings.themeHint": "Hover or focus a theme tile to preview; click to switch, or undo a misclick.",
      "theme.previewing": "Preview", "theme.undo": "Undo", "theme.undoHint": "Return to the previous theme",
      "density.cozy": "Cozy", "density.compact": "Compact",
      "lang.auto": "Auto", "lang.zh": "中文", "lang.en": "English",
      "pos.left": "Bottom left", "pos.right": "Bottom right",
      "reset.scale": "Text back to 100%", "reset.glass": "Clarity back to 60", "reset.density": "Density back to cozy",
      "reset.theme": "Theme back to Follow Game", "reset.textColor": "Text color to theme", "reset.pos": "Reset position",
      "misc.close": "Close", "misc.untitled": "Unknown scene", "misc.degraded": "Degraded",
      "toast.storage": "Settings apply to this session only (storage unavailable)",
      "toast.repaired": "Older settings found and repaired field by field",
      "toast.settingsReset": "Settings data was corrupt and has been reset",
      "compat.host.action": "Host apiVersion 1 takes over the native shell; Lantern stops rewriting #customOverlay",
      "compat.ce.action": "Cheat page inner layout yielded; Lantern shell, tabs and close button stay",
      "compat.mee.action": "Carried-clothes page unclipped; left wardrobe clicks not intercepted",
      "compat.basicneeds.action": "Backpack detail box becomes side rail / bottom drawer; 8 status rows kept",
      "compat.smartphone.action": "Phone subtree keeps native headings/buttons; close fallback only",
      "compat.modloaderNeo.action": "Yielded: manager and orb untouched; drawer reserves a safe gap by orb position",
      "assets.err.no-file": "No file received",
      "assets.err.no-idb": "Local image storage is unavailable here",
      "assets.err.idb-blocked": "Local image storage was blocked by the browser",
      "assets.err.not-image": "This is not an image file",
      "assets.err.too-large": "Image is over 15 MB; try a smaller one",
      "assets.err.canvas-unavailable": "No 2D canvas here; try another browser or turn off power saving",
      "assets.err.decode-failed": "This image cannot be opened; try another one",
      "assets.err.encode-failed": "This image cannot be encoded; try another one",
      "a11y.panel": "Lantern information panel", "a11y.tabs": "Lantern sections"
    }
  };

  var SLOT_LABELS = {
    zh: {
      over_head: "头饰", head: "头部", face: "面部", neck: "颈部",
      over_upper: "外套", upper: "上衣", under_upper: "内搭",
      hands: "手部", handheld: "手持",
      over_lower: "外下装", lower: "下装", under_lower: "内下装",
      legs: "腿部", feet: "足部"
    },
    en: {
      over_head: "Over head", head: "Head", face: "Face", neck: "Neck",
      over_upper: "Outer top", upper: "Top", under_upper: "Under top",
      hands: "Hands", handheld: "Held",
      over_lower: "Outer bottom", lower: "Bottom", under_lower: "Under bottom",
      legs: "Legs", feet: "Feet"
    }
  };

  /* 中文默认词表已逐项核对 ModI18N 1.0.1a 的 0.5.12.13 汉化脚本：10 项均命中
     汉化版链接选项；英文原始词 Leave/Continue/Back/Return/Exit/Hall 在汉化版
     链接标签中命中为 0，已按「离开/继续/返回/出去/大厅」翻译合并，不再重复列出。
     「去上」是有意的包含匹配前缀，命中「去上历史课 / 去上科学课」等课程选项。 */
  var QUICK_NEXT_RULES = Object.freeze([
    "离开", "继续", "返回", "出去", "大厅", "拒绝", "关上衣柜", "专注课程", "去上", "加入"
  ]);
  var LEGACY_QUICK_NEXT_RULES = Object.freeze([
    "离开", "继续", "返回", "出去", "大厅", "拒绝", "关上衣柜", "专注课程", "去上", "加入",
    "Leave", "Continue", "Back", "Return", "Exit", "Hall"
  ]);

  /* 动效三档：静默不播、克制只留状态反馈、完整启用环境与装饰动效。
     motion 布尔继续保留为派生值（= 非静默），旧档与既有 CSS 契约不受影响。 */
  var MOTION_LEVELS = Object.freeze(["calm", "subtle", "full"]);
  var CONTRAST_MODES = Object.freeze(["auto", "high"]);

  /* 视觉预设只批量写入既有设置项，不引入新的存档格式。 */
  var PRESETS = Object.freeze([
    {
      id: "saver", labelKey: "preset.saver",
      patch: { motionLevel: "calm", motion: false, glass: 0, ornament: false, density: "compact", colorBlind: false, contrast: "auto" }
    },
    {
      id: "default", labelKey: "preset.default",
      patch: { motionLevel: "subtle", motion: true, glass: 60, ornament: true, density: "cozy", scale: 100, contrast: "auto", colorBlind: false }
    },
    {
      id: "readable", labelKey: "preset.readable",
      patch: { motionLevel: "subtle", motion: true, glass: 0, ornament: false, density: "cozy", scale: 110, contrast: "high", colorBlind: true }
    },
    {
      id: "showcase", labelKey: "preset.showcase",
      patch: { motionLevel: "full", motion: true, glass: 75, ornament: true, scale: 100, contrast: "auto", colorBlind: false }
    }
  ]);

  function presetPatch(id) {
    for (var i = 0; i < PRESETS.length; i++) {
      if (PRESETS[i].id === id) { return Object.assign({}, PRESETS[i].patch); }
    }
    return null;
  }

  /* 开关唯一真源：默认值、净化白名单、根属性与开关页都由这张表派生。
     attr 为空表示只影响 JS 行为、不写根属性；nested 表示收在上一项展开区里。 */
  var OPTION_SWITCHES = Object.freeze([
    { key: "optFloatNext", attr: null, defaultOn: true, nested: false, labelKey: "opt.floatNext", hintKey: "opt.floatNextHint" },
    { key: "optQuickNext", attr: null, defaultOn: true, nested: true, labelKey: "quick.title", hintKey: "quick.hint" },
    { key: "optStats", attr: "data-ml-opt-stats", defaultOn: true, nested: false, labelKey: "opt.stats", hintKey: "opt.statsHint" },
    { key: "optMoney", attr: "data-ml-opt-money", defaultOn: true, nested: false, labelKey: "opt.money", hintKey: "opt.moneyHint" },
    { key: "optRailSkin", attr: "data-ml-opt-rail-skin", defaultOn: true, nested: false, labelKey: "opt.railSkin", hintKey: "opt.railSkinHint" },
    { key: "optRailPct", attr: "data-ml-opt-rail-pct", defaultOn: true, nested: false, labelKey: "opt.railPct", hintKey: "opt.railPctHint" },
    { key: "optMeterSkin", attr: "data-ml-opt-meter-skin", defaultOn: true, nested: false, labelKey: "opt.meterSkin", hintKey: "opt.meterSkinHint" },
    { key: "optMeterValue", attr: "data-ml-opt-meter-value", defaultOn: true, nested: false, labelKey: "opt.meterValue", hintKey: "opt.meterValueHint" },
    { key: "optOptions", attr: "data-ml-opt-options", defaultOn: true, nested: false, labelKey: "opt.options", hintKey: "opt.optionsHint" },
    { key: "optOptionPills", attr: "data-ml-opt-option-pills", defaultOn: true, nested: false, labelKey: "opt.optionPills", hintKey: "opt.optionPillsHint" },
    { key: "optSidebar", attr: "data-ml-opt-sidebar", defaultOn: true, nested: false, labelKey: "opt.sidebar", hintKey: "opt.sidebarHint" },
    { key: "optOverlay", attr: "data-ml-opt-overlay", defaultOn: true, nested: false, labelKey: "opt.overlay", hintKey: "opt.overlayHint" }
  ]);
  var OPT_ATTRS = {};
  (function () {
    for (var i = 0; i < OPTION_SWITCHES.length; i++) {
      if (OPTION_SWITCHES[i].attr) { OPT_ATTRS[OPTION_SWITCHES[i].key] = OPTION_SWITCHES[i].attr; }
    }
  })();

  function optionDefault(key) {
    for (var i = 0; i < OPTION_SWITCHES.length; i++) {
      if (OPTION_SWITCHES[i].key === key) { return OPTION_SWITCHES[i].defaultOn !== false; }
    }
    return true;
  }

  function optionEnabled(settings, key) {
    var defOn = optionDefault(key);
    return defOn ? (!settings || settings[key] !== false) : !!(settings && settings[key] === true);
  }

  var DEFAULTS = {
    v: 1,
    theme: "cyberpunk",
    themeMode: "fixed",
    textColor: "auto",
    scale: 100,
    lineHeight: 100,
    paraGap: 100,
    glass: 60,
    solid: false,
    density: "cozy",
    motion: true,
    motionLevel: "subtle",
    contrast: "auto",
    colorBlind: false,
    lang: "auto",
    tab: "now",
    side: "right",
    y: 0.78,
    seen: false,
    alertStress: 70, alertTrauma: 50, alertTired: 80, alertArousal: 85, alertPain: 60,
    native: true,
    panel: false,
    ornament: true,
    thirdPartyNative: false,
    quickNextRules: QUICK_NEXT_RULES,
    quickNextBlacklist: Object.freeze([]),
    nextWidth: 100,
    nextHeight: 100
  };
  (function () {
    for (var i = 0; i < OPTION_SWITCHES.length; i++) {
      DEFAULTS[OPTION_SWITCHES[i].key] = OPTION_SWITCHES[i].defaultOn !== false;
    }
    Object.freeze(DEFAULTS);
  })();

  function sameStringList(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) { return false; }
    for (var i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) { return false; }
    }
    return true;
  }

  function cleanStringList(raw, maxItems, maxLen, caseInsensitive) {
    if (!Array.isArray(raw)) { return { value: [], repaired: true }; }
    var out = [], seen = {}, repaired = false;
    for (var i = 0; i < raw.length; i++) {
      var item = raw[i];
      if (typeof item !== "string") { repaired = true; continue; }
      var t = item.replace(/[\u00a0\s]+/g, " ").trim();
      if (!t) { if (item.trim()) { repaired = true; } continue; }
      if (t.length > maxLen) { t = t.slice(0, maxLen).trim(); repaired = true; }
      if (t !== item.trim()) { repaired = true; }
      var key = caseInsensitive ? t.toLowerCase() : t;
      if (seen[key]) { repaired = true; continue; }
      if (out.length >= maxItems) { repaired = true; continue; }
      seen[key] = true;
      out.push(t);
    }
    return { value: out, repaired: repaired };
  }
  function cleanQuickRules(raw) { return cleanStringList(raw, 30, 20, true).value; }
  function cleanQuickBlacklist(raw) { return cleanStringList(raw, 100, 80, false).value; }

  function isObj(x) { return !!x && typeof x === "object"; }
  function num(x) { return (typeof x === "number" && isFinite(x)) ? x : null; }
  function str(x) { return (typeof x === "string" && x !== "") ? x : null; }
  function passageName(p) {
    if (typeof p === "string") { return p; }
    if (p && typeof p === "object") { return typeof p.name === "string" ? p.name : null; }
    return null;
  }
  function clamp(n, lo, hi) { return n < lo ? lo : (n > hi ? hi : n); }

  /* 设置修复：逐字段，不整包丢弃；返回 repaired 供诊断与一次性提示。 */
  function sanitizeSettings(raw) {
    var out = {
      v: 1, theme: DEFAULTS.theme, textColor: DEFAULTS.textColor,
      scale: DEFAULTS.scale, lineHeight: DEFAULTS.lineHeight, paraGap: DEFAULTS.paraGap,
      glass: DEFAULTS.glass,
      themeMode: DEFAULTS.themeMode, solid: DEFAULTS.solid,
      density: DEFAULTS.density,
      motion: DEFAULTS.motion, motionLevel: DEFAULTS.motionLevel,
      contrast: DEFAULTS.contrast, colorBlind: DEFAULTS.colorBlind,
      lang: DEFAULTS.lang, tab: DEFAULTS.tab,
      side: DEFAULTS.side, y: DEFAULTS.y, seen: DEFAULTS.seen,
      alertStress: DEFAULTS.alertStress, alertTrauma: DEFAULTS.alertTrauma,
      alertTired: DEFAULTS.alertTired, alertArousal: DEFAULTS.alertArousal,
      alertPain: DEFAULTS.alertPain,
      native: DEFAULTS.native, panel: DEFAULTS.panel,
      ornament: DEFAULTS.ornament,
      thirdPartyNative: DEFAULTS.thirdPartyNative,
      quickNextRules: QUICK_NEXT_RULES.slice(), quickNextBlacklist: [],
      nextWidth: DEFAULTS.nextWidth, nextHeight: DEFAULTS.nextHeight
    };
    for (var oi = 0; oi < OPTION_SWITCHES.length; oi++) {
      out[OPTION_SWITCHES[oi].key] = DEFAULTS[OPTION_SWITCHES[oi].key];
    }
    var repaired = false;
    if (!isObj(raw)) { return { value: out, repaired: true, migrated: false, empty: true }; }

    if (raw.theme !== undefined) {
      if (THEMES.indexOf(raw.theme) >= 0) { out.theme = raw.theme; } else { repaired = true; }
    }
    if (raw.textColor !== undefined) {
      var tc = normalizeHex(raw.textColor);
      if (raw.textColor === "auto") { out.textColor = "auto"; }
      else if (tc) { out.textColor = tc; }
      else { repaired = true; }
    }
    if (raw.scale !== undefined) {
      var s = num(raw.scale);
      if (s === null) { repaired = true; }
      else {
        var snapped = Math.round(clamp(s, 80, 140) / 5) * 5;
        if (snapped !== s) { repaired = true; }
        out.scale = snapped;
      }
    }
    /* 行距 / 段距：百分比，80–180、5 步进；非法值回默认 100。 */
    ["lineHeight", "paraGap"].forEach(function (rk) {
      if (raw[rk] === undefined) { return; }
      var rv = num(raw[rk]);
      if (rv === null) { repaired = true; return; }
      var rs = Math.round(clamp(rv, 80, 180) / 5) * 5;
      if (rs !== rv) { repaired = true; }
      out[rk] = rs;
    });
    if (raw.glass !== undefined) {
      var gl = num(raw.glass);
      if (gl === null) { repaired = true; }
      else {
        var gs = Math.round(clamp(gl, 0, 100) / 5) * 5;
        if (gs !== gl) { repaired = true; }
        out.glass = gs;
      }
    }
    if (raw.density !== undefined) {
      if (DENSITIES.indexOf(raw.density) >= 0) { out.density = raw.density; } else { repaired = true; }
    }
    /* 动效：新档优先；只有旧布尔时把 false 迁成静默、true 迁成克制。
       motion 始终由档位派生，保证旧 CSS 契约（data-motion on/off）继续成立。 */
    if (raw.motionLevel !== undefined) {
      if (MOTION_LEVELS.indexOf(raw.motionLevel) >= 0) { out.motionLevel = raw.motionLevel; }
      else { repaired = true; }
    } else if (raw.motion === false) {
      out.motionLevel = "calm";
    } else if (raw.motion === true) {
      out.motionLevel = "subtle";
    }
    if (raw.motion !== undefined && typeof raw.motion !== "boolean") { repaired = true; }
    out.motion = out.motionLevel !== "calm";
    if (raw.contrast !== undefined) {
      if (CONTRAST_MODES.indexOf(raw.contrast) >= 0) { out.contrast = raw.contrast; }
      else { repaired = true; }
    }
    if (raw.colorBlind !== undefined) {
      if (typeof raw.colorBlind === "boolean") { out.colorBlind = raw.colorBlind; }
      else { repaired = true; }
    }
    if (raw.lang !== undefined) {
      if (LANGS.indexOf(raw.lang) >= 0) { out.lang = raw.lang; } else { repaired = true; }
    }
    if (raw.tab !== undefined) {
      if (TAB_KEYS.indexOf(raw.tab) >= 0) { out.tab = raw.tab; } else { repaired = true; }
    }
    if (raw.side !== undefined) {
      if (raw.side === "left" || raw.side === "right") { out.side = raw.side; } else { repaired = true; }
    }
    if (raw.y !== undefined) {
      var y = num(raw.y);
      if (y === null) { repaired = true; }
      else { out.y = clamp(Math.round(y * 1000) / 1000, 0.12, 0.92); }
    }
    if (raw.seen !== undefined) { out.seen = raw.seen === true; }
    var alertKeys = ["alertStress", "alertTrauma", "alertTired", "alertArousal", "alertPain"];
    for (var ai = 0; ai < alertKeys.length; ai++) {
      var ak = alertKeys[ai];
      if (raw[ak] === undefined) { continue; }
      var av = num(raw[ak]);
      if (av === null) { repaired = true; continue; }
      var as = Math.round(clamp(av, 20, 100) / 5) * 5;
      if (as !== av) { repaired = true; }
      out[ak] = as;
    }
    if (raw.native !== undefined) {
      out.native = raw.native !== false;
      if (typeof raw.native !== "boolean") { repaired = true; }
    }
    if (raw.panel !== undefined) {
      out.panel = raw.panel === true;
      if (typeof raw.panel !== "boolean") { repaired = true; }
    }
    if (raw.ornament !== undefined) {
      out.ornament = raw.ornament !== false;
      if (typeof raw.ornament !== "boolean") { repaired = true; }
    }
    if (raw.thirdPartyNative !== undefined) {
      out.thirdPartyNative = raw.thirdPartyNative === true;
      if (typeof raw.thirdPartyNative !== "boolean") { repaired = true; }
    }
    if (raw.themeMode !== undefined) {
      out.themeMode = raw.themeMode === "phase" ? "phase" : "fixed";
      if (raw.themeMode !== "phase" && raw.themeMode !== "fixed") { repaired = true; }
    }
    if (raw.solid !== undefined) {
      out.solid = raw.solid === true;
      if (typeof raw.solid !== "boolean") { repaired = true; }
    }
    for (var i = 0; i < OPTION_SWITCHES.length; i++) {
      var optKey = OPTION_SWITCHES[i].key;
      if (raw[optKey] === undefined) { continue; }
      if (typeof raw[optKey] !== "boolean") { repaired = true; continue; }
      out[optKey] = OPTION_SWITCHES[i].defaultOn !== false ? raw[optKey] !== false : raw[optKey] === true;
    }
    if (raw.quickNextRules !== undefined) {
      var qr = cleanStringList(raw.quickNextRules, 30, 20, true);
      out.quickNextRules = qr.value;
      if (qr.repaired) { repaired = true; }
      if (sameStringList(qr.value, LEGACY_QUICK_NEXT_RULES)) {
        out.quickNextRules = QUICK_NEXT_RULES.slice();
        repaired = true;
      }
    }
    if (raw.quickNextBlacklist !== undefined) {
      var qb = cleanStringList(raw.quickNextBlacklist, 100, 80, false);
      out.quickNextBlacklist = qb.value;
      if (qb.repaired) { repaired = true; }
    }
    var nextSizeKeys = [["nextWidth", 100, 240], ["nextHeight", 100, 200]];
    for (var ni = 0; ni < nextSizeKeys.length; ni++) {
      var nk = nextSizeKeys[ni][0];
      if (raw[nk] === undefined) { continue; }
      var nv = num(raw[nk]);
      if (nv === null) { repaired = true; continue; }
      var ns = Math.round(clamp(nv, nextSizeKeys[ni][1], nextSizeKeys[ni][2]) / 5) * 5;
      if (ns !== nv) { repaired = true; }
      out[nk] = ns;
    }

    return { value: out, repaired: repaired, migrated: raw.v !== 1, empty: false };
  }

  function pickLang(setting, navLang) {
    if (setting === "zh" || setting === "en") { return setting; }
    var tag = (navLang || "zh").toLowerCase();
    return tag.indexOf("zh") === 0 ? "zh" : "en";
  }

  function strings(lang) { return STRINGS[lang] || STRINGS.zh; }

  function fmt(template, map) {
    return String(template).replace(/\{(\w+)\}/g, function (m, k) {
      return (map && map[k] !== undefined) ? String(map[k]) : m;
    });
  }

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function formatClock(hour, minute) {
    var h = num(hour); var m = num(minute);
    if (h === null) { return "--:--"; }
    return pad2(clamp(Math.floor(h), 0, 23)) + ":" + pad2(clamp(Math.floor(m === null ? 0 : m), 0, 59));
  }

  var MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function formatDate(month, day, lang) {
    var mo = num(month); var d = num(day);
    if (mo === null || d === null) { return "—"; }
    mo = clamp(Math.floor(mo), 1, 12); d = clamp(Math.floor(d), 1, 31);
    return lang === "en" ? (MONTHS_EN[mo - 1] + " " + d) : (mo + "月" + d + "日");
  }

  var WEEKDAY_ZH = ["日", "一", "二", "三", "四", "五", "六"];
  function formatWeekday(weekDay, lang) {
    var w = num(weekDay);
    if (w === null || w < 1 || w > 7) { return ""; }
    return lang === "en" ? ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][w - 1] : ("周" + WEEKDAY_ZH[w - 1]);
  }

  function formatMoney(value) {
    var v = num(value);
    if (v === null) { return "—"; }
    /* DoL 内部金额单位是便士：999899 -> £9,998.99；不能按整数英镑显示。 */
    var pence = Math.round(v);
    var sign = pence < 0 ? "-" : "";
    var abs = Math.abs(pence);
    var pounds = Math.floor(abs / 100);
    var cents = abs % 100;
    return sign + "£" + pounds.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "." + pad2(cents);
  }

  /* 身心数值文本：整数原样，非整数最多两位小数并去掉尾随零。
     DoL 的 stress / trauma 是 0–2000 量表，内部除法会留下 26.000000000000018 这类浮点尾巴；
     直接 String(value) 会把整条尾巴喂给面板，宽度有限时数字被截断成乱码。 */
  function numText(n) {
    var v = num(n);
    if (v === null) { return "—"; }
    if (v === Math.round(v)) { return String(v); }
    return String(Number(v.toFixed(2)));
  }

  function phaseKey(state) {
    if (state === "night" || state === "dawn" || state === "day" || state === "dusk") { return state; }
    return "unknown";
  }

  function dayProgress(hour, minute) {
    var h = num(hour); var m = num(minute);
    if (h === null) { return null; }
    return clamp(((clamp(h, 0, 23) * 60) + clamp(m === null ? 0 : m, 0, 59)) / 1440 * 100, 0, 100);
  }

  /* 状态差分：只返回跨页后真正改变的项，按变化幅度降序。
     两侧都是 0–100 百分比；浮点尾巴先四舍五入，避免 +0 噪音。 */
  function diffVitals(prev, next) {
    var out = [];
    if (!isObj(prev) || !isObj(next)) { return out; }
    Object.keys(next).forEach(function (key) {
      var a = num(prev[key]); var b = num(next[key]);
      if (a === null || b === null) { return; }
      var delta = Math.round(b) - Math.round(a);
      if (delta === 0) { return; }
      out.push({ key: key, delta: delta, from: Math.round(a), to: Math.round(b) });
    });
    out.sort(function (x, y) { return Math.abs(y.delta) - Math.abs(x.delta); });
    return out;
  }

  function motionLevelOf(settings) {
    if (!settings) { return DEFAULTS.motionLevel; }
    return MOTION_LEVELS.indexOf(settings.motionLevel) >= 0 ? settings.motionLevel : (settings.motion === false ? "calm" : DEFAULTS.motionLevel);
  }

  function ratio(value, max) {
    var v = num(value); var mx = num(max);
    if (v === null) { return null; }
    if (mx === null || mx <= 0) { return { pct: 0, over: false }; }
    var pct = clamp(v / mx * 100, 0, 100);
    return { pct: pct, over: v > mx };
  }

  /* 第三方联动：只读取公开的存档字段，不写任何第三方状态。 */
  function readThirdParty(vars) {
    if (!isObj(vars)) { return null; }
    var dyn = isObj(vars.Dynamicest) ? vars.Dynamicest : null;
    var dynSet = dyn && isObj(dyn.Settings) ? dyn.Settings : null;
    var hasDeco = ["foreground_image1", "background_image1", "show_foreground1", "show_background1", "decoAutoBgEnabled", "decoImageZ", "decoPresets"].some(function (key) {
      return Object.prototype.hasOwnProperty.call(vars, key);
    });
    if (!dyn && !hasDeco) { return null; }

    var out = {};
    if (dyn) {
      out.dynamicest = {
        installed: true, initialized: !!dynSet,
        flash: dynSet ? !!dynSet.DynamicestFlash : null,
        timebar: dynSet ? !!dynSet.DynamicestTimeBar : null,
        top: dynSet ? num(dynSet.DynamicestDisplayTop) : null,
        scale: dynSet ? num(dynSet.DynamicestDisplayScale) : null,
        opacity: dynSet ? num(dynSet.DynamicestDisplayOpacity) : null
      };
    }
    if (hasDeco) {
      out.decorations = {
        installed: true, initialized: Object.prototype.hasOwnProperty.call(vars, "foreground_image1"),
        foreground: decoValue(vars.foreground_image1),
        background: decoValue(vars.background_image1),
        showForeground: !!vars.show_foreground1,
        showBackground: !!vars.show_background1,
        autoBackground: !!vars.decoAutoBgEnabled,
        autoActive: !!vars.decoAutoBgActive
      };
    }
    return out;
  }

  function decoValue(value) {
    if (value === undefined || value === null || value === "" || value === "none") { return null; }
    return String(value);
  }

  /* 只读状态桥。env 由调用方从游戏里取，core 自己不去碰全局。 */
  function readModel(env) {
    env = isObj(env) ? env : {};
    var vars = isObj(env.vars) ? env.vars : null;
    var time = isObj(env.time) ? env.time : null;
    var constants = isObj(env.constants) ? env.constants : null;

    var clock = null;
    if (time && num(time.hour) !== null) {
      clock = {
        hour: time.hour,
        minute: num(time.minute) === null ? 0 : time.minute,
        date: formatDate(time.month, time.monthDay, env.lang === "en" ? "en" : "zh"),
        weekday: formatWeekday(time.weekDay, env.lang === "en" ? "en" : "zh"),
        phase: phaseKey(time.dayState),
        progress: dayProgress(time.hour, time.minute)
      };
    }

    var vitalDefs = [
      { key: "willpower", value: "willpower", max: "willpowermax" },
      { key: "stress", value: "stress", max: "stressmax" },
      { key: "trauma", value: "trauma", max: "traumamax" },
      { key: "arousal", value: "arousal", max: "arousalmax" },
      { key: "tiredness", value: "tiredness", max: null },
      { key: "pain", value: "pain", fixedMax: 100 },
      { key: "hygiene", value: "hygiene", fixedMax: 100 },
      { key: "oxygen", value: "oxygen", fixedMax: 100 }
    ];
    var tiredRaw = constants && constants.tiredness ? num(constants.tiredness.max) : null;
    /* max=0 是合法边界（游戏数据异常/自定义规则），不能当成缺失退回 2000。 */
    var tiredMax = tiredRaw === null ? 2000 : tiredRaw;
    var vitals = [];
    var missing = 0;
    for (var i = 0; i < vitalDefs.length; i++) {
      var d = vitalDefs[i];
      var value = vars ? num(vars[d.value]) : null;
      var max = d.fixedMax !== undefined ? d.fixedMax : (d.max && vars ? num(vars[d.max]) : null);
      if (d.key === "tiredness") { max = tiredMax; }
      if (value === null) { missing++; continue; }
      var r = ratio(value, max);
      vitals.push({ key: d.key, value: value, max: max, pct: r.pct, over: r.over });
    }

    var worn = [];
    var wornCount = 0;
    for (var j = 0; j < WORN_SLOTS.length; j++) {
      var slot = WORN_SLOTS[j];
      var item = vars && isObj(vars.worn) ? vars.worn[slot] : null;
      var name = item && typeof item.name === "string" ? item.name : null;
      /* 游戏汉化包（ModI18N）给服饰对象追加 cn_name / cn_name_cap；
         正文也读这两个字段，所以优先取它们，缺失时回落原名。 */
      var cn = null;
      if (item) {
        var cap = typeof item.cn_name_cap === "string" ? item.cn_name_cap.trim() : "";
        var base = typeof item.cn_name === "string" ? item.cn_name.trim() : "";
        cn = cap || base || null;
      }
      if (name) { wornCount++; }
      worn.push({ slot: slot, name: name, cn: cn });
    }

    return {
      clock: clock,
      money: vars ? num(vars.money) : null,
      scene: str(passageName(env.passage)),
      vitals: vitals,
      missingVitals: missing,
      worn: worn,
      wornCount: wornCount,
      thirdParty: readThirdParty(vars),
      degraded: !vars || missing > 0 || !clock
    };
  }

  function hexToRgb(hex) {
    if (typeof hex !== "string") { return null; }
    var h = hex.trim().replace(/^#/, "");
    if (h.length === 3) { h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; }
    if (!/^[0-9a-fA-F]{6}$/.test(h)) { return null; }
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  function normalizeHex(value) {
    if (typeof value !== "string") { return null; }
    var h = value.trim().replace(/^#/, "");
    if (/^[0-9a-fA-F]{3}$/.test(h)) { h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; }
    if (!/^[0-9a-fA-F]{6}$/.test(h)) { return null; }
    return "#" + h.toLowerCase();
  }

  function luminance(hex) {
    var rgb = hexToRgb(hex);
    if (!rgb) { return null; }
    var ch = rgb.map(function (v) {
      v = v / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }

  function contrast(a, b) {
    var la = luminance(a); var lb = luminance(b);
    if (la === null || lb === null) { return null; }
    var hi = Math.max(la, lb); var lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
  }

  function themeMeta(id) {
    for (var i = 0; i < THEME_META.length; i++) {
      if (THEME_META[i].id === id) { return THEME_META[i]; }
    }
    return null;
  }

  function paletteFor(theme) {
    var meta = themeMeta(theme);
    return PALETTES[meta ? meta.palette : ""] || PALETTES.cyberpunk;
  }

  /* 正文文字色：只作用于故事正文（#passages / .passage）。
     "auto" 表示跟随主题；自定义色按当前主题底色算对比度，低于 4.5:1 不生效。
     预设从主题调色板里取强调色/玉色/玫瑰色，同样逐色过 4.5:1，避免给玩家一个
     看着好看、读起来发虚的选项。 */
  var TEXT_CONTRAST_MIN = 4.5;

  /* 宿主强调色只接受可解析的实色（#RGB / #RRGGBB / rgb()/rgba() 且 alpha=1），
     并要求在 auto 的三层底色上与 accentInk 上都达到 4.5:1；否则回退赛博蓝。 */
  function cssColorToHex(value) {
    if (typeof value !== "string") { return null; }
    var v = value.trim();
    var hex = normalizeHex(v);
    if (hex) { return hex; }
    if (/^#[0-9a-fA-F]{3}$/.test(v)) {
      hex = normalizeHex("#" + v[1] + v[1] + v[2] + v[2] + v[3] + v[3]);
      if (hex) { return hex; }
    }
    var m = v.match(/^rgba?\(\s*([0-9.]+)\s*[,\s]\s*([0-9.]+)\s*[,\s]\s*([0-9.]+)(?:\s*[,/]\s*([0-9.]+%?))?\s*\)$/i);
    if (!m) { return null; }
    if (m[4] !== undefined) {
      var a = m[4].charAt(m[4].length - 1) === "%" ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
      if (!isFinite(a) || a < 1) { return null; }
    }
    var out = "#";
    for (var i = 1; i <= 3; i++) {
      var n = Math.round(Number(m[i]));
      if (!isFinite(n) || n < 0 || n > 255) { return null; }
      out += (n < 16 ? "0" : "") + n.toString(16);
    }
    return out;
  }

  function hostAccentColor(raw, theme) {
    var palette = paletteFor(theme || "cyberpunk");
    var hex = cssColorToHex(raw);
    if (!hex) { return palette.accent; }
    var surfaces = [palette.bg, palette.bgSoft, palette.bgRaise];
    for (var i = 0; i < surfaces.length; i++) {
      if (contrast(hex, surfaces[i]) < TEXT_CONTRAST_MIN) { return palette.accent; }
    }
    if (contrast(hex, palette.accentInk) < TEXT_CONTRAST_MIN) { return palette.accent; }
    return hex;
  }

  function textColorFor(value, theme) {
    var hex = normalizeHex(value);
    if (!hex) { return null; }
    var ratio = contrast(hex, paletteFor(theme).bg);
    return (ratio !== null && ratio >= TEXT_CONTRAST_MIN) ? hex : null;
  }

  function textColorChoices(theme) {
    var palette = paletteFor(theme);
    var out = [{ value: "auto", swatch: palette.text }];
    var pool = [palette.accent, palette.jade, palette.rose, palette.danger];
    var seen = {};
    for (var i = 0; i < pool.length && out.length < 4; i++) {
      var hex = normalizeHex(pool[i]);
      if (!hex || seen[hex] || hex === normalizeHex(palette.text)) { continue; }
      var ratio = contrast(hex, palette.bg);
      if (ratio === null || ratio < TEXT_CONTRAST_MIN) { continue; }
      seen[hex] = true;
      out.push({ value: hex, swatch: hex });
    }
    return out;
  }

  /* DoL 的「游戏缩放」是 body.style.zoom。固定层 CSS 的 left/top/width/height
     会被再乘一次 zoom，而 window.innerWidth / clientX 仍是视觉视口坐标；
     所以布局计算统一用「本地视口」= 视觉尺寸 / zoom。只接受 0.4–4，
     越界读数回 1，避免异常值把界面写飞。 */
  function zoomFactor(doc) {
    doc = doc || (typeof document !== "undefined" ? document : null);
    if (!doc) { return 1; }
    var view = doc.defaultView || null;
    var z = 1;
    var img = doc.getElementById ? doc.getElementById("img") : null;
    if (img && Number(img.offsetHeight) > 0) {
      try {
        var ratio = Number(img.getBoundingClientRect().height) / Number(img.offsetHeight);
        if (isFinite(ratio) && ratio > 0) { z = ratio; }
      } catch (e) { /* 量不到就走 body.zoom */ }
    }
    if (!isFinite(z) || z <= 0) {
      var inline = parseFloat(doc.body && doc.body.style ? doc.body.style.zoom : "");
      z = inline;
      if (isFinite(z) && z > 2) { z = z / 100; }
    }
    if (!isFinite(z) || z <= 0) {
      try {
        z = parseFloat(view && view.getComputedStyle ? view.getComputedStyle(doc.body).zoom : "");
      } catch (e) { z = NaN; }
    }
    return (isFinite(z) && z >= 0.4 && z <= 4) ? z : 1;
  }

  function viewportSize(doc) {
    doc = doc || (typeof document !== "undefined" ? document : null);
    var view = doc && doc.defaultView;
    var z = zoomFactor(doc);
    var w = Number(view && view.innerWidth) || 1024;
    var h = Number(view && view.innerHeight) || 768;
    return { zoom: z, width: w / z, height: h / z };
  }

  /* 面板展开原点：把悬浮球中心换算成面板内坐标，让 scale 从球心长出来。
     尺寸/坐标缺失（jsdom、隐藏、0 尺寸）一律退回底部中心，绝不写 NaN。 */
  function panelOrigin(box, orb) {
    var fallback = { x: "50%", y: "100%" };
    if (!isObj(box) || !isObj(orb)) { return fallback; }
    var bw = Number(box.width) || 0;
    var bh = Number(box.height) || 0;
    if (bw <= 0 || bh <= 0) { return fallback; }
    var ox = (Number(orb.left) || 0) + (Number(orb.width) || 0) / 2 - (Number(box.left) || 0);
    var oy = (Number(orb.top) || 0) + (Number(orb.height) || 0) / 2 - (Number(box.top) || 0);
    if (!isFinite(ox) || !isFinite(oy)) { return fallback; }
    var pad = 8;
    return {
      x: Math.round(Math.max(pad, Math.min(bw - pad, ox))) + "px",
      y: Math.round(Math.max(pad, Math.min(bh - pad, oy))) + "px"
    };
  }

  var CANARY_SELECTORS = [
    { id: "passages", selector: "#passages", required: true },
    { id: "uiBar", selector: "#ui-bar", required: true },
    { id: "passage", selector: ".passage", required: false },
    { id: "customOverlay", selector: "#customOverlay", required: false },
    { id: "mobileStats", selector: "#mobileStats", required: false },
    { id: "storyCaption", selector: "#storyCaptionDiv, #storyCaption, .storyCaption", required: false },
    { id: "cheatPage", selector: "#cheat_extended_options", required: false }
  ];

  /* 上游改 DOM 时，灯台不能静默变成“半截可用”。启动时只读探测锚点，
     缺必需锚点就在系统页明示降级；可选锚点缺失只记原因，不阻断。 */
  function selectorCanary(docArg) {
    var d = docArg || (typeof document !== "undefined" ? document : null);
    var rows = CANARY_SELECTORS.map(function (item) {
      var count = 0;
      if (d && typeof d.querySelectorAll === "function") {
        try { count = d.querySelectorAll(item.selector).length; } catch (e) { count = 0; }
      }
      return { id: item.id, selector: item.selector, required: item.required, count: count, ok: count > 0 };
    });
    var requiredMissing = rows.filter(function (r) { return r.required && !r.ok; });
    var missing = rows.filter(function (r) { return !r.ok; });
    return {
      ok: requiredMissing.length === 0,
      total: rows.length,
      hit: rows.length - missing.length,
      requiredMissing: requiredMissing.map(function (r) { return r.id; }),
      missing: missing.map(function (r) { return r.id; }),
      rows: rows
    };
  }

  function buildDiagnostics(info) {
    info = isObj(info) ? info : {};
    return {
      mod: "MapleLantern",
      version: VERSION,
      game: info.game || null,
      sugarCube: info.sugarCube || null,
      host: info.host ? { present: true, apiVersion: info.host.apiVersion || null, layout: info.host.layout || null, visualTier: info.host.visualTier || null } : { present: false },
      viewport: info.viewport || null,
      breakpoint: info.breakpoint || null,
      storage: info.storage === true,
      reducedMotion: info.reducedMotion === true,
      themeMode: info.theme || null,
      lang: info.lang || null,
      settingsRepaired: info.repaired === true,
      stateReadable: info.stateReadable === true,
      renderMs: typeof info.renderMs === "number" ? info.renderMs : null,
      canary: info.canary || null,
      compat: info.compat || null,
      at: info.at || null
    };
  }

  return Object.freeze({
    VERSION: VERSION,
    STORAGE_KEY: STORAGE_KEY,
    TAB_KEYS: TAB_KEYS,
    THEME_META: THEME_META,
    PHASE_THEMES: PHASE_THEMES,
    themedFor: themedFor,
    THEMES: THEMES,
    DENSITIES: DENSITIES,
    LANGS: LANGS,
    WORN_SLOTS: WORN_SLOTS,
    STRINGS: STRINGS,
    SLOT_LABELS: SLOT_LABELS,
    PALETTES: PALETTES,
    DEFAULTS: DEFAULTS,
    MOTION_LEVELS: MOTION_LEVELS,
    CONTRAST_MODES: CONTRAST_MODES,
    PRESETS: PRESETS,
    presetPatch: presetPatch,
    motionLevelOf: motionLevelOf,
    diffVitals: diffVitals,
    OPTION_SWITCHES: OPTION_SWITCHES,
    OPT_ATTRS: OPT_ATTRS,
    optionDefault: optionDefault,
    optionEnabled: optionEnabled,
    QUICK_NEXT_RULES: QUICK_NEXT_RULES,
    cleanQuickRules: cleanQuickRules,
    cleanQuickBlacklist: cleanQuickBlacklist,
    sanitizeSettings: sanitizeSettings,
    pickLang: pickLang,
    strings: strings,
    fmt: fmt,
    formatClock: formatClock,
    formatDate: formatDate,
    formatWeekday: formatWeekday,
    formatMoney: formatMoney,
    numText: numText,
    phaseKey: phaseKey,
    dayProgress: dayProgress,
    ratio: ratio,
    readModel: readModel,
    readThirdParty: readThirdParty,
    contrast: contrast,
    luminance: luminance,
    normalizeHex: normalizeHex,
    cssColorToHex: cssColorToHex,
    hostAccentColor: hostAccentColor,
    textColorFor: textColorFor,
    textColorChoices: textColorChoices,
    themeMeta: themeMeta,
    paletteFor: paletteFor,
    zoomFactor: zoomFactor,
    viewportSize: viewportSize,
    panelOrigin: panelOrigin,
    CANARY_SELECTORS: CANARY_SELECTORS,
    selectorCanary: selectorCanary,
    buildDiagnostics: buildDiagnostics
  });
});



