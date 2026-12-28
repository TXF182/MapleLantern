/* ============================================================================
 * 灯台 · MapleLantern — maplelantern-native.js（原版 UI 展示投影层）
 * 只给原版节点打展示标记，不改文本、不改 data-passage、不改点击事件、不写存档。
 * 由 CSS 承担布局与视觉；本文件只解决 CSS 无法可靠推断的结构语义。
 * ========================================================================== */
(function () {
  "use strict";

  var C = window.MapleLanternCore;
  if (!C || typeof document === "undefined") { return; }
  if (window.MapleLanternNative && window.MapleLanternNative.__mounted) { return; }

  var doc = document;
  var D = C.DEFAULTS;
  var UI = window.MapleLanternUI;
  var ATTR = "data-ml-native";
  function ui(node, kind, state) {
    if (UI && typeof UI.mark === "function") { UI.mark(node, kind, state); }
    return node;
  }

  var state = {
    mounted: false,
    settings: null,
    host: false,
    nativeOn: false,
    lang: "zh",
    pending: false,
    disposed: false,
    entry: null,
    overlayHome: null,
    packObserver: null,
    overlayObserver: null,
    sidebarObserver: null,
    sidebarBar: null,
    sidebarTimer: null,
    sidebarOpen: false,
    zoomObserver: null,
    zoom: 1,
    sweep: null,
    packTimer: null,
    packChanged: false,
    packStable: false,
    packAnchor: null,
    packDirty: null,
    innerTimer: null,
    stableTicks: 0,
    ceDirty: true,
    ceReady: false,
    ceSig: "",
    ceStyleHome: null,
    ceGuardBound: false,
    ceCloseTimer: null,
    nextTarget: null,
    nextDrag: null,
    nextSuppressEl: null,
    nextSuppressUntil: 0,
    featsTimer: null,
    lateTimers: null,
    resizeTimer: null,
    shopRestore: [],
    statRestore: [],
    statsRestore: [],
    quickWrap: null,
    quickTarget: null,
    quickLabel: "",
    quickPageKey: null,
    quickHiddenKey: null,
    quickClosed: [],
    quickToastTimer: null,
    perf: { applies: 0, sweeps: 0, ceNorm: 0, packs: 0, writes: 0, writesSaved: 0 }
  };

  var LINK_MARK_SEL = "a.link-internal.macro-link, a.macro-link";
  var LINK_PACK_SEL = "a.link-internal.macro-link, a.macro-link, a.link-internal";

  /* 同值写入会触发样式失效/观察记录；先比对再写，稳定页可省掉绝大多数
     attribute 变更（CE 参考的“缓存 + 只做增量”同思路）。 */
  function setAttr(el, name, value) {
    if (!el || !el.getAttribute) { return; }
    var next = value === null || value === undefined ? null : String(value);
    if (el.getAttribute(name) === next) { state.perf.writesSaved++; return; }
    if (next === null) { el.removeAttribute(name); } else { el.setAttribute(name, next); }
    state.perf.writes++;
  }

  /* 原版把 #customOverlayContainer 渲染在 #passages > .passage 里面，所以
     `#passages .passage …` 一类正文投影规则会整片命中作弊面板（面板链接被撑成
     整行大按钮、图标与链接被拆开、地点名挤成一字宽）。面板一律不参与正文投影。 */
  function inOverlayHost(node) {
    try {
      return !!(node && node.closest && node.closest("#customOverlayContainer, #customOverlay"));
    } catch (e) { return false; }
  }

  function readSettings() {
    var result = { value: Object.assign({}, D) };
    try {
      var raw = window.localStorage.getItem(C.STORAGE_KEY);
      if (raw) { result = C.sanitizeSettings(JSON.parse(raw)); }
    } catch (e) { /* 存储不可用时用默认值；原生层不依赖设置 */ }
    return result.value;
  }

  /* 原生模块开关统一走 core 的 OPTION_SWITCHES / OPT_ATTRS 真源：
     CSS 以 html[data-ml-native="on"] + 对应 data-ml-opt-* 为前导，
     关掉一个模块不会波及其它模块，新增开关不再需要在这里补第二份映射。 */
  /* 性能快照：只读本会话计数，供系统页展示与“复制诊断”。 */
  function perfSnapshot() {
    var perf = state.perf || {};
    return {
      applies: perf.applies || 0,
      sweeps: perf.sweeps || 0,
      ceNorm: perf.ceNorm || 0,
      packs: perf.packs || 0,
      writes: perf.writes || 0,
      writesSaved: perf.writesSaved || 0,
      mounted: !!state.mounted,
      nativeOn: !!state.nativeOn
    };
  }

  function resetPerf() {
    var perf = state.perf;
    if (!perf) { return; }
    perf.applies = 0; perf.sweeps = 0; perf.ceNorm = 0;
    perf.packs = 0; perf.writes = 0; perf.writesSaved = 0;
  }

  function setModuleAttrs(settings) {
    var root = doc.documentElement;
    if (!root) { return; }
    var keys = Object.keys(C.OPT_ATTRS);
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      setAttr(root, C.OPT_ATTRS[key], settings && C.optionEnabled(settings, key) ? "1" : null);
    }
  }

  function hostEnabled() {
    try {
      var ui = window.DoLGameUI && window.DoLGameUI.ui;
      if (!ui || ui.apiVersion !== 1 || typeof ui.getCapabilities !== "function") { return false; }
      var caps = ui.getCapabilities();
      return !!(caps && caps.enabled === true);
    } catch (e) { return false; }
  }

  /* 第三方兼容适配器表：检测签名、命中数量和让位/接管原因全部集中在这里。
     以前这些选择器散落在 CSS 与 apply 分支里，玩家只能看到“坏了/没坏”，
     看不到到底命中了谁、为什么让位。 */
  var COMPAT_ADAPTERS = [
    {
      id: "host", name: "DoLGameUI",
      selectors: [],
      detect: hostEnabled,
      actionKey: "compat.host.action",
      action: "宿主 apiVersion 1 接管原生壳；灯台停止改写 #customOverlay 根"
    },
    {
      id: "ce", name: "MapleBirchCE",
      selectors: ["#cheat_extended_options", "#CE_settingsDiv", ".CEtab", ".CEbuttonBar", "#mce-root"],
      actionKey: "compat.ce.action",
      action: "只让出作弊页内层排版；灯台外壳、页签和关闭键仍保留"
    },
    {
      id: "mee", name: "MyExhibitionism (MEE)",
      selectors: ["#titleCarriedclothes", ".clothing-takeback-button-container"],
      actionKey: "compat.mee.action",
      action: "随身衣物页解除全屏裁剪，左侧衣柜点击不拦截"
    },
    {
      id: "basicneeds", name: "BasicNeeds",
      selectors: [".bn-bp", "#bn-panel", "#bn-bp-detailbox"],
      actionKey: "compat.basicneeds.action",
      action: "背包详情盒改右侧栏/底部抽屉；侧栏状态卡保留 8 行"
    },
    {
      id: "smartphone", name: "DolSmartPhone",
      selectors: ["#phone-wrapper", "#phone-popup-container"],
      actionKey: "compat.smartphone.action",
      action: "手机子树不套正文标题/按钮规则，只保留弹窗关闭键回退"
    },
    {
      id: "modloader-neo", name: "ModLoader Neo",
      selectors: ["#neo-manager-orb", "#MyConfig", ".neo-shell"],
      actionKey: "compat.modloaderNeo.action",
      action: "让位：管理器和悬浮球不接管、不改写；抽屉按悬浮球位置预留安全带"
    }
  ];

  function selectorHits(selectors) {
    var hits = [];
    (selectors || []).forEach(function (selector) {
      var n = 0;
      try { n = doc.querySelectorAll(selector).length; } catch (e) { n = 0; }
      if (n > 0) hits.push({ selector: selector, count: n });
    });
    return hits;
  }

  function compatReport() {
    var detected = [];
    var clear = [];
    var rows = [];
    COMPAT_ADAPTERS.forEach(function (adapter) {
      var hits = selectorHits(adapter.selectors);
      var api = typeof adapter.detect === "function" ? !!adapter.detect() : false;
      var on = api || hits.length > 0;
      var row = {
        id: adapter.id,
        name: adapter.name,
        detected: on,
        api: api,
        hits: hits,
        selector: hits.length ? hits[0].selector : "",
        actionKey: adapter.actionKey,
        action: adapter.action
      };
      rows.push(row);
      (on ? detected : clear).push(row);
    });
    return {
      host: hostEnabled(),
      adapters: rows,
      detected: detected,
      clear: clear,
      at: new Date().toISOString()
    };
  }

  function setRoot(on) {
    doc.documentElement.setAttribute(ATTR, on ? "on" : "off");
    doc.documentElement.setAttribute("data-ml-motion", state.settings.motion ? "on" : "off");
    doc.documentElement.setAttribute("data-ml-lang", state.lang);
    var theme = state.settings.theme;
    doc.documentElement.setAttribute("data-ml-theme", theme === "auto" ? "cyberpunk" : theme);
    applyStoryColor(on);
  }

  /* 正文文字色：只把 --mln-text-custom 交给 #passages/.passage 的专用规则，
     不覆盖 --mln-text 本身——侧栏、选项卡片、状态读数仍走主题色。
     自定义色按当前主题底色校验对比度，不合格就回落主题色（设置值保留，
     换到合适的主题会自动恢复），避免“设置成功但看不见”。 */
  function applyStoryColor(on) {
    var root = doc.documentElement;
    if (!root) { return; }
    var theme = state.settings && state.settings.theme === "auto"
      ? "cyberpunk" : (state.settings && state.settings.theme);
    var color = on && state.settings ? C.textColorFor(state.settings.textColor, theme) : null;
    if (color) {
      root.setAttribute("data-ml-text", "custom");
      root.style.setProperty("--mln-text-custom", color);
    } else {
      root.removeAttribute("data-ml-text");
      root.style.removeProperty("--mln-text-custom");
    }
  }

  /* --------------------------------------------------------- #stats 四格 */

  /* DoL 的「游戏缩放」是 body.style.zoom（不是 transform，也不是改 #passages 宽高）。
     getBoundingClientRect() 返回的是已乘过 zoom 的视觉坐标，而 CSS top / height 吃的是
     父容器本地像素；85% 下直接把 163.2 写进 --ml-caption-top，会被 zoom 二次缩成 138.5，
     顶部状态卡就压到立绘上。这里按元素自身「视觉高 / 布局高」求出有效缩放再换算。 */
  function zoomFactor() {
    var img = doc.getElementById("img");
    var z = 1;
    if (img && img.offsetHeight > 0) {
      var rect = img.getBoundingClientRect();
      var ratio = rect.height / img.offsetHeight;
      if (isFinite(ratio) && ratio > 0) { z = ratio; }
    }
    if (!isFinite(z) || z <= 0) {
      var inline = parseFloat(doc.body && doc.body.style ? doc.body.style.zoom : "");
      if (isFinite(inline) && inline > 0) { z = inline > 2 ? inline / 100 : inline; }
    }
    if (!isFinite(z) || z <= 0) {
      var computed = window.getComputedStyle ? window.getComputedStyle(doc.body).zoom : "";
      z = parseFloat(computed);
    }
    /* DoL 允许 50–200；越界值只可能来自异常读数，宁可回 1 也不要把锚点写飞。 */
    return (isFinite(z) && z >= 0.4 && z <= 4) ? z : 1;
  }

  function markCaptionAnchor() {
    var img = doc.getElementById("img");
    var caption = doc.getElementById("storyCaptionDiv");
    if (!img || !caption || !doc.body || !doc.body.classList.contains("has-images")) {
      return;
    }
    /* 直接读布局高度，不读 getBoundingClientRect().bottom：
       后者已乘过 body zoom，再用 zoomFactor() 反推除数，Android WebView 的
       zoom 读数只要偏一点，就会把 192 写成 163/181，正文上沿提前盖住立绘下缘。
       offsetHeight 是未缩放的布局像素，正好就是 CSS top 需要的值。 */
    var layout = img.offsetHeight;
    var local = (isFinite(layout) && layout > 0) ? layout : 192;
    var top = Math.max(0, Math.round(local)) + "px";
    var root = doc.documentElement;
    if (root.style.getPropertyValue("--ml-caption-top") !== top) {
      root.style.setProperty("--ml-caption-top", top);
      state.perf.writes++;
    } else { state.perf.writesSaved++; }
  }

  /* 展开态宿主把开关放到 #stats 直属 .left-fixed，日期放到
     .content > .second-row；灯台的 3×2 网格只认 .centered-elements 的
     四个直系格子。这里把两处搬回同一层，再由 CSS 隐藏空 second-row。
     宿主每次点 #stats 都会整体重建，所以每次 apply 都要能重复执行且
     不重复搬。 */
  function mergeStatsRows(wrap) {
    var stats = wrap && wrap.closest ? wrap.closest("#stats") : null;
    if (!stats || !stats.querySelector) { return; }
    var second = stats.querySelector(".content > .second-row");
    var left = stats.querySelector(".left-fixed");
    if (left && left.parentNode !== wrap) {
      state.statsRestore.push({ el: left, parent: left.parentNode, next: left.nextSibling });
      wrap.insertBefore(left, wrap.firstChild);
    }
    if (second) {
      while (second.firstElementChild) {
        var child = second.firstElementChild;
        state.statsRestore.push({ el: child, parent: second, next: null });
        wrap.appendChild(child);
      }
    }
    if (left || second) { setAttr(stats, "data-ml-stats-merged", "1"); }
    else { setAttr(stats, "data-ml-stats-merged", null); }
  }

  function restoreStatsMerge() {
    var recs = state.statsRestore;
    if (!recs || !recs.length) { return; }
    for (var i = 0; i < recs.length; i++) {
      var rec = recs[i];
      if (!rec.el || !rec.parent || !rec.el.parentNode) { continue; }
      if (rec.next && rec.next.parentNode === rec.parent) { rec.parent.insertBefore(rec.el, rec.next); }
      else { rec.parent.appendChild(rec.el); }
    }
    state.statsRestore = [];
    var stats = doc.getElementById("stats");
    if (stats) { stats.removeAttribute("data-ml-stats-merged"); }
  }

  function markStats() {
    var wrap = doc.querySelector("#stats .centered-elements");
    if (!wrap) { return; }
    mergeStatsRows(wrap);
    var kids = wrap.children || [];
    for (var i = 0; i < kids.length; i++) {
      var node = kids[i];
      if (!node || node.nodeType !== 1) { continue; }
      var kind = "";
      if (node.querySelector(".true")) { kind = "money"; }
      else if (node.querySelector(".clockContainer")) { kind = "time"; }
      else if (node.querySelector('img[src*="sidebar-day"], img[ml-src*="sidebar-day"], img[ml-replaced-src*="sidebar-day"]')) { kind = "day"; }
      else if (node.querySelector('img[src*="sidebar-open"], img[src*="sidebar-closed"], img[ml-src*="sidebar-open"], img[ml-src*="sidebar-closed"]')) { kind = "toggle"; }
      /* 翻译包可能改写图片路径，日期格不能再只靠 src 认。中文星期与英文星期名
         只出现在日期格里，作为兜底不会误命中金额/时间。 */
      else if (/星期|周[日一二三四五六]|(Sun|Mon|Tue|Wed|Thu|Fri|Sat)/.test((node.textContent || "").trim())) { kind = "day"; }
      else if (node.classList && node.classList.contains("left-fixed")) { kind = "toggle"; }
      /* 图标路径被改成 data URI 后，位置本身仍能兜底：开关永远在第一格，
         日期永远在最后一格。金额/时间已在前面的选择器里认掉，不会误标。 */
      else if (i === 0 && node.querySelector("img")) { kind = "toggle"; }
      else if (i === kids.length - 1 && (node.textContent || "").trim()) { kind = "day"; }
      if (kind) { setAttr(node, "data-ml-chip", kind); }
      else { setAttr(node, "data-ml-chip", null); }
      if (kind === "money") {
        var money = node.querySelector(".true .true") || node.querySelector(".true");
        if (money) {
          var amount = (money.textContent || "").trim();
          var base = amount.replace(/\.00$/, "");
          /* 金额两位小数是独立开关：关闭时只还原金额文本，不牵动四格布局。 */
          if (state.settings.optMoney === false) {
            if (base !== amount) { money.textContent = base; }
            setAttr(money, "data-ml-money-base", null);
          } else if (base.indexOf(".") < 0) {
            var moneyMatch = base.match(/^([^\d]*)([\d][\d,]*)([^\d]*)$/);
            if (moneyMatch) {
              setAttr(money, "data-ml-money-base", base);
              money.textContent = moneyMatch[1] + moneyMatch[2] + ".00" + moneyMatch[3];
            }
          }
        }
      }
    }
  }

  /* --------------------------------------------------------- #statmeters */

  function readPercent(card) {
    try {
      /* 关闭「显示状态文本」时，宿主把条形容器类名换成 rightMeter，
         只查 .meter 会读不到宽度，百分比整列变空。 */
      var meter = card.querySelector(".meter, .rightMeter");
      if (!meter) { return null; }
      var fill = meter.querySelector("div");
      if (!fill) { return 0; }
      var raw = (fill.style && fill.style.width) || "";
      var n = parseFloat(raw);
      if (!isFinite(n)) { return 0; }
      return Math.max(0, Math.min(100, Math.round(n)));
    } catch (e) { return null; }
  }

  function parseStatValue(card) {
    var source = (card.getAttribute("title") || "").trim();
    if (!source) { return ""; }
    /* 原版英文 title 是 "Pain: 0.00"；中文/本地化版本可能是「疼痛：0.00」。
       只认冒号后的数字，避免把整段说明当作值。 */
    var match = source.match(/[:：]\s*(-?\d+(?:\.\d+)?)/);
    if (!match) { match = source.match(/(-?\d+(?:\.\d+)?)/); }
    return match ? match[1] : "";
  }

  /* 少数卡片（实测 oxygencaption）没有 title；天真卡片的变量名是 awareness，
     显示值取绝对值。这里只读 State.variables，不写入宿主状态。 */
  var STAT_VAR = { innocence: "awareness" };

  function readStatValue(card, key) {
    var fromTitle = parseStatValue(card);
    if (fromTitle) { return fromTitle; }
    try {
      var vars = gameVars();
      if (!vars) { return ""; }
      var name = STAT_VAR[key] || key;
      var raw = vars[name];
      if (raw === undefined || raw === null || raw === "") { return ""; }
      var n = Number(raw);
      if (!isFinite(n)) { return ""; }
      if (key === "innocence") { n = Math.abs(n); }
      return String(n);
    } catch (e) { return ""; }
  }

  function compactStatNumber(raw) {
    var n = Number(raw);
    if (!isFinite(n)) { return ""; }
    return String(Math.round(n * 100) / 100);
  }

  /* 原版 title 只有当前值；上限从 State.variables 的 *max 读取（只读）。
     pain 固定 100，tiredness 取 Constants.tiredness.max，allure 由游戏 clamp 到
     8000 × settings.allureModifier，天真固定 200（原版用 statbarinverted -200）。 */
  var STAT_MAX = {
    pain: 100,
    arousal: 10000,
    tiredness: 2000,
    stress: 10000,
    trauma: 5000,
    control: 1000,
    willpower: 1000,
    allure: 8000,
    innocence: 200,
    drunk: 500,
    drugged: 500,
    hallucinogen: 500,
    lewdity: 10000,
    /* 露出拓展（MyExhibitionism 1.0.4）在 #statmeters 追加四行，宿主固定上限 1000；
       不给这四项，读数会退化成「当前 · 百分比」，与原版「当前/上限」不一致。 */
    courage: 1000,
    calm: 1000,
    desire: 1000,
    satisfaction: 1000
  };

  function readStatMax(key) {
    var fallback = STAT_MAX[key] || 0;
    try {
      var vars = gameVars();
      if (!vars) { return fallback; }
      if (key === "arousal") { return Number(vars.arousalmax) || fallback; }
      if (key === "stress") { return Number(vars.stressmax) || fallback; }
      if (key === "trauma") { return Number(vars.traumamax) || fallback; }
      if (key === "control") { return Number(vars.controlmax) || fallback; }
      if (key === "willpower") { return Number(vars.willpowermax) || fallback; }
      if (key === "oxygen") { return Number(vars.oxygenmax) || fallback; }
      if (key === "lewdity") { return Number(vars.lewditymax) || fallback; }
      if (key === "allure") {
        var mod = Number(vars.settings && vars.settings.allureModifier);
        return isFinite(mod) && mod > 0 ? Math.round(8000 * mod * 100) / 100 : fallback;
      }
      if (key === "tiredness") {
        var c = window.Constants && window.Constants.tiredness;
        return Number(c && c.max) || fallback;
      }
      if (key === "drunk") {
        var cs = window.Constants && window.Constants.stats;
        return Number(cs && cs.drunk && cs.drunk.effectLimit) || fallback;
      }
    } catch (e) {}
    return fallback;
  }

  /* 只有天真需要反向：原版用 statbarinverted $awareness -200，条宽是「无知」进度，
     与 $innocence 的当前值方向相反。自控 / 氧气虽然也走 statbarinverted，
     但那只是配色宏，条宽仍是 current/max，不能再倒一次。 */
  var INVERTED_STAT = { innocence: 1 };

  function gameVars() {
    var state = window.State ||
      (window.SugarCube && window.SugarCube.State) || null;
    return state && state.variables;
  }

  /* 状态条改走合成层：宿主只改 inline width（readPercent 仍读它），
     视觉宽度由 --ml-meter-pct + scaleX 承担，避免每帧宽度过渡触发整卡重排。
     第三方插进来的额外状态行也一起同步。 */
  function syncMeterFills(host) {
    var meters = host.querySelectorAll(".meter, .rightMeter");
    for (var m = 0; m < meters.length; m++) {
      var fill = meters[m].querySelector("div");
      if (!fill) { continue; }
      var raw = (fill.style && fill.style.width) || "";
      var n = parseFloat(raw);
      if (!isFinite(n)) { n = 0; }
      n = Math.max(0, Math.min(100, n));
      var v = (n / 100).toFixed(3);
      if (fill.style.getPropertyValue("--ml-meter-pct") !== v) {
        fill.style.setProperty("--ml-meter-pct", v);
      }
    }
  }

  function markStatmeters() {
    var host = doc.getElementById("statmeters");
    if (!host) { return; }
    setAttr(host, "data-ml-statmeters", "1");
    syncMeterFills(host);
    /* 无 :has() 的旧内核：第三方额外状态行打 attr 标记，CSS 走 attr 双轨兜底。 */
    var rows = host.children;
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      if (!row.getAttribute || row.id) { continue; }
      setAttr(row, "data-mln-meter-row", row.querySelector(".meter, .rightMeter") ? "1" : null);
    }
    var cards = host.querySelectorAll('div[id$="caption"]');
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var key = card.id.replace(/caption$/, "");
      var value = readStatValue(card, key);
      var pctRaw = readPercent(card);
      var pct = pctRaw === null ? null : (INVERTED_STAT[key] ? 100 - pctRaw : pctRaw);
      var max = readStatMax(key);
      setAttr(card, "data-ml-stat-card", "1");
      setAttr(card, "data-ml-stat-key", key);
      /* 数值开关只控制右侧「当前/上限 · 百分比」与 data-ml-readout；
         关闭时清掉这五个属性，卡片的颜色/发光/圆角仍由外观开关决定。 */
      if (state.settings.optMeterValue === false) {
        setAttr(card, "data-ml-value", null);
        setAttr(card, "data-ml-current", null);
        setAttr(card, "data-ml-percent", null);
        setAttr(card, "data-ml-total", null);
        setAttr(card, "data-ml-readout", null);
        continue;
      }
      var current = "";
      var readout = "";
      var display = "";
      var percent = "";
      var total = null;
      if (value) {
        current = compactStatNumber(value) || value;
        if (max) {
          readout = current + "/" + max;
          total = String(max);
        } else if (pct !== null) {
          readout = current + " · " + pct + "%";
        }
        display = pct === null ? value : (value + " · " + pct + "%");
        percent = pct === null ? "" : (pct + "%");
      }
      setAttr(card, "data-ml-value", display || null);
      setAttr(card, "data-ml-current", current || null);
      setAttr(card, "data-ml-percent", value ? percent : null);
      setAttr(card, "data-ml-total", total);
      setAttr(card, "data-ml-readout", readout || null);
    }
  }

  /* 32px 左轨：原版每格只有字母/圆点；补一条只读百分比小条。
     原版 #mobileStats 会按显示设置与数值条件省略条目（低值隐藏），天真与创伤
     互斥，末尾还可能追加醉酒/药物/致幻或扩展状态；不能按第 N 个 .stat 固定
     映射，否则前面的条目一少，创伤等后续条目就会套上别人的百分比而显成满条。
     这里按条目自身的缩写/提示文本认键，未知扩展条目保持空条。 */
  var RAIL_CODE = {
    p: "pain", ar: "arousal", f: "tiredness", s: "stress", i: "innocence",
    t: "trauma", c: "control", al: "allure",
    dk: "drunk", dg: "drugged", h: "hallucinogen",
    "痛": "pain", "欲": "arousal", "疲": "tiredness", "压": "stress", "壓": "stress",
    "纯": "innocence", "純": "innocence", "童": "innocence", "创": "trauma", "創": "trauma",
    "控": "control", "诱": "allure", "誘": "allure", "醉": "drunk",
    "药": "drugged", "藥": "drugged", "幻": "hallucinogen"
  };
  var RAIL_LABEL = [
    [/\bpain\b|疼痛|痛/i, "pain"],
    [/\barousal\b|性奋|兴奋|欲/i, "arousal"],
    [/\bfatigue\b|\btiredness\b|疲劳|疲惫|疲/i, "tiredness"],
    [/\bstress\b|压力|压/i, "stress"],
    [/\binnocence\b|天真|纯真|童贞|无邪|纯/i, "innocence"],
    [/\btrauma\b|创伤|创/i, "trauma"],
    [/\bcontrol\b|控制|控/i, "control"],
    [/\ballure\b|诱惑|诱/i, "allure"],
    [/\bdrunk\b|醉酒|醉/i, "drunk"],
    [/\bdrugged\b|药物|药/i, "drugged"],
    [/\bhallucinogen\b|致幻|幻觉|幻/i, "hallucinogen"]
  ];

  function railKeyFor(node) {
    var host = node.querySelector("mouse") || node;
    var tip = host.querySelector("span");
    var tipText = tip ? (tip.textContent || "") : "";
    var code = "";
    for (var child = host.firstChild; child; child = child.nextSibling) {
      if (child.nodeType === 3) { code += child.nodeValue; }
      else if (child.nodeType === 1 && child !== tip && child.tagName !== "SPAN") {
        code += child.textContent || "";
      }
    }
    code = code.replace(/\s+/g, "").toLowerCase();
    if (RAIL_CODE[code]) { return RAIL_CODE[code]; }
    /* 条目有独立短标签却不是已知状态（如扩展的「惧」或 Fe），按未知条目处理，
       不再拿说明文字兜底，避免说明里出现「创伤」等词被误认成别的状态。 */
    if (code && (/^[a-z]{1,2}$/.test(code) || /^[\u4e00-\u9fff]$/.test(code))) { return ""; }
    var full = ((host.textContent || "") + " " + tipText).trim();
    if (!full) { return ""; }
    for (var i = 0; i < RAIL_LABEL.length; i++) {
      if (RAIL_LABEL[i][0].test(full)) { return RAIL_LABEL[i][1]; }
    }
    return "";
  }

  function markRailMeters() {
    var rail = doc.getElementById("mobileStats");
    if (!rail) { return; }
    var stats = rail.querySelectorAll(".stat");
    var vars = null;
    try { vars = gameVars(); } catch (e) { vars = null; }
    for (var i = 0; i < stats.length; i++) {
      var node = stats[i];
      if (node.classList.contains("time")) { continue; }
      var key = railKeyFor(node);
      if (!key) {
        setAttr(node, "data-ml-rail-key", null);
        setAttr(node, "data-ml-rail-pct", null);
        if (node.style.getPropertyValue("--ml-rail-pct")) {
          node.style.removeProperty("--ml-rail-pct");
          state.perf.writes++;
        }
        continue;
      }
      var varName = STAT_VAR[key] || key;
      var value = Number(vars && vars[varName]);
      if (!isFinite(value)) { value = 0; }
      if (key === "innocence") { value = Math.abs(value); }
      var max = readStatMax(key) || STAT_MAX[key] || 0;
      var pct = max ? Math.max(0, Math.min(100, Math.round(value / max * 100))) : 0;
      /* 百分比条是独立开关：关闭时只清掉小条数据，左轨胶囊/色条/描边保持。 */
      if (state.settings.optRailPct === false) {
        setAttr(node, "data-ml-rail-key", null);
        setAttr(node, "data-ml-rail-pct", null);
        if (node.style.getPropertyValue("--ml-rail-pct")) {
          node.style.removeProperty("--ml-rail-pct");
          state.perf.writes++;
        }
        continue;
      }
      setAttr(node, "data-ml-rail-key", key);
      setAttr(node, "data-ml-rail-pct", pct);
      var css = pct + "%";
      if (node.style.getPropertyValue("--ml-rail-pct") !== css) {
        node.style.setProperty("--ml-rail-pct", css);
        state.perf.writes++;
      } else { state.perf.writesSaved++; }
    }
  }

  /* --------------------------------------------------------- 选项 / 弹层 */

  function dropPipe(node) {
    if (!node || node.nodeType !== 3) { return; }
    if ((node.textContent || "").trim() !== "|") { return; }
    node.parentNode.removeChild(node);
  }

  function dropPipeNear(node, step) {
    while (node && node.nodeType === 3 && !(node.textContent || "").trim()) {
      node = node[step];
    }
    dropPipe(node);
  }

  /* 衣柜动作与服装套之间用裸 "|" 分隔；卡片化后这些竖线会变成孤立色块。 */
  function tidySeparators(root) {
    var actions = root.querySelectorAll(".wardrobe-action");
    for (var i = 0; i < actions.length; i++) {
      dropPipeNear(actions[i].previousSibling, "previousSibling");
      dropPipeNear(actions[i].nextSibling, "nextSibling");
    }
    var outfits = root.querySelector("#listoutfits");
    if (!outfits) { return; }
    var walker = doc.createTreeWalker(outfits, 4, null);
    var texts = [];
    while (walker.nextNode()) { texts.push(walker.currentNode); }
    for (var j = 0; j < texts.length; j++) {
      dropPipe(texts[j]);
    }
  }

  /* 衣柜衣物行是「图标 + 名称 + 属性」三段并列：原版把图标和链接当兄弟节点，
     选项卡片会把两者单独包成一张卡，裸 img.icon 还会被原版 margin 带出卡外。
     这里把非图标子节点统一收进 .ml-ward-body：整行保持一张卡，图标在左、
     文字在右；无图标的动作行（Strip / Towel）不动，仍走两列胶囊。 */
  function packWardrobeRows(root) {
    var rows = root.querySelectorAll(".wardrobeItem");
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      if (row.closest && row.closest("#clothingShop-div, #clothes-list")) { continue; }
      if (row.getAttribute("data-ml-ward-item") === "1") { continue; }
      var stale = row.querySelector(".ml-option-group");
      while (stale) {
        while (stale.firstChild) { row.insertBefore(stale.firstChild, stale); }
        stale.parentNode.removeChild(stale);
        stale = row.querySelector(".ml-option-group");
      }
      var icon = null;
      for (var c = row.firstElementChild; c; c = c.nextElementSibling) {
        if (c.tagName === "IMG" && c.classList.contains("icon")) { icon = c; break; }
        if (c.classList.contains("icon-container") || c.classList.contains("spanIcon")) { icon = c; break; }
      }
      if (!icon) { continue; }
      /* 0.5.14 衣物行右侧新增绝对定位的 ⋯ 菜单（.wardrobeMenuButton）；
         CSS 要按这个标记给行留 34px 内边距，否则菜单压住属性文字。 */
      if (row.querySelector(".wardrobeMenuButton")) {
        row.setAttribute("data-ml-ward-has-menu", "1");
      } else {
        row.removeAttribute("data-ml-ward-has-menu");
      }
      /* 衣物图标后面紧跟 1–2 个 <span.spanIcon><img.accIcon>（配件叠画）。
         它们原版靠绝对定位贴在主图标上，必须和主图标进同一个定位格；
         留在正文流里会变成 0×0 壳，表现为「附件图标不显示」。 */
      var accents = [];
      var sib = icon.nextSibling;
      while (sib) {
        if (sib.nodeType === 3 && !(sib.nodeValue || "").trim()) { sib = sib.nextSibling; continue; }
        if (sib.nodeType === 1 && sib.tagName === "BR") { break; }
        if (sib.nodeType === 1 && sib.classList.contains("spanIcon") && !(sib.textContent || "").trim()) {
          accents.push(sib);
          sib = sib.nextSibling;
          continue;
        }
        break;
      }
      var cell = doc.createElement("span");
      cell.className = "ml-ward-icon";
      cell.setAttribute("data-ml-ward-icon", "1");
      row.insertBefore(cell, icon);
      cell.appendChild(icon);
      for (var ac = 0; ac < accents.length; ac++) { cell.appendChild(accents[ac]); }
      var body = doc.createElement("div");
      body.className = "ml-ward-body";
      row.insertBefore(body, cell.nextSibling);
      var node = body.nextSibling;
      while (node) {
        var next = node.nextSibling;
        body.appendChild(node);
        node = next;
      }
      row.setAttribute("data-ml-ward-item", "1");
      ui(row, "row", "filled");
    }
  }

  /* 排序项是连在一起的 .wardrobe-action（Order by 五个、Inverse 五个）。
     原版靠 inline-block 全挤在一行；灯台给 .wardrobe-action 的 50% 宽度又会
     让它们逐行纵向排。把每一段连续排序项包进 .ml-ward-sort，CSS 固定两列；
     包一层容器而不是依赖文本空白，首项才不会贴着 "Order by:" 左右跳。 */
  function packWardrobeSort(root) {
    var list = root.querySelector("#wardrobeList");
    if (!list) { return; }
    var all = list.querySelectorAll(".wardrobe-action");
    var actions = [];
    for (var i = 0; i < all.length; i++) {
      var action = all[i];
      if (action.closest && action.closest(".ml-ward-sort")) { continue; }
      if (!action.querySelector || !action.querySelector('a[onclick*="wardrobeListReorder"]')) { continue; }
      actions.push(action);
    }
    if (actions.length < 2) { return; }
    var groups = [];
    var current = [actions[0]];
    for (var a = 1; a < actions.length; a++) {
      var prev = current[current.length - 1];
      var node = prev.nextSibling;
      var contiguous = true;
      while (node && node !== actions[a]) {
        if (node.nodeType === 3 && /^[\s|]*$/.test(node.nodeValue || "")) { node = node.nextSibling; continue; }
        if (node.nodeType === 1 && node.tagName === "BR") { node = node.nextSibling; continue; }
        contiguous = false;
        break;
      }
      if (contiguous) { current.push(actions[a]); }
      else { groups.push(current); current = [actions[a]]; }
    }
    groups.push(current);
    for (var g = 0; g < groups.length; g++) {
      if (groups[g].length < 2) { continue; }
      var wrap = doc.createElement("div");
      wrap.className = "ml-ward-sort";
      wrap.setAttribute("data-ml-ward-sort", "1");
      groups[g][0].parentNode.insertBefore(wrap, groups[g][0]);
      for (var m = 0; m < groups[g].length; m++) { wrap.appendChild(groups[g][m]); }
    }
  }

  function unpackWardrobeSort(root) {
    var scope = root || doc;
    var wraps = scope.querySelectorAll('.ml-ward-sort[data-ml-ward-sort="1"]');
    for (var i = 0; i < wraps.length; i++) {
      var wrap = wraps[i];
      while (wrap.firstChild) { wrap.parentNode.insertBefore(wrap.firstChild, wrap); }
      wrap.parentNode.removeChild(wrap);
    }
  }

  /* 关闭「正文选项卡片」或整层原生样式时，把衣柜行还原成游戏原始顺序：
     图标 → 配件壳 → 名称/属性。否则 .ml-ward-body 里的绝对定位配件壳
     会失去参照，表现为「关闭美化后附件图标错位」。 */
  function unpackWardrobeRows(root) {
    var scope = root || doc;
    var rows = scope.querySelectorAll('.wardrobeItem[data-ml-ward-item="1"]');
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var cell = null;
      var body = null;
      for (var c = row.firstElementChild; c; c = c.nextElementSibling) {
        if (c.classList.contains("ml-ward-icon")) { cell = c; }
        else if (c.classList.contains("ml-ward-body")) { body = c; }
      }
      if (cell) {
        while (cell.firstChild) {
          if (body) { row.insertBefore(cell.firstChild, body); }
          else { row.insertBefore(cell.firstChild, cell); }
        }
        row.removeChild(cell);
      }
      if (body) {
        while (body.firstChild) { row.insertBefore(body.firstChild, body); }
        row.removeChild(body);
      }
      row.removeAttribute("data-ml-ward-item");
      row.removeAttribute("data-ml-ward-has-menu");
    }
  }

  /* 商店分类是「img.icon + a」两个兄弟节点；包成一层，图标才能和卡片同排。 */
  function markShopCats(root, scope, scoped) {
    var shop = (scope && scope.id === "clothingShop-div")
      ? scope : root.querySelector("#clothingShop-div");
    if (!shop) { return; }
    var imgs = scoped ? scopedNodes(scoped, shop, "img.icon") : shop.querySelectorAll("img.icon");
    var pairs = [];
    for (var i = 0; i < imgs.length; i++) {
      if (imgs[i].parentNode !== shop) { continue; }
      if (imgs[i].parentNode && imgs[i].parentNode.classList.contains("ml-shop-cat")) { continue; }
      var next = imgs[i].nextElementSibling;
      if (!next || next.tagName !== "A") { continue; }
      if (!next.classList || !next.classList.contains("macro-link")) { continue; }
      pairs.push({ img: imgs[i], link: next });
    }
    if (!pairs.length) { return; }
    var list = doc.createElement("div");
    list.className = "ml-shop-cat-list";
    list.setAttribute("data-ml-shop-cat-list", "1");
    pairs[0].img.parentNode.insertBefore(list, pairs[0].img);
    for (var j = 0; j < pairs.length; j++) {
      var wrap = doc.createElement("div");
      wrap.className = "ml-shop-cat";
      wrap.setAttribute("data-ml-shop-cat", "1");
      pairs[j].img.parentNode.insertBefore(wrap, pairs[j].img);
      wrap.appendChild(pairs[j].img);
      wrap.appendChild(pairs[j].link);
      var sib = wrap.nextSibling;
      while (sib) {
        if (sib.nodeType === 3 && !(sib.textContent || "").trim()) {
          sib = sib.nextSibling;
          continue;
        }
        if (sib.nodeType === 1 && sib.tagName === "BR") {
          var gone = sib;
          sib = sib.nextSibling;
          gone.parentNode.removeChild(gone);
          continue;
        }
        break;
      }
      list.appendChild(wrap);
    }
  }

  /* 商品名后的「| Owned: 1」是分隔符，卡片化后去掉竖线。 */
  function tidyShopText(root, scope, scoped) {
    var shop = scope || root.querySelector("#clothingShop-div, #clothes-list");
    if (!shop) { return; }
    var names = scoped ? scopedNodes(scoped, shop, ".clothing-name")
      : shop.querySelectorAll(".clothing-name");
    for (var i = 0; i < names.length; i++) {
      var walker = doc.createTreeWalker(names[i], 4, null);
      while (walker.nextNode()) {
        var node = walker.currentNode;
        node.nodeValue = (node.nodeValue || "").replace(/\s*\|\s*(?=Owned)/i, " ");
        node.nodeValue = (node.nodeValue || "").replace(/\|/g, "");
      }
    }
  }

  /* 0.5.13 森林/荒原旅行单选组：<label><input type="radio">…</label>。
     只写标记，不搬 DOM；CSS 用属性选择器命中，避免旧 WebView 不支持 :has()。 */
  function markRadioRows(root, scoped) {
    var labels = scoped ? scopedNodes(scoped, root, "label") : root.querySelectorAll(".passage label");
    for (var i = 0; i < labels.length; i++) {
      var label = labels[i];
      if (label.closest && label.closest("#customOverlayContainer, #customOverlay")) {
        label.removeAttribute("data-ml-radio-row");
        continue;
      }
      /* 衣柜里的 Wear / Discard / Repair / Separate 是动作按钮，不是设置页的
         单选卡。它们和排序项、衣物列表同处 #wardrobeList；按设置页逻辑标记会
         让整个列表被当成单选组铺 grid，排序项和衣物行都被拉成整行。 */
      if (label.closest && label.closest("#wardrobeList, #clothes-list, .wardrobeItem, .clothingFilterDropdown, .clothingFilterMenu, .clothingFilterPanel, #hairContainer, #hairGrid, .hairGrid")) {
        label.removeAttribute("data-ml-radio-row");
        continue;
      }
      if (label.getAttribute("data-ml-radio-row") === "1") { continue; }
      if (label.closest && label.closest("#phone-wrapper")) { continue; }
      var radio = null;
      var radios = label.querySelectorAll('input[type="radio"]');
      for (var r = 0; r < radios.length; r++) {
        if (!radios[r].closest || radios[r].closest("label") === label) { radio = radios[r]; break; }
      }
      if (radio) { setAttr(label, "data-ml-radio-row", "1"); }
    }
    markRadioGroups(root);
    tidyCombatLabels(root);
  }

  /* 角色创建的单选组结构很杂：
       1) label 直接挂在 .settingsToggleItem 下；
       2) 每个 label 各包一层 wrapper；
       3) 每个选项各占一个 .settingsToggleItem，分隔符「|」是组容器里的文本节点。
     只按 .settingsToggleItem 分组会把第 3 种全拆成单列，所以优先按 radio 的
     name 聚合，name 缺失时才退回 .settingsToggleItem。只写标记，不搬 DOM。 */
  function radioItemOf(label) {
    var node = label && label.parentElement;
    while (node) {
      if (node.classList && node.classList.contains("settingsToggleItem")) { return node; }
      node = node.parentElement;
    }
    return null;
  }

  function radioLabelsInItem(item) {
    var labels = item.querySelectorAll('label[data-ml-radio-row="1"]');
    var out = [];
    for (var i = 0; i < labels.length; i++) {
      if (radioItemOf(labels[i]) === item) { out.push(labels[i]); }
    }
    return out;
  }

  function radioNameOf(label) {
    var input = label.querySelector('input[type="radio"]');
    return input && input.name ? String(input.name) : "";
  }

  /* 分隔符可能是组容器的直接文本节点，也可能在 wrapper 内；只删「整段只有
     | 和空白」的文本，且不进入 label（选项名里可能有竖线）。组容器第一层的
     <br> 会在铺 grid 时删掉，否则两列会被强制换行。 */
  function stripRadioChrome(node, isRoot, removeBreaks) {
    for (var i = node.childNodes.length - 1; i >= 0; i--) {
      var child = node.childNodes[i];
      if (child.nodeType === 3) {
        if (/^\s*\|\s*$/.test(child.nodeValue || "")) { node.removeChild(child); }
      } else if (child.nodeType === 1) {
        if (child.tagName === "BR") {
          /* 只删组容器第一层的换行；说明文字、tooltip 内部的 <br> 保留。 */
          if (removeBreaks && isRoot) { node.removeChild(child); }
          continue;
        }
        if (!/^(LABEL|INPUT|TEXTAREA|SELECT|OPTION|SCRIPT|STYLE)$/.test(child.tagName)) {
          stripRadioChrome(child, false, removeBreaks);
        }
      }
    }
  }

  function commonAncestor(nodes, boundary) {
    var node = nodes[0];
    while (node && node !== boundary) {
      var all = true;
      for (var i = 1; i < nodes.length; i++) {
        if (!node.contains(nodes[i])) { all = false; break; }
      }
      if (all) { return node; }
      node = node.parentElement;
    }
    return null;
  }

  function visibleRadioText(label) {
    var clone = label.cloneNode(true);
    var junk = clone.querySelectorAll("mouse, .tooltip, .small-description, script, style");
    for (var i = 0; i < junk.length; i++) {
      if (junk[i].parentNode) { junk[i].parentNode.removeChild(junk[i]); }
    }
    return (clone.textContent || "").replace(/\s+/g, " ").trim();
  }

  function isPassageRadioRoot(container, root) {
    if (!container || container.nodeType !== 1) { return true; }
    if (container === root || container === doc.body) { return true; }
    if (container.id === "passages") { return true; }
    if (container.classList && container.classList.contains("passage")) { return true; }
    return false;
  }

  function radioGroupContainer(labels, root) {
    if (labels.length === 1) {
      var onlyItem = radioItemOf(labels[0]);
      var only = onlyItem && onlyItem !== root ? onlyItem : labels[0].parentElement;
      if (!only || isPassageRadioRoot(only, root)) { return null; }
      /* .dance_box 这类单选项包装 div 不是双列组容器；铺 grid 会把唯一选项挤成半宽。 */
      var onlyParent = only.parentElement;
      if (only === labels[0].parentElement && onlyParent && onlyParent.classList &&
          onlyParent.classList.contains("passage")) { return null; }
      return { node: only, mixed: false };
    }
    var container = commonAncestor(labels, root);
    if (!container || isPassageRadioRoot(container, root)) { return null; }
    /* 同一个 .settingsToggleItem 里可能并排放两组 radio（基础肤色 / 肤色明暗）。
       这种容器不能再铺 grid，但可以只给 label 写 50% 宽度让它们自然流成两列。 */
    var mixed = false;
    var all = container.querySelectorAll('label[data-ml-radio-row="1"]');
    for (var i = 0; i < all.length; i++) {
      if (labels.indexOf(all[i]) < 0 && radioNameOf(all[i]) !== radioNameOf(labels[0])) {
        mixed = true;
        break;
      }
    }
    return { node: container, mixed: mixed };
  }

  function markRadioGroup(labels, info) {
    if (!info || !info.node) { return; }
    var container = info.node;
    var longText = false;
    /* 角色背景这类长文本卡片保持整行，两列会把说明挤成不可读的窄条。
       只量可见选项名，tooltip 里的长说明不算。 */
    for (var t = 0; t < labels.length; t++) {
      if (visibleRadioText(labels[t]).length > 32) { longText = true; break; }
    }
    /* 战斗动作：所有动作共享同一个 radio name，但 DOM 是按部位分装的
       （#listContainer > #leftaction / #rightaction / …）。整体聚合会让
       容器变成 #listContainer 本身而退回单列，所以这里按部位分桶。 */
    var combatList = !!(container.closest && container.closest("#listContainer"));
    /* 长文本组不铺两列：背景说明这类卡片需要整行可读宽度。这里必须连
       cell/col 标记一起跳过；只去掉 grid 的话，cell 的 50% 宽度仍会把
       卡片挤到同一侧（0.5.13.8 角色创建背景页的实际表现）。 */
    var fullWidth = longText && !combatList;
    stripRadioChrome(container, true, combatList || fullWidth ||
      (!info.mixed && labels.length >= 2 && !longText));
    if (fullWidth) { return; }
    if (combatList && labels.length === 1 && container === labels[0].parentElement) {
      /* 兜底：部位容器里只有一条动作时不必铺 grid。 */
      return;
    }
    var cells = [];
    for (var i = 0; i < labels.length; i++) {
      var label = labels[i];
      var cell = label;
      var item = radioItemOf(label);
      /* 第 3 种结构：选项本身是一个 .settingsToggleItem，宽度要写在卡片上。 */
      if (item && item !== container && radioLabelsInItem(item).length === 1) {
        cell = item;
      } else {
        var parent = label.parentElement;
        /* 第 2 种结构：每个 label 各包一层 block，宽度写在 wrapper 上。 */
        if (parent && parent !== container &&
            parent.querySelectorAll('label[data-ml-radio-row="1"]').length === 1) {
          cell = parent;
        }
      }
      /* 战斗区动作名长度差很大（「休息」两字 vs「神圣治愈 (50/10) (?)」），
         长名字硬塞两列会被挤成一条窄缝，单独占整行。 */
      if (combatList && visibleRadioText(label).length > 12) {
        setAttr(cell, "data-ml-radio-wide", "1");
      } else {
        setAttr(cell, "data-ml-radio-wide", null);
      }
      if (cells.indexOf(cell) < 0) { cells.push(cell); }
    }
    for (var c = 0; c < cells.length; c++) {
      setAttr(cells[c], "data-ml-radio-cell", "1");
      setAttr(cells[c], "data-ml-radio-col", c % 2 ? "1" : "0");
    }
    /* mixed 容器里有别的 radio 组，铺 grid 会把另一组也卷进来；只靠 cell 的
       inline-flex 50% 宽度自然换行。 */
    if (!info.mixed) { setAttr(container, "data-ml-radio-grid", "1"); }
  }

  function cleanRadioLabelPipes(label) {
    if (!label || (label.textContent || "").indexOf("|") < 0) { return; }
    var walker = doc.createTreeWalker(label, 4, null);
    var texts = [];
    while (walker.nextNode()) { texts.push(walker.currentNode); }
    for (var j = 0; j < texts.length; j++) {
      var node = texts[j];
      var parent = node.parentElement;
      if (parent && parent.closest && parent.closest("mouse, .tooltip, .small-description, script, style")) { continue; }
      var raw = node.nodeValue || "";
      if (!raw.trim()) { continue; }
      if (/^[\s|\u00a0]+$/.test(raw) && raw.indexOf("|") >= 0) {
        node.nodeValue = "";
        continue;
      }
      var clean = raw;
      if (/^[\s\u00a0]*\|/.test(clean)) {
        clean = clean.replace(/^[\s\u00a0]*\|+[\s\u00a0]*/, " ");
      }
      if (/\|[\s\u00a0]*$/.test(clean)) {
        clean = clean.replace(/[\s\u00a0]*\|+[\s\u00a0]*$/, " ");
      }
      if (clean !== raw) { node.nodeValue = clean; }
    }
  }

  function tidyPassageRadioGroup(labels) {
    if (!labels || !labels.length) { return; }
    var cells = [];
    var passage = null;
    for (var i = 0; i < labels.length; i++) {
      var label = labels[i];
      cleanRadioLabelPipes(label);
      if (!passage && label.closest) { passage = label.closest(".passage"); }
      var cell = label;
      var parent = label.parentElement;
      if (parent && parent !== passage && parent.nodeType === 1 &&
          parent.querySelectorAll('label[data-ml-radio-row="1"]').length === 1 &&
          (parent.textContent || "").replace(/\s+/g, " ").trim() ===
            (label.textContent || "").replace(/\s+/g, " ").trim()) {
        cell = parent;
        setAttr(parent, "data-ml-radio-fullrow", "1");
      }
      if (cells.indexOf(cell) < 0) { cells.push(cell); }
    }
    var parents = [];
    for (var c = 0; c < cells.length; c++) {
      var p = cells[c].parentElement;
      if (p && parents.indexOf(p) < 0) { parents.push(p); }
    }
    function nearestContent(node, dir) {
      var n = dir < 0 ? node.previousSibling : node.nextSibling;
      while (n) {
        if (n.nodeType === 3 && !(n.nodeValue || "").trim()) {
          n = dir < 0 ? n.previousSibling : n.nextSibling;
          continue;
        }
        if (n.nodeType === 1 && n.tagName === "BR") {
          n = dir < 0 ? n.previousSibling : n.nextSibling;
          continue;
        }
        return n;
      }
      return null;
    }
    for (var pi = 0; pi < parents.length; pi++) {
      var host = parents[pi];
      if (!host) { continue; }
      var child = host.firstChild;
      while (child) {
        var next = child.nextSibling;
        if (child.nodeType === 3 && /^\s*\|\s*$/.test(child.nodeValue || "")) {
          var left = nearestContent(child, -1);
          var right = nearestContent(child, 1);
          if (cells.indexOf(left) >= 0 || cells.indexOf(right) >= 0) { host.removeChild(child); }
        }
        child = next;
      }
      child = host.firstChild;
      while (child) {
        next = child.nextSibling;
        if (child.nodeType === 1 && child.tagName === "BR") {
          var before = nearestContent(child, -1);
          var after = nearestContent(child, 1);
          if (cells.indexOf(before) >= 0 && cells.indexOf(after) >= 0) { host.removeChild(child); }
        }
        child = next;
      }
    }
  }

  function markRadioGroups(root) {
    var stale = root.querySelectorAll("[data-ml-radio-cell], [data-ml-radio-grid], [data-ml-radio-wide], [data-ml-radio-fullrow]");
    for (var s = 0; s < stale.length; s++) {
      stale[s].removeAttribute("data-ml-radio-cell");
      stale[s].removeAttribute("data-ml-radio-col");
      stale[s].removeAttribute("data-ml-radio-wide");
      stale[s].removeAttribute("data-ml-radio-grid");
      stale[s].removeAttribute("data-ml-radio-fullrow");
    }
    var labels = root.querySelectorAll('.passage label[data-ml-radio-row="1"]');
    var named = {};
    var byItem = [];
    for (var i = 0; i < labels.length; i++) {
      /* 双保险：即便旧标记残留，也不能把衣柜动作/衣物行当设置单选组。 */
      if (labels[i].closest && labels[i].closest("#wardrobeList, #clothes-list, .wardrobeItem")) { continue; }
      var key = radioNameOf(labels[i]);
      if (key) {
        if (!named[key]) { named[key] = []; }
        named[key].push(labels[i]);
      } else {
        var item = radioItemOf(labels[i]);
        if (item) {
          if (byItem.indexOf(item) < 0) { byItem.push(item); }
        }
      }
    }
    for (var k in named) {
      if (!Object.prototype.hasOwnProperty.call(named, k)) { continue; }
      var group = named[k];
      var buckets = combatBuckets(group);
      if (buckets) {
        for (var b = 0; b < buckets.length; b++) {
          markRadioGroup(buckets[b].labels, { node: buckets[b].node, mixed: false });
        }
        continue;
      }
      var info = radioGroupContainer(group, root);
      if (!info) {
        /* passage 级 radio 组：不铺半宽 grid，整行单列，只清组内分隔符。 */
        tidyPassageRadioGroup(group);
        continue;
      }
      markRadioGroup(group, info);
    }
    /* name 缺失的扩展组：仍按 .settingsToggleItem 聚合。 */
    for (var j = 0; j < byItem.length; j++) {
      var itemLabels = radioLabelsInItem(byItem[j]);
      markRadioGroup(itemLabels, { node: byItem[j], mixed: false });
    }
  }

  /* 战斗动作按「部位」分桶：#listContainer 的每个直接子级是一个部位
     （#leftaction / #rightaction / #feetaction …），里面各有一批同 name 的
     radio。返回 null 表示这不是战斗动作区，交给常规分组逻辑。 */
  function combatBuckets(labels) {
    if (!labels || !labels.length) { return null; }
    var buckets = [];
    var nodes = [];
    for (var i = 0; i < labels.length; i++) {
      if (!(labels[i].closest && labels[i].closest("#listContainer"))) { return null; }
      var node = labels[i].closest("#listContainer > *");
      /* 动作 label 直接挂在 #listContainer 上时没有部位容器，退回父级。 */
      if (!node || node === labels[i]) { node = labels[i].parentElement; }
      if (!node) { return null; }
      var idx = nodes.indexOf(node);
      if (idx < 0) { nodes.push(node); buckets.push({ node: node, labels: [] }); idx = nodes.length - 1; }
      buckets[idx].labels.push(labels[i]);
    }
    return buckets.length ? buckets : null;
  }

  /* ---- 0.5.13.8 战斗页细节：动作名尾孤立「|」、单选选中态、继续按钮 ----
     动作难度片段在无线电模式下会追加「 |\xa0」；stripRadioChrome 不进 label，
     竖线就挂在每张动作卡尾部。这里只清文本节点首尾的竖线，难度文字原样保留。 */
  function tidyCombatLabels(root) {
    var labels = root.querySelectorAll("#listContainer label[data-ml-radio-row=\"1\"]");
    for (var i = 0; i < labels.length; i++) {
      cleanRadioLabelPipes(labels[i]);
    }
    syncCombatChecked(root);
  }

  function syncCombatChecked(root) {
    if (!root || !root.querySelectorAll) { return; }
    var labels = root.querySelectorAll("#listContainer label[data-ml-radio-row=\"1\"]");
    for (var i = 0; i < labels.length; i++) {
      var input = labels[i].querySelector('input[type="radio"]');
      setAttr(labels[i], "data-ml-radio-checked", input && input.checked ? "1" : null);
    }
  }

  function onRadioChange(e) {
    var t = e && e.target;
    if (!t || !t.closest) { return; }
    var label = t.closest('#listContainer label[data-ml-radio-row="1"]');
    if (!label) { return; }
    /* 同名 radio 是互斥组：改选另一项时旧 label 的选中态要一起清掉。 */
    var scope = t.closest("#listContainer") || label.parentNode;
    syncCombatChecked(scope);
  }

  var NEXT_POS_KEY = "MapleLantern.nextPos.v1";
  function readNextPos() {
    try {
      var raw = window.localStorage.getItem(NEXT_POS_KEY);
      if (!raw) { return null; }
      var p = JSON.parse(raw);
      if (p && isFinite(p.x) && isFinite(p.y)) { return { x: Number(p.x), y: Number(p.y) }; }
    } catch (e) { /* 存储不可用时退回默认落点 */ }
    return null;
  }
  function writeNextPos(pos) {
    try {
      if (pos) { window.localStorage.setItem(NEXT_POS_KEY, JSON.stringify(pos)); }
      else { window.localStorage.removeItem(NEXT_POS_KEY); }
    } catch (e) { /* 只读存储时本次拖动仍生效 */ }
  }
  function clearNextPosStyle(el) {
    if (!el || !el.style || !el.style.removeProperty) { return; }
    el.style.removeProperty("--ml-next-x");
    el.style.removeProperty("--ml-next-y");
    el.style.removeProperty("--ml-next-r");
    el.style.removeProperty("--ml-next-b");
  }
  function applyFloatPosition(el, fallbackW, fallbackH) {
    if (!el) { return; }
    var pos = readNextPos();
    if (!pos) { clearNextPosStyle(el); return; }
    var vp = C.viewportSize ? C.viewportSize(doc) : { width: window.innerWidth || 1024, height: window.innerHeight || 768 };
    var cw = el.__mlFloatW, ch = el.__mlFloatH;
    var mw = el.offsetWidth, mh = el.offsetHeight;
    if (mw > 0) { cw = mw; el.__mlFloatW = mw; }
    if (mh > 0) { ch = mh; el.__mlFloatH = mh; }
    var w = cw || fallbackW || 190;
    var h = ch || fallbackH || 48;
    var maxX = Math.max(4, vp.width - w - 4);
    var maxY = Math.max(4, vp.height - h - 4);
    var x = Math.max(4, Math.min(maxX, pos.x));
    var y = Math.max(4, Math.min(maxY, pos.y));
    el.style.setProperty("--ml-next-x", Math.round(x) + "px");
    el.style.setProperty("--ml-next-y", Math.round(y) + "px");
    el.style.setProperty("--ml-next-r", "auto");
    el.style.setProperty("--ml-next-b", "auto");
  }
  function isContinueLabel(el) {
    if (!el) { return false; }
    var t = (el.textContent || "").replace(/\s+/g, " ").trim();
    t = t.replace(/^\(\d+\)\s*/, "").replace(/^\[\d+\]\s*/, "").replace(/^\d+[.、:：]\s*/, "");
    return /^(继续|繼續|continue|next|下一步)$/i.test(t);
  }
  function usableNext(el) {
    if (!el || el.disabled) { return false; }
    if (el.closest && el.closest("#ml-root, #listContainer, #customOverlayContainer, #customOverlay")) { return false; }
    try {
      if (el.classList && el.classList.contains("hidden")) { return false; }
    } catch (e) { /* 无 classList 时按普通节点判 */ }
    return true;
  }
  function findContinueControl() {
    if (!doc.querySelector("#listContainer, #replaceAction")) { return null; }
    var preferred = doc.querySelectorAll("#next a, #next button, a#next, button#next, span#next > a, span#next > button");
    for (var i = 0; i < preferred.length; i++) {
      var node = preferred[i];
      if (usableNext(node) && (isContinueLabel(node) || node.id === "next")) { return node; }
    }
    var list = doc.getElementById("listContainer");
    var scope = list && list.closest ? (list.closest(".passage") || doc) : doc;
    var els = scope.querySelectorAll("a, button, [role=\"button\"]");
    for (var j = 0; j < els.length; j++) {
      if (usableNext(els[j]) && isContinueLabel(els[j])) { return els[j]; }
    }
    var all = doc.querySelectorAll("button, a, [role=\"button\"]");
    for (var k = 0; k < all.length; k++) {
      if (usableNext(all[k]) && isContinueLabel(all[k])) { return all[k]; }
    }
    return null;
  }
  function clearCombatNextMarks(keep) {
    var marked = doc.querySelectorAll("[data-ml-combat-next], [data-ml-combat-next-wrap]");
    for (var i = 0; i < marked.length; i++) {
      var el = marked[i];
      if (el === keep) { continue; }
      el.removeAttribute("data-ml-combat-next");
      el.removeAttribute("data-ml-combat-next-wrap");
      el.removeAttribute("data-ml-next-float");
      el.removeAttribute("data-ml-next-dragging");
      if (el.style && el.style.removeProperty) {
        el.style.removeProperty("--ml-next-x");
        el.style.removeProperty("--ml-next-y");
        el.style.removeProperty("--ml-next-r");
        el.style.removeProperty("--ml-next-b");
      }
    }
  }
  function onlyInteractiveChild(parent, el) {
    if (!parent || !parent.children) { return false; }
    var n = 0;
    for (var i = 0; i < parent.children.length; i++) {
      var c = parent.children[i];
      if (c === el || (c.contains && c.contains(el))) { n++; continue; }
      if (c.tagName === "A" || c.tagName === "BUTTON" || c.getAttribute("role") === "button") { return false; }
      if ((c.textContent || "").trim()) { return false; }
    }
    return n === 1;
  }
  function markCombatNext() {
    var target = findContinueControl();
    if (!target) {
      clearCombatNextMarks(null);
      state.nextTarget = null;
      return;
    }
    clearCombatNextMarks(target);
    state.nextTarget = target;
    setAttr(target, "data-ml-combat-next", "1");
    var parent = target.parentElement;
    if (parent && parent !== doc.body && (parent.id === "next" || onlyInteractiveChild(parent, target))) {
      setAttr(parent, "data-ml-combat-next-wrap", "1");
    }
    var floatOn = !!(state.settings && state.settings.optFloatNext === true);
    if (!floatOn) {
      target.removeAttribute("data-ml-next-float");
      target.removeAttribute("data-ml-next-dragging");
      clearNextPosStyle(target);
      return;
    }
    setAttr(target, "data-ml-next-float", "1");
    applyFloatPosition(target, 190, 48);
  }

  function nextPoint(ev) {
    if (ev && ev.touches && ev.touches.length) { return { x: ev.touches[0].clientX, y: ev.touches[0].clientY }; }
    if (ev && ev.clientX !== undefined) { return { x: ev.clientX, y: ev.clientY }; }
    return null;
  }
  function onNextDragStart(ev) {
    var el = ev && ev.target && ev.target.closest ? ev.target.closest('[data-ml-next-float="1"]') : null;
    if (!el) { return; }
    var isCombat = el.getAttribute("data-ml-combat-next") === "1";
    var isQuick = el.getAttribute("data-ml-quick-next") === "1";
    if (!isCombat && !isQuick) { return; }
    if (ev.target && ev.target.closest && ev.target.closest(".ml-quick-next-close")) { return; }
    if (ev.type === "mousedown" && ev.button !== 0 && ev.button !== undefined) { return; }
    var p = nextPoint(ev);
    if (!p) { return; }
    var vp = C.viewportSize ? C.viewportSize(doc) : { width: window.innerWidth || 1024, height: window.innerHeight || 768, zoom: 1 };
    var rect = null;
    try { rect = el.getBoundingClientRect(); } catch (e) { rect = null; }
    var z = vp.zoom || 1;
    /* getBoundingClientRect 是乘过 body zoom 的视觉坐标；位置存储与
       fixed 的 --ml-next-x/y 走本地像素，先除 zoom 再参与拖动计算。 */
    var w = ((rect && rect.width) || el.offsetWidth || 190) / z;
    var h = ((rect && rect.height) || el.offsetHeight || (isQuick ? 52 : 48)) / z;
    var savedX = parseFloat(el.style.getPropertyValue("--ml-next-x"));
    var savedY = parseFloat(el.style.getPropertyValue("--ml-next-y"));
    var left = isFinite(savedX) ? savedX : ((rect && rect.width) ? rect.left / z : vp.width - w - 14);
    var top = isFinite(savedY) ? savedY : ((rect && rect.height) ? rect.top / z : vp.height - h - 96);
    state.nextDrag = {
      el: el, pointerId: ev.pointerId, sx: p.x, sy: p.y,
      left: left, top: top, w: w, h: h,
      zoom: z, vw: vp.width, vh: vp.height, moved: false
    };
    el.setAttribute("data-ml-next-dragging", "1");
  }
  function onNextDragMove(ev) {
    var d = state.nextDrag;
    if (!d) { return; }
    if (d.pointerId !== undefined && ev.pointerId !== undefined && ev.pointerId !== d.pointerId) { return; }
    var p = nextPoint(ev);
    if (!p) { return; }
    var dx = (p.x - d.sx) / d.zoom;
    var dy = (p.y - d.sy) / d.zoom;
    if (!d.moved && Math.sqrt(dx * dx + dy * dy) < 10) { return; }
    d.moved = true;
    var x = Math.max(4, Math.min(Math.max(4, d.vw - d.w - 4), d.left + dx));
    var y = Math.max(4, Math.min(Math.max(4, d.vh - d.h - 4), d.top + dy));
    d.x = x; d.y = y;
    d.el.style.setProperty("--ml-next-x", Math.round(x) + "px");
    d.el.style.setProperty("--ml-next-y", Math.round(y) + "px");
    d.el.style.setProperty("--ml-next-r", "auto");
    d.el.style.setProperty("--ml-next-b", "auto");
    if (ev.cancelable && ev.type === "touchmove") { try { ev.preventDefault(); } catch (e) { /* 忽略 */ } }
  }
  function onNextDragEnd() {
    var d = state.nextDrag;
    if (!d) { return; }
    state.nextDrag = null;
    d.el.removeAttribute("data-ml-next-dragging");
    if (d.moved) {
      state.nextSuppressEl = d.el;
      state.nextSuppressUntil = Date.now() + 450;
      if (d.x !== undefined) { writeNextPos({ x: Math.round(d.x), y: Math.round(d.y) }); }
    }
  }
  function onNextClickCapture(ev) {
    if (!state.nextSuppressEl || Date.now() > state.nextSuppressUntil) { return; }
    var t = ev && ev.target;
    if (t && t.closest && t.closest('[data-ml-next-float="1"]') === state.nextSuppressEl) {
      ev.preventDefault();
      if (ev.stopImmediatePropagation) { ev.stopImmediatePropagation(); }
      ev.stopPropagation();
    }
  }

  /* ---- 2.0.6 日常快速按钮：扫描普通 passage 的内联高频选项 ----
     取原版优化 OPT「快速继续」的思路：只在没有 #next 的普通页面生成一个
     镜像悬浮按钮，按关键词表顺序取第一个可见链接，点击时转发 source.click()
     复用原版条件判断；灯台额外提供拖拽、共用尺寸/位置、黑名单与设置页编辑。 */
  function currentPassageKey() {
    try {
      var sc = window.SugarCube;
      if (sc && sc.State && sc.State.passage) { return String(sc.State.passage); }
      if (window.State && window.State.passage) { return String(window.State.passage); }
    } catch (e) { /* 宿主状态不可读时按无 passage 名处理 */ }
    return "";
  }
  function currentQuickRules() {
    var rules = state.settings && state.settings.quickNextRules;
    if (!Array.isArray(rules)) { rules = C.QUICK_NEXT_RULES || []; }
    return rules;
  }
  function currentQuickBlacklist() {
    var list = state.settings && state.settings.quickNextBlacklist;
    return Array.isArray(list) ? list : [];
  }
  function normalizeQuickOptionText(raw) {
    var t = String(raw || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
    t = t.replace(/^[（(]\s*\d+\s*[)）]\s*/, "");
    t = t.replace(/^\[\s*\d+\s*\]\s*/, "");
    t = t.replace(/^\d+\s*[.、:：]\s*/, "");
    t = t.replace(/\s*[（(]\s*\d+\s*[:：]\s*\d+\s*[)）]\s*$/, "");
    t = t.replace(/\s*\[\s*\d+\s*[:：]\s*\d+\s*\]\s*$/, "");
    return t.trim();
  }
  function isNegatedQuickOption(text, keyword) {
    var t = text.toLowerCase();
    var k = String(keyword || "").toLowerCase();
    if (!k) { return false; }
    var pos = t.indexOf(k);
    if (pos < 0) { return false; }
    var before = t.slice(Math.max(0, pos - 10), pos);
    if (/(不|不能|无法|別|别|不要|不准|禁止|拒绝)\s*$/.test(before)) { return true; }
    if (/(?:^|\b)(?:not|don't|do not|cannot|can't|unable to|won't)\s+$/.test(before)) { return true; }
    return false;
  }
  function isHiddenQuickNode(el, stop) {
    var n = el;
    while (n && n.nodeType === 1) {
      if (n.hidden) { return true; }
      if (n.getAttribute && (n.getAttribute("aria-hidden") === "true" || n.getAttribute("data-ml-hidden") === "1")) { return true; }
      if (n.classList && n.classList.contains("hidden")) { return true; }
      if (n.style && (n.style.display === "none" || n.style.visibility === "hidden")) { return true; }
      if (n === stop) { break; }
      n = n.parentElement;
    }
    return false;
  }
  function usableQuickLink(link, passage) {
    if (!link || link.nodeType !== 1 || !passage.contains(link)) { return false; }
    if (link.disabled || (link.getAttribute && link.getAttribute("aria-disabled") === "true")) { return false; }
    if (link.closest && link.closest("#listContainer, #replaceAction, #customOverlayContainer, #customOverlay, #ml-root, #ui-bar, #next, #nextButton, #storyCaptionDiv, .ml-quick-next")) { return false; }
    if (isHiddenQuickNode(link, passage)) { return false; }
    var href = link.getAttribute && link.getAttribute("href");
    if (href && !/^\s*#/.test(href)) { return false; }
    return true;
  }
  function findActivePassage() {
    var all = doc.querySelectorAll("#passages .passage");
    if (all && all.length) { return all[all.length - 1]; }
    return doc.querySelector(".passage");
  }
  function findDailyQuickCandidate(passage) {
    if (!passage) { return null; }
    var rules = currentQuickRules();
    if (!rules.length) { return null; }
    var links = passage.querySelectorAll('a[role="link"], a.link-internal, a.macro-link');
    var items = [];
    for (var i = 0; i < links.length; i++) {
      var link = links[i];
      if (!usableQuickLink(link, passage)) { continue; }
      var label = normalizeQuickOptionText(link.textContent || "");
      if (!label || label.length > 24) { continue; }
      items.push({ el: link, text: label, low: label.toLowerCase() });
    }
    if (!items.length) { return null; }
    for (var r = 0; r < rules.length; r++) {
      var kw = String(rules[r] || "").trim();
      if (!kw) { continue; }
      var kwLow = kw.toLowerCase();
      for (var j = 0; j < items.length; j++) {
        if (items[j].low.indexOf(kwLow) < 0) { continue; }
        if (isNegatedQuickOption(items[j].text, kw)) { continue; }
        return { source: items[j].el, text: items[j].text, keyword: kw };
      }
    }
    return null;
  }
  function optQuickContinueActive() {
    if (doc.getElementById("nextButton")) { return true; }
    var opt = window.DolOptimization;
    if (!opt) { return false; }
    try {
      if (opt.data && opt.data.NextButton === false) { return false; }
      var v = window.V;
      if (!v && window.SugarCube && window.SugarCube.State) { v = window.SugarCube.State.variables; }
      if (v && v.options && v.options.opt && v.options.opt.NextButton === false) { return false; }
    } catch (e) { /* 检测异常时宁可让位 */ }
    return true;
  }
  function dailyQuickPageEligible() {
    if (!state.nativeOn || !state.settings) { return false; }
    if (state.settings.optFloatNext !== true || state.settings.optQuickNext !== true) { return false; }
    if (doc.getElementById("next") || doc.getElementById("nextButton")) { return false; }
    if (doc.querySelector("#listContainer, #replaceAction")) { return false; }
    if (optQuickContinueActive()) { return false; }
    return true;
  }
  function clearDailyQuick() {
    if (state.quickWrap && state.quickWrap.parentNode) { state.quickWrap.parentNode.removeChild(state.quickWrap); }
    state.quickWrap = null;
    state.quickTarget = null;
    state.quickLabel = "";
    var stale = doc.querySelectorAll('[data-ml-quick-next="1"]');
    for (var i = 0; i < stale.length; i++) {
      if (stale[i] && stale[i].parentNode) { stale[i].parentNode.removeChild(stale[i]); }
    }
  }
  function removeQuickToast() {
    if (state.quickToastTimer) { clearTimeout(state.quickToastTimer); state.quickToastTimer = null; }
    var olds = doc.querySelectorAll(".ml-quick-toast");
    for (var i = 0; i < olds.length; i++) {
      if (olds[i] && olds[i].parentNode) { olds[i].parentNode.removeChild(olds[i]); }
    }
  }
  function showQuickToast(message) {
    removeQuickToast();
    if (!doc.body || !message) { return; }
    var t = doc.createElement("div");
    t.className = "ml-quick-toast";
    t.setAttribute("role", "status");
    t.setAttribute("aria-live", "polite");
    t.textContent = String(message);
    doc.body.appendChild(t);
    state.quickToastTimer = setTimeout(function () {
      state.quickToastTimer = null;
      if (t.parentNode) { t.parentNode.removeChild(t); }
    }, 2200);
  }
  function persistQuickBlacklist(list) {
    state.settings.quickNextBlacklist = list;
    var api = window.MapleLantern;
    if (api && typeof api.updateSetting === "function") {
      try { api.updateSetting("quickNextBlacklist", list); return; } catch (e) { /* 退回直写 */ }
    }
    try {
      var raw = window.localStorage.getItem(C.STORAGE_KEY);
      var obj = {};
      if (raw) {
        var repaired = C.sanitizeSettings(JSON.parse(raw));
        obj = repaired && repaired.value ? repaired.value : {};
      }
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) { obj = {}; }
      obj.quickNextBlacklist = list;
      window.localStorage.setItem(C.STORAGE_KEY, JSON.stringify(obj));
    } catch (e) { /* 只读存储时黑名单仅本次生效 */ }
  }
  function onQuickClose(wrap) {
    if (!wrap || wrap !== state.quickWrap) { return; }
    var key = currentPassageKey();
    var strings = C.strings(state.lang);
    var closed = state.quickClosed || (state.quickClosed = []);
    if (!key) {
      clearDailyQuick();
      showQuickToast(strings["quick.toastTemp"]);
      return;
    }
    var idx = closed.indexOf(key);
    if (idx >= 0) {
      closed.splice(idx, 1);
      var list = currentQuickBlacklist().slice();
      if (list.indexOf(key) < 0) { list.push(key); }
      list = C.cleanQuickBlacklist ? C.cleanQuickBlacklist(list) : list.slice(0, 100);
      persistQuickBlacklist(list);
      clearDailyQuick();
      showQuickToast(strings["quick.toastBlacklist"]);
      return;
    }
    closed.unshift(key);
    state.quickClosed = closed.slice(0, 3);
    state.quickHiddenKey = key;
    clearDailyQuick();
    showQuickToast(strings["quick.toastTemp"]);
  }
  function markDailyQuick() {
    if (!dailyQuickPageEligible()) { clearDailyQuick(); return; }
    var passage = findActivePassage();
    if (!passage) { clearDailyQuick(); return; }
    var key = currentPassageKey();
    if (key !== state.quickPageKey) {
      state.quickPageKey = key;
      state.quickHiddenKey = null;
    }
    if (key && state.quickHiddenKey === key) { clearDailyQuick(); return; }
    if (key && currentQuickBlacklist().indexOf(key) >= 0) { clearDailyQuick(); return; }
    var cand = findDailyQuickCandidate(passage);
    if (!cand) { clearDailyQuick(); return; }
    if (state.quickWrap && state.quickWrap.parentNode === passage &&
        state.quickTarget === cand.source && state.quickLabel === cand.text) {
      applyFloatPosition(state.quickWrap, 190, 52);
      return;
    }
    clearDailyQuick();
    var strings = C.strings(state.lang);
    var wrap = doc.createElement("div");
    wrap.className = "ml-quick-next";
    setAttr(wrap, "data-ml-quick-next", "1");
    setAttr(wrap, "data-ml-next-float", "1");
    setAttr(wrap, "data-ml-quick-label", cand.text);
    /* 不用 <button>：原生层把正文直系子级的 button 统一撑到 44px（含关闭角标），
       悬浮壳内部需要按自身几何显示；用 role=button 的 span 保留语义与键盘激活。 */
    var btn = doc.createElement("span");
    btn.setAttribute("role", "button");
    btn.setAttribute("tabindex", "0");
    btn.className = "ml-quick-next-btn";
    setAttr(btn, "data-ml-quick-action", "1");
    btn.setAttribute("aria-label", C.fmt(strings["quick.buttonLabel"] || "快捷选项：{name}", { name: cand.text }));
    btn.textContent = cand.text;
    var close = doc.createElement("span");
    close.setAttribute("role", "button");
    close.setAttribute("tabindex", "0");
    close.className = "ml-quick-next-close";
    setAttr(close, "data-ml-quick-close", "1");
    close.setAttribute("aria-label", strings["quick.closeLabel"] || "隐藏当前页快速按钮");
    close.title = strings["quick.closeLabel"] || "隐藏当前页快速按钮";
    close.textContent = "×";
    close.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      onQuickClose(wrap);
    });
    close.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " " || ev.key === "Spacebar") {
        ev.preventDefault();
        close.click();
      }
    });
    btn.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " " || ev.key === "Spacebar") {
        ev.preventDefault();
        btn.click();
      }
    });
    btn.addEventListener("click", function (ev) {
      ev.preventDefault();
      if (state.nextSuppressEl === wrap && Date.now() <= state.nextSuppressUntil) { return; }
      var source = wrap.__mlSource;
      if (source && doc.documentElement && doc.documentElement.contains(source) && source.isConnected !== false) {
        source.click();
        return;
      }
      var again = findDailyQuickCandidate(findActivePassage());
      if (again && again.text === cand.text) { again.source.click(); return; }
      clearDailyQuick();
    });
    wrap.__mlSource = cand.source;
    wrap.appendChild(btn);
    wrap.appendChild(close);
    passage.appendChild(wrap);
    state.quickWrap = wrap;
    state.quickTarget = cand.source;
    state.quickLabel = cand.text;
    applyFloatPosition(wrap, 190, 52);
  }

  /* 角色创建顶部的模式按钮：窄屏固定两列，避免不同宽度下自动排成三列。 */
  function markCharacterCreateMenu(root, scoped) {
    var menus = scoped ? scopedNodes(scoped, root, ".containerStart")
      : root.querySelectorAll(".containerStart");
    for (var i = 0; i < menus.length; i++) {
      var text = menus[i].textContent || "";
      if (/角色创建|Character Creation/i.test(text) &&
          /导出\s*\/?\s*导入设置|Export\s*\/?\s*Import/i.test(text)) {
        setAttr(menus[i], "data-ml-charcreate-menu", "1");
      }
    }
  }

  /* 商品详情容器在空态会留下一个白描边气泡，先标成空态隐藏。 */
  function markEmptyDetails(root, scope, scoped) {
    var host = scope || root.querySelector("#clothingShop-div, #clothes-list, #wardrobe");
    if (!host) { return; }
    var details = scoped ? scopedNodes(scoped, host, ".clothing-details")
      : host.querySelectorAll(".clothing-details");
    for (var i = 0; i < details.length; i++) {
      var empty = !(details[i].textContent || "").trim() && details[i].children.length === 0;
      if (empty) { details[i].setAttribute("data-ml-empty", "1"); }
      else { details[i].removeAttribute("data-ml-empty"); }
    }
  }

  /* 商店列表右上三颗绝对定位小按钮会压住版本号，收进一条工具栏。 */
  function markShopTools(root, scope) {
    var list = (scope && scope.id === "clothes-list") ? scope
      : (scope ? scope.querySelector("#clothes-list") : root.querySelector("#clothes-list"));
    if (!list || list.querySelector(".ml-shop-tools")) { return; }
    var tools = list.querySelectorAll(".filters-button, .clothingshop-options-button, .shop-legend-button");
    if (!tools.length) { return; }
    var bar = doc.createElement("div");
    bar.className = "ml-shop-tools";
    var ref = list.querySelector(".button-back-to-shop");
    if (ref && ref.parentNode === list) { list.insertBefore(bar, ref.nextSibling); }
    else { list.appendChild(bar); }
    var toolKeys = {
      "filters-button": "shop.filters",
      "clothingshop-options-button": "shop.options",
      "shop-legend-button": "shop.legend"
    };
    var records = [];
    for (var i = 0; i < tools.length; i++) {
      var tool = tools[i];
      var cls = tool.className || "";
      var key = Object.keys(toolKeys).filter(function (k) { return cls.indexOf(k) !== -1; })[0];
      var original = (tool.textContent || "").trim();
      var fallback = key ? (C.strings(state.lang)[toolKeys[key]] || "") : "";
      var labelText = original || fallback;
      /* 中文环境下，原版这三个按钮仍写死英文（Filters / Opt. / Legend）；只换这三个已知词，已本地化的原文保持不动。 */
      if (state.lang === "zh" && /^(filters?|opt\.?|options?|legend)$/i.test(original)) { labelText = fallback; }
      tool.setAttribute("data-ml-tool", key || "");
      tool.classList.add("ml-shop-tool");
      var kids = Array.prototype.slice.call(tool.childNodes);
      var keep = [];
      for (var k = 0; k < kids.length; k++) {
        if (kids[k].nodeType === 1 && (kids[k].tagName === "A" || kids[k].tagName === "IMG")) { keep.push(kids[k]); }
      }
      tool.textContent = "";
      var span = doc.createElement("span");
      span.className = "ml-shop-tool-label";
      span.textContent = labelText;
      tool.appendChild(span);
      for (var a = 0; a < keep.length; a++) { tool.appendChild(keep[a]); }
      records.push({ el: tool, parent: tool.parentNode, kids: kids });
      bar.appendChild(tool);
    }
    state.shopRestore.push({ bar: bar, tools: records });
  }

  function restoreShopTools() {
    var recs = state.shopRestore;
    if (!recs || !recs.length) { return; }
    for (var i = 0; i < recs.length; i++) {
      var rec = recs[i];
      if (!rec.bar || !rec.bar.parentNode) { continue; }
      for (var t = 0; t < rec.tools.length; t++) {
        var item = rec.tools[t];
        var tool = item.el;
        var label = tool.querySelector(".ml-shop-tool-label");
        if (label && label.parentNode === tool) { tool.removeChild(label); }
        for (var k = 0; k < item.kids.length; k++) { tool.appendChild(item.kids[k]); }
        tool.removeAttribute("data-ml-tool");
        tool.classList.remove("ml-shop-tool");
        if (tool.parentNode === rec.bar && item.parent) { item.parent.insertBefore(tool, rec.bar); }
      }
      rec.bar.parentNode.removeChild(rec.bar);
    }
    state.shopRestore = [];
  }

  /* 原版正文用连续 <br> 做空行；选项之间因此出现大段空白。只折叠连续空行，
     并去掉正文起始的空行，保留段落之间的一行间距。商店长列表不跑这一步：
     商品行之间没有正文空行，全页 <br> 扫描只会白付成本。

     1.8.1：删掉的 <br> 必须记下来。1.8.0 直接 removeChild，玩家一关「正文选项卡片」，
     unpackOptions 只能把节点搬回去、补不回分隔行，整页选项糊成一段（贴吧 41 楼 ④）。
     这里保留被删节点与“后面第一个不会被删的锚点”，关开关时原位插回。 */
  function breakAnchorOf(br) {
    var next = br.nextSibling;
    while (next) {
      if (next.nodeType === 1 && next.tagName === "BR") { next = next.nextSibling; continue; }
      if (next.nodeType === 3 && !(next.nodeValue || "").trim()) { next = next.nextSibling; continue; }
      return next;
    }
    return null;
  }

  /* anchor：插回时插在它前面；afterEl：插回时插在它后面（清理到正文末尾时用）。
     打包流程会连带清掉组旁的空行，这些节点同样要记下来，否则关开关后间距回不来。 */
  function noteRemovedBreak(br, anchor, afterEl) {
    var target = anchor || null;
    if (!target && !afterEl) { target = breakAnchorOf(br); }
    if (!afterEl && (!target || !target.parentNode)) { return; }
    if (!state.brRestore) { state.brRestore = []; }
    if (state.brRestore.length > 1500) { state.brRestore.shift(); }
    state.brRestore.push({ br: br, anchor: target, afterEl: afterEl || null });
    state.perf.brRecorded = (state.perf.brRecorded || 0) + 1;
  }

  /* 关掉「正文选项卡片」时把删掉的分隔行插回锚点前。锚点是被搬走的原节点，
     identity 不变；按记录顺序插入即可恢复原来的先后。 */
  function restoreBreaks() {
    var list = state.brRestore;
    if (!list || !list.length) { return; }
    var placed = 0;
    var skipped = 0;
    for (var i = 0; i < list.length; i++) {
      var rec = list[i];
      if (!rec || !rec.br) { skipped++; continue; }
      var parent = null;
      var before = null;
      if (rec.afterEl) {
        parent = rec.afterEl.parentNode;
        before = rec.afterEl.nextSibling;
      } else if (rec.anchor) {
        parent = rec.anchor.parentNode;
        before = rec.anchor;
      }
      if (!parent) { skipped++; continue; }
      try { parent.insertBefore(rec.br, before); placed++; } catch (e) { skipped++; }
    }
    state.perf.brRestored = (state.perf.brRestored || 0) + placed;
    state.perf.brSkipped = (state.perf.brSkipped || 0) + skipped;
    state.brRestore = null;
  }

  function collapseBreaks(root, shop) {
    if (shop) { return; }
    var passages = root.querySelectorAll("#passages .passage");
    for (var i = 0; i < passages.length; i++) {
      var passage = passages[i];
      var first = passage.firstChild;
      while (first) {
        if (first.nodeType === 3 && !(first.nodeValue || "").trim()) {
          first = first.nextSibling;
          continue;
        }
        if (first.nodeType === 1 && first.tagName === "BR") {
          var next = first.nextSibling;
          noteRemovedBreak(first);
          passage.removeChild(first);
          first = next;
          continue;
        }
        break;
      }
      var brs = passage.querySelectorAll("br");
      for (var j = brs.length - 1; j >= 0; j--) {
        var br = brs[j];
        var prev = br.previousSibling;
        while (prev && prev.nodeType === 3 && !(prev.nodeValue || "").trim()) {
          prev = prev.previousSibling;
        }
        var nextNode = br.nextSibling;
        while (nextNode && nextNode.nodeType === 3 && !(nextNode.nodeValue || "").trim()) {
          nextNode = nextNode.nextSibling;
        }
        if (prev && prev.nodeType === 1 && prev.tagName === "BR") {
          noteRemovedBreak(br);
          br.parentNode.removeChild(br);
          continue;
        }
        /* 选项前那一行空 br 会把卡片推得太远；选项自身已有 5px 间距。 */
        if (nextNode && nextNode.nodeType === 1 && nextNode.tagName === "A" &&
            (nextNode.classList.contains("macro-link") || nextNode.classList.contains("link-internal"))) {
          noteRemovedBreak(br);
          br.parentNode.removeChild(br);
        }
      }
    }
  }

  /* 图标与选项在原版里是相邻节点；包成一组后，图标才能进入同一张卡左侧，
     而不是独占一行把选项推远。兼容真实游戏里的多种结构：
     1) 直属兄弟：<img class="icon"><br><a class="macro-link">；
     2) 同一容器内：<div><img class="icon"><br><a class="macro-link"></div>；
     3) 图标容器：<span class="water-outdoor-night"><img class="icon"></span><a>；
     4) 本地化只包链接：<img class="icon"><span><a class="macro-link"></a></span>。
     只在该容器只含这一个链接（和它的图标）时搬家，避免误包内层页。 */
  function packIconOptions(root, scoped, blocked) {
    var memo = typeof WeakMap === "function" ? new WeakMap() : null;
    /* 商店页以前整页跳过打包：只要页面里有 #clothingShop-div / #clothes-list，
       连容器外的「和格威岚说话」这类正文选项也不进卡，图标就露在卡外。
       现在只冻结 blocked 子树，容器外照常打包。 */
    var isBlocked = function (node) {
      if (!blocked || !node) { return false; }
      if (node === blocked) { return true; }
      return !!(blocked.contains && blocked.contains(node));
    };
    function blank(node) {
      return node && node.nodeType === 3 && !(node.nodeValue || "").trim();
    }
    /* 本土化包裹可能插进 <span class="...">（空壳、无图无字）再放链接；
       这类空壳不能挡住“图标就在链接前面”的判断。 */
    function emptyShell(node) {
      if (!node || node.nodeType !== 1) { return false; }
      if (node.classList && (node.classList.contains("icon") || node.classList.contains("icon-container"))) { return false; }
      if (node.tagName === "IMG") { return false; }
      if ((node.textContent || "").trim()) { return false; }
      if (node.querySelector && node.querySelector("img.icon, .icon")) { return false; }
      return true;
    }
    /* 宿主容器是否已经“搬空”：除卡片本身和换行外不再剩选项/图文。
       只认这种容器才把卡片提到外层并打隐藏标记；容器里还有别的选项时
       提出去会把它们留在被隐藏的壳里（并排两条选项就是这种形态）。 */
    function spentHolder(holder, wrap) {
      if (!holder || !holder.childNodes) { return false; }
      for (var i = 0; i < holder.childNodes.length; i++) {
        var n = holder.childNodes[i];
        if (n === wrap) { continue; }
        if (n.nodeType === 3) { if ((n.nodeValue || "").trim()) { return false; } continue; }
        if (n.nodeType !== 1) { continue; }
        if (n.tagName === "BR") { continue; }
        if (n.querySelector && n.querySelector("img, .icon, .icon-container, a, button, input, select, textarea")) { return false; }
        if ((n.textContent || "").trim()) { return false; }
      }
      return true;
    }
    function iconImage(node) {
      if (!node || node.nodeType !== 1) { return null; }
      if (node.tagName === "IMG" && node.classList.contains("icon")) { return node; }
      /* DoL 原生地点图标不一定是 img：常见形态是
         <span class="icon-container"><span class="icon swim"></span></span>，
         背景图挂在内层 .icon 上。必须把整个容器搬进卡，否则外层绝对定位
         会让图标留在卡外上方。 */
      if (node.classList.contains("icon-container")) {
        if ((node.textContent || "").trim()) { return null; }
        if (node.querySelector("img.icon, .icon")) { return node; }
        return null;
      }
      if (node.classList.contains("icon")) {
        if ((node.textContent || "").trim()) { return null; }
        return node;
      }
      /* 地点/场景图标常被包在只含一个 img.icon 的 span 里；
         有文字就不是纯图标容器，不能当图标搬走。 */
      if ((node.textContent || "").trim()) { return null; }
      var imgs = node.querySelectorAll("img.icon");
      if (!imgs.length) { return null; }
      if (imgs.length === 1) { return imgs[0]; }
      /* 真实存档可能叠着「不可见的 icon-container 图标」和「可见的场景底图」；
         不能因为数量 >1 就整组放弃，否则页面会留下卡外图标。优先按实际绘制
         面积选；图片尚未解码、全部 0×0 时按 naturalWidth 与所在装饰壳判断，
         避免把 icon-container 里 0×0 的隐藏图标搬进卡、把真正可见的场景图留在卡外。 */
      var best = imgs[imgs.length - 1];
      var bestScore = -Infinity;
      for (var k = 0; k < imgs.length; k++) {
        var img = imgs[k];
        var r = img.getBoundingClientRect ? img.getBoundingClientRect() : null;
        var rectArea = r && r.width && r.height ? r.width * r.height : 0;
        var natural = (img.naturalWidth || 0) * (img.naturalHeight || 0);
        var hiddenShell = img.closest && img.closest(".icon-container") ? 1 : 0;
        var score = rectArea * 1000 + natural - hiddenShell * 1000000;
        if (score > bestScore) { bestScore = score; best = img; }
      }
      return best;
    }
    function iconBefore(node) {
      var prev = node.previousSibling;
      while (prev && (blank(prev) || (prev.nodeType === 1 && prev.tagName === "BR") ||
             emptyShell(prev))) {
        prev = prev.previousSibling;
      }
      return iconImage(prev);
    }
    /* 衣物图标后面常跟 1–2 个 <span class="spanIcon"><img class="accIcon"></span>
       （配件/细节叠加图，原版靠 position:absolute 贴在主图标角上）。图标单独
       搬进卡里、把 spanIcon 留在原地时，绝对定位失去参照，会飘到卡外甚至
       整页底部——就是「图标不在选项卡内」。这里把夹在图标与链接之间的这些
       叠加壳一起收进卡内的图标格。 */
    function accessoryShells(link, icon) {
      var out = [];
      var node = link.previousSibling;
      while (node) {
        if (blank(node) || (node.nodeType === 1 && node.tagName === "BR")) {
          node = node.previousSibling;
          continue;
        }
        if (node === icon) { break; }
        if (node.nodeType === 1 && node.classList && node.classList.contains("spanIcon") &&
            !(node.textContent || "").trim()) {
          out.unshift(node);
          node = node.previousSibling;
          continue;
        }
        break;
      }
      return out;
    }
    function outerIcon(icon, stop) {
      var node = icon;
      while (node.parentNode && node.parentNode !== stop) { node = node.parentNode; }
      return node;
    }
    /* 马匹/场景图标常是两层叠画：外层 .icon-container（斑点/纹样）＋内层
       颜色壳（.clothes-* 或 .water-*）。只搬最后一张 img 会把外层留在卡外，
       只搬 img 又会丢掉颜色壳的滤镜。这里把「同一图标的连续壳层」整组收进
       图标格，顺序按原文档顺序保留（.infront 的 z-index 也跟着生效）。 */
    function iconLayerNode(node) {
      if (!node || node.nodeType !== 1) { return false; }
      if (node.tagName === "A") { return false; }
      if ((node.textContent || "").trim()) { return false; }
      if (node.tagName === "IMG") { return node.classList.contains("icon") && node.classList.contains("infront"); }
      if (!node.querySelector || !node.querySelector("img.icon, .icon")) { return false; }
      if (node.classList.contains("icon-container")) { return true; }
      /* 颜色/场景壳：clothes-* / water-* / icon-*，或显式叠在前面的 .infront。 */
      var cls = (node.className || "").toString();
      return /(^|\s)(clothes-|water-|icon-)/.test(cls) || /(^|\s)infront(\s|$)/.test(cls);
    }
    function underlayIcons(outer) {
      var out = [];
      var node = outer && outer.previousSibling;
      while (node) {
        if (blank(node)) {
          node = node.previousSibling;
          continue;
        }
        /* <br> 是段落/选项的硬边界：跨过它继续回溯会把上方独立的装饰图标
           误当成当前选项的叠层搬进选项卡。 */
        if (node.nodeType === 1 && node.tagName === "BR") { break; }
        if (iconLayerNode(node)) {
          out.unshift(node);
          node = node.previousSibling;
          continue;
        }
        break;
      }
      return out;
    }
    /* 主图标壳 + 前置叠层 + 配件叠加壳合成一个图标格；只有单个裸 <img>
       且没有配件时保持原样，避免给绝大多数普通选项多套一层容器。 */
    function iconCell(icon, accents, underlays) {
      var layered = !!(underlays && underlays.length);
      var wrapped = !!(icon && icon.nodeType === 1 && icon.tagName !== "IMG");
      if (!layered && !wrapped && (!accents || !accents.length)) { return icon; }
      var cell = doc.createElement("span");
      cell.className = "ml-option-icon";
      cell.setAttribute("data-ml-option-icon", "1");
      for (var u = 0; underlays && u < underlays.length; u++) { cell.appendChild(underlays[u]); }
      cell.appendChild(icon);
      for (var k = 0; k < accents.length; k++) { cell.appendChild(accents[k]); }
      return cell;
    }
    function onlyLink(holder, link, icon) {
      for (var c = holder.firstChild; c; c = c.nextSibling) {
        if (c === link || c === icon) { continue; }
        if (blank(c) || (c.nodeType === 1 && c.tagName === "BR")) { continue; }
        /* 空图标壳/纯装饰 span 不构成“第二个内容节点”，否则
           <div><span class=icon-container><img></span><a> 会被整组跳过。 */
        if (c.nodeType === 1 && decorativeShell(c)) { continue; }
        return false;
      }
      return true;
    }
    function decorativeShell(node) {
      if (!node || node.nodeType !== 1) { return false; }
      for (var c = node.firstChild; c; c = c.nextSibling) {
        if (blank(c) || (c.nodeType === 1 && c.tagName === "BR")) { continue; }
        if (c.nodeType === 1 && decorativeShell(c)) { continue; }
        return false;
      }
      return true;
    }
    /* 本地化/替换型模组可能在 passageend 之后重建链接，且不一定保留
       macro-link 类名；把 link-internal 也纳入候选，才不至于在 Android 上
       只剩图标留在卡外。没有图标的行内链接会在下面因 icon 为空直接跳过。 */
    /* 第三方网格/表格页（设置格子、态度页、衣柜分组）依赖单元格容器。
       把图标和链接搬进新卡、再删掉宿主容器，会让整页布局崩掉，而且关闭
       原生卡片也还原不回来。这里在搬节点之前先判定布局壳层，命中就整页
       保持原样（只保留游戏原生链接样式）。 */
    function shellElement(el) {
      if (!el || el.nodeType !== 1) { return false; }
      var tag = el.tagName;
      if (tag === "TABLE" || tag === "TBODY" || tag === "TR" ||
          tag === "TD" || tag === "TH" || tag === "THEAD" || tag === "TFOOT") {
        return true;
      }
      if (el.getAttribute && el.getAttribute("data-ml-layout") === "1") { return true; }
      try {
        var cs = window.getComputedStyle ? window.getComputedStyle(el) : null;
        var d = (cs && cs.display) || (el.style && el.style.display) || "";
        if (d === "grid" || d === "inline-grid" || d === "table" || d === "inline-table") { return true; }
      } catch (e) { /* 取不到计算样式时按普通流处理 */ }
      return false;
    }
    function layoutShell(node, stop, memo, skipOwn) {
      if (!node || node.nodeType !== 1) { return false; }
      if (!skipOwn && shellElement(node)) { return true; }
      /* 同一父容器下的链接共享同一条祖先链；缓存父容器结果，避免 400+
         个商品链接各自把祖先 getComputedStyle 再走一遍。 */
      var parent = node.parentNode;
      var key = parent && parent.nodeType === 1 ? parent : node;
      if (memo && memo.has && memo.has(key)) { return memo.get(key); }
      var result = false;
      var el = parent;
      while (el) {
        if (shellElement(el)) { result = true; break; }
        if (el === stop) { break; }
        el = el.parentNode;
      }
      if (memo && memo.set) { memo.set(key, result); }
      return result;
    }
    function optionLinks(passage) {
      return passage.querySelectorAll(LINK_PACK_SEL);
    }
    function linkNode(node) {
      if (!node || node.nodeType !== 1) { return null; }
      if (node.tagName === "A" && node.classList &&
          (node.classList.contains("link-internal") || node.classList.contains("macro-link"))) {
        return node;
      }
      return null;
    }
    /* 图标已进组、链接被重建到组外时，把紧随其后的新链接接回该组，
       避免“图标一张空卡、选项一张卡”的 Android 现象。 */
    function repairGroups(passage, memo) {
      var groups = passage.querySelectorAll(".ml-option-group");
      for (var g = 0; g < groups.length; g++) {
        var group = groups[g];
        if (isBlocked(group)) { continue; }
        if (inOverlayHost(group)) { continue; }
        if (layoutShell(group, passage, memo, true)) { continue; }
        if (group.querySelector("a.link-internal, a.macro-link")) { continue; }
        var next = group.nextSibling;
        while (next && (blank(next) || (next.nodeType === 1 && next.tagName === "BR"))) {
          next = next.nextSibling;
        }
        var direct = linkNode(next);
        var holder = null;
        var heldLink = null;
        if (!direct && next && next.nodeType === 1) {
          var linksInNext = next.querySelectorAll("a.link-internal, a.macro-link");
          if (linksInNext.length === 1 &&
              (next.textContent || "").trim() === (linksInNext[0].textContent || "").trim()) {
            holder = next;
            heldLink = linksInNext[0];
            direct = heldLink;
          }
        }
        if (!direct) { continue; }
        if (holder && heldLink) {
          group.appendChild(heldLink);
          if (holder.parentNode && !(holder.textContent || "").trim() && !holder.querySelector("img") &&
              !layoutShell(holder, passage, memo)) {
            holder.parentNode.removeChild(holder);
          }
        } else {
          group.appendChild(direct);
        }
        var after = group.nextSibling;
        while (after && (blank(after) || (after.nodeType === 1 && after.tagName === "BR"))) {
          var dead = after;
          after = after.nextSibling;
          if (dead.parentNode) { dead.parentNode.removeChild(dead); }
        }
      }
    }
    /* 汉化/宿主把图标与链接拆到同一层、但中间多了空壳包裹时，向前回溯会失败。
       这里从图标向后找最近的一个选项链接，把它接进同一张卡；已被别的卡收走
       的链接跳过，避免同一个选项出现两张卡。 */
    /* 学科/状态奖励星标是「上一行的句尾」，不是下一选项的图标。只按
       star/subject 类名或图片路径识别，避免把衣柜/地点图标误判。 */
    function isRewardStar(icon) {
      if (!icon) { return false; }
      var cls = (icon.className || "").toString();
      var src = icon.getAttribute ? (icon.getAttribute("src") || "") : "";
      return /(^|[\s_-])(star|subject|grade)([\s_-]|$)/i.test(cls) || /(star|subject)/i.test(src);
    }
    function afterRewardLine(icon) {
      var n = icon && icon.previousSibling;
      while (n && (blank(n) || (n.nodeType === 1 && n.tagName === "BR"))) { n = n.previousSibling; }
      if (!n || n.nodeType !== 1) { return false; }
      return /gained?/i.test((n.className || "").toString());
    }
    function parentOnlyText(icon, stop) {
      var p = icon && icon.parentNode;
      if (!p || p === stop) { return false; }
      if (p.querySelector && p.querySelector("a.link-internal, a.macro-link")) { return false; }
      return !!(p.textContent || "").trim();
    }
    function adoptOrphanIcons(passage, memo) {
      var icons = passage.querySelectorAll("img.icon, .icon-container");
      var list = [];
      for (var i = 0; i < icons.length; i++) {
        var n = icons[i];
        if (isBlocked(n)) { continue; }
        /* 作弊面板的图标属于面板自己的排版（图标 + 地点链接），收进 .ml-option-group
           就会把「图标、链接、外层卡片」叠成三层方框。 */
        if (inOverlayHost(n)) { continue; }
        if (n.closest && n.closest(".ml-option-group")) { continue; }
        /* 商店分类栏是 44px 图标格子，不是正文选项；打包会把分类格搬空。 */
        if (n.closest && n.closest("#shopCategories")) { continue; }
        /* 衣柜衣物行同理：图标要留在 .wardrobeItem 行卡里，不能被单独收走。 */
        if (n.closest && n.closest(".wardrobeItem")) { continue; }
        /* 玩具店商品行是 label[图标 + 名称 | 价格链接]，价格是行内购买键；
           收进选项卡会把 44px 的行撑成 88px，并把购买键挤到第二行。 */
        if (n.closest && n.closest("#toyContainer, .shopBlock, .buy-button-inner")) { continue; }
        /* 超市 .food_ui 的购物车、分类格、数量按钮都由原版自己排版；
           收进正文卡片会把分类撑成整宽空卡、顶栏购物车挤出可视区。
           #itemList 是厨房/农产品/集市共用的原版列表容器，同样不该被投影。 */
        if (n.closest && n.closest(".food_ui, #itemList")) { continue; }
        /* 战斗动作区 #listContainer 的图标/链接同样由原版排；搬进正文卡片
           会把单列动作撑宽，顶部预览也会跟着错位。 */
        if (n.closest && n.closest("#listContainer")) { continue; }
        /* 学科奖励行里的图标属于上一行文字，不是下一条选项的图标。
           只拦「父容器是纯文字块」或「紧跟在 .gained 行后面」的图标；
           选项容器里同时有多个链接/奖励行时不能整块跳过。 */
        if (isRewardStar(n) && afterRewardLine(n)) { continue; }
        if (parentOnlyText(n, passage)) { continue; }
        if (n.parentNode && n.parentNode.closest && n.parentNode.closest(".icon-container")) { continue; }
        list.push(n);
      }
      for (var k = 0; k < list.length; k++) {
        var icon = list[k];
        if (icon.closest && icon.closest(".ml-option-group")) { continue; }
        if (!icon.parentNode) { continue; }
        var shellOnly = layoutShell(icon, passage, memo, true);
        var link = null;
        /* 图标常被单独包一层定位壳（如 <<schoolicon "building">> 的
           <span style="position:relative;bottom:5px">），链接在壳外。
           只在本层向后找会永远找不到，图标就留在卡外上方；找不到时
           沿「纯图标壳」向上爬一层继续找。 */
        var cursor = icon;
        var climbs = 0;
        while (cursor && !link && climbs < 4) {
          var next = cursor.nextSibling;
          for (var s = 0; next && s < 6; s++) {
            if (next.nodeType === 1 && next.tagName === "A" && linkNode(next)) { link = next; break; }
            if (next.nodeType === 3 && next.nodeValue && next.nodeValue.trim()) { break; }
            if (next.nodeType === 1 && next.tagName !== "BR" && !emptyShell(next)) { break; }
            next = next.nextSibling;
          }
          if (link) { break; }
          var wrapUp = cursor.parentNode;
          if (!wrapUp || wrapUp === passage || wrapUp.nodeType !== 1) { break; }
          if ((wrapUp.textContent || "").trim()) { break; }
          if (wrapUp.querySelector && wrapUp.querySelector("a.link-internal, a.macro-link")) { break; }
          cursor = wrapUp;
          climbs++;
        }
        if (!link) { continue; }
        if (link.closest && link.closest(".ml-option-group")) { continue; }
        /* grid/table 壳通常要整页保留；但如果这个壳里只有一对图标+链接，
           继续跳过只会让图标永久留在卡外上方（学校地点图标即此形态）。 */
        if (shellOnly) {
          /* 只有图标直接挂在 grid/table 壳上（<div display:grid><img><a>）才恢复；
             图标在网格单元格里（O1 的 .cell）必须整页不动，否则会拆散网格。 */
          var shellParent = icon.parentNode;
          if (!(shellParent && shellElement(shellParent) &&
                shellParent === link.parentNode && onlyLink(shellParent, link, icon))) { continue; }
        }
        var lateAccents = accessoryShells(link, icon);
        var advOuter = icon;
        var ap = icon.parentNode;
        if (ap && ap.nodeType === 1 && ap !== passage && iconLayerNode(ap) && !ap.querySelector("a")) {
          advOuter = ap;
        }
        var wrap = doc.createElement("div");
        wrap.className = "ml-option-group";
        wrap.setAttribute("data-ml-option-group", "1");
        advOuter.parentNode.insertBefore(wrap, advOuter);
        wrap.appendChild(iconCell(advOuter, lateAccents, underlayIcons(advOuter)));
        wrap.appendChild(link);
        /* 空 <p>/<div> 会把 3px 的组间距重新撑成一大段；但含图标的段落不能删。 */
        var emptyBlock = function (n) {
          /* 空容器也可能是宿主留给 JS 的填充槽（如性玩具店的
             #sexShopMenuContainer），不能按空行删掉。 */
          if (!n || n.nodeType !== 1) { return false; }
          if (n.id) { return false; }
          if (n.classList && (n.classList.contains("ssm_gridContainer") ||
              n.classList.contains("ssm_gridDescContainer"))) { return false; }
          return /^(P|DIV|SPAN)$/.test(n.tagName) &&
            !(n.textContent || "").trim() &&
            !(n.querySelector && n.querySelector("img.icon, .icon-container, a.link-internal, a.macro-link"));
        };
        var before = wrap.previousSibling;
        while (before && (blank(before) || (before.nodeType === 1 && before.tagName === "BR") || emptyBlock(before))) {
          var dead = before;
          before = before.previousSibling;
          if (dead.parentNode) {
            if (dead.nodeType === 1 && dead.tagName === "BR") { noteRemovedBreak(dead, wrap); }
            dead.parentNode.removeChild(dead);
          }
        }
        var after = wrap.nextSibling;
        var deadAfterBr = [];
        while (after && (blank(after) || (after.nodeType === 1 && after.tagName === "BR") || emptyBlock(after))) {
          var deadAfter = after;
          after = after.nextSibling;
          if (deadAfter.parentNode) {
            if (deadAfter.nodeType === 1 && deadAfter.tagName === "BR") { deadAfterBr.push(deadAfter); }
            deadAfter.parentNode.removeChild(deadAfter);
          }
        }
        for (var db = 0; db < deadAfterBr.length; db++) {
          noteRemovedBreak(deadAfterBr[db], after, after ? null : wrap);
        }
      }
    }
    /* 兜底：卡片已经建好、图标却还停在卡外正上方（第三方剧情/汉化把图标
       另起一层包裹、或图标先于链接被别的分支处理）。这里把「紧贴卡片的
       孤立图标」补进该卡的图标格，保证“图标不在选项卡内”不再复现。 */
    function attachStrayIcons(passage, memo) {
      var groups = passage.querySelectorAll(".ml-option-group");
      for (var i = 0; i < groups.length; i++) {
        var group = groups[i];
        if (!group.parentNode) { continue; }
        if (isBlocked(group)) { continue; }
        if (inOverlayHost(group)) { continue; }
        if (group.querySelector("img.icon, img.icon-container, .icon-container, .ml-option-icon")) { continue; }
        var prev = group.previousSibling;
        while (prev && (blank(prev) || (prev.nodeType === 1 && prev.tagName === "BR"))) {
          prev = prev.previousSibling;
        }
        if (!prev || prev.nodeType !== 1) { continue; }
        if (prev.closest && prev.closest(".ml-option-group")) { continue; }
        if (prev.getAttribute && prev.getAttribute("data-ml-empty-holder")) { continue; }
        var icon = iconImage(prev);
        if (!icon) { continue; }
        if (layoutShell(prev, passage, memo)) { continue; }
        group.insertBefore(iconCell(prev, [], []), group.firstChild);
      }
    }
    /* 正常分组路径不会经过 adoptOrphanIcons，组旁的空 <p>/<br> 仍会把 3px
       间距撑回一大段。统一在每页收尾时清一遍，含图标的段落不动。 */
    function tidyGroupGaps(passage) {
      var emptyBlock = function (n) {
        if (!n || n.nodeType !== 1) { return false; }
        /* 隐藏的宿主容器是关闭原生卡片后的还原锚点，不能当空行清掉。 */
        if (n.getAttribute && n.getAttribute("data-ml-empty-holder")) { return false; }
        /* 带 id 的空容器多半是 JS 稍后填充的宿主（性玩具店网格/详情）。
           删掉后宿主初始化找不到节点，整页商品直接消失。 */
        if (n.id) { return false; }
        if (n.classList && (n.classList.contains("ssm_gridContainer") ||
            n.classList.contains("ssm_gridDescContainer"))) { return false; }
        return /^(P|DIV|SPAN)$/.test(n.tagName) &&
          !(n.textContent || "").trim() &&
          !(n.querySelector && n.querySelector("img.icon, .icon-container, a.link-internal, a.macro-link"));
      };
      var groups = passage.querySelectorAll(".ml-option-group");
      for (var i = 0; i < groups.length; i++) {
        var group = groups[i];
        var prev = group.previousSibling;
        while (prev && (blank(prev) || (prev.nodeType === 1 && prev.tagName === "BR") || emptyBlock(prev))) {
          var deadPrev = prev;
          prev = prev.previousSibling;
          if (deadPrev.parentNode) {
            if (deadPrev.nodeType === 1 && deadPrev.tagName === "BR") { noteRemovedBreak(deadPrev, group); }
            deadPrev.parentNode.removeChild(deadPrev);
          }
        }
        var next = group.nextSibling;
        var tailBr = [];
        while (next && (blank(next) || (next.nodeType === 1 && next.tagName === "BR") || emptyBlock(next))) {
          var deadNext = next;
          next = next.nextSibling;
          if (deadNext.parentNode) {
            if (deadNext.nodeType === 1 && deadNext.tagName === "BR") { tailBr.push(deadNext); }
            deadNext.parentNode.removeChild(deadNext);
          }
        }
        for (var tb = 0; tb < tailBr.length; tb++) {
          noteRemovedBreak(tailBr[tb], next, next ? null : group);
        }
      }
    }
    var passages = root.querySelectorAll("#passages .passage");
    for (var i = 0; i < passages.length; i++) {
      var passage = passages[i];
      var links = scoped ? scopedLinks(scoped, passage, LINK_PACK_SEL) : optionLinks(passage);
      for (var j = 0; j < links.length; j++) {
        var link = links[j];
        if (isBlocked(link)) { continue; }
        /* 作弊面板里的图标+链接不许进 .ml-option-group：面板由游戏部件自己排版，
           搬过 DOM 之后地点与选项就会一层层套进卡片，文字被挤成一字宽。 */
        if (inOverlayHost(link)) { continue; }
        try {
        var inGroup = false;
        for (var p = link.parentNode; p && p !== passage; p = p.parentNode) {
          if (p.getAttribute && p.getAttribute("data-ml-option-group")) { inGroup = true; break; }
        }
        if (inGroup) { continue; }
        /* 商店分类栏有自己的 44px 格子与 CSS；把图标+链接收进整宽选项卡会让
           .category-tab 变空壳，分类栏塌成“全宽空条 + 小方块”。 */
        if (link.closest && link.closest("#shopCategories")) { continue; }
        /* 衣柜衣物行由 packWardrobeRows 统一成一张行卡；再包选项卡会拆成
           「图标+名字卡」与「属性散字」两截，图标也会逃出卡外。 */
        if (link.closest && link.closest(".wardrobeItem")) { continue; }
        /* 玩具店商品行与购买键：价格链接必须留在行内，不能被搬进选项卡。 */
        if (link.closest && link.closest("#toyContainer, .shopBlock, .buy-button-inner")) { continue; }
        /* 超市原版 UI 不参与正文选项卡；否则分类格被搬成整宽空卡。
           #itemList 覆盖厨房/农产品/集市三套原版列表。 */
        if (link.closest && link.closest(".food_ui, #itemList")) { continue; }
        /* 战斗动作区同样保持原版单列；把动作链接/图标收进正文卡片会把
           #listContainer 撑宽，切行动模式时才恢复。 */
        if (link.closest && link.closest("#listContainer")) { continue; }

        var holder = link.parentNode;
        var icon = iconBefore(link);
        /* 图标是「紧贴本链接」找到的：即使段落里并排放着多个选项，
           也只把这一个图标 + 本链接搬进卡片，别的内容原地不动。 */
        var adjacentIcon = !!icon;
        /* 截图里的学科星标夹在奖励行与下一条选项之间，不能当选项图标。 */
        if (icon && isRewardStar(icon) && afterRewardLine(icon)) { continue; }
        var accents = icon ? accessoryShells(link, icon) : [];
        var iconOuter = null;
        var iconInHolder = false;
        if (icon && holder && holder.contains && holder.contains(icon)) {
          iconInHolder = true;
          iconOuter = outerIcon(icon, holder);
        }
        if (!icon && holder !== passage && holder && holder.nodeType === 1 &&
            onlyLink(holder, link, null)) {
          icon = iconBefore(holder);
          if (icon) {
            adjacentIcon = false;
            var boundary = holder.parentNode || passage;
            iconOuter = outerIcon(icon, boundary);
          }
        }
        if (!icon) { continue; }
        /* 先确认真的存在图标，再付祖先链 shell 判定；纯文本链接直接跳过。 */
        if (layoutShell(link, passage, memo, true)) { continue; }
        /* DoL 常把一整段地点/动作写进同一个 <p>（「可访问地点」下面的学校、
           博物馆、公交车……）。此时 holder 里必然不止这一个链接，按“容器里
           只有这一个链接”否决，会让整段选项都留不住图标（学校图标浮在卡外
           就是这个原因）。只有「图标来自容器外」时才需要这条否决。 */
        if (holder !== passage && !adjacentIcon &&
            !onlyLink(holder, link, iconInHolder ? iconOuter : null)) { continue; }

        var outer = iconOuter || icon;
        if (!outer.parentNode) { continue; }
        var under = underlayIcons(outer);
        var wrap = doc.createElement("div");
        wrap.className = "ml-option-group";
        wrap.setAttribute("data-ml-option-group", "1");
        outer.parentNode.insertBefore(wrap, outer);
        wrap.appendChild(iconCell(outer, accents, under));
        wrap.appendChild(link);
        /* 真实 Lake Shore 会在同一个选项前叠两层：icon-container（选项图标）
           与 water-outdoor-night（场景底图）。两层都属于这个选项，已在上面
           一起收进卡；只有真正空的容器壳才摘掉，含图的叠层绝不能删。 */
        var prior = wrap.previousSibling;
        while (prior && (blank(prior) || (prior.nodeType === 1 && prior.tagName === "BR"))) {
          prior = prior.previousSibling;
        }
        if (prior && prior.nodeType === 1 && prior.classList.contains("icon-container") &&
            !(prior.textContent || "").trim() && !prior.querySelector("img, .icon") && prior.parentNode) {
          prior.parentNode.removeChild(prior);
        }
        /* 图标壳现在是整组搬进卡里的（里面还带着 img），不能再按“空壳”删；
           只有真正不含图文的容器才需要摘掉。 */
        if (outer !== icon && outer.parentNode && !outer.querySelector("img, .icon") &&
            decorativeShell(outer)) {
          outer.parentNode.removeChild(outer);
        }
        /* 同容器结构：图标和链接移走后，容器只剩 <br>/空白。把卡片提到
           容器原来的位置；宿主容器不删除，只打隐藏标记——关闭原生卡片后
           unpackOptions 才能把图标和链接放回原位。
           容器里还有别的选项时绝不能提：提出去会把剩下的选项留在被隐藏的
           宿主里，还原顺序也会乱（#acc-row 里并排两条「向她展示」即此形态）。 */
        if (holder !== passage && holder.parentNode && spentHolder(holder, wrap)) {
          var holderParent = holder.parentNode;
          holderParent.insertBefore(wrap, holder);
          holder.setAttribute("data-ml-empty-holder", "1");
        }
        /* 选项卡片之间、以及卡后奖励行之间的连续空行，全部收掉；
           卡片自带 margin，不再靠 <br> 撑距离。 */
        var after = wrap.nextSibling;
        while (after) {
          if (blank(after)) {
            var blankNode = after;
            after = after.nextSibling;
            if (blankNode.parentNode) { blankNode.parentNode.removeChild(blankNode); }
            continue;
          }
          if (after.nodeType === 1 && after.tagName === "BR") {
            var brNode = after;
            after = after.nextSibling;
            noteRemovedBreak(brNode);
            if (brNode.parentNode) { brNode.parentNode.removeChild(brNode); }
            continue;
          }
          break;
        }
        /* 图标前的空行会把整组再推远一行，直接摘掉。 */
        var prev = wrap.previousSibling;
        while (prev) {
          if (prev.nodeType === 3 && !(prev.nodeValue || "").trim()) {
            var spaceNode = prev;
            prev = prev.previousSibling;
            if (spaceNode.parentNode) { spaceNode.parentNode.removeChild(spaceNode); }
            continue;
          }
          if (prev.nodeType === 1 && prev.tagName === "BR") {
            var gone = prev;
            prev = prev.previousSibling;
            noteRemovedBreak(gone);
            gone.parentNode.removeChild(gone);
            continue;
          }
          break;
        }
        } catch (err) { /* 单个选项结构异常时跳过它，不能让整页选项都留在卡外 */ }
      }
      repairGroups(passage, memo);
      adoptOrphanIcons(passage, memo);
      attachStrayIcons(passage, memo);
      tidyGroupGaps(passage);
      packOptionEffects(passage, blocked);
    }
  }

  /* DoL 选项后面的属性/好感/露出癖提示（<<note>>、<<ltrauma>>、<<glove>> 等）
     是链接之后的兄弟文本与彩色 span（形如「 | <span class="pink">露出癖 5</span>」）。
     灯台把链接做成卡片后把它们收进同张卡片、并入选项标题行内；解析按「|」分段，
     段内保留冒号、空格、普通文本和多个彩色 span，遇到正文或下一个选项立即收手。 */
  var EFFECT_COLOR_RE = /(^|\s)(red|green|teal|blue|lblue|lewd|def|sub|meek|pink|purple|gold|orange|yellow|white|grey|gray|black|silver|brown|anxious|brat|relaxed|lime|lime-green|light-blue|light-green|light-pink|pale-tangerine|pale-yellow|tangerine|rose-gold|hospital-pink)(\s|$)/;
  function isEffectSpan(node) {
    if (!node || node.nodeType !== 1) { return false; }
    if (!/^(SPAN|B|EM|STRONG|FONT|SMALL)$/.test(node.tagName)) { return false; }
    if (node.querySelector && node.querySelector("a, button, input, img, div, p, ul, ol, table, label")) { return false; }
    var txt = (node.textContent || "").replace(/\s+/g, " ").trim();
    return !!txt && txt.length <= 120;
  }
  function isEffectPipeText(node) {
    var v = node && node.nodeType === 3 ? (node.nodeValue || "") : "";
    return /\|/.test(v) && /^[\s|\u00a0]+$/.test(v);
  }
  function beginsOptionEffect(node) {
    if (!node) { return false; }
    if (node.nodeType === 3) {
      var v = node.nodeValue || "";
      if (!v.trim()) { return false; }
      return /^\s*\|/.test(v) || isEffectPipeText(node);
    }
    /* 加成段一定以「|」开头（statChange / 露出癖等宏都先输出 " | "），
       不能让没有竖线的普通彩色标签把后面的正文误吞进选项卡。 */
    return false;
  }
  function nextSignificantSibling(node) {
    var n = node ? node.nextSibling : null;
    while (n && n.nodeType === 3 && !(n.nodeValue || "").trim()) { n = n.nextSibling; }
    return n;
  }
  function isEffectContinuationText(node) {
    var raw = node && node.nodeType === 3 ? (node.nodeValue || "") : "";
    var t = raw.replace(/\s+/g, " ").trim();
    if (!t) { return true; }
    if (t.length > 40 || /[。！？!?，,;；]/.test(t) || /\n/.test(raw)) { return false; }
    if (/\|/.test(t)) { return false; }
    var next = nextSignificantSibling(node);
    if (next && next.nodeType === 1 && isEffectSpan(next)) { return true; }
    return /^[\s:：\-–—()（）\[\]\/0-9.%+~=×]+$/.test(t);
  }
  function collectOptionEffects(start) {
    var segments = [];
    var curSeg = null;
    var removeNodes = [];
    var cur = start;
    var started = false;
    var hasToken = false;
    function ensureSeg() {
      if (!curSeg) { curSeg = []; segments.push(curSeg); }
      return curSeg;
    }
    while (cur) {
      if (cur.nodeType === 3) {
        var raw = cur.nodeValue || "";
        if (!raw.trim()) {
          if (curSeg && curSeg.length) { curSeg.push({ kind: "node", node: cur }); }
          cur = cur.nextSibling;
          continue;
        }
        if (isEffectPipeText(cur)) {
          started = true;
          curSeg = null;
          removeNodes.push(cur);
          cur = cur.nextSibling;
          continue;
        }
        if (/^\s*\|/.test(raw)) {
          started = true;
          var bodyRaw = raw.replace(/^\s*\|+/, "").replace(/^\s+/, "");
          var body = bodyRaw.trim();
          curSeg = null;
          removeNodes.push(cur);
          if (body) {
            if (body.length > 80 || /[。！？!?]/.test(body)) { break; }
            ensureSeg().push({ kind: "text", text: /\s$/.test(bodyRaw) ? body + " " : body });
            hasToken = true;
          }
          cur = cur.nextSibling;
          continue;
        }
        if (!started) { break; }
        if (!isEffectContinuationText(cur)) { break; }
        ensureSeg().push({ kind: "node", node: cur });
        if ((raw || "").trim()) { hasToken = true; }
        cur = cur.nextSibling;
        continue;
      }
      if (cur.nodeType === 1 && cur.tagName === "BR") {
        var nx = nextSignificantSibling(cur);
        if (nx && beginsOptionEffect(nx)) {
          /* 选项与加成之间若插了换行，收进卡片时连这个 BR 一起摘掉，避免卡外留空行。 */
          removeNodes.push(cur);
          cur = cur.nextSibling;
          continue;
        }
        break;
      }
      if (isEffectSpan(cur)) {
        if (!started) { break; }
        var seg = ensureSeg();
        var colored = EFFECT_COLOR_RE.test((cur.className || "").toString());
        if (!seg.length || colored) {
          seg.push({ kind: "node", node: cur });
          hasToken = true;
          cur = cur.nextSibling;
          continue;
        }
        break;
      }
      break;
    }
    if (!hasToken) { return null; }
    var kept = [];
    for (var i = 0; i < segments.length; i++) {
      if (segments[i].length) { kept.push(segments[i]); }
    }
    if (!kept.length) { return null; }
    return { segments: kept, removeNodes: removeNodes };
  }
  function packOptionEffects(passage, blocked) {
    function frozen(node) {
      if (!blocked || !node) { return false; }
      return node === blocked || !!(blocked.contains && blocked.contains(node));
    }
    var links = passage.querySelectorAll('a[data-ml-option="1"]');
    for (var i = 0; i < links.length; i++) {
      var link = links[i];
      if (frozen(link) || inOverlayHost(link)) { continue; }
      /* 衣柜行里的 ♀/颜色/品位标签是衣物元数据，不是选项加成提示；
         衣柜有自己的行卡排版，不能在这里再包一层选项卡。 */
      if (link.closest && link.closest(".wardrobeItem, #wardrobeList, #clothes-list, #wardrobes")) { continue; }
      var group = link.closest ? link.closest(".ml-option-group") : null;
      if (group) {
        if (group.querySelector('[data-ml-option-effects="1"]')) { continue; }
        if (frozen(group)) { continue; }
      }
      var anchor = group || link;
      var collected = collectOptionEffects(anchor.nextSibling);
      if (!collected) { continue; }
      var box = doc.createElement("span");
      box.className = "ml-option-effects";
      box.setAttribute("data-ml-option-effects", "1");
      var segments = collected.segments;
      for (var sg = 0; sg < segments.length; sg++) {
        var seg = segments[sg];
        var item = doc.createElement("span");
        item.className = "ml-option-effect-item";
        item.setAttribute("data-ml-option-effect-item", "1");
        for (var tk = 0; tk < seg.length; tk++) {
          var token = seg[tk];
          if (token.kind === "node") {
            item.appendChild(token.node);
          } else {
            var txt = doc.createElement("span");
            txt.className = "ml-option-effect-text";
            txt.textContent = token.text;
            item.appendChild(txt);
          }
        }
        if (item.firstChild) { box.appendChild(item); }
      }
      if (!box.firstChild) { continue; }
      for (var rn = 0; rn < collected.removeNodes.length; rn++) {
        var dead = collected.removeNodes[rn];
        if (dead && dead.parentNode) { dead.parentNode.removeChild(dead); }
      }
      /* 提示并入标题行内流：挂到链接末尾，卡片保持一行高度，超出宽度自然换行。 */
      link.appendChild(box);
      if (!group) {
        var wrap = doc.createElement("div");
        wrap.className = "ml-option-group ml-option-plain";
        wrap.setAttribute("data-ml-option-group", "1");
        wrap.setAttribute("data-ml-option-plain", "1");
        link.parentNode.insertBefore(wrap, link);
        wrap.appendChild(link);
      }
    }
  }

  function unpackOptions() {
    var groups = doc.querySelectorAll("[data-ml-option-group]");
    function unpackEffectBox(box, target, before) {
      var itemNodes = box.querySelectorAll('[data-ml-option-effect-item="1"]');
      var items = [];
      var k;
      if (itemNodes.length) {
        for (k = 0; k < itemNodes.length; k++) { items.push(itemNodes[k]); }
      } else {
        /* 兼容旧版直接子节点结构。 */
        for (var n = box.firstChild; n; n = n.nextSibling) {
          if (n.nodeType === 3 && !(n.nodeValue || "").trim()) { continue; }
          items.push(n);
        }
      }
      for (k = 0; k < items.length; k++) {
        var pipe = doc.createTextNode(" | ");
        if (before) { target.insertBefore(pipe, before); }
        else { target.appendChild(pipe); }
        var item = items[k];
        if (item.nodeType === 1 && item.getAttribute &&
            item.getAttribute("data-ml-option-effect-item") === "1") {
          while (item.firstChild) {
            var piece = item.firstChild;
            if (piece.nodeType === 1 && piece.classList &&
                piece.classList.contains("ml-option-effect-text")) {
              var plain = piece.textContent || "";
              item.removeChild(piece);
              piece = doc.createTextNode(plain);
            }
            if (before) { target.insertBefore(piece, before); }
            else { target.appendChild(piece); }
          }
        } else if (before) {
          target.insertBefore(item, before);
        } else {
          target.appendChild(item);
        }
      }
      if (box.parentNode) { box.parentNode.removeChild(box); }
    }
    for (var i = 0; i < groups.length; i++) {
      var group = groups[i];
      var parent = group.parentNode;
      if (!parent) { continue; }
      /* pack 时宿主容器只隐藏不删除，组紧邻的下一个兄弟就是它：
         先把图标和链接按原顺序放回宿主，再摘组、清隐藏标记。 */
      /* 图标格里可能包着 .ml-option-icon（主图标 + 原点绝对定位的配件叠加壳），
         还原时必须拆掉这层壳，否则配件图标会被塞进原版容器而错位。 */
      var restore = function (target, before) {
        while (group.firstChild) {
          var child = group.firstChild;
          if (child.nodeType === 1 && child.getAttribute &&
              child.getAttribute("data-ml-option-icon") === "1") {
            while (child.firstChild) {
              if (before) { target.insertBefore(child.firstChild, before); }
              else { target.appendChild(child.firstChild); }
            }
            group.removeChild(child);
            continue;
          }
          if (child.nodeType === 1 && child.getAttribute &&
              child.getAttribute("data-ml-option-effects") === "1") {
            unpackEffectBox(child, target, before);
            continue;
          }
          if (child.nodeType === 1 && child.querySelector &&
              child.querySelector('[data-ml-option-effects="1"]')) {
            /* 新结构：效果提示挂在链接内部，先放回链接，再把提示节点按序放回链接后。 */
            if (before) { target.insertBefore(child, before); }
            else { target.appendChild(child); }
            var embedded = child.querySelectorAll('[data-ml-option-effects="1"]');
            for (var eb = 0; eb < embedded.length; eb++) {
              unpackEffectBox(embedded[eb], target, before);
            }
            continue;
          }
          if (before) { target.insertBefore(child, before); }
          else { target.appendChild(child); }
        }
      };
      var holder = group.nextElementSibling;
      if (holder && holder.getAttribute && holder.getAttribute("data-ml-empty-holder")) {
        restore(holder, null);
        holder.removeAttribute("data-ml-empty-holder");
      } else {
        restore(parent, group);
      }
      parent.removeChild(group);
    }
    /* 组在中途被宿主重建掉时，隐藏标记可能留在原地，一并清掉。 */
    var leftovers = doc.querySelectorAll("[data-ml-empty-holder]");
    for (var j = 0; j < leftovers.length; j++) {
      leftovers[j].removeAttribute("data-ml-empty-holder");
    }
  }

  /* CheatExtended 的面板不是本包渲染的，class/层级会随 fork 变化，不能靠
     :has() 或固定 class 名做约束（Android WebView 可能整条丢弃 :has()）。
     这里在面板打开时直接写 inline !important：先保证不超视口，再把页签收成
     单行、把两列网格收成一列、把状态条两侧的巨大箭头压回 34px。 */
  /* 只认“面板结构”信号：页签数量、当前选中页、内容控件数。inline 样式写入
     也会触发 attribute 观察，但它不改变这些数，不能算脏。 */
  function ceStructureSig() {
    var tabs = doc.getElementById("cheat_extended_options");
    /* 原版六页签面板的页签容器是 #overlayTabs（CE 才是 #cheat_extended_options）。
       没有它就返回空串会让签名恒等、dirty 永不置位 —— 换页签后面板不重排。 */
    if (!tabs) {
      var host = overlayEl("customOverlay");
      tabs = host ? host.querySelector("#overlayTabs") : null;
    }
    if (!tabs) { return ""; }
    var content = overlayEl("customOverlayContent");
    var selected = findCeSelectedTab(tabs);
    /* CE 1.20.5 把关闭按钮追加在 #customOverlayTitle，不在 content/tabs。
       把“按钮是否存在、是否已被灯台接管”纳入结构签名，标题重渲染后才会
       重新绑定；否则页签签名不变时观察器会直接 return，新按钮没有关闭增强。 */
    var closeBtn = null;
    try { closeBtn = doc.querySelector("#customOverlayTitle .CE-close-btn"); } catch (e) { closeBtn = null; }
    if (!closeBtn) {
      try { closeBtn = tabs.querySelector(".CE-close-btn"); } catch (e) { closeBtn = null; }
    }
    return [
      tabs.childElementCount,
      tabs.querySelectorAll("button").length,
      selected ? (selected.textContent || "").trim() : "",
      content ? content.childElementCount : -1,
      content ? content.querySelectorAll("button, input, select").length : -1,
      content ? (content.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60) : "",
      closeBtn ? (closeBtn.getAttribute("data-mln-close") === "1" ? 1 : 0) : -1
    ].join("|");
  }

  function findCeSelectedTab(tabs) {
    if (!tabs) { return null; }
    var sel = tabs.querySelector(".CEtabSelected, .CEtabActive, .CEtabSel, .CEtabOn, .tab-selected, [aria-selected=\"true\"], [data-selected=\"true\"]");
    if (sel) { return sel; }
    /* 选中态 class 可能挂在页签外层容器而不是按钮上；从 overlay 再找一次，
       但必须仍是 button，避免把内容区标题误当页签。 */
    var overlay = null;
    try { overlay = tabs.closest("#customOverlay"); } catch (e) { overlay = null; }
    if (overlay) {
      var marked = overlay.querySelector(".CEtabSelected, .CEtabActive, .CEtabSel, .CEtabOn");
      if (marked && marked.tagName === "BUTTON") { return marked; }
    }
    return null;
  }

  /* CE 关闭后 #customOverlay 会被主菜单复用。先记下 CE 打开前的 inline style，
     关闭时整体还原，避免 width:auto / max-width 这些 !important 写入把主菜单
     压到屏幕左侧。只还原我们动过的两个宿主，不碰 CE 自己的其它节点。 */
  /* 这几个是 CE 面板会写、主菜单复用同一宿主时最影响几何的布局属性。
     即使 CE 在我们记录之前就写过 width:auto，关闭时也一并清掉，交给 CSS 重新算整宽。 */
  var CE_LAYOUT_PROPS = ["width", "max-width", "box-sizing", "overflow-x"];

  function rememberCeStyle() {
    if (state.ceStyleHome) { return; }
    var overlay = overlayEl("customOverlay");
    var content = overlayEl("customOverlayContent");
    state.ceStyleHome = {
      overlay: overlay ? { el: overlay, style: overlay.getAttribute("style") } : null,
      content: content ? { el: content, style: content.getAttribute("style") } : null
    };
  }

  function restoreCeStyle() {
    markCeOpen(false);
    if (state.ceHost) {
      try { state.ceHost.removeAttribute("data-mln-ce-host"); } catch (e) { /* 已移除 */ }
      state.ceHost = null;
    }
    var overlay = overlayEl("customOverlay");
    if (overlay) {
      overlay.removeAttribute("data-mln-ce");
      overlay.removeAttribute("data-mln-ce-seen");
      overlay.removeAttribute("data-mln-ce-content");
      var content = overlayEl("customOverlayContent");
      if (content) { content.removeAttribute("data-mln-ce-content"); }
    }
    var home = state.ceStyleHome;
    if (!home) { return; }
    var items = [home.overlay, home.content];
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      if (!item || !item.el) { continue; }
      if (item.style === null) { item.el.removeAttribute("style"); }
      else { item.el.setAttribute("style", item.style); }
      for (var p = 0; p < CE_LAYOUT_PROPS.length; p++) {
        try { item.el.style.removeProperty(CE_LAYOUT_PROPS[p]); } catch (e) { /* 旧 WebView 忽略单条即可 */ }
      }
    }
    state.ceStyleHome = null;
    state.ceReady = false;
    state.ceSig = "";
  }

  /* 原版 titleCheats 只有五个页签：状态 / 外观 / NPC / 传送 / 其它。
     秋枫白桦会在末尾再塞一个「模组作弊」页签；点它时内容区会被
     <<replace #cheatsShown>> 整块换掉，CE 节点可能在一瞬间全部消失。
     页签本身是稳定的第三方扩展证据，不能只按“当前内容里有没有 CE 节点”
     判归属，否则面板会在换页时翻回灯台样式，标题层/关闭键几何被一并接管。 */
  function hasExtendedCheatTabs(overlay) {
    if (!overlay || typeof overlay.querySelector !== "function") { return false; }
    try {
      var bar = overlay.querySelector("#overlayTabs");
      if (!bar) { return false; }
      var buttons = bar.querySelectorAll("button");
      var tabCount = 0;
      for (var i = 0; i < buttons.length; i++) {
        var label = (buttons[i].textContent || "").replace(/\s+/g, "").toLowerCase();
        /* 手机端 closeButtonMobile 会在页签条里塞一个 Close 按钮，不能算页签。 */
        if (label === "close" || label === "关闭" || label === "關閉") { continue; }
        tabCount++;
        if (label.indexOf("模组作弊") >= 0 ||
            label.indexOf("modscheats") >= 0 ||
            label.indexOf("modcheats") >= 0) { return true; }
      }
      /* 页签数量只能用于「作弊页」：普通 OPTIONS 本身就有属性/社交/特质/
         日志/统计/成就/选项/存档/重开 9 个页签，按 >5 判会把每个普通浮层
         都当成 CE，宿主被退回 passage，手机左侧 Close 随即被侧栏截走。 */
      var key = (overlay.getAttribute("data-overlay") || "").toLowerCase();
      var cheatPage = key === "cheats" || key.indexOf("cheat") >= 0;
      return cheatPage && tabCount > 5;
    } catch (e) { return false; }
  }

  /* 纯 DoL titleCheats 页（data-overlay="cheats" + 原版页签）且不嵌任何
     CE 节点时，才按原版页走灯台样式。多出「模组作弊 / 生育扩展作弊」页签
     但没有任何 CE 节点时仍走常规原版浮层路径（滚动由灯台容器负责），
     不能误判成 CE 的 display:block 几何。 */
  function isOriginalCheatOverlay(overlay) {
    if (!overlay || typeof overlay.getAttribute !== "function") { return false; }
    try {
      if (overlay.getAttribute("data-overlay") !== "cheats" ||
          !overlay.querySelector("#overlayTabs")) { return false; }
      if (hasExtendedCheatTabs(overlay)) { return false; }
      return !overlay.querySelector("#cheat_extended_options, #CE_settingsDiv, .CEtab, .CEbuttonBar, .CEDISPLAY, #mce-root");
    } catch (e) { return false; }
  }

  function isCePanelActive(tabs, overlay) {
    if (!overlay) { return false; }
    if (isOriginalCheatOverlay(overlay)) { return false; }
    if (overlay.hidden) { return false; }
    try {
      if (overlay.classList.contains("hidden")) { return false; }
    } catch (e) { /* 旧 WebView 的 classList 异常时按可见处理 */ }
    if (tabs) {
      try { overlay.setAttribute("data-mln-ce-seen", "1"); } catch (e) { /* 只读时忽略 */ }
      return true;
    }
    /* 页签容器可能是 .CEtab / #CE_settingsDiv，或面板刚打开还没插进来；只要
       弹层里出现 CE 节点就按 CE 面板处理 —— CSS 的让位全靠 data-mln-ce 属性，
       属性设不上就会被灯台的标题栏/页签规则接管。 */
    var hasCeNode = false;
    try {
      hasCeNode = !!(overlay.querySelector("#cheat_extended_options, .CEtab, .CEbuttonBar, .CEDISPLAY, #CE_settingsDiv, #mce-root"));
    } catch (e) { hasCeNode = false; }
    if (hasCeNode) {
      try { overlay.setAttribute("data-mln-ce-seen", "1"); } catch (e) { /* 只读时忽略 */ }
      return true;
    }
    /* MapleBirch / 生育扩展会往原版 #overlayTabs 末尾追加「模组作弊 / 生育扩展作弊」，
       纯原版页签条多出按钮并不是 CE，不能把原版面板切成 CE 的 display:block 几何
       （否则内容区高度变 auto，底部被 overflow:hidden 裁掉且滚不到底）。
       只有 CE 节点曾经出现过、且同一轮打开里 CE 节点暂时被换走时，才用页签当粘滞证据。 */
    try {
      if (hasExtendedCheatTabs(overlay) && overlay.getAttribute("data-mln-ce-seen") === "1") { return true; }
    } catch (e) { /* 读取失败按非 CE 处理 */ }
    return false;
  }

  /* CE 弹层必须盖住左侧 #ui-bar 与灯台浮层。只抬 #customOverlayContainer
     的 z-index 不够：它挂在 #story 子树里，祖先一旦形成层叠上下文，子层
     永远出不去。打开期间把 #story 本身抬到 90005（高于 #ml-root 的 89900），
     关闭即撤；不搬容器，避免 1.7.4 已经踩过的宽度/定位回归。 */
  function markCeOpen(on) {
    var story = null;
    try { story = doc.getElementById("story"); } catch (e) { story = null; }
    if (story) { setAttr(story, "data-mln-ce-open", on ? "1" : null); }
    setAttr(doc.documentElement, "data-mln-ce-open", on ? "1" : null);
  }

  /* 1.8.0：关闭键交还原版 / CE 自己处理。
     1.7.7 起灯台在 capture 阶段接管 .CE-close-btn / .customOverlayClose，
     并 stopPropagation，等于把原生 closeOverlay 截断；原生清理一旦被跳过，
     灯台兜底又只藏 #customOverlay，CE 菜单/移动端关闭键就永远退不出去。
     1.7.0 没有任何接管，关闭正常。这里恢复同一路径：只在冒泡阶段观察，
     原生 handler 先跑；确实没关掉时才异步兜底，且不阻止默认行为。 */
  /* 移动端关闭键是页签条里的文字按钮（<<closeButtonMobile>> → <<button "Close">>），
     既没有 .customOverlayClose 也没有 CE 的 class。只认原来两个选择器时，这一路
     完全没人接：原生 closeOverlay() 首句 wikifier("journalNotesTextareaSave") 一旦抛错，
     面板就彻底退不出去（1.8.0 反馈「属性关不掉」的第二条路径）。 */
  var TAB_CLOSE_TEXT = /^(?:close|closer|关闭|關閉|閉じる|닫기)$/i;

  function isTabCloseButton(el) {
    if (!el || el.nodeType !== 1 || el.tagName !== "BUTTON") { return false; }
    var tabs = null;
    try { tabs = el.closest("#overlayTabs"); } catch (e) { tabs = null; }
    if (!tabs) { return false; }
    return TAB_CLOSE_TEXT.test((el.textContent || "").replace(/\s+/g, " ").trim());
  }

  function eventPoint(ev) {
    if (!ev) { return null; }
    var x = ev.clientX;
    var y = ev.clientY;
    if ((!x && !y) && ev.changedTouches && ev.changedTouches.length) {
      x = ev.changedTouches[0].clientX;
      y = ev.changedTouches[0].clientY;
    }
    if (typeof x !== "number" || typeof y !== "number") { return null; }
    return { x: x, y: y };
  }

  function pointInside(el, x, y) {
    if (!el || typeof el.getBoundingClientRect !== "function") { return false; }
    try {
      var r = el.getBoundingClientRect();
      return !!(r && r.width > 0 && r.height > 0 &&
        x >= r.left - 2 && x <= r.right + 2 &&
        y >= r.top - 2 && y <= r.bottom + 2);
    } catch (e) { return false; }
  }

  /* 侧栏 z-index:30 会整体压住 passage 里的 fixed 弹层：手指明明点在可见的
     Close / ✖ 上，事件目标却是 #ui-bar，原生 onclick 和灯台的直接命中都收不到。
     只在「目标确实落在侧栏」时，按当前弹层关闭键的真实矩形补一次命中；不改
     pointer-events，也不接管普通正文点击。MEE 随身衣物页要保留左侧图标，排除。 */
  function closeControlAtPoint(x, y) {
    var overlay = overlayEl("customOverlay");
    if (!overlay || overlay.classList.contains("hidden")) { return null; }
    try {
      if (getComputedStyle(overlay).display === "none") { return null; }
    } catch (e) { /* 无样式环境继续按 DOM 判 */ }
    var close = overlay.querySelector(".customOverlayClose, .CE-close-btn");
    if (pointInside(close, x, y)) { return close; }
    var tabs = overlay.querySelectorAll("#overlayTabs button");
    for (var i = 0; i < tabs.length; i++) {
      if (isTabCloseButton(tabs[i]) && pointInside(tabs[i], x, y)) { return tabs[i]; }
    }
    return null;
  }

  function ceCloseTarget(ev) {
    var target = ev && ev.target;
    if (!target || !target.closest) { return null; }
    try {
      var hit = target.closest(".CE-close-btn, .customOverlayClose");
      if (hit) { return hit; }
      /* 0.5.13.8 原版两套关闭键：桌面 <<closeButton>> 输出 .customOverlayClose，
         手机 <<closeButtonMobile>> 输出 #overlayTabs 里的 <button>Close</button>。
         后者不是 .customOverlayClose，只认前者时手机整条 ✕ 都进不了兜底。 */
      var tabBtn = target.closest("#overlayTabs button, #customOverlayTitle button");
      if (tabBtn && isTabCloseButton(tabBtn)) { return tabBtn; }
      /* 关闭键被任何一层截走时，target 都不在关闭键上：侧栏、遮罩、悬浮入口、
         或 CE 抬层残留的容器都算。只要落点仍压在当前可见关闭键的矩形里，
         就按矩形兜底；点正文/内容区不会命中这块矩形，正常点击原样放过。 */
      var overlay = overlayEl("customOverlay");
      if (!overlay || overlayKey(overlay) === "carriedclothes") { return null; }
      /* 只放过内容区。标题栏/页签条上的 ✕（桌面 div 与手机 button 两种）必须继续走
         坐标兜底，否则「点了没反应」就再也没有第二道网。 */
      if (target.closest("#customOverlayContent")) { return null; }
      var p = eventPoint(ev);
      return p ? closeControlAtPoint(p.x, p.y) : null;
    } catch (e) { return null; }
  }

  /* 同一 id 理论上只该有一个节点，但 ModLoader / 重复 overlayReplace 都可能留下
     第二份。原生 closeOverlay 用 $("#customOverlay") 只命中第一份，用户看到的
     那份如果正好是后一份，就会「点了没反应、也不报错」。这里一次收全部。 */
  function overlayNodes() {
    var out = [];
    try {
      var list = doc.querySelectorAll("#customOverlay, #customOverlayContainer");
      for (var i = 0; i < list.length; i++) { if (out.indexOf(list[i]) === -1) { out.push(list[i]); } }
    } catch (e) { /* 旧内核退回 id 取第一份 */ }
    if (!out.length) {
      var o = overlayEl("customOverlay"); if (o) { out.push(o); }
      var h = overlayEl("customOverlayContainer"); if (h) { out.push(h); }
    }
    return out;
  }

  function overlayPanels() {
    var out = [];
    try {
      var list = doc.querySelectorAll("#customOverlay");
      for (var i = 0; i < list.length; i++) { out.push(list[i]); }
    } catch (e) { /* ignore */ }
    if (!out.length) { var o = overlayEl("customOverlay"); if (o) { out.push(o); } }
    return out;
  }

  function hideCeLayers() {
    var nodes = overlayNodes();
    var menu = doc.getElementById("cheat_extended_options");
    for (var i = 0; i < nodes.length; i++) {
      try { nodes[i].classList.add("hidden"); } catch (e) { /* 旧 WebView 忽略 */ }
      /* 1.9.9：只加 .hidden 时，灯台自己那条 display:flex !important 可能把它顶回来，
         同时容器的 .hidden 也会被后续开层逻辑忽略 —— 表现就是「作弊退出后，属性/社交
         打得开、✖ 点不动」。这里给两件套补一条带标记的内联 display:none !important，
         重开时由 clearHardHidden 按标记撤掉，不影响原生自己的隐藏。 */
      try {
        nodes[i].style.setProperty("display", "none", "important");
        nodes[i].setAttribute("data-mln-hard-hidden", "1");
      } catch (e) { /* 只读样式时忽略 */ }
    }
    /* CE 的菜单可能独立于 #customOverlay；只藏 overlay 会留下一个退不出去的
       面板，这正是 1.7.7 及更早在部分设备上的表现。 */
    try {
      if (menu) {
        menu.classList.add("hidden");
        menu.style.setProperty("display", "none", "important");
      }
    } catch (e) { /* 只读样式时忽略 */ }
    try {
      if (window.jQuery && window.jQuery.event) {
        window.jQuery.event.trigger(":oncloseoverlay", [(window.T && window.T.currentOverlay) || null]);
      }
    } catch (e) { /* 无 jQuery 时只做 DOM 收口 */ }
    try {
      if (window.T) { delete window.T.currentOverlay; }
      if (window.V) { delete window.V.tempDisable; }
    } catch (e) { /* 只读状态时忽略 */ }
    markCeOpen(false);
    restoreCeStyle();
  }

  /* 只看“层现在是不是还开着”。不能用 hidden 类单独判：灯台的
     display:flex !important 曾经压过 .hidden，类在、层仍可见。 */
  function layerStillVisible(el) {
    if (!el) { return false; }
    var shown = true;
    try { shown = getComputedStyle(el).display !== "none"; } catch (e) { shown = true; }
    if (!shown) { return false; }
    if (el.classList && el.classList.contains("hidden")) {
      /* 类 hidden 但计算值不是 none，说明被更硬的规则顶着，仍算开着。 */
      try { return getComputedStyle(el).display !== "none"; } catch (e) { return false; }
    }
    return true;
  }

  /* 灯台面板的遮罩是 fixed inset:0，原生浮层开着时整块压在 ✖ 上；点遮罩等于“点外面”。
     面板收起的同时把底下的原生浮层一并收掉，玩家点一下就能退出（1.8.0 反馈①：
     「属性打不开/关不掉」在面板开着时的那条路径）。 */
  function dismissNativeOverlay() {
    var overlay = overlayEl("customOverlay");
    var host = overlayEl("customOverlayContainer");
    /* 收回后 hideCeLayers 只打 .hidden，不改 inline display；旧 WebView 的
       getComputedStyle 可能仍报 flex，所以类名先判一次，避免重复触发关闭。 */
    var isOpen = function (el) {
      if (!el) { return false; }
      try { if (el.classList.contains("hidden")) { return false; } } catch (e) { /* 继续按可见性判 */ }
      return layerStillVisible(el);
    };
    if (!isOpen(overlay) && !isOpen(host)) { return false; }
    hideCeLayers();
    return true;
  }

  function settleCeClose() {
    var panels = overlayPanels();
    var host = overlayEl("customOverlayContainer");
    var menu = doc.getElementById("cheat_extended_options");
    var stuck = layerStillVisible(menu) || layerStillVisible(host);
    for (var i = 0; i < panels.length; i++) {
      if (layerStillVisible(panels[i])) { stuck = true; }
    }
    if (stuck) {
      hideCeLayers();
    } else {
      /* 原生已经收干净，只把灯台加的抬层/让位标记撤回。 */
      state.closeError = null;
      restoreCeStyle();
    }
  }

  function scheduleCeCloseSettle() {
    if (state.ceCloseTimer) { return; }
    state.ceCloseTimer = setTimeout(function () {
      state.ceCloseTimer = null;
      settleCeClose();
    }, 0);
  }

  /* 1.9.11：原版 closeOverlay() 在 `T.buttons.reset()` 这一步没有任何防御，
     而 T 是每次 passage 渲染都会重建的临时变量。换 passage 后弹层若被别的模组
     重新摆出来（或它自己在关闭前先清 T），这一步就抛 TypeError，后面的
     addClass("hidden") 永远不执行 —— 于是「✕ 点不动、点背景也关不掉」。
     这里只补一层薄垫：T 在、buttons 没了/形态不对就按当前 DOM 补一个空 Tab。 */
  function ensureOverlayButtons() {
    try {
      if (!window.T || typeof window.Tab !== "function") { return; }
      var cur = window.T.buttons;
      if (cur && typeof cur.reset === "function") { return; }
      var tab = new window.Tab("overlayButtons", "macro-button-selected");
      try { if (window.jQuery) { tab.tabs = window.jQuery("#overlayTabs").find("button"); } } catch (e) { /* reset 内部会判空 */ }
      window.T.buttons = tab;
    } catch (e) { /* 构造失败就不要把关闭链一起拖死 */ }
  }

  /* 原生抛错/静默失败时的兜底收层，不改原生调用顺序：先让原版跑，跑不动才由这里接管。 */
  function forceCloseOverlay(reason, err) {
    state.closeError = ((err && err.message) || reason || "closeOverlay failed").slice(0, 160);
    try { doc.documentElement.setAttribute("data-mln-close-error", state.closeError); } catch (e) { /* ignore */ }
    hideCeLayers();
  }

  function overlayOpenNow() {
    var panels = overlayPanels();
    for (var i = 0; i < panels.length; i++) {
      try {
        if (!panels[i].classList.contains("hidden") && layerStillVisible(panels[i])) { return true; }
      } catch (e) { return true; }
    }
    return false;
  }

  /* 包装全局 closeOverlay：内联 onclick 与页签 Close 都走这里。
     只在“包了一层还是我们”时重包，避免多次 refresh 叠出多层。 */
  function installCloseOverlayGuard() {
    var cur = window.closeOverlay;
    if (typeof cur !== "function") { return; }
    if (state.closeGuard && cur === state.closeGuard) { return; }
    var orig = cur;
    state.origCloseOverlay = orig;
    var guard = function () {
      var wasOpen = overlayOpenNow();
      ensureOverlayButtons();
      try {
        var ret = orig.apply(this, arguments);
        if (wasOpen && overlayOpenNow()) {
          /* 原生跑完却没关层（被替换成空函数、或提前 return）也要收口。 */
          state.closeError = state.closeError || "closeOverlay no-op";
          scheduleCeCloseSettle();
        }
        return ret;
      } catch (e) {
        forceCloseOverlay("throw", e);
        return undefined;
      }
    };
    state.closeGuard = guard;
    try { window.closeOverlay = guard; } catch (e) { /* 只读全局时放弃包装，事件兜底仍在 */ }
  }

  /* 背景点击：`#customOverlayContainer onclick="closeOverlay()"` 是最短的原生路径，
     中间没有灯台任何代码。以前灯台只认「关闭键或其矩形」，背景完全没人接，
     所以原生一抛错就整层锁死（用户实测「点面板外也关不掉」）。 */
  function isBackdropCloseTarget(ev) {
    var t = ev && ev.target;
    if (!t || !t.closest) { return false; }
    var panels = overlayPanels();
    var openPanel = null;
    for (var i = 0; i < panels.length; i++) {
      try {
        if (panels[i].classList.contains("hidden")) { continue; }
        if (!openPanel) { openPanel = panels[i]; }
        if (t === panels[i] || panels[i].contains(t)) { return false; }
      } catch (e) { /* ignore */ }
    }
    if (!openPanel) { return false; }
    try {
      if (openPanel.getAttribute("data-overlay") === "carriedclothes") { return false; }
    } catch (e) { return false; }
    try { if (t.closest("#customOverlay")) { return false; } } catch (e) { return false; }
    var hosts = [];
    try {
      var list = doc.querySelectorAll("#customOverlayContainer");
      for (var j = 0; j < list.length; j++) { hosts.push(list[j]); }
    } catch (e) { /* ignore */ }
    if (!hosts.length) { var h = overlayEl("customOverlayContainer"); if (h) { hosts.push(h); } }
    for (var k = 0; k < hosts.length; k++) {
      if (hosts[k] === t || hosts[k].contains(t)) { return true; }
    }
    return false;
  }

  function isCloseIntent(ev) {
    return !!ceCloseTarget(ev) || isBackdropCloseTarget(ev);
  }

  /* window 捕获阶段只记录意图：即使 CE / 宿主在 document 捕获阶段
     stopImmediatePropagation，原生 ✖ 根本收不到这一下，灯台仍能在
     下一拍按 DOM 实际状态兜底。这里绝不 preventDefault / stopPropagation。 */
  function onCeCloseSignal(ev) {
    if (!isCloseIntent(ev)) { return; }
    scheduleCeCloseSettle();
  }

  /* 有些 WebView 在 pointerdown/touchstart 被第三方 preventDefault 后不再派发
     click；松手仍落在关闭键（或面板外暗区）上时，给 click 留 120ms，再按 DOM 状态兜底。 */
  function onCeCloseRelease(ev) {
    if (!isCloseIntent(ev) || state.ceCloseTimer) { return; }
    state.ceCloseTimer = setTimeout(function () {
      state.ceCloseTimer = null;
      settleCeClose();
    }, 120);
  }

  function onCeCloseClick(ev) {
    if (!isCloseIntent(ev)) { return; }
    /* 冒泡阶段原生 handler 已经先执行；这里同步撤掉抬层/让位标记，
       让正常关闭路径的观感与 1.7.0 一致。层没关掉时再由下一拍兜底。 */
    markCeOpen(false);
    restoreCeStyle();
    scheduleCeCloseSettle();
  }

  /* 传送/换 passage 时 SugarCube 会重置 T，原版标题里的页签按钮还留在 DOM，
     再点就是 T.tab.toggle() 读 undefined。原版没有跨 passage 保留作弊弹层
     的约定：进新 passage 就把「模组作弊」页收掉，页签不会再留下死状态。 */
  function closeCheatOverlayOnPassage() {
    var overlay = null;
    try { overlay = overlayEl("customOverlay"); } catch (e) { overlay = null; }
    if (!overlay) { return; }
    var isCheat = false;
    try {
      isCheat = overlay.getAttribute("data-overlay") === "cheats" ||
        overlay.getAttribute("data-mln-ce") === "1" ||
        !!overlay.querySelector("#cheat_extended_options");
    } catch (e) { isCheat = false; }
    if (!isCheat) { return; }
    hideCeLayers();
  }

  /* 兜底：若弹层在换 passage 后仍被别的模组重新摆出来，页签第一次被按时
     按当前 DOM 重建 Tab，至少不让 <<toggleTab>> 抛错。只修状态，不拦事件。 */
  function reviveOverlayTab(ev) {
    var target = ev && ev.target;
    if (!target || !target.closest) { return; }
    var btn = null;
    try { btn = target.closest("#overlayTabs button"); } catch (e) { btn = null; }
    if (!btn) { return; }
    /* 关闭键不是页签：给它补 T.tab 会让下一次点真页签切到错误的面板。 */
    if (isTabCloseButton(btn)) { return; }
    if (!window.T || window.T.tab || typeof window.Tab !== "function") { return; }
    try {
      var tab = new window.Tab("overlayTabs", "tab-selected");
      try { if (window.jQuery) { tab.tabs = window.jQuery("#overlayTabs").find("button"); } } catch (e) { /* setupTabs 自会补 */ }
      window.T.tab = tab;
    } catch (e) { /* 构造失败不影响原 handler */ }
  }

  /* capture 只做两件事：补 T.tab、清掉系统返回键遗留的抬层标记。
     不 preventDefault、不 stopPropagation，关闭仍由原生 handler 先跑。 */
  function onCePointerCapture(ev) {
    reviveOverlayTab(ev);
    var overlay = overlayEl("customOverlay");
    var open = !!overlay && !overlay.classList.contains("hidden");
    if (!open && doc.documentElement.hasAttribute("data-mln-ce-open")) { restoreCeStyle(); }
  }

  function installCeCloseGuard() {
    if (state.ceGuardBound) { return; }
    state.ceGuardBound = true;
    window.addEventListener("click", onCeCloseSignal, true);
    window.addEventListener("pointerup", onCeCloseRelease, true);
    window.addEventListener("touchend", onCeCloseRelease, true);
    doc.addEventListener("pointerdown", onCePointerCapture, true);
    doc.addEventListener("click", onCePointerCapture, true);
    doc.addEventListener("click", onCeCloseClick, false);
  }

  function uninstallCeCloseGuard() {
    if (!state.ceGuardBound) { return; }
    state.ceGuardBound = false;
    window.removeEventListener("click", onCeCloseSignal, true);
    window.removeEventListener("pointerup", onCeCloseRelease, true);
    window.removeEventListener("touchend", onCeCloseRelease, true);
    doc.removeEventListener("pointerdown", onCePointerCapture, true);
    doc.removeEventListener("click", onCePointerCapture, true);
    doc.removeEventListener("click", onCeCloseClick, false);
    if (state.ceCloseTimer) {
      clearTimeout(state.ceCloseTimer);
      state.ceCloseTimer = null;
    }
  }

  /* ---------- 作弊面板内容区：成组选项与地点列表收成两列 ----------
     面板内容由游戏部件生成（0.5.13 实测）：
       成组选项 = <span><a>男性化</a></span>|<span><a>女性化</a></span>|…，竖线是裸文本；
       传送页   = 同一张卡里「图标 + 链接 + <br>」重复十几次的纵向流水。
     这两种结构纯 CSS 排不出来（裸文本藏不掉、图标与链接是兄弟节点），
     所以只在这里做最小搬动，并把标记写在面板节点上，不写 inline 样式；重复调用幂等。 */
  function cheatSepWrap(node) {
    var parent = node.parentNode;
    if (!parent) { return; }
    var span = doc.createElement("span");
    span.className = "mln-ce-sep";
    span.setAttribute("aria-hidden", "true");
    parent.insertBefore(span, node);
    span.appendChild(node);
  }

  function cheatIsPipe(text) {
    return !!text && /^[\s|·]+$/.test(text) && /[|·]/.test(text);
  }

  /* 成组选项：直接子节点只由「≥2 个 span>链接」和竖线组成时铺两列。 */
  function packCheatOptions(root) {
    var nodes = root.querySelectorAll("span, div");
    var count = 0;
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      if (node.getAttribute("data-mln-opt-grid") === "1") { count++; continue; }
      var cells = 0;
      var seps = 0;
      var ok = true;
      for (var c = 0; c < node.childNodes.length; c++) {
        var child = node.childNodes[c];
        if (child.nodeType === 3) {
          var value = child.nodeValue || "";
          if (!value.trim()) { continue; }
          if (cheatIsPipe(value)) { seps++; continue; }
          ok = false; break;
        }
        if (child.nodeType !== 1 || child.tagName !== "SPAN") { ok = false; break; }
        if (!child.querySelector("a.link-internal, a.macro-link")) { ok = false; break; }
        /* span 里还套着 span 的是分组容器，不是单个选项（`span a` 会连自己匹配，不能用） */
        if (child.querySelector("span")) { ok = false; break; }
        cells++;
      }
      if (!ok || cells < 2 || !seps) { continue; }
      for (var s = node.childNodes.length - 1; s >= 0; s--) {
        var sep = node.childNodes[s];
        if (sep.nodeType === 3 && cheatIsPipe(sep.nodeValue || "") &&
            !(sep.parentNode && sep.parentNode.className === "mln-ce-sep")) {
          cheatSepWrap(sep);
        }
      }
      setAttr(node, "data-mln-opt-grid", "1");
      count++;
    }
    return count;
  }

  function cheatIconBefore(link) {
    var prev = link.previousSibling;
    while (prev && prev.nodeType === 3 && !(prev.nodeValue || "").trim()) { prev = prev.previousSibling; }
    if (!prev || prev.nodeType !== 1) { return null; }
    if (prev.tagName === "IMG" && prev.classList.contains("icon")) { return prev; }
    if (prev.classList.contains("icon-container")) { return prev; }
    if (prev.classList.contains("icon")) { return prev; }
    return null;
  }

  /* 传送页：同一张卡里「图标 + 链接」重复多次时，收成两列地点卡（图标进卡内）。
     0.5.14.4 一张 .settingsToggleItem 里会用 <hr> + span.gold 分成两类
     （镇内/镇外、城镇街道/地下）；必须按分组边界分别建网格，不能把后一组的
     链接搬进前一组的网格，否则第二个标题下面会空掉。 */
  function packCheatLocations(root) {
    var items = root.querySelectorAll(".settingsToggleItem, .settingsToggleItemWide");
    var built = 0;
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var directLinks = [];
      var groups = [];
      var cur = [];
      for (var c = 0; c < item.childNodes.length; c++) {
        var node = item.childNodes[c];
        if (node.nodeType === 1) {
          var isLink = false;
          try { isLink = !!(node.matches && node.matches("a.link-internal, a.macro-link")); } catch (e) { isLink = false; }
          if (isLink) {
            cur.push(node);
            directLinks.push(node);
            continue;
          }
          if (node.tagName === "BR") { continue; }
          if (node.classList && (node.classList.contains("icon-container") || node.classList.contains("icon"))) { continue; }
          /* <hr>、<span class="gold"> 等任何非图标节点都是分组边界，原样留在原位。 */
          if (cur.length) { groups.push(cur); cur = []; }
          continue;
        }
        if (node.nodeType === 3 && (node.nodeValue || "").trim()) {
          if (cur.length) { groups.push(cur); cur = []; }
        }
      }
      if (cur.length) { groups.push(cur); }
      if (!directLinks.length) {
        built += item.querySelectorAll(".mln-ce-locs").length;
        continue;
      }
      if (directLinks.length < 2 || !groups.length) { continue; }
      /* 图标必须先在原位找好：箱子插到第一条链接前面之后，它的前一个兄弟
         就变成箱子本身，第一张卡会丢图标、图标留在箱子外。 */
      var plans = [];
      for (var g = 0; g < groups.length; g++) {
        var icons = [];
        var breaks = [];
        for (var k = 0; k < groups[g].length; k++) {
          icons.push(cheatIconBefore(groups[g][k]));
          /* 原流水每条链接后面跟一个 <br>，搬走后会留下一串空行；
             顺带把自己这一条的 <br> 也记下来收掉，排版一次到位。 */
          var after = groups[g][k].nextSibling;
          while (after && after.nodeType === 3 && !(after.nodeValue || "").trim()) { after = after.nextSibling; }
          if (after && after.nodeType === 1 && after.tagName === "BR") { breaks.push(after); }
        }
        plans.push({ links: groups[g], icons: icons, breaks: breaks });
      }
      for (var p = 0; p < plans.length; p++) {
        var plan = plans[p];
        var box = doc.createElement("div");
        box.className = "mln-ce-locs";
        item.insertBefore(box, plan.links[0]);
        for (var l = 0; l < plan.links.length; l++) {
          var link = plan.links[l];
          var cell = doc.createElement("div");
          cell.className = "mln-ce-loc";
          box.appendChild(cell);
          if (plan.icons[l]) { cell.appendChild(plan.icons[l]); }
          cell.appendChild(link);
        }
        for (var b = 0; b < plan.breaks.length; b++) {
          if (plan.breaks[b].parentNode === item) { item.removeChild(plan.breaks[b]); }
        }
        built++;
      }
      setAttr(item, "data-mln-locs-item", "1");
    }
    return built;
  }

  /* 剩下的竖线：原版把选项组放在 .settingsToggleItem 里，前后还有标题文本，
     结构不规整，packCheatOptions 不会认成网格。这里只兜底「选项组」那种
     `<span><a>…</a></span> | <span><a>…</a></span>` 的竖线：纯文本竖线的
     前后非空兄弟必须都是带链接的 SPAN。转化页的 `<a>设置</a> | <a>清除</a>`
     两侧是 A 元素，是动作之间的排版分隔，必须保留，不能被这里包进隐藏层。 */
  function cheatPipeIsOptionSep(text) {
    var prev = text.previousSibling;
    while (prev && prev.nodeType === 3 && !(prev.nodeValue || "").trim()) { prev = prev.previousSibling; }
    var next = text.nextSibling;
    while (next && next.nodeType === 3 && !(next.nodeValue || "").trim()) { next = next.nextSibling; }
    if (!prev || !next || prev.nodeType !== 1 || next.nodeType !== 1) { return false; }
    if (prev.tagName !== "SPAN" || next.tagName !== "SPAN") { return false; }
    try {
      return !!(prev.querySelector("a.link-internal, a.macro-link") &&
        next.querySelector("a.link-internal, a.macro-link"));
    } catch (e) {
      return false;
    }
  }

  function packCheatSeparators(root) {
    var walker = null;
    try { walker = doc.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */, null); } catch (e) { return 0; }
    var list = [];
    while (walker.nextNode()) { list.push(walker.currentNode); }
    var count = 0;
    for (var i = 0; i < list.length; i++) {
      var text = list[i];
      if (!cheatIsPipe(text.nodeValue || "")) { continue; }
      var parent = text.parentNode;
      if (!parent || (parent.className && String(parent.className).indexOf("mln-ce-sep") >= 0)) { continue; }
      if (!cheatPipeIsOptionSep(text)) { continue; }
      cheatSepWrap(text);
      count++;
    }
    return count;
  }

  function layoutCheatContent(content, teleport) {
    if (!content) { return; }
    state.perf.ceOpts = packCheatOptions(content);
    packCheatSeparators(content);
    /* 地点卡只在传送页收：别的页里 .settingsToggleItem 也会带多个链接，
       误收会把「更换体型」这类行拆成假的传送卡。 */
    state.perf.ceLocs = teleport ? packCheatLocations(content) : 0;
  }

  /* 面板归属只看 overlay 自己：原版 titleCheats 用 data-overlay="cheats" 标记。
     不能再数页签或找「模组作弊」字样 —— 第三方把第六个页签做成纯图标按钮时
     textContent 为空，判定会漏，面板就退回「无标记」状态，灯台的正文投影
     规则随即把选项撑成整行大卡片。 */
  function isCheatPanelOverlay(overlay) {
    if (!overlay || typeof overlay.getAttribute !== "function") { return false; }
    try {
      var key = overlay.getAttribute("data-overlay");
      /* 游戏 openOverlay 每次都写 data-overlay，这是唯一权威依据。
         #overlayTabs 只在标题栏里，overlayReplace 换内容时不会换标题，
         切到 OPTIONS 后页签条还在 —— 拿它当判据会把普通浮层当成作弊面板。 */
      if (key) { return key === "cheats"; }
      return !!overlay.querySelector("#overlayTabs");
    } catch (e) { return false; }
  }

  function clearCheatPanelLayout() {
    /* 不能只按三个 id 撤：SugarCube 重开会重建 #customOverlay，
       旧节点仍可能残留另一个同名容器。凡带 data-mln-cheat 的一律撤掉，成本远低于一次排版扫描。 */
    var marked = [];
    try { marked = doc.querySelectorAll("[data-mln-cheat]"); } catch (e) { marked = []; }
    for (var i = 0; i < marked.length; i++) {
      try { marked[i].removeAttribute("data-mln-cheat"); } catch (e) { /* 只读时忽略 */ }
    }
    var ids = ["customOverlayContainer", "customOverlay", "customOverlayContent"];
    for (var j = 0; j < ids.length; j++) {
      var el = doc.getElementById(ids[j]);
      if (el) { try { el.removeAttribute("data-mln-cheat"); } catch (e) { /* 只读时忽略 */ } }
    }
    var seps = [];
    try { seps = doc.querySelectorAll(".mln-ce-sep"); } catch (e) { seps = []; }
    for (var s = 0; s < seps.length; s++) {
      var sep = seps[s];
      var parent = sep.parentNode;
      if (!parent) { continue; }
      while (sep.firstChild) { parent.insertBefore(sep.firstChild, sep); }
      parent.removeChild(sep);
    }
    state.cheatPanelSig = "";
  }

  /* 原版外观 + 两列：只加标记与结构性收拢，不写 inline 样式。 */
  function applyCheatPanelLayout(overlay) {
    if (!overlay) { return; }
    /* 从传进来的 overlay 往下找内容区与宿主，不再二次 getElementById：
       页面里可能有两个同名节点，按 id 取会把手标打到另一个浮层上。 */
    var content = null;
    try { content = overlay.querySelector("#customOverlayContent"); } catch (e) { content = null; }
    if (!content) { content = overlayEl("customOverlayContent"); }
    if (!content) { return; }
    var host = overlay.parentNode;
    if (!host || !host.classList || !host.classList.contains("customOverlayContainer")) {
      host = overlayEl("customOverlayContainer");
    }
    if (host) { host.setAttribute("data-mln-cheat", "1"); }
    overlay.setAttribute("data-mln-cheat", "1");
    content.setAttribute("data-mln-cheat", "1");
    var sig = content.childNodes.length + "|" + content.querySelectorAll("a").length +
      "|" + content.querySelectorAll("[data-mln-opt-grid]").length +
      "|" + content.querySelectorAll(".mln-ce-loc").length +
      "|" + (overlay.getAttribute("data-mln-ce-page") || "");
    if (state.cheatPanelSig === sig) { return; }
    layoutCheatContent(content, overlay.getAttribute("data-mln-ce-page") === "teleport");
    state.cheatPanelSig = content.childNodes.length + "|" + content.querySelectorAll("a").length +
      "|" + content.querySelectorAll("[data-mln-opt-grid]").length +
      "|" + content.querySelectorAll(".mln-ce-loc").length +
      "|" + (overlay.getAttribute("data-mln-ce-page") || "");
  }

  function normalizeCheatLayout() {
    var tabs = doc.getElementById("cheat_extended_options");
    var overlay = null;
    try { overlay = tabs ? tabs.closest("#customOverlay") : null; } catch (e) { overlay = null; }
    if (!overlay) { overlay = overlayEl("customOverlay"); }
    /* 同名节点不止一个时，优先挑真正标着 cheats 的那个。 */
    if (!isCheatPanelOverlay(overlay)) {
      var cheatEl = null;
      try { cheatEl = doc.querySelector('#customOverlay[data-overlay="cheats"]'); } catch (e) { cheatEl = null; }
      if (cheatEl) { overlay = cheatEl; }
    }
    if (!isCheatPanelOverlay(overlay)) {
      clearCheatPanelLayout();
    }
    if (!isCePanelActive(tabs, overlay)) {
      restoreCeStyle();
      state.ceReady = false;
      /* 没装 CE（或 CE 层被换掉）时也要给原版六页签排版：灯台的正文投影
         规则已经把选项撑成整行卡片，两列只在面板自带标记下生效。 */
      if (isCheatPanelOverlay(overlay)) {
        var plainOverlay = overlay;
        var plain = null;
        try { plain = plainOverlay.querySelector("#customOverlayContent"); } catch (e) { plain = null; }
        if (!plain) { plain = overlayEl("customOverlayContent"); }
        if (plainOverlay && plainOverlay.classList && plainOverlay.classList.contains("hidden")) {
          clearCheatPanelLayout();
          return;
        }
        if (!plainOverlay || plainOverlay.hidden) { return; }
        /* 传送页判定与 CE 分支一致，靠 #overlayTabs 的选中态。 */
        var bar = null;
        try { bar = plainOverlay.querySelector("#overlayTabs"); } catch (e) { bar = null; }
        var sel = findCeSelectedTab(bar);
        var label = sel ? (sel.textContent || "").trim() : "";
        if (label.indexOf("传送") >= 0 || /teleport/i.test(label)) {
          plainOverlay.setAttribute("data-mln-ce-page", "teleport");
        } else if (plainOverlay.getAttribute("data-mln-ce-page") === "teleport") {
          plainOverlay.removeAttribute("data-mln-ce-page");
        }
        applyCheatPanelLayout(plainOverlay);
      }
      return;
    }
    /* CE 面板可能挂在 options 浮层里（CE 自己接管那一页），
       所以这里不能再要求 data-overlay="cheats"；是否该清标记由上面的
       isCheatPanelOverlay 分支负责。 */
    rememberCeStyle();
    var content = overlayEl("customOverlayContent");
    /* 用属性而不是只靠 :has()：部分 Android WebView 会把整条 :has() 选择器
       判无效，容器全屏规则就会漏套到 CE 上。 */
    var ceHost = overlayEl("customOverlayContainer");
    if (ceHost) {
      ceHost.setAttribute("data-mln-ce-host", "1");
      state.ceHost = ceHost;
    }
    overlay.setAttribute("data-mln-ce", "1");
    /* 同一真值镜像到外壳：关闭键的兜底规则只认属性，不做后代 :has 扫描。 */
    overlay.setAttribute("data-mln-ce-content", "1");
    if (content) { content.setAttribute("data-mln-ce-content", "1"); }
    markCeOpen(true);
    /* 两列排版与 CE 让位是两件事：前者只要认得出是作弊面板就做。 */
    applyCheatPanelLayout(overlay);
    /* CE 只在面板结构真的变了才重排：换页签/开关/尺寸变化由 dirty 标记驱动，
       正文换页的十几次 apply 不再重复扫 300 个元素。 */
    if (state.ceReady && !state.ceDirty) { return; }
    state.perf.ceNorm++;
    /* 选中页签：CE 在自己的容器里，原版六页签在 #overlayTabs 里（tab-selected）。 */
    var panelTabs = tabs;
    if (!panelTabs && overlay) {
      try { panelTabs = overlay.querySelector("#overlayTabs"); } catch (e) { panelTabs = null; }
    }
    var selectedTab = findCeSelectedTab(panelTabs);
    var selectedLabel = selectedTab ? (selectedTab.textContent || "").trim() : "";
    var isTeleport = selectedLabel.indexOf("传送") >= 0;
    if (overlay) {
      if (isTeleport) {
        overlay.setAttribute("data-mln-ce-page", "teleport");
      } else if (overlay.getAttribute("data-mln-ce-page") === "teleport") {
        overlay.removeAttribute("data-mln-ce-page");
      }
    }
    /* 面板内容重排：成组选项两列、传送页地点两列。只在面板结构变化时跑一次。 */
    layoutCheatContent(content, isTeleport);
    state.ceReady = true;
    state.ceDirty = false;
    state.ceSig = ceStructureSig();
  }

  /* 从 MutationObserver 的新增节点里取候选链接；只处理这些节点，
     不再对整页 400+ 链接重跑 layoutShell。root 用于限定在某个 passage 内。 */
  function scopedNodes(roots, root, sel, onlyLinks) {
    var out = [];
    if (!roots || !roots.length) { return out; }
    function push(n) {
      if (!n || n.nodeType !== 1) { return; }
      if (onlyLinks && n.tagName !== "A") { return; }
      if (root && n !== root && !root.contains(n)) { return; }
      try { if (!n.matches || !n.matches(sel)) { return; } } catch (e) { return; }
      if (out.indexOf(n) < 0) { out.push(n); }
    }
    for (var i = 0; i < roots.length; i++) {
      var r = roots[i];
      if (!r || r.nodeType !== 1) { continue; }
      var base = r;
      /* 0.5.14 换 passage 时新增节点可能是 .passage 甚至 #passages 本体（祖先），
         它不是 shop 的后代；按「脏树含目标容器」放宽为扫描整个目标容器，
         否则商店首层分类图与链接在首拍漏配对后再也不补。 */
      if (root) {
        if (r === root || root.contains(r)) { base = r; }
        else if (r.contains && r.contains(root)) { base = root; }
        else { continue; }
      }
      push(base);
      if (base.querySelectorAll) {
        var list = base.querySelectorAll(sel);
        for (var j = 0; j < list.length; j++) { push(list[j]); }
      }
    }
    return out;
  }

  function scopedLinks(roots, root, sel) {
    return scopedNodes(roots, root, sel, true);
  }

  /* 0.5.14 的 #wardrobeMessage 即使没有消息也留着几十个空格，
     CSS :empty 匹配不到；按去空白后的文本写标记再隐藏。 */
  function markWardrobeMessage(root) {
    var boxes = root.querySelectorAll("#wardrobeMessage");
    for (var i = 0; i < boxes.length; i++) {
      var box = boxes[i];
      if (box.children.length === 0 && !(box.textContent || "").trim()) {
        box.setAttribute("data-ml-empty", "1");
      } else {
        box.removeAttribute("data-ml-empty");
      }
    }
  }

  function markPassages() {
    var passages = doc.getElementById("passages");
    if (!passages) { return; }
    var optionOn = state.settings.optOptions !== false;
    var dirty = state.packDirty && state.packDirty.length ? state.packDirty : null;

    /* 换 passage 后旧记录里的锚点已经脱文档，及时丢掉，避免长局里越攒越多。 */
    if (optionOn && state.brRestore && state.brRestore.length) {
      state.brRestore = state.brRestore.filter(function (rec) {
        return rec && rec.br && (
          (rec.anchor && rec.anchor.isConnected) ||
          (rec.afterEl && rec.afterEl.isConnected)
        );
      });
    }

    /* 稳定页：上一拍已经做完标记/分组，且没有新节点。这里不查选择器，
       直接退回；长列表页重复 apply 的固定扫描成本因此归零。 */
    if (optionOn && state.packStable && !dirty &&
        (!state.packAnchor || passages.contains(state.packAnchor))) {
      state.packChanged = false;
      return;
    }

    var shopPage = passages.querySelector("#clothingShop-div, #clothes-list");
    var wardrobeBits = passages.querySelector(".wardrobe-action, #listoutfits, #wardrobe");
    if (wardrobeBits) { markWardrobeMessage(passages); }
    markRadioRows(passages, dirty);
    markCharacterCreateMenu(passages, dirty);

    /* 只标记，不替换链接；CSS 依据 [data-ml-option] 区分正文选项与行内链接。
       商店分类链接不在此列，避免关掉「正文选项卡片」时误伤商店导航。
       有新增节点时只处理新增链接，旧链接的标记保持不动。 */
    var links = dirty ? scopedLinks(dirty, passages, LINK_MARK_SEL)
      : passages.querySelectorAll(LINK_MARK_SEL);
    for (var i = 0; i < links.length; i++) {
      var link = links[i];
      /* 面板里的链接不写正文标记：属性一旦写进面板，正文选项的整行卡片样式
         就会连带命中，六页签内容会变成一列大按钮。 */
      if (inOverlayHost(link)) { continue; }
      var inline = link.closest && link.closest("#clothingShop-div, .ml-shop-cat, #toyContainer, .shopBlock, .buy-button-inner, .food_ui, #itemList, #listContainer");
      setAttr(link, "data-ml-option", optionOn && !inline ? "1" : null);
    }
    if (!optionOn) {
      /* 结构型开关关闭：先补分隔行，再把 .ml-option-group 里的节点放回正文。
         顺序不能反：分隔行的记录锚点可能就落在这张组里（图标与链接之间的那根），
         组先拆掉锚点就脱文档了。插进组里的 <br> 会随 unpack 一起按序搬回去。 */
      restoreBreaks();
      unpackOptions();
      unpackWardrobeRows(passages);
      packWardrobeSort(passages);
      state.packStable = false;
      state.packDirty = null;
      if (shopPage) {
        markShopCats(passages, shopPage, dirty);
        markShopTools(passages, shopPage);
        tidyShopText(passages, shopPage, dirty);
        markEmptyDetails(passages, shopPage, dirty);
      }
      if (wardrobeBits) {
        tidySeparators(passages);
        markEmptyDetails(passages, wardrobeBits);
      }
      return;
    }
    if (shopPage) {
      /* 商店列表/分类是网格容器，pack 由 layoutShell 整页跳过；这里把商品区
         显式冻结（blocked），只对容器外的正文选项打包，避免 400+ 商品链接
         逐条付祖先 computed style，同时修好「商店页里和格威岚说话的选项
         图标露在卡外」。 */
      markShopCats(passages, shopPage, dirty);
      markShopTools(passages, shopPage);
      tidyShopText(passages, shopPage, dirty);
      markEmptyDetails(passages, shopPage, dirty);
      if (wardrobeBits) {
        tidySeparators(passages);
        packWardrobeRows(passages);
        packWardrobeSort(passages);
      }
      /* 只在真有「容器外的选项链接」时才进 pack：纯商品列表页（200+ 链接
         全在 #clothes-list 内）保持零成本。 */
      var outside = null;
      for (var oi = 0; oi < links.length; oi++) {
        if (!(shopPage.contains && shopPage.contains(links[oi]))) { outside = links[oi]; break; }
      }
      if (outside) {
        state.perf.packs++;
        packIconOptions(passages, dirty, shopPage);
      }
      state.packChanged = false;
      state.packStable = true;
      state.packDirty = null;
      if (!state.packAnchor || !passages.contains(state.packAnchor)) {
        state.packAnchor = links.length ? links[0] : null;
      }
      if (state.packObserver && state.packObserver.takeRecords) { state.packObserver.takeRecords(); }
      return;
    }
    if (wardrobeBits) {
      tidySeparators(passages);
      markEmptyDetails(passages, wardrobeBits);
      packWardrobeRows(passages);
      packWardrobeSort(passages);
    }
    collapseBreaks(passages, null);
    var before = passages.querySelectorAll(".ml-option-group").length;
    state.perf.packs++;
    packIconOptions(passages, dirty);
    var after = passages.querySelectorAll(".ml-option-group").length;
    state.packChanged = before !== after;
    state.packStable = true;
    state.packDirty = null;
    if (!state.packAnchor || !passages.contains(state.packAnchor)) {
      state.packAnchor = links.length ? links[0] : null;
    }
    /* 丢弃 pack 自己搬节点产生的观察记录；否则下一拍会把自己误判成“新节点”，
       再白跑一轮全页遍历。 */
    if (state.packObserver && state.packObserver.takeRecords) { state.packObserver.takeRecords(); }
  }

  function overlayKey(overlay) {
    var content = overlay.querySelector("#customOverlayContent");
    /* MEE 的「随身携带」页没有稳定 data-overlay，内容里自带 #titleCarriedclothes /
       衣物槽容器；按结构识别，避免依赖第三方模组去写 T.currentOverlay。 */
    if (content && content.querySelector("#titleCarriedclothes, .clothing-takeback-button-container")) {
      return "carriedclothes";
    }
    var key = (overlay.getAttribute("data-overlay") || "").trim();
    if (key) { return key; }
    var title = overlayEl("customOverlayTitle");
    var text = title ? (title.textContent || "").trim() : "";
    if (!text) { return "unknown"; }
    if (/options|选项|设置/i.test(text)) { return "options"; }
    if (/saves|存档|读档/i.test(text)) { return "saves"; }
    return "unknown";
  }

  function ceNodeVisible(el) {
    if (!el) { return false; }
    try { if (el.classList && el.classList.contains("hidden")) { return false; } } catch (e) { /* 继续按计算样式判 */ }
    try {
      var cs = window.getComputedStyle(el);
      if (cs && (cs.display === "none" || cs.visibility === "hidden")) { return false; }
    } catch (e) { /* 无样式环境时按存在判 */ }
    return true;
  }

  /* CE 的 overlay 不是普通原生弹层：它有自己的全屏容器、页签横滚和内容滚区。
     只要面板里出现这些结构，本包就不再搬 #customOverlayContainer，也不套
     全屏 fixed 规则，避免把 CE 的一级菜单滚区裁掉。
     关闭 CE 后旧节点可能以 hidden 形式留在 #customOverlay 里；只看存在会把
     后续存档/属性/社交也误判成 CE，把宿主留在 passage 的层叠上下文里。 */
  function overlayHasCe(overlay) {
    if (!overlay || typeof overlay.querySelector !== "function") { return false; }
    if (isOriginalCheatOverlay(overlay)) { return false; }
    var nodes = overlay.querySelectorAll("#cheat_extended_options, #CE_settingsDiv, .CEtab, .CEbuttonBar, .CEDISPLAY, #mce-root");
    for (var i = 0; i < nodes.length; i++) {
      if (ceNodeVisible(nodes[i])) { return true; }
    }
    /* 纯原版多出的「模组作弊 / 生育扩展作弊」页签不是 CE；只有 CE 节点曾经出现过、
       同一轮打开里又暂时被换走时，才用扩展页签兜底。 */
    if (hasExtendedCheatTabs(overlay) && overlay.getAttribute("data-mln-ce-seen") === "1") { return true; }
    return false;
  }

  function openPanel() {
    try {
      if (window.MapleLantern && typeof window.MapleLantern.open === "function") {
        window.MapleLantern.open();
      }
    } catch (e) { /* 面板未就绪时保持原界面 */ }
  }

  /* 第三方模组的设置页会复用 #customOverlayContent。它们不是「选项主菜单」，
     不能把「灯台」入口插进它们的控件流；否则 Dynamicest 的「极致动态」页与
     前景背景的「DecoMod」页都会被多塞一个按钮，挤动它们的布局。 */
  function thirdPartyOverlay(overlay) {
    if (!overlay) { return ""; }
    var content = overlay.querySelector("#customOverlayContent");
    if (!content) { return ""; }
    if (content.querySelector("#decoImageSelector, #decoImagePreset, #decoAutoBgSettings")) {
      return "decorations";
    }
    if (content.querySelector("img[src*='img/dynamicest'], .dynamicest-settings-title")) {
      return "dynamicest";
    }
    var heading = content.querySelector("h3");
    if (heading && /极致动态/.test(heading.textContent || "")) { return "dynamicest"; }
    return "";
  }

  function markThirdPartyOverlay(overlay) {
    var kind = thirdPartyOverlay(overlay);
    var content = overlay && overlay.querySelector("#customOverlayContent");
    if (kind) {
      setAttr(overlay, "data-ml-thirdparty", kind);
      if (content) { setAttr(content, "data-ml-thirdparty", kind); }
    } else {
      if (overlay) { overlay.removeAttribute("data-ml-thirdparty"); }
      if (content) { content.removeAttribute("data-ml-thirdparty"); }
    }
    return kind;
  }

  /* 第三方设置页现在也要插入口：入口是面板入口，不是第三方控件的一部分。
     默认不套原生卡片（见 apply 的 thirdPartyNative 判定），避免一打开就改别人的布局。 */
  function addEntry(overlay) {
    if (!overlay || overlay.classList.contains("hidden")) { return; }
    var text = C.strings(state.lang)["native.entry"];
    var hint = C.strings(state.lang)["native.entryHint"];
    var existing = overlay.querySelector('[data-ml-entry="panel"]');
    if (existing) {
      existing.textContent = text;
      existing.setAttribute("title", hint);
      state.entry = existing;
      return;
    }
    var body = overlayEl("customOverlayContent");
    if (!body) { return; }
    var wrap = doc.createElement("div");
    wrap.className = "ml-native-entry-wrap";
    var btn = doc.createElement("button");
    btn.type = "button";
    btn.className = "ml-native-entry";
    btn.setAttribute("data-ml-entry", "panel");
    btn.setAttribute("title", hint);
    btn.textContent = text;
    btn.addEventListener("click", openPanel);
    wrap.appendChild(btn);
    body.insertBefore(wrap, body.firstChild);
    state.entry = btn;
  }

  /* 「灯台」入口属于面板本身，不属于原生卡片层。关闭原生卡片后入口必须留下，
     否则玩家关掉面板就再也进不来。只在销毁时移除。 */
  function removeEntry() {
    var entries = doc.querySelectorAll('[data-ml-entry="panel"]');
    for (var i = 0; i < entries.length; i++) {
      var wrap = entries[i].parentNode;
      if (wrap && wrap.parentNode) { wrap.parentNode.removeChild(wrap); }
    }
    state.entry = null;
  }

  function markEntry() {
    var overlay = overlayEl("customOverlay");
    if (!overlay || overlay.classList.contains("hidden")) { return; }
    if (overlayKey(overlay) !== "options") { return; }
    addEntry(overlay);
  }

  function markFeatsIntro() {
    var body = overlayEl("customOverlayContent");
    if (!body || !body.querySelector("#featTypes")) { return false; }
    if (body.querySelector("[data-ml-feats-intro]")) { return true; }
    var stop = body.querySelector("#featTypes");
    var node = body.firstChild;
    var found = null;
    while (node) {
      if (node.nodeType === 1 && node.id === "featTypes") { found = node; break; }
      if (node.nodeType === 3 && /Filter by/i.test(node.nodeValue || "")) { found = node; break; }
      node = node.nextSibling;
    }
    if (!found) { found = stop; }
    var wrap = doc.createElement("div");
    wrap.className = "ml-native-feats-intro";
    wrap.setAttribute("data-ml-feats-intro", "1");
    var first = body.firstChild;
    while (first && first !== found) {
      var next = first.nextSibling;
      wrap.appendChild(first);
      first = next;
    }
    if (!wrap.firstChild) { return false; }
    body.insertBefore(wrap, found);
    return true;
  }

  function armFeatsIntro() {
    if (state.featsTimer) { clearTimeout(state.featsTimer); state.featsTimer = null; }
    var tries = 0;
    var run = function () {
      state.featsTimer = null;
      if (state.disposed) { return; }
      if (state.nativeOn && markFeatsIntro()) { return; }
      tries++;
      if (tries < 15) { state.featsTimer = setTimeout(run, 150); }
    };
    run();
  }

  function restoreFeatsIntro() {
    var wrap = doc.querySelector("[data-ml-feats-intro]");
    if (!wrap || !wrap.parentNode) { return; }
    while (wrap.firstChild) { wrap.parentNode.insertBefore(wrap.firstChild, wrap); }
    wrap.parentNode.removeChild(wrap);
  }

  /* Statistics 的折叠体是「标签: 值 <br>」纯文本流，拆成两栏行便于扫读。 */
  function alignStatRows(root) {
    var bodies = root.querySelectorAll("#customOverlayContent .foldoutBody");
    for (var b = 0; b < bodies.length; b++) {
      var body = bodies[b];
      if (body.getAttribute("data-ml-stat-rows") === "1") { continue; }
      var nodes = Array.prototype.slice.call(body.childNodes);
      var lines = [];
      var line = [];
      for (var n = 0; n < nodes.length; n++) {
        var node = nodes[n];
        if (node.nodeType === 1 && node.tagName === "BR") {
          if (line.length) { lines.push(line); line = []; }
          continue;
        }
        line.push(node);
      }
      if (line.length) { lines.push(line); }

      state.statRestore.push({ body: body, kids: nodes });
      var rows = doc.createElement("div");
      rows.className = "ml-stat-rows";
      for (var l = 0; l < lines.length; l++) {
        var parts = lines[l];
        var textNode = null;
        var colon = -1;
        for (var p = 0; p < parts.length; p++) {
          if (parts[p].nodeType === 3) {
            var idx = (parts[p].nodeValue || "").indexOf(":");
            if (idx > 0) { textNode = parts[p]; colon = idx; break; }
          }
        }
        var row = doc.createElement("div");
        if (!textNode) {
          if (!parts.some(function (x) { return (x.textContent || "").trim(); })) { continue; }
          row.className = "ml-stat-note";
          for (var q = 0; q < parts.length; q++) { row.appendChild(parts[q]); }
          rows.appendChild(row);
          continue;
        }
        var label = doc.createElement("span");
        label.className = "ml-stat-label";
        label.textContent = textNode.nodeValue.slice(0, colon).trim();
        var value = doc.createElement("span");
        value.className = "ml-stat-value";
        for (var r = 0; r < parts.length; r++) {
          if (parts[r] === textNode) {
            var rest = textNode.nodeValue.slice(colon + 1).replace(/^\s+/, "");
            if (rest) { value.appendChild(doc.createTextNode(rest)); }
          } else {
            value.appendChild(parts[r]);
          }
        }
        row.className = "ml-stat-row";
        row.appendChild(label);
        row.appendChild(value);
        rows.appendChild(row);
      }
      while (body.firstChild) { body.removeChild(body.firstChild); }
      body.appendChild(rows);
      body.setAttribute("data-ml-stat-rows", "1");
    }
  }

  function restoreStatRows() {
    var recs = state.statRestore;
    if (!recs || !recs.length) { return; }
    for (var i = 0; i < recs.length; i++) {
      var rec = recs[i];
      if (!rec.body || !rec.body.parentNode) { continue; }
      while (rec.body.firstChild) { rec.body.removeChild(rec.body.firstChild); }
      for (var k = 0; k < rec.kids.length; k++) { rec.body.appendChild(rec.kids[k]); }
      rec.body.removeAttribute("data-ml-stat-rows");
    }
    state.statRestore = [];
  }

  /* 空存档槽在原版里仍保留两个 &nbsp; 详情行和一行按钮，卡片化后会留下
     一整块空白。只读地标出空槽，由 CSS 压成单行；不碰任何按钮与存档数据。 */
  function markSaveRows() {
    /* 存档页不一定存在；先按 id 取容器，再只查容器内部。
       旧实现每次 apply 都对整个 31k 节点文档跑双 id 选择器，
       在商店长列表页单次约 4.6ms，且一行存档都没有。 */
    var ids = ["saves-list-container", "savesListContainer"];
    for (var c = 0; c < ids.length; c++) {
      var container = doc.getElementById(ids[c]);
      if (!container) { continue; }
      var rows = container.querySelectorAll(".savesListRow");
      for (var i = 0; i < rows.length; i++) {
        var row = rows[i];
        var nameNode = row.querySelector(".saveName");
        var detailNode = row.querySelector(".saveDetails");
        var name = nameNode ? (nameNode.textContent || "").replace(/\u00a0/g, " ").trim() : "";
        var details = detailNode ? (detailNode.textContent || "").replace(/\u00a0/g, " ").trim() : "";
        if (!name && !details) { row.setAttribute("data-ml-save-empty", "1"); }
        else { row.removeAttribute("data-ml-save-empty"); }
      }
    }
  }

  /* 只撤灯台自己打的硬隐藏标记；原生写的内联 display 一律不动。 */
  function clearHardHidden() {
    /* 1.9.11：不再跳过还带 .hidden 的节点。带 .hidden 时撤掉内联 display 也仍然
       隐藏（CSS 里有 #customOverlay.hidden/:container.hidden 的 !important），
       而跳过会让「兜底关层后重开」停在 display:none 上，正好是「打不开」。
       同时按 id 取全部节点，重复 id 的残留也能一起恢复。 */
    var nodes = overlayNodes();
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || el.getAttribute("data-mln-hard-hidden") !== "1") { continue; }
      try { el.style.removeProperty("display"); } catch (e) { /* ignore */ }
      el.removeAttribute("data-mln-hard-hidden");
    }
  }

  function markOverlay() {
    clearHardHidden();
    var overlay = overlayEl("customOverlay");
    if (!overlay) { return; }
    /* 弹层重新开着就代表这一次关闭已经结束，旧的失败原因不该留到下一轮。 */
    if (!overlay.classList.contains("hidden")) { state.closeError = null; }
    var key = overlayKey(overlay);
    setAttr(overlay, "data-ml-overlay", key);
    /* CE 标记只对真正的 CE 面板有效。模组作弊页被原版属性/社交页接管后，
       若 data-mln-ce 还留着，:not([data-mln-ce="1"]) 那批外壳与关闭键规则会
       整段失效：✕ 塌成 0 高被内容盖住，弹层就退不出去（1.8.12 真机反馈）。
       这里每拍按真实内容清一次，不依赖 CE 归一化那条路径有没有跑到。 */
    if (overlay.getAttribute("data-mln-ce") === "1" && !overlayHasCe(overlay)) {
      restoreCeStyle();
    }
    /* 灯台把 #customOverlayContainer 撑成全屏；MEE 随身衣物页需要左侧
       #ui-bar 的衣物图标继续可点，由 CSS 按宿主容器标记只在这一页放行
       指针事件。标记跟着当前叠层走，切页即更新，不依赖 :has()。 */
    var host = overlayEl("customOverlayContainer");
    if (host) { setAttr(host, "data-ml-overlay-host", key); }
    /* 旧包/CE 残留会让宿主暂时留在 passage 里，此时 fixed 弹层被侧栏的层叠
       上下文压住，手机上左侧 Close 会被侧栏截走。正常路径已把宿主抬到 body；
       这里只对「确实还在 passage 且弹层可见」的情况关掉侧栏指针事件，保证
       关闭键还能点到，不改动 MEE 随身衣物页。 */
    var covered = !overlay.classList.contains("hidden") && host &&
      host.parentElement !== doc.body && key !== "carriedclothes";
    setAttr(doc.documentElement, "data-ml-overlay-covered", covered ? "1" : null);
    /* 1.4.13 实测：本版游戏的 overlayReplace 把 T.currentOverlay 写成 T.key，
       实际是 undefined，MEE 的 clothingCaptionButtonClick 会走「脱衣」而不是
       「放进随身衣物」。这里按已识别的结构把临时状态补回正确值；关闭仍由
       closeOverlay() delete，非随身页时也清掉旧值，避免后续叠层误判。 */
    if (key === "carriedclothes" && !overlay.classList.contains("hidden")) {
      try { if (window.T && window.T.currentOverlay !== key) { window.T.currentOverlay = key; } }
      catch (e) { /* 临时变量不可写时保持原界面，不阻断渲染 */ }
    } else if (key !== "carriedclothes" && window.T && window.T.currentOverlay === "carriedclothes") {
      /* 从随身衣物页直接换到其他页时，清掉本层补写的临时值，避免后续叠层误判。 */
      try { delete window.T.currentOverlay; } catch (e) { /* 同上 */ }
    }
    markThirdPartyOverlay(overlay);
    if (key === "options") { addEntry(overlay); }
    if (key === "gameFeats") { armFeatsIntro(); }
    if (key === "statistics") { alignStatRows(overlay); }
  }

  function markDialog() {
    var dialog = doc.getElementById("ui-dialog");
    if (dialog) { setAttr(dialog, "data-ml-dialog", "1"); }
  }

  /* --------------------------------------------------------- 应用 / 调度 */

  /* 弹层相关 id 一律按树序取第一个（querySelector），不用 getElementById：
     jsdom 24（云电脑测试环境）的 getElementById 缓存不随 innerHTML 换代更新，
     新旧宿主同 id 并存时会一直返回 body 末尾的旧壳，把测试结果带偏。真实
     浏览器里 getElementById 本就返回树序第一个，与这里等价。 */
  function overlayEl(id) {
    try {
      var el = doc.querySelector("#" + id);
      if (el) { return el; }
    } catch (e) { /* 选择器异常时退回 getElementById */ }
    return doc.getElementById(id);
  }

  /* body 上只该留一份宿主：换 passage 后 SugarCube 的 PassageFooter 会在新
     passage 里再生成一份同 id 的 #customOverlayContainer，被它顶掉的前一份
     还挂在 body 里成了空壳——不清就随换页无限累积（实测 0.5.14.4 翻 4 页
     body 上 5 份），getElementById 还总拿到排最前的旧壳。 */
  function purgeOverlayHosts(keep) {
    var list = null;
    try { list = doc.querySelectorAll("body > #customOverlayContainer"); } catch (e) { list = null; }
    if (!list) { return; }
    for (var i = list.length - 1; i >= 0; i--) {
      if (list[i] !== keep && list[i].parentNode) { list[i].parentNode.removeChild(list[i]); }
    }
  }

  function liftOverlay() {
    var container = overlayEl("customOverlayContainer");
    if (!container) { return; }
    /* 「原生弹层/属性卡」只管换不换皮，不管宿主放哪：关掉它也把宿主留在
       body。退回 passage 会被 passage 上 z-index:1 的边饰层叠上下文锁住，
       fixed 弹层压到侧栏 z-index:30 之下——卡片开着时侧栏看得见却点不动
       （2026-12-19 反馈）。1.8.1 的注释本就是这个原因，1.9.0 改回 passage
       后重新踩中，这里恢复成「只撤换皮、不撤宿主位置」。 */
    /* CE 依赖它原本所在的 #passages 子树定位；搬去 body 再取消本包容器样式
       会把一级菜单裁成不可滚动。CE 打开时先还原，关闭后下一拍再搬。 */
    if (overlayHasCe(overlayEl("customOverlay"))) { restoreOverlay(); return; }
    if (container.parentNode === doc.body) { purgeOverlayHosts(container); return; }
    state.overlayHome = { parent: container.parentNode, next: container.nextSibling };
    purgeOverlayHosts(container);
    doc.body.appendChild(container);
  }

  function restoreOverlay() {
    var container = overlayEl("customOverlayContainer");
    if (!container || !state.overlayHome) { return; }
    var home = state.overlayHome;
    state.overlayHome = null;
    /* 旧宿主可能已随 passage 换代脱离文档：别把容器搬进死树，留在原地。 */
    if (!home.parent || !doc.contains(home.parent)) { return; }
    home.parent.insertBefore(container, home.next && home.next.parentNode === home.parent ? home.next : null);
  }

  function fitSidebarLabels() {
    /* 原版把 8 个入口拆成「整行 2 个 + 每组 2 个半宽」；半宽档只有 59px，
       JOURNAL / OPTIONS 会退成省略号。这里按实测宽度把字号收到 9.5px。 */
    var list = doc.querySelectorAll("#overlayButtons button");
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      /* 已收过字号就不重复写；设置值相同也会让浏览器重新计算样式。 */
      if (b.getAttribute("data-ml-label") === "1" &&
          b.style.getPropertyValue("font-size") === "10px" &&
          b.style.getPropertyValue("letter-spacing") === "-0.02em") {
        state.perf.writesSaved += 2;
        continue;
      }
      if (!b.getAttribute("data-ml-label")) {
        b.setAttribute("data-ml-label", "1");
        b.setAttribute("data-ml-label-size", b.style.fontSize || "");
        b.setAttribute("data-ml-label-spacing", b.style.letterSpacing || "");
      }
      b.style.setProperty("font-size", "10px", "important");
      b.style.setProperty("letter-spacing", "-0.02em", "important");
      state.perf.writes += 2;
    }
  }

  /* 侧栏字号是「侧栏按钮卡片」模块的副作用：关闭该模块时必须还原，
     不能靠整层 clearMarks 才恢复，否则开关切换要先退回原生层再回来。 */
  function restoreSidebarLabels() {
    var labels = doc.querySelectorAll("[data-ml-label]");
    for (var k = 0; k < labels.length; k++) {
      labels[k].removeAttribute("data-ml-label");
      if (labels[k].getAttribute("data-ml-label-size")) { labels[k].style.fontSize = labels[k].getAttribute("data-ml-label-size"); }
      else { labels[k].style.removeProperty("font-size"); }
      if (labels[k].getAttribute("data-ml-label-spacing")) { labels[k].style.letterSpacing = labels[k].getAttribute("data-ml-label-spacing"); }
      else { labels[k].style.removeProperty("letter-spacing"); }
      labels[k].removeAttribute("data-ml-label-size");
      labels[k].removeAttribute("data-ml-label-spacing");
    }
  }

  function clearMarks() {
    restoreFeatsIntro();
    /* 整层原生样式关闭/实例销毁也要走和「正文选项卡片」关闭相同的还原顺序：
       先把分隔行插回锚点，再拆组搬节点。 */
    restoreBreaks();
    restoreStatsMerge();
    restoreShopTools();
    restoreStatRows();
    unpackOptions();
    unpackWardrobeRows(doc);
    unpackWardrobeSort(doc);
    setModuleAttrs(null);
    doc.documentElement.style.removeProperty("--ml-caption-top");
    clearCombatNextMarks(null);
    clearDailyQuick();
    removeQuickToast();
    state.nextTarget = null;
    state.nextDrag = null;
    state.nextSuppressEl = null;
    state.nextSuppressUntil = 0;
    state.quickPageKey = null;
    state.quickHiddenKey = null;
    state.quickClosed = [];
    var marked = doc.querySelectorAll("[data-ml-chip], [data-ml-stat-card], [data-ml-option], [data-ml-statmeters], [data-mln-meter-row], [data-ml-dialog], [data-ml-overlay], [data-ml-save-empty], [data-ml-thirdparty], [data-ml-money-base]");
    for (var i = 0; i < marked.length; i++) {
      var baseMoney = marked[i].getAttribute("data-ml-money-base");
      if (baseMoney) { marked[i].textContent = baseMoney; }
      marked[i].removeAttribute("data-ml-chip");
      marked[i].removeAttribute("data-ml-stat-card");
      marked[i].removeAttribute("data-ml-stat-key");
      marked[i].removeAttribute("data-ml-value");
      marked[i].removeAttribute("data-ml-current");
      marked[i].removeAttribute("data-ml-percent");
      marked[i].removeAttribute("data-ml-total");
      marked[i].removeAttribute("data-ml-readout");
      marked[i].removeAttribute("data-ml-option");
      marked[i].removeAttribute("data-ml-statmeters");
      marked[i].removeAttribute("data-mln-meter-row");
      marked[i].removeAttribute("data-ml-dialog");
      marked[i].removeAttribute("data-ml-overlay");
      marked[i].removeAttribute("data-ml-thirdparty");
      marked[i].removeAttribute("data-ml-save-empty");
      marked[i].removeAttribute("data-ml-money-base");
    }
    var railStats = doc.querySelectorAll("#mobileStats .stat");
    for (var r = 0; r < railStats.length; r++) {
      railStats[r].removeAttribute("data-ml-rail-key");
      railStats[r].removeAttribute("data-ml-rail-pct");
      railStats[r].style.removeProperty("--ml-rail-pct");
    }
    var radioAttrs = ["row", "cell", "col", "grid", "wide", "fullrow", "checked"].map(function (n) { return "data-ml-radio-" + n; });
    var radios = doc.querySelectorAll(radioAttrs.map(function (a) { return "[" + a + "]"; }).join(","));
    for (var ri = 0; ri < radios.length; ri++) {
      for (var ai = 0; ai < radioAttrs.length; ai++) { radios[ri].removeAttribute(radioAttrs[ai]); }
    }
    restoreSidebarLabels();
  }

  /* 把 body zoom 后的「本地视口」写进根节点，供原生弹层 / 自定义面板
     在 120% 以上收住 width/height，避免 100vw 被二次放大后溢出。 */
  function publishViewport() {
    var root = doc.documentElement;
    if (!root) { return; }
    var vp = C.viewportSize(doc);
    state.zoom = vp.zoom;
    root.style.setProperty("--ml-vw", Math.round(vp.width) + "px");
    root.style.setProperty("--ml-vh", Math.round(vp.height) + "px");
    root.style.setProperty("--ml-zoom", String(vp.zoom));
  }

  function apply() {
    if (state.disposed || !state.mounted) { return; }
    state.perf.applies++;
    publishViewport();
    state.settings = readSettings();
    var nextLang = C.pickLang(state.settings.lang, navigator.language || "zh");
    if (nextLang !== state.lang) { state.packStable = false; }
    state.lang = nextLang;
    state.host = hostEnabled();
    /* 独立外观层不能因为检测到 DoLGameUI 就把自己关掉：
       面板里的「原生卡片」开关是玩家对本包的明确指令，宿主的全局按钮/
       字号规则可以被本层选择器覆盖，但“整层不挂”无法由 CSS 挽回。
       1.1.6 及以前在 Android 上正是因此出现“面板是 1.1.6、正文却退回
       宿主原生卡片”的分裂状态。 */
    var on = state.settings.native !== false;
    var wasOn = state.nativeOn;
    /* 第三方美化页复用同一层 #customOverlayContent。只有确实检测到第三方美化页
       且它当前可见时才让位；没有检测到时按 native 开关立即挂载，不受第三方开关影响。
       让位时默认只插入口，不把灯台的卡片样式套到别人的设置页；玩家可显式启用。
       收起后原生层必须恢复。 */
    var overlay = overlayEl("customOverlay");
    var third = thirdPartyOverlay(overlay);
    var skipThird = !!third && state.settings.thirdPartyNative !== true && nativeLayerVisible(overlay);
    var effective = on && !skipThird;
    if (state.nativeOn !== effective) { state.ceDirty = true; state.ceReady = false; }
    state.nativeOn = effective;
    setRoot(effective);
    setModuleAttrs(effective ? state.settings : null);
    watchSidebar();
    syncSidebar();
    if (!effective) {
      /* 只有从「开」切到「关」才需要清一次全页打标；关闭状态下每拍再扫
         39k 节点只会白付成本。初始 nativeOn=false 时页面本来就没有标记。 */
      if (wasOn) { clearMarks(); }
      state.packStable = false;
      state.packDirty = null;
      /* 入口是面板入口，不是原生样式的一部分；关原生卡片或第三方页让位时仍要能进来。 */
      markThirdPartyOverlay(overlay);
      if (overlay) { setAttr(overlay, "data-ml-overlay", overlayKey(overlay)); }
      markEntry();
      return;
    }
    /* 关闭「原生弹层/属性卡」只撤销这套换皮，不把宿主退回 passage：
       passage 上的边饰 z-index:1 会形成层叠上下文，把 fixed 弹层锁在
       侧栏 z-index:30 之下。CE 场景由 liftOverlay 内部单独让位。 */
    liftOverlay();
    markCaptionAnchor();
    markStats();
    markStatmeters();
    markRailMeters();
    markPassages();
    markCombatNext();
    markDailyQuick();
    markOverlay();
    markSaveRows();
    if (state.settings.optSidebar === false) { restoreSidebarLabels(); } else { fitSidebarLabels(); }
    markDialog();
    normalizeCheatLayout();
    watchOverlay();
  }

  function schedule() {
    if (state.disposed || state.pending) { return; }
    /* closeOverlay 由游戏脚本定义，可能晚于本模组 bind；每拍做一次幂等检查即可接管。 */
    installCloseOverlayGuard();
    state.pending = true;
    var run = function () {
      state.pending = false;
      apply();
    };
    if (typeof window.requestAnimationFrame === "function") { window.requestAnimationFrame(run); }
    else { setTimeout(run, 0); }
  }

  function later(ms, fn) {
    if (state.disposed || typeof fn !== "function") { return; }
    if (!state.lateTimers) { state.lateTimers = []; }
    var handle = setTimeout(function () {
      var i = state.lateTimers.indexOf(handle);
      if (i >= 0) { state.lateTimers.splice(i, 1); }
      if (state.disposed) { return; }
      fn();
    }, ms);
    state.lateTimers.push(handle);
  }

  function clearLateTimers() {
    if (!state.lateTimers) { return; }
    for (var i = 0; i < state.lateTimers.length; i++) { clearTimeout(state.lateTimers[i]); }
    state.lateTimers = [];
  }

  /* 正文换页后补扫：只保留“立即 + 140ms”两拍，之后由自适应补扫接管
     （600ms 起、700ms 一拍、连续两拍无变化即停）。原来另外固定 480/1200/
     2400ms 三拍与补扫时间点重叠，稳定页会白跑多次全量 apply。 */
  function onPassage() {
    state.stableTicks = 0;
    state.packStable = false;
    state.packDirty = null;
    state.zoom = zoomFactor();
    schedule();
    later(140, schedule);
    if (state.sweep) { clearTimeout(state.sweep); }
    var ticks = 0;
    var sweepOnce = function () {
      state.sweep = null;
      if (state.disposed) { return; }
      state.perf.sweeps++;
      schedule();
      ticks++;
      /* 两次稳定判据：600ms 这一拍先跑完 apply（rAF），下一拍再读 packChanged。
         连续两拍没有新组/新图标就停；有新节点时 observer 会重新排程。 */
      if (state.packChanged) { state.stableTicks = 0; }
      else { state.stableTicks++; }
      if (state.stableTicks < 2 && ticks < 8) { state.sweep = setTimeout(sweepOnce, 700); }
    };
    state.sweep = setTimeout(sweepOnce, 600);
  }

  function watchPassages() {
    if (state.packObserver || typeof window.MutationObserver !== "function") { return; }
    var host = doc.getElementById("passages");
    if (!host) { return; }
    var relevant = function (node) {
      if (!node || node.nodeType !== 1) { return false; }
      try {
        if (node.matches && node.matches("a.link-internal, a.macro-link, img.icon, .icon, .icon-container, br, label, input, .Control")) { return true; }
        /* 纯文本包裹没有后代元素，不必为它跑一次 querySelector。 */
        if (!node.firstElementChild) { return false; }
        if (node.querySelector && node.querySelector("a.link-internal, a.macro-link, img.icon, .icon, .icon-container, br, label, input, .Control")) { return true; }
      } catch (e) { /* 选择器不支持时按无关处理 */ }
      return false;
    };
    state.packObserver = new window.MutationObserver(function (records) {
      if (state.disposed || !state.nativeOn) { return; }
      var hit = false;
      var dirty = [];
      for (var r = 0; r < records.length; r++) {
        var rec = records[r];
        var target = rec.target;
        if (target && target.nodeType === 1 && target.closest &&
            target.closest(".ml-option-group")) { continue; }
        if (rec.addedNodes) {
          for (var a = 0; a < rec.addedNodes.length; a++) {
            if (relevant(rec.addedNodes[a])) {
              hit = true;
              if (dirty.indexOf(rec.addedNodes[a]) < 0) { dirty.push(rec.addedNodes[a]); }
            }
          }
        }
        if (rec.removedNodes) {
          for (var d = 0; d < rec.removedNodes.length; d++) {
            if (relevant(rec.removedNodes[d])) { hit = true; }
          }
        }
      }
      if (!hit) { return; }
      if (dirty.length) {
        if (!state.packDirty) { state.packDirty = []; }
        for (var k = 0; k < dirty.length; k++) {
          if (state.packDirty.indexOf(dirty[k]) < 0) { state.packDirty.push(dirty[k]); }
        }
      }
      state.packStable = false;
      if (state.packTimer) { clearTimeout(state.packTimer); }
      state.packTimer = setTimeout(schedule, 120);
    });
    state.packObserver.observe(host, { childList: true, subtree: true });
  }

  /* 侧栏开合不只走 #ui-bar-toggle：游戏左滑收起调用 UIBar.stow()，部分宿主
     也会直接改 #ui-bar 的 class/style。这里盯住侧栏自身的状态变化，收起/展开
     当帧就重算 data-ml-sidebar-open，避免正文继续被抽屉态隐藏。
     迟 320ms 再补一次，覆盖带过渡的宿主；展开后不会被误清。 */
  function watchSidebar() {
    var bar = doc.getElementById("ui-bar");
    if (!bar) { return; }
    if (state.sidebarObserver && state.sidebarBar === bar) { return; }
    if (state.sidebarObserver) {
      state.sidebarObserver.disconnect();
      state.sidebarObserver = null;
    }
    state.sidebarBar = bar;
    state.sidebarOpen = false;
    if (typeof window.MutationObserver !== "function") { return; }
    state.sidebarObserver = new window.MutationObserver(function () {
      if (state.disposed) { return; }
      syncSidebar();
      if (state.sidebarTimer) { clearTimeout(state.sidebarTimer); }
      state.sidebarTimer = setTimeout(function () {
        state.sidebarTimer = null;
        if (!state.disposed) { syncSidebar(); }
      }, 320);
    });
    state.sidebarObserver.observe(bar, {
      attributes: true,
      attributeFilter: ["class", "style", "hidden", "aria-hidden"]
    });
  }

  function onClick(e) {
    var t = e && e.target;
    if (!t) { return; }
    /* 侧栏开合不只由真实开合按钮改变：左滑/宿主收起由 watchSidebar 的
       MutationObserver 接管；这里保留按钮点击的快照，覆盖过渡结束。 */
    if (t.closest && t.closest("#ui-bar-toggle")) {
      later(0, syncSidebar);
      later(160, syncSidebar);
    }
    /* 只对可能改变弹层/侧栏/正文的点击做一次合并重扫；不在滚动或输入时跑。 */
    var inBar = !!(t.closest && (t.closest("#overlayButtons") || t.closest("#menu") || t.closest("#customOverlay")));
    /* 只在会异步换 DOM 的内层页点选后补扫；普通正文推进由 passageend 负责。 */
    var inInner = !!(t.closest && t.closest("#clothingShop-div, #clothes-list, #wardrobe"));
    /* extendStats() 用 <<replace #stats>> 整体重建这块；不在点击后补扫，
       新生成的金额/时间/日期就没有 data-ml-chip，四格会退回自动排布。 */
    var inStats = !!(t.closest && t.closest("#stats"));
    if (inStats) {
      schedule();
      later(180, schedule);
    }
    if (inBar) {
      schedule();
      later(150, schedule);
      if (t.closest && t.closest("#overlayButtons")) { armFeatsIntro(); }
      /* 原生菜单是点击打开的；点击后再读一次实际几何，比只等观察器可靠。
         从原生「灯台」入口反开浮卡时跳过，避免刚开就关。 */
      if (!(t.closest && t.closest("[data-ml-entry]"))) {
        later(80, function () {
          var ov = overlayEl("customOverlay");
          var root = doc.getElementById("ml-root");
          if (!ov || !root || root.getAttribute("data-open") !== "1") { return; }
          if (nativeLayerVisible(ov)) {
            try { if (window.MapleLantern && typeof window.MapleLantern.close === "function") { window.MapleLantern.close(); } } catch (e) { /* ignore */ }
          }
        });
      }
    } else if (inInner) {
      /* 商店/衣柜的内层页会在点击后异步换 DOM；只保留一拍 150ms 防抖，
         不再“立即 + 150ms”连跑两次全量 apply。 */
      if (state.innerTimer) { clearTimeout(state.innerTimer); }
      state.innerTimer = setTimeout(function () {
        state.innerTimer = null;
        if (!state.disposed) { schedule(); }
      }, 150);
    }
  }

  /* 侧栏抽屉语义不能靠 class 猜：有些页面/宿主把 #ui-bar 直接 display:none，
     没有 .stowed；只按 class 判会把正文误隐藏。这里读真实几何 + 计算样式，
     只在实际可见且未收起时挂 data-ml-sidebar-open，CSS 再据此隐藏正文。 */
  function syncSidebar() {
    var bar = doc.getElementById("ui-bar");
    var root = doc.documentElement;
    var geo = function () { return bar ? bar.getBoundingClientRect() : null; };
    var open = false;
    if (bar) {
      var cs = null;
      try { cs = window.getComputedStyle(bar); } catch (e) { cs = null; }
      /* class 收起、宿主 display:none、样式层不可见，这三种都直接否定，
         不读布局；只有真要判定「是不是在屏内」时才量。 */
      if (cs && !bar.classList.contains("stowed") &&
          cs.display !== "none" && cs.visibility !== "hidden" &&
          parseFloat(cs.opacity) !== 0) {
        if (state.sidebarOpen) {
          /* 已确认展开就沿用上次结论：过渡期间每拍重读几何会强制同步布局，
             正文跟着一帧一帧重排，打开侧栏时的抖动就是这么来的。 */
          open = true;
        } else {
          var r = geo();
          open = r.width > 4 && r.height > 4 && r.right > 1 && r.left < window.innerWidth;
        }
      }
    }
    state.sidebarOpen = open;
    var want = open ? "1" : null;
    if (root.getAttribute("data-ml-sidebar-open") !== want) {
      if (want) { root.setAttribute("data-ml-sidebar-open", want); }
      else { root.removeAttribute("data-ml-sidebar-open"); }
    }
  }

  function onResize(immediate) {
    if (state.disposed) { return; }
    state.ceDirty = true;
    if (immediate === true) {
      state.sidebarOpen = false;
      syncSidebar();
      schedule();
      return;
    }
    if (state.resizeTimer) { clearTimeout(state.resizeTimer); }
    state.resizeTimer = setTimeout(function () {
      state.resizeTimer = null;
      if (state.disposed) { return; }
      state.zoom = zoomFactor();
      state.sidebarOpen = false;
      syncSidebar();
      schedule();
    }, 120);
  }

  /* 原生菜单/弹层是否真的在屏上。不能用 class 单独判断：CE 关闭后
     #customOverlay 会被主菜单复用，真正的可见性由 hidden/display/几何共同决定。 */
  function nativeLayerVisible(overlay) {
    if (!overlay || overlay.classList.contains("hidden")) { return false; }
    try {
      var cs = window.getComputedStyle(overlay);
      if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) { return false; }
      var r = overlay.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    } catch (e) { return false; }
  }

  /* CE 面板是点开 OPTIONS 之后才异步挂进来的，正文观察器看不到它；
     单独盯 #customOverlay 子树，面板一出现/换页签就重算一次几何。
     同时只在「隐藏 → 可见」的跳变里让灯台浮卡退场：原生菜单打开时两者
     叠在一屏，浮卡必须收起；从原生 OPTIONS 的「灯台」入口反向打开浮卡
     时 overlay 已经是可见态，不会误关。 */
  /* 开始页的 #customOverlay 会被 SugarCube 替换；只盯一个节点会漏掉后来
     重挂的菜单。用 body 的 childList 观察器在节点换代时重新对位。 */
  function ensureOverlayFinder() {
    if (state.overlayFinder || typeof window.MutationObserver !== "function" || !doc.body) { return; }
    state.overlayFinder = new window.MutationObserver(function () {
      if (state.disposed) { return; }
      if (overlayEl("customOverlay") !== state.overlayEl) { watchOverlay(); }
    });
    state.overlayFinder.observe(doc.documentElement, { childList: true, subtree: true });
  }

  function watchOverlay() {
    if (state.disposed || typeof window.MutationObserver !== "function") { return; }
    var overlay = overlayEl("customOverlay");
    if (!overlay) { ensureOverlayFinder(); return; }
    /* SugarCube 自举时会重建开始页的 #customOverlay；旧观察器会盯在一个
       已经脱离文档的节点上，之后原生菜单再打开也不会回调。按当前节点重挂。 */
    if (state.overlayObserver && state.overlayEl === overlay) { return; }
    if (state.overlayObserver) { state.overlayObserver.disconnect(); state.overlayObserver = null; }
    ensureOverlayFinder();
    state.overlayEl = overlay;
    state.overlayVisible = nativeLayerVisible(overlay);
    state.overlayObserver = new window.MutationObserver(function () {
      if (state.disposed) { return; }
      var visible = nativeLayerVisible(overlay);
      if (visible && !state.overlayVisible) {
        try {
          if (window.MapleLantern && typeof window.MapleLantern.close === "function") {
            window.MapleLantern.close();
          }
        } catch (e) { /* 面板未就绪时保持原界面 */ }
      }
      if (visible !== state.overlayVisible) {
        state.overlayVisible = visible;
        /* 第三方页开关与原生层让位都依赖“当前是否可见”，开合时必须重算一次。 */
        schedule();
        return;
      }
      state.overlayVisible = visible;
      if (!state.nativeOn) {
        /* 原生层让位时子元素变化不再重排，但页签/内容换面必须重判：
           从第三方美化页切回普通 OPTIONS 时要恢复原生卡片。 */
        var keyNow = overlayKey(overlay) || "";
        var thirdNow = thirdPartyOverlay(overlay) || "";
        if (keyNow !== (overlay.getAttribute("data-ml-overlay") || "") ||
            thirdNow !== (overlay.getAttribute("data-ml-thirdparty") || "")) {
          schedule();
        }
        return;
      }
      var tabs = doc.getElementById("cheat_extended_options");
      var overlayNow = overlayEl("customOverlay");
      var active = isCePanelActive(tabs, overlayNow);
      if (!active) {
        if (state.ceStyleHome || state.ceReady) { restoreCeStyle(); }
        /* 原版六页签也要重排：CE 让位与两列排版是两件事。
           以前这里直接 return，没装 CE 的面板打开后永远拿不到标记，
           灯台的正文投影规则就把选项撑成整行大卡片。 */
        /* 面板切走（cheats → options/journal 等）时 data-overlay 已被游戏改写，
           isCheatPanelOverlay 立刻转假；这时也必须跑一次，把 data-mln-cheat 撤掉，
           否则下游浮层会继承作弊面板的深色底与两列规则。 */
        var stale = !!state.cheatPanelSig;
        if (!stale) {
          try { stale = !!overlayNow.querySelector("[data-mln-cheat]"); } catch (e) { stale = false; }
        }
        if (stale || isCheatPanelOverlay(overlayNow)) {
          if (state.packTimer) { clearTimeout(state.packTimer); }
          state.packTimer = setTimeout(function () {
            try { normalizeCheatLayout(); } catch (e) { /* 面板结构异常时不拖垮主流程 */ }
          }, 120);
        }
        return;
      }
      var sig = ceStructureSig();
      if (sig === state.ceSig) { return; }
      state.ceSig = sig;
      state.ceDirty = true;
      if (state.packTimer) { clearTimeout(state.packTimer); }
      state.packTimer = setTimeout(function () {
        try { normalizeCheatLayout(); } catch (e) { /* 面板结构异常时不拖垮主流程 */ }
      }, 120);
    });
    state.overlayObserver.observe(overlay, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "hidden", "data-overlay"] });
  }

  /* zoom() 只改 body.style.zoom，不派发 resize；实测 100→85 后若不等下一 passage，
     锚点会停在 192（此时正确），但只要任一 refresh 把它重算成 163 就永久压图。
     监听 body style，仅在有效缩放真的变化时重算一次，避免普通 style 写入触发全量 apply。 */
  function watchZoom() {
    if (state.zoomObserver || typeof window.MutationObserver !== "function") { return; }
    var body = doc.body;
    if (!body) { return; }
    state.zoom = zoomFactor();
    state.zoomObserver = new window.MutationObserver(function () {
      if (state.disposed || !state.nativeOn) { return; }
      var next = zoomFactor();
      if (!isFinite(next) || Math.abs(next - state.zoom) < 0.005) { return; }
      state.zoom = next;
      onResize(true);
    });
    state.zoomObserver.observe(body, { attributes: true, attributeFilter: ["style"] });
  }

  function bind() {
    installCeCloseGuard();
    installCloseOverlayGuard();
    doc.addEventListener("passageend", onPassage);
    doc.addEventListener("passagestart", closeCheatOverlayOnPassage);
    try {
      if (window.jQuery) {
        window.jQuery(doc).on(":passagestart.mlnCe", closeCheatOverlayOnPassage);
      }
    } catch (e) { /* 无 jQuery 时只靠原生事件 */ }
    doc.addEventListener("dol-ui-runtime-ready", schedule);
    doc.addEventListener("click", onClick, true);
    doc.addEventListener("change", onRadioChange, true);
    if (window.PointerEvent) {
      doc.addEventListener("pointerdown", onNextDragStart, true);
      doc.addEventListener("pointermove", onNextDragMove, { passive: false });
      doc.addEventListener("pointerup", onNextDragEnd, true);
      doc.addEventListener("pointercancel", onNextDragEnd, true);
    } else {
      doc.addEventListener("mousedown", onNextDragStart, true);
      doc.addEventListener("mousemove", onNextDragMove);
      doc.addEventListener("mouseup", onNextDragEnd, true);
      doc.addEventListener("touchstart", onNextDragStart, { passive: true, capture: true });
      doc.addEventListener("touchmove", onNextDragMove, { passive: false });
      doc.addEventListener("touchend", onNextDragEnd, true);
      doc.addEventListener("touchcancel", onNextDragEnd, true);
    }
    window.addEventListener("click", onNextClickCapture, true);
    window.addEventListener("resize", onResize, { passive: true });
    try {
      if (window.jQuery) { window.jQuery(doc).on(":passageend", onPassage); }
    } catch (e) { /* 原生事件兜底 */ }
    watchPassages();
    watchSidebar();
    watchOverlay();
    watchZoom();
  }

  function unbind() {
    uninstallCeCloseGuard();
    /* 只在包装还挂着时还原，避免把玩家/其他模组后来换上的 closeOverlay 顶掉。 */
    try {
      if (state.closeGuard && window.closeOverlay === state.closeGuard && state.origCloseOverlay) {
        window.closeOverlay = state.origCloseOverlay;
      }
    } catch (e) { /* 只读全局时忽略 */ }
    state.closeGuard = null;
    state.origCloseOverlay = null;
    doc.removeEventListener("passageend", onPassage);
    doc.removeEventListener("passagestart", closeCheatOverlayOnPassage);
    try {
      if (window.jQuery) {
        window.jQuery(doc).off(":passagestart.mlnCe", closeCheatOverlayOnPassage);
      }
    } catch (e) { /* 无 jQuery */ }
    doc.removeEventListener("dol-ui-runtime-ready", schedule);
    doc.removeEventListener("click", onClick, true);
    doc.removeEventListener("change", onRadioChange, true);
    if (window.PointerEvent) {
      doc.removeEventListener("pointerdown", onNextDragStart, true);
      doc.removeEventListener("pointermove", onNextDragMove);
      doc.removeEventListener("pointerup", onNextDragEnd, true);
      doc.removeEventListener("pointercancel", onNextDragEnd, true);
    } else {
      doc.removeEventListener("mousedown", onNextDragStart, true);
      doc.removeEventListener("mousemove", onNextDragMove);
      doc.removeEventListener("mouseup", onNextDragEnd, true);
      doc.removeEventListener("touchstart", onNextDragStart, true);
      doc.removeEventListener("touchmove", onNextDragMove);
      doc.removeEventListener("touchend", onNextDragEnd, true);
      doc.removeEventListener("touchcancel", onNextDragEnd, true);
    }
    window.removeEventListener("click", onNextClickCapture, true);
    state.nextDrag = null;
    state.nextTarget = null;
    state.nextSuppressEl = null;
    state.nextSuppressUntil = 0;
    state.quickPageKey = null;
    state.quickHiddenKey = null;
    state.quickClosed = [];
    removeQuickToast();
    window.removeEventListener("resize", onResize);
    try {
      if (window.jQuery) { window.jQuery(doc).off(":passageend", onPassage); }
    } catch (e) { /* ignore */ }
    if (state.packTimer) { clearTimeout(state.packTimer); state.packTimer = null; }
    if (state.innerTimer) { clearTimeout(state.innerTimer); state.innerTimer = null; }
    if (state.featsTimer) { clearTimeout(state.featsTimer); state.featsTimer = null; }
    if (state.resizeTimer) { clearTimeout(state.resizeTimer); state.resizeTimer = null; }
    clearLateTimers();
    restoreCeStyle();
    if (state.packObserver) { state.packObserver.disconnect(); state.packObserver = null; }
    if (state.overlayObserver) { state.overlayObserver.disconnect(); state.overlayObserver = null; }
    if (state.overlayFinder) { state.overlayFinder.disconnect(); state.overlayFinder = null; }
    if (state.sidebarObserver) { state.sidebarObserver.disconnect(); state.sidebarObserver = null; }
    if (state.sidebarTimer) { clearTimeout(state.sidebarTimer); state.sidebarTimer = null; }
    state.sidebarBar = null;
    if (state.zoomObserver) { state.zoomObserver.disconnect(); state.zoomObserver = null; }
    if (state.sweep) { clearTimeout(state.sweep); state.sweep = null; }
    doc.documentElement.removeAttribute("data-ml-sidebar-open");
  }

  function destroy() {
    state.disposed = true;
    unbind();
    clearMarks();
    removeEntry();
    restoreOverlay();
    doc.documentElement.setAttribute(ATTR, "off");
  }

  function mount() {
    if (state.disposed || state.mounted) { return; }
    state.settings = readSettings();
    state.lang = C.pickLang(state.settings.lang, navigator.language || "zh");
    state.mounted = true;
    bind();
    apply();
  }

  window.MapleLanternNative = {
    __mounted: true,
    version: C.VERSION,
    refresh: schedule,
    apply: apply,
    lastCloseError: function () { return state.closeError || null; },
    destroy: destroy,
    closeNativeOverlay: dismissNativeOverlay,
    compatReport: compatReport,
    perfSnapshot: perfSnapshot,
    resetPerf: resetPerf,
    adapters: COMPAT_ADAPTERS.map(function (a) { return { id: a.id, name: a.name, selectors: a.selectors.slice(), actionKey: a.actionKey }; }),
    stats: function () {
      var report = compatReport();
      return {
        applies: state.perf.applies,
        sweeps: state.perf.sweeps,
        packs: state.perf.packs,
        brRestored: state.perf.brRestored || 0,
        brRecorded: state.perf.brRecorded || 0,
        brSkipped: state.perf.brSkipped || 0,
        writes: state.perf.writes,
        writesSaved: state.perf.writesSaved,
        ceNorm: state.perf.ceNorm,
        ceOpts: state.perf.ceOpts || 0,
        ceLocs: state.perf.ceLocs || 0,
        ceReady: state.ceReady,
        ceDirty: state.ceDirty,
        ceSig: state.ceSig,
        compat: {
          detected: report.detected.map(function (r) { return r.id; }),
          clear: report.clear.map(function (r) { return r.id; })
        }
      };
    }
  };

  if (doc.readyState === "loading") {
    doc.addEventListener("DOMContentLoaded", function () { mount(); }, { once: true });
    setTimeout(function () { if (!state.mounted && !state.disposed) { mount(); } }, 400);
  } else {
    mount();
  }
})();


