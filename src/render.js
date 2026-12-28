/* ============================================================================
 * 灯台 · MapleLantern — index.js（游戏内渲染层）
 * 依赖 core.js（同包内先加载）。挂载到 body 直属作用域 #ml-root。
 * 只读：不写 window.State.variables 的任何字段。
 * ========================================================================== */
(function () {
  "use strict";

  var C = window.MapleLanternCore;
  if (!C || typeof document === "undefined") { return; }
  if (window.MapleLantern && window.MapleLantern.__mounted) { return; }

  var doc = document;
  var D = C.DEFAULTS;
  var COMPAT_ACTION_KEYS = {
    host: "compat.host.action", ce: "compat.ce.action", mee: "compat.mee.action",
    basicneeds: "compat.basicneeds.action", smartphone: "compat.smartphone.action",
    "modloader-neo": "compat.modloaderNeo.action"
  };
  var UI = window.MapleLanternUI;
  function ui(node, kind, state) {
    if (UI && typeof UI.mark === "function") { UI.mark(node, kind, state); }
    return node;
  }

  var state = {
    mounted: false,
    open: false,
    sheet: false,
    tab: D.tab,
    lang: "zh",
    settings: null,
    repaired: false,
    storageOK: true,
    host: null,
    lastFocus: null,
    lastRenderMs: 0,
    canary: null,
    closeTimer: 0,
    scrollTimer: 0,
    thirdPartyTimer: 0,
    mountTimer: 0,
    mountRetryTimer: 0,
    domReadyBound: false,
    longTaskObserver: null,
    drag: null,
    orbDrag: null,
    orbPointer: null,
    zoomObserver: null,
    disposed: false,
    failed: false,
    coachTimer: 0,
    insights: null,
    deltas: [],
    lastVitalsAll: null,
    lastAlerts: {},
    perfOpen: false,
    boot: null,
    longTasks: { n: 0, max: 0 },
    phase: "unknown",
    orbSize: 0,
    longTaskBound: false
  };

  /* 启动分段与长任务观测：只记数字，不做任何 DOM 操作。
     perfSnapshot 归原生层；这里记的是模组自己首帧的账，关掉原生层也能看。 */
  var BOOT_STEPS = ["settings", "root", "chrome", "apply", "layout", "passage", "bind", "native"];

  function nowMs() {
    return (window.performance && typeof performance.now === "function") ? performance.now() : Date.now();
  }

  /* 每次调用返回「距上一次调用」的毫秒数，所以分段可相加成 total。 */
  function bootClock() {
    var last = nowMs();
    return function () {
      var t = nowMs();
      var d = Math.round((t - last) * 10) / 10;
      last = t;
      return d;
    };
  }

  function recordLongTask(ms) {
    var d = Math.round(Number(ms) || 0);
    state.longTasks.n++;
    if (d > state.longTasks.max) { state.longTasks.max = d; }
  }

  function watchLongTasks() {
    if (typeof window.PerformanceObserver !== "function") { return; }
    if (state.longTaskObserver) {
      try { state.longTaskObserver.disconnect(); } catch (e) { /* 旧实例已失效 */ }
      state.longTaskObserver = null;
    }
    try {
      var observer = new window.PerformanceObserver(function (list) {
        if (state.disposed) { return; }
        var entries = list.getEntries ? list.getEntries() : [];
        for (var i = 0; i < entries.length; i++) { recordLongTask(entries[i].duration); }
      });
      observer.observe({ entryTypes: ["longtask"] });
      state.longTaskObserver = observer;
      state.longTaskBound = true;
    } catch (e) { state.longTaskBound = false; /* 不支持 longtask 的宿主直接跳过 */ }
  }

  var els = {};
  var moveTimer = 0;
  var toastTimer = 0;

  var ICONS = {
    now: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.2v2.6M12 19.2v2.6M2.2 12h2.6M19.2 12h2.6M5.1 5.1l1.9 1.9M17 17l1.9 1.9M18.9 5.1L17 7M7 17l-1.9 1.9"/></svg>',
    vitals: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2.5 12.4h4.2l2.1-5.6 3.2 11 2.3-6.6 1.7 3.4h5.5"/></svg>',
    worn: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3.2l7.4 4.1v9.5h-2.2v-7l-5.2-2.9-5.2 2.9v7H4.6V7.3z"/><path d="M10 20.2v-4.8h4v4.8"/></svg>',
    system: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="3.1"/><path d="M12 2.6v2.4M12 19v2.4M2.6 12h2.4M19 12h2.4M5.4 5.4l1.7 1.7M16.9 16.9l1.7 1.7M18.6 5.4l-1.7 1.7M7.1 16.9L5.4 18.6"/></svg>',
    switches: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2.2"/><circle cx="15" cy="12" r="2.2"/><circle cx="9" cy="18" r="2.2"/></svg>',
    settings: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/></svg>',
    deco: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3.4" y="4.4" width="17.2" height="15.2" rx="2"/><circle cx="8.1" cy="8.8" r="1.5"/><path d="M4.4 16.8l4.8-5.2 3.5 3.5 2.6-2.5 4.6 4.4"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6l-12 12"/></svg>',
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="8.5" y="3.5" width="12" height="13" rx="2"/><path d="M15.5 20.5h-9a2 2 0 0 1-2-2v-10"/></svg>',
    reset: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4.2 12a7.8 7.8 0 1 0 2.4-5.6"/><path d="M4.2 4.2v4.4h4.4"/></svg>'
  };

  function svg(name) {
    var span = doc.createElement("span");
    span.className = "ml-ico";
    span.innerHTML = ICONS[name] || "";
    return span;
  }

  function el(tag, cls, attrs) {
    var node = doc.createElement(tag);
    if (cls) { node.className = cls; }
    if (attrs) { Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); }); }
    return node;
  }

  /* 生成带文本的 DOM 节点；不要和上面的 text() 文案格式化函数混用。 */
  function nodeText(tag, value, cls) {
    var node = el(tag, cls);
    node.textContent = value == null ? "" : String(value);
    return node;
  }

  /* 每次挂载给 8 颗环境粒子做一次轻量随机抖动：位置仍在边缘安全区，
     只改 CSS 变量、不进每帧循环，避免雾团每次都长在同一个点上。 */
  var AMBIENT_SLOTS = [[-6, 6], [68, -5], [5, 58], [72, 62], [34, -10], [52, 82], [84, 30], [-12, 36]];
  function jitterAmbient(ambient) {
    var list = ambient.children;
    for (var i = 0; i < list.length; i += 1) {
      var slot = AMBIENT_SLOTS[i];
      var scale = .72 + Math.random() * .55;
      var delay = -Math.round(Math.random() * 32);
      list[i].style.setProperty("--ml-wisp-x", (slot[0] + Math.random() * 6 - 3).toFixed(1) + "%");
      list[i].style.setProperty("--ml-wisp-y", (slot[1] + Math.random() * 6 - 3).toFixed(1) + "%");
      list[i].style.setProperty("--ml-wisp-s", scale.toFixed(2));
      list[i].style.setProperty("--ml-wisp-delay", delay + "s");
    }
  }

  function text(key, map) { return C.fmt(C.strings(state.lang)[key] || key, map); }

  /* ---------------------------------------------------------------- 数据桥 */

  function getVars() {
    try {
      var sc = window.SugarCube;
      if (sc && sc.State && sc.State.variables && typeof sc.State.variables === "object") { return sc.State.variables; }
    } catch (e) { /* 只读失败，继续降级 */ }
    try {
      if (window.State && window.State.variables && typeof window.State.variables === "object") { return window.State.variables; }
    } catch (e2) { /* 同上 */ }
    return null;
  }

  function getPassage() {
    try { return (window.SugarCube && window.SugarCube.State && window.SugarCube.State.passage) || (window.State && window.State.passage) || null; } catch (e) { return null; }
  }

  function getGameVersion() {
    try { return (window.StartConfig && window.StartConfig.version) || null; } catch (e) { return null; }
  }

  function getSugarVersion() {
    try {
      var v = window.SugarCube && window.SugarCube.Version;
      if (!v) { return null; }
      if (typeof v === "string") { return v; }
      if (v.major !== undefined) { return "v" + v.major + "." + v.minor + "." + v.patch; }
      if (v.version && typeof v.version === "string") { return v.version; }
    } catch (e) { /* ignore */ }
    return null;
  }

  function nativeCompat() {
    try {
      var api = window.MapleLanternNative;
      return api && typeof api.compatReport === "function" ? api.compatReport() : null;
    } catch (e) { return null; }
  }

  function readModel() {
    var model = C.readModel({
      vars: getVars(),
      time: (typeof window.Time === "object" && window.Time) || null,
      constants: (typeof window.Constants === "object" && window.Constants) || null,
      passage: getPassage(),
      lang: state.lang
    });
    try {
      var bridge = model.thirdParty || {};
      if (typeof window.Dynamicest === "object" && window.Dynamicest) {
        bridge.dynamicest = bridge.dynamicest || { installed: true, initialized: false, flash: null, timebar: null, opacity: null };
        bridge.dynamicest.installed = true;
      }
      if (typeof window.decoZ === "function" || typeof window.decoFillDefaults === "function") {
        bridge.decorations = bridge.decorations || { installed: true, initialized: false, foreground: null, background: null, autoBackground: false };
        bridge.decorations.installed = true;
      }
      model.thirdParty = (bridge.dynamicest || bridge.decorations) ? bridge : null;
    } catch (e) { model.thirdParty = null; }
    return model;
  }

  function readHost() {
    try {
      var ui = window.DoLGameUI && window.DoLGameUI.ui;
      if (!ui || ui.apiVersion !== 1 || typeof ui.getCapabilities !== "function") { return null; }
      var caps = ui.getCapabilities();
      var theme = typeof ui.getTheme === "function" ? ui.getTheme() : null;
      return {
        apiVersion: ui.apiVersion,
        caps: caps || null,
        tokens: (theme && theme.tokens) || null,
        visualTier: (caps && caps.visualTier) || null,
        layout: (caps && caps.layout) || null
      };
    } catch (e) { return null; }
  }

  /* ---------------------------------------------------------------- 本地面板趋势 */

  var INSIGHTS_KEY = "MapleLantern.insights.v1";
  var INSIGHT_KEYS = ["stress", "trauma", "tiredness", "arousal", "pain"];
  var INSIGHT_LIMIT = 72;
  var IMPORT_MAX_CHARS = 256 * 1024;
  var insightsSaved = null;

  function readInsights() {
    var out = { v: 1, points: [] };
    insightsSaved = null;
    try {
      var raw = window.localStorage.getItem(INSIGHTS_KEY);
      if (!raw || raw.length > IMPORT_MAX_CHARS) { return out; }
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.points)) { return out; }
      parsed.points.forEach(function (p) {
        if (!p || typeof p !== "object" || !p.values || typeof p.values !== "object") { return; }
        var values = {};
        INSIGHT_KEYS.forEach(function (k) {
          var n = Number(p.values[k]);
          if (isFinite(n)) { values[k] = Math.max(0, Math.min(100, Math.round(n))); }
        });
        if (!Object.keys(values).length) { return; }
        out.points.push({
          t: typeof p.t === "string" ? p.t.slice(0, 40) : "",
          passage: typeof p.passage === "string" ? p.passage.slice(0, 80) : "",
          values: values
        });
      });
      if (out.points.length > INSIGHT_LIMIT) { out.points = out.points.slice(-INSIGHT_LIMIT); }
    } catch (e) { /* 读不到就从空历史开始 */ }
    return out;
  }

  function saveInsights() {
    if (!state.insights) { return; }
    try {
      var serialized = JSON.stringify(state.insights);
      if (serialized === insightsSaved) { return; }
      window.localStorage.setItem(INSIGHTS_KEY, serialized);
      insightsSaved = serialized;
    } catch (e) { /* 存储不可用只影响趋势，不影响面板 */ }
  }

  function observeInsights(model) {
    if (!state.insights) { state.insights = readInsights(); }
    if (!model || !Array.isArray(model.vitals)) { return []; }
    var values = {};
    var allNow = {};
    model.vitals.forEach(function (v) {
      if (!isFinite(v.pct)) { return; }
      var pct = Math.max(0, Math.min(100, Math.round(v.pct)));
      /* 意志不在趋势里（它不按 0–100 语义刷存在感），但玩家最在意它，
         所以“本步变化”覆盖全部可见项，趋势点仍只留 5 项。 */
      allNow[v.key] = pct;
      if (INSIGHT_KEYS.indexOf(v.key) >= 0) { values[v.key] = pct; }
    });
    if (!Object.keys(values).length) { return []; }
    var prevAll = state.lastVitalsAll ? Object.assign({}, state.lastVitalsAll) : null;
    state.lastVitalsAll = Object.assign({}, allNow);
    var clock = model.clock;
    var t = clock ? clock.date + " " + C.formatClock(clock.hour, clock.minute) : "";
    var passage = getPassage() || "";
    var last = state.insights.points[state.insights.points.length - 1];
    var prev = last && last.values ? Object.assign({}, last.values) : null;
    if (last && last.t === t && last.passage === passage) {
      last.values = values;
    } else {
      state.insights.points.push({ t: t, passage: passage, values: values });
      if (state.insights.points.length > INSIGHT_LIMIT) { state.insights.points.shift(); }
    }
    saveInsights();
    /* 返回“上一步 → 这一步”的差分，供“此刻”页与身心行内浮签使用。 */
    return prevAll ? C.diffVitals(prevAll, allNow) : [];
  }

  var SVGNS = "http://www.w3.org/2000/svg";
  function svgNode(tag, attrs, cls) {
    var node = doc.createElementNS(SVGNS, tag);
    if (cls) { node.setAttribute("class", cls); }
    if (attrs) { Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); }); }
    return node;
  }

  /* 折线 + 阈值虚线 + 峰值/谷值点 + 当前点。
     阈值线用短虚线，和真实数据线区分；峰谷只标点不标字，避免 72 个点挤成一团。 */
  function sparkline(values, opts) {
    opts = opts || {};
    var svg = doc.createElementNS(SVGNS, "svg");
    svg.setAttribute("class", "ml-spark");
    svg.setAttribute("viewBox", "0 0 100 24");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    function yOf(v) { return 22 - (Math.max(0, Math.min(100, v)) / 100) * 20; }
    function xOf(i) { return values.length === 1 ? 50 : (i / (values.length - 1)) * 100; }
    if (typeof opts.threshold === "number" && opts.threshold > 0 && opts.threshold < 100) {
      var ty = yOf(opts.threshold).toFixed(1);
      svg.appendChild(svgNode("line", {
        x1: "0", y1: ty, x2: "100", y2: ty,
        "stroke-dasharray": "2 2", "vector-effect": "non-scaling-stroke"
      }, "ml-spark-th"));
    }
    var pts = values.map(function (v, i) { return xOf(i).toFixed(1) + "," + yOf(v).toFixed(1); }).join(" ");
    svg.appendChild(svgNode("polyline", { points: pts }, "ml-spark-line"));
    var maxI = 0, minI = 0;
    values.forEach(function (v, i) {
      if (v > values[maxI]) { maxI = i; }
      if (v < values[minI]) { minI = i; }
    });
    svg.appendChild(svgNode("circle", { cx: xOf(maxI).toFixed(1), cy: yOf(values[maxI]).toFixed(1), r: "1.6" }, "ml-spark-peak"));
    svg.appendChild(svgNode("circle", { cx: xOf(minI).toFixed(1), cy: yOf(values[minI]).toFixed(1), r: "1.6" }, "ml-spark-low"));
    var lastI = values.length - 1;
    svg.appendChild(svgNode("circle", { cx: xOf(lastI).toFixed(1), cy: yOf(values[lastI]).toFixed(1), r: "2" }, "ml-spark-now"));
    if (opts.onPick) {
      var curLine = svgNode("line", {
        x1: "0", y1: "0", x2: "0", y2: "24", "vector-effect": "non-scaling-stroke"
      }, "ml-spark-cursor-line");
      var curDot = svgNode("circle", { cx: "0", cy: "0", r: "2.2" }, "ml-spark-cursor");
      curLine.style.display = "none";
      curDot.style.display = "none";
      svg.appendChild(svgNode("rect", { x: "0", y: "0", width: "100", height: "24" }, "ml-spark-hit"));
      svg.appendChild(curLine);
      svg.appendChild(curDot);
      var active = -1;
      function pick(ev) {
        var rect = svg.getBoundingClientRect ? svg.getBoundingClientRect() : null;
        if (!rect || !rect.width) { return; }
        var ratio = (ev.clientX - rect.left) / rect.width;
        if (!isFinite(ratio)) { return; }
        ratio = Math.max(0, Math.min(1, ratio));
        var idx = Math.round(ratio * (values.length - 1));
        if (idx === active) { return; }
        active = idx;
        var cx = xOf(idx).toFixed(1), cy = yOf(values[idx]).toFixed(1);
        curLine.setAttribute("x1", cx); curLine.setAttribute("x2", cx);
        curDot.setAttribute("cx", cx); curDot.setAttribute("cy", cy);
        curLine.style.display = "";
        curDot.style.display = "";
        svg.setAttribute("data-active", "1");
        opts.onPick(idx);
      }
      function clearPick() {
        if (active < 0) { return; }
        active = -1;
        curLine.style.display = "none";
        curDot.style.display = "none";
        svg.removeAttribute("data-active");
        if (opts.onLeave) { opts.onLeave(); }
      }
      svg.addEventListener("pointerdown", pick);
      svg.addEventListener("pointermove", function (ev) {
        if (ev.pointerType && ev.pointerType !== "mouse") { return; }
        pick(ev);
      });
      svg.addEventListener("pointerleave", function (ev) {
        if (ev.pointerType && ev.pointerType !== "mouse") { return; }
        clearPick();
      });
      svg.addEventListener("pointercancel", clearPick);
    }
    return svg;
  }

  function exportVitalsSnapshot(model) {
    var thresholds = {
      stress: state.settings.alertStress, trauma: state.settings.alertTrauma,
      tiredness: state.settings.alertTired, arousal: state.settings.alertArousal,
      pain: state.settings.alertPain
    };
    var payload = {
      schema: "maplelantern.vitals-snapshot",
      version: C.VERSION,
      exportedAt: new Date().toISOString(),
      passage: getPassage(),
      clock: model && model.clock ? model.clock : null,
      thresholds: thresholds,
      vitals: model && Array.isArray(model.vitals) ? model.vitals : [],
      history: state.insights ? state.insights.points : []
    };
    return saveTextFile(
      "MapleLantern-vitals-" + new Date().toISOString().slice(0, 10) + ".json",
      JSON.stringify(payload, null, 2), "application/json;charset=utf-8"
    );
  }

  function saveTextFile(name, text, mime) {
    try {
      var blob = new Blob([text], { type: mime || "text/plain;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = doc.createElement("a");
      a.href = url;
      a.download = name;
      a.style.display = "none";
      doc.body.appendChild(a);
      a.click();
      doc.body.removeChild(a);
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ } }, 1000);
      return "download";
    } catch (e) {
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          navigator.clipboard.writeText(text);
          return "copy";
        }
      } catch (e2) { /* ignore */ }
      return false;
    }
  }

  /* ---------------------------------------------------------------- 设置 */

  function loadSettings() {
    var result = { value: Object.assign({}, D), repaired: false, empty: true };
    var raw = null;
    try {
      raw = window.localStorage.getItem(C.STORAGE_KEY);
    } catch (e) {
      state.storageOK = false;
    }
    if (raw) {
      try {
        result = C.sanitizeSettings(JSON.parse(raw));
      } catch (e2) {
        /* 存储可读但内容坏了：按字段修复，属于“修复”而不是“存储不可用” */
        result = C.sanitizeSettings(null);
        result.repaired = true;
        result.empty = false;
      }
    }
    state.settings = result.value;
    state.insights = readInsights();
    state.repaired = !result.empty && (result.repaired || result.migrated);
    state.tab = state.settings.tab;
    state.lang = C.pickLang(state.settings.lang, navigator.language || "zh");
  }

  function saveSettings() {
    if (!state.storageOK) { return false; }
    try {
      window.localStorage.setItem(C.STORAGE_KEY, JSON.stringify(state.settings));
      return true;
    } catch (e) {
      state.storageOK = false;
      toast(text("toast.storage"));
      return false;
    }
  }

  function setSetting(key, value, rerender) {
    if (!state.settings) { return; }
    var fromTheme = state.settings.theme;
    state.settings[key] = value;
    /* 动效布尔与三档互为派生：任一入口改动后两边保持一致。 */
    if (key === "motionLevel") {
      state.settings.motionLevel = C.MOTION_LEVELS.indexOf(value) >= 0 ? value : "subtle";
      state.settings.motion = state.settings.motionLevel !== "calm";
    } else if (key === "motion") {
      state.settings.motionLevel = value
        ? (state.settings.motionLevel === "calm" ? "subtle" : state.settings.motionLevel)
        : "calm";
      state.settings.motion = state.settings.motionLevel !== "calm";
    }
    if (key === "tab") { state.tab = value; }
    if (key === "lang") { state.lang = C.pickLang(value, navigator.language || "zh"); }
    /* 换主题时自定义正文色可能在新底色上不达标：保留玩家原值不覆盖，
       只让正文临时回落主题色；切回兼容主题会自动恢复。 */
    /* 玩家在主题网格上手动点了一个主题，就是“我要这个”：时段联动自动让位，
       否则下次 passageend 会把它换掉，看起来像设置不生效。 */
    if (key === "theme" && fromTheme !== value && state.settings.themeMode === "phase") {
      state.settings.themeMode = "fixed";
      toast(text("toast.themeModeOff"));
    }
    if (key === "theme" && fromTheme !== value && state.settings.textColor !== "auto" &&
        !C.textColorFor(state.settings.textColor, value)) {
      toast(text("toast.colorInactive"));
    }
    applySettings();
    if (key === "theme" && fromTheme !== value) { pulseTheme(); }
    saveSettings();
    syncNative();
    if (rerender === false) { return; }
    renderChrome();
    renderActive();
  }

  /* 滑杆控件：设置页与开关页共用。拖动时即时 applySettings，松手/键盘改值才落盘。 */
  function makeRangeControl(key, min, max, step, label, format, onCommit) {
    var node = el("div", "ml-scale");
    var slider = el("div", "ml-slider", {
      role: "slider", tabindex: "0", "data-key": key,
      "aria-valuemin": String(min), "aria-valuemax": String(max),
      "aria-valuenow": String(state.settings[key]),
      "aria-valuetext": format(state.settings[key]),
      "aria-label": label
    });
    var track = el("div", "ml-track");
    var fill = el("div", "ml-fill");
    var thumb = el("div", "ml-thumb");
    track.appendChild(fill);
    track.appendChild(thumb);
    slider.appendChild(track);
    var out = el("output", "ml-range-out");
    out.textContent = format(state.settings[key]);

    function paint() {
      var v = state.settings[key];
      var pct = (v - min) / (max - min) * 100;
      fill.style.width = pct + "%";
      thumb.style.left = pct + "%";
      slider.setAttribute("aria-valuenow", String(v));
      slider.setAttribute("aria-valuetext", format(v));
      out.textContent = format(v);
    }

    function commit() {
      saveSettings();
      if (typeof onCommit === "function") { onCommit(); }
    }

    function setValue(v, persist) {
      var next = Math.max(min, Math.min(max, Math.round(v / step) * step));
      if (next === state.settings[key]) { paint(); return; }
      state.settings[key] = next;
      paint();
      applySettings();
      if (persist) { commit(); }
    }

    function valueFromX(clientX) {
      var r = track.getBoundingClientRect();
      var p = r.width ? (clientX - r.left) / r.width : 0;
      return min + Math.max(0, Math.min(1, p)) * (max - min);
    }

    slider.addEventListener("pointerdown", function (ev) {
      ev.preventDefault();
      slider.focus();
      setValue(valueFromX(ev.clientX), false);
      var move = function (e) { setValue(valueFromX(e.clientX), false); };
      var end = function () {
        doc.removeEventListener("pointermove", move);
        doc.removeEventListener("pointerup", end);
        doc.removeEventListener("pointercancel", end);
        commit();
      };
      doc.addEventListener("pointermove", move);
      doc.addEventListener("pointerup", end);
      doc.addEventListener("pointercancel", end);
    });

    slider.addEventListener("keydown", function (ev) {
      var kstep = ev.shiftKey ? Math.max(step, 10) : step;
      if (ev.key === "ArrowRight" || ev.key === "ArrowUp") { setValue(state.settings[key] + kstep, true); ev.preventDefault(); }
      else if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") { setValue(state.settings[key] - kstep, true); ev.preventDefault(); }
      else if (ev.key === "Home") { setValue(min, true); ev.preventDefault(); }
      else if (ev.key === "End") { setValue(max, true); ev.preventDefault(); }
    });

    paint();
    node.appendChild(slider);
    node.appendChild(out);
    return {
      node: node,
      set: function (v) { setValue(v, true); },
      refresh: paint
    };
  }

  /* 换主题时的一层短促强调光：只染面板底色，不压字、不新增布局。
     动效关闭时不挂 class，CSS 侧还有 reduced-motion 兜底。 */
  function pulseTheme() {
    if (!els.wash || !state.settings || state.settings.motion === false) { return; }
    els.wash.classList.remove("is-on");
    /* 读一次布局，连续切换时也能重新触发同一段动画。 */
    if (doc.body) { void els.wash.offsetWidth; }
    els.wash.classList.add("is-on");
  }

  function markSeen() {
    clearTimeout(state.coachTimer);
    state.coachTimer = 0;
    if (els.coach) { els.coach.hidden = true; }
    if (state.settings && state.settings.seen) { return; }
    if (!state.settings) { return; }
    state.settings.seen = true;
    saveSettings();
  }

  function showCoach() {
    state.coachTimer = 0;
    if (!els.coach || state.disposed || state.open) { return; }
    if (!state.settings || state.settings.seen) { return; }
    els.coach.hidden = false;
  }

  function syncNative() {
    try {
      if (window.MapleLanternNative && typeof window.MapleLanternNative.refresh === "function") {
        window.MapleLanternNative.refresh();
      }
    } catch (e) { /* 原生层不可用时不影响浮卡 */ }
  }

  function hostTokenValue(name) {
    var targets = [doc.documentElement, doc.body];
    for (var i = 0; i < targets.length; i++) {
      if (!targets[i]) { continue; }
      try {
        var value = window.getComputedStyle(targets[i]).getPropertyValue(name);
        if (value && value.trim()) { return value.trim(); }
      } catch (e) { /* 继续尝试下一个节点 */ }
    }
    return "";
  }

  /* 只负责主题表面本身：面板底色/强调色/圆角。
     auto 的宿主强调色先过对比度校验，不达标回退赛博蓝，避免浅色宿主色压字看不清。 */
  function applyThemeSurface(themeId) {
    if (!els.root) { return; }
    els.root.setAttribute("data-theme", themeId);
    els.root.style.removeProperty("--ml-accent");
    els.root.style.removeProperty("--ml-accent-soft");
    els.root.style.removeProperty("--ml-radius");
    els.root.style.removeProperty("--ml-card-radius");
    if (themeId !== "auto") { return; }
    var tokens = state.host && state.host.tokens;
    if (!tokens) { return; }
    var accent = C.paletteFor("cyberpunk").accent;
    if (typeof tokens.ocean === "string" && tokens.ocean.indexOf("--") === 0) {
      accent = C.hostAccentColor(hostTokenValue(tokens.ocean), "cyberpunk");
    }
    els.root.style.setProperty("--ml-accent", accent);
    if (window.CSS && typeof window.CSS.supports === "function" &&
        window.CSS.supports("color", "color-mix(in srgb, #fff 10%, transparent)")) {
      els.root.style.setProperty("--ml-accent-soft", "color-mix(in srgb, " + accent + " 16%, transparent)");
    }
    if (typeof tokens.radius === "string" && tokens.radius.indexOf("--") === 0) {
      els.root.style.setProperty("--ml-radius", "var(" + tokens.radius + ", 12px)");
    }
    if (typeof tokens.cardRadius === "string" && tokens.cardRadius.indexOf("--") === 0) {
      els.root.style.setProperty("--ml-card-radius", "var(" + tokens.cardRadius + ", 16px)");
    }
  }

  function applySettings() {
    if (!els.root) { return; }
    applyThemeSurface(C.themedFor(state.settings, state.phase));
    els.root.setAttribute("data-theme-mode", state.settings.themeMode === "phase" ? "phase" : "fixed");
    els.root.setAttribute("data-density", state.settings.density);
    var level = C.motionLevelOf(state.settings);
    /* 系统开了“减少动态效果”就以静默为准：玩家选择仍留在设置里，
       但真正生效的档位写进根属性，UI 与实际不打架。 */
    var effective = prefersReduced() ? "calm" : level;
    els.root.setAttribute("data-motion", state.settings.motion ? "on" : "off");
    els.root.setAttribute("data-motion-level", effective);
    els.root.setAttribute("data-contrast", state.settings.contrast === "high" ? "high" : "auto");
    els.root.setAttribute("data-cb", state.settings.colorBlind ? "1" : "0");
    els.root.setAttribute("data-panel", state.settings.panel ? "on" : "off");
    if (els.orb) { els.orb.hidden = !state.settings.panel; }
    if (els.coach) { els.coach.hidden = state.settings.seen || state.open; }
    if (els.ambient) { els.ambient.hidden = !state.settings.motion; }
    try {
      doc.documentElement.setAttribute("data-ml-motion", state.settings.motion ? "on" : "off");
      doc.documentElement.setAttribute("data-ml-motion-level", effective);
      doc.documentElement.setAttribute("data-ml-contrast", state.settings.contrast === "high" ? "high" : "auto");
      doc.documentElement.setAttribute("data-ml-cb", state.settings.colorBlind ? "1" : "0");
      doc.documentElement.setAttribute("data-ml-lang", state.lang);
      doc.documentElement.setAttribute("data-ml-orn", state.settings.ornament ? "1" : "0");
      Object.keys(C.OPT_ATTRS).forEach(function (key) {
        if (!C.optionEnabled(state.settings, key)) { doc.documentElement.removeAttribute(C.OPT_ATTRS[key]); }
        else { doc.documentElement.setAttribute(C.OPT_ATTRS[key], "1"); }
      });
      doc.documentElement.style.setProperty("--ml-next-w", String((Number(state.settings.nextWidth) || 100) / 100));
      doc.documentElement.style.setProperty("--ml-next-h", String((Number(state.settings.nextHeight) || 100) / 100));
    } catch (e) { /* documentElement 不可写时忽略 */ }
    els.root.style.setProperty("--ml-scale", String(state.settings.scale / 100));
    var lh = Math.max(80, Math.min(180, Number(state.settings.lineHeight) || 100));
    var pg = Math.max(80, Math.min(180, Number(state.settings.paraGap) || 100));
    els.root.style.setProperty("--ml-leading", String(lh / 100));
    els.root.style.setProperty("--ml-para", String(pg / 100));
    state.orbSize = 0;   /* 缩放可能改变球的实际宽度：下次落位重新测一次 */
    var glass = Math.max(0, Math.min(100, Number(state.settings.glass)));
    if (!isFinite(glass)) { glass = 60; }
    var alpha = glass <= 60 ? 1 - glass * 0.001333 : .92 - (glass - 60) * .005;
    var blur = glass <= 0 ? 0 : (glass <= 60 ? glass / 3 : 20 + (glass - 60) * .3);
    var tier = state.host && state.host.visualTier;
    if (tier === "Smooth") { blur = Math.min(blur, 10); }
    else if (tier === "Balanced") { blur = Math.min(blur, 16); }
    if (window.innerWidth > 0 && window.innerWidth <= 899) { blur = Math.min(blur, 12); }
    var solid = state.settings.solid === true;
    /* 实底模式压过玻璃滑杆：不透明、无模糊、去纹理，内联值优先于主题里写的半透明底。 */
    if (solid) { alpha = 1; blur = 0; }
    els.root.style.setProperty("--ml-surface-alpha", String(Math.max(.72, Math.min(1, alpha)).toFixed(3)));
    els.root.style.setProperty("--ml-blur", String(Math.round(blur)) + "px");
    els.root.style.setProperty("--ml-edge", String(solid ? .18 : .06 + glass * .0005));
    els.root.setAttribute("data-glass", (solid || glass <= 0) ? "0" : "1");
    els.root.setAttribute("data-solid", solid ? "1" : "0");
    try { doc.documentElement.setAttribute("data-ml-solid", solid ? "1" : "0"); } catch (e) { /* 忽略 */ }
    var caps = state.host && state.host.caps;
    els.root.setAttribute("data-blur", caps && caps.backdropFilter === false ? "off" : "on");
  }

  /* ---------------------------------------------------------------- 布局 */

  /* body.style.zoom 会把固定层的 px 再乘一次；所有落位计算统一走本地视口，
     并把 --ml-vw / --ml-vh 写给 CSS，让 120% 以上也能收住宽高。 */
  function viewport() {
    return C.viewportSize ? C.viewportSize(doc) : {
      zoom: 1,
      width: window.innerWidth || 1024,
      height: window.innerHeight || 768
    };
  }

  function publishViewport(vp) {
    var root = doc.documentElement;
    if (!root) { return; }
    root.style.setProperty("--ml-vw", Math.round(vp.width) + "px");
    root.style.setProperty("--ml-vh", Math.round(vp.height) + "px");
    root.style.setProperty("--ml-zoom", String(vp.zoom));
  }

  function computeSheet() {
    /* 断点必须用本地视口：body.zoom 会把固定层和 56/65px 一起放大，
       视觉宽 561 + 150% 缩放实际只有 374 本地 px，不能误判成桌面浮层。 */
    var vp = viewport();
    var w = vp.width;
    var h = vp.height;
    var hostMobile = !!(state.host && state.host.layout === "mobile");
    if (w <= 560 || h <= 520 || (hostMobile && w <= 600)) { return true; }
    /* 独立外观（无宿主）时若整页缩放让本地视口被算宽，手机仍应按抽屉贴底：
       粗指针设备或物理屏宽 <= 600 也一律走抽屉，避免浮窗 bottom:92px 悬空。 */
    var coarse = false;
    try { coarse = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches); } catch (e) { coarse = false; }
    var screenW = 0;
    try { screenW = Number(window.screen && window.screen.width) || 0; } catch (e2) { screenW = 0; }
    if (screenW > 0 && screenW <= 600) { return true; }
    if (coarse && Math.min(w, h) <= 900) { return true; }
    return false;
  }

  /* 第三方悬浮球：ModLoader Neo v1.0.7 的 #neo-manager-orb 固定在右下角、
     z-index 2147482600，永远压在我们的抽屉之上。这里只读它的位置：
     不改它的 DOM、不写它的样式，避免两个模组互相抢宿主。 */
  var FOREIGN_ORB_ID = "neo-manager-orb";

  function foreignOrbRect() {
    var node = doc.getElementById(FOREIGN_ORB_ID);
    if (!node) { return null; }
    var cs = null;
    try { cs = window.getComputedStyle(node); } catch (e) { cs = null; }
    if (cs && (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0)) { return null; }
    var r = null;
    try { r = node.getBoundingClientRect(); } catch (e2) { return null; }
    if (!r || !(r.width > 0 && r.height > 0)) { return null; }
    return r;
  }

  /* 抽屉/面板会不会被第三方球压住：只按几何判断，留出球高 + 8px 的呼吸位。
     桌面卡片只在与球横向相交且球顶低于面板底边时才占位，避免无端留白。 */
  function reserveForeignOrb() {
    if (!els.root) { return; }
    var r = foreignOrbRect();
    var vw = window.innerWidth || 0;
    var vh = window.innerHeight || 0;
    var space = 0;
    if (r) {
      var panelBottom;
      var panelLeft;
      var panelRight;
      if (state.sheet) {
        /* 抽屉不一定铺满：横屏时面板居中、悬浮球在右侧外面。
           先按视口算，面板可见后改用它的真实左右边界，避免白留一条安全带。 */
        panelBottom = vh;
        panelLeft = 0;
        panelRight = vw;
        if (els.panel && !els.panel.hidden) {
          var pr = null;
          try { pr = els.panel.getBoundingClientRect(); } catch (e) { pr = null; }
          if (pr && pr.width > 0) { panelLeft = pr.left; panelRight = pr.right; }
        }
      } else {
        panelBottom = 16 + Math.min(620, vh * 0.7);
        panelRight = vw - 16 - safeInset("r");
        panelLeft = panelRight - Math.min(380, vw - 32);
      }
      var overlapX = !(panelRight <= r.left || r.right <= panelLeft);
      if (overlapX && r.top < panelBottom) {
        space = Math.min(96, Math.max(0, Math.round(panelBottom - r.top + 8)));
      }
    }
    els.root.style.setProperty("--ml-foreign-orb", space + "px");
    if (space > 0) { els.root.setAttribute("data-ml-foreign-orb", "neo"); }
    else { els.root.removeAttribute("data-ml-foreign-orb"); }
  }

  /* 布局读取缓存：safeInset/leftSafe 每次都要 getComputedStyle + getBoundingClientRect，
     而一次 applyLayout 里左侧安全带会被问三次（算 left、写 --ml-left-safe、算右边距）。
     这些值在一次布局内不会变，缓存起来——每步 passageend 少 6~8 次强制样式计算。 */
  var layoutReads = null;

  function beginLayoutFrame() { layoutReads = { l: null, r: null, left: null }; }
  function endLayoutFrame() { layoutReads = null; }

  function applyLayout() {
    if (!els.root) { return; }
    beginLayoutFrame();
    try {
      state.sheet = computeSheet();
      els.root.setAttribute("data-sheet", state.sheet ? "1" : "0");
      els.root.setAttribute("data-orb-zone", state.settings.y < 0.5 ? "top" : "bottom");
      placeOrb();
      reserveForeignOrb();
    } finally {
      endLayoutFrame();
    }
  }

  function safeInset(side) {
    if (layoutReads && layoutReads[side] !== null) { return layoutReads[side]; }
    var v = 0;
    try {
      var raw = window.getComputedStyle(els.root).getPropertyValue("--ml-safe-" + side);
      var p = parseFloat(raw);
      v = p > 0 ? p : 0;
    } catch (e) { v = 0; }
    if (layoutReads) { layoutReads[side] = v; }
    return v;
  }

  function leftSafe() {
    if (layoutReads && layoutReads.left !== null) { return layoutReads.left; }
    var bar = doc.getElementById("ui-bar");
    var physical = window.innerWidth || 1024;
    var vp = viewport();
    var base = physical <= 560 ? 12 : 16;
    if (bar) {
      try {
        var cs = window.getComputedStyle(bar);
        if (cs.display !== "none" && cs.visibility !== "hidden") {
          var w = bar.getBoundingClientRect().width / vp.zoom;
          if (w > 0 && physical > 900) { base = Math.round(w + 10); }
        }
      } catch (e) { /* 侧栏读不到就用默认边距 */ }
    }
    var out = base + safeInset("l");
    if (layoutReads) { layoutReads.left = out; }
    return out;
  }

  /* 球宽在 CSS 里固定 56px，offsetWidth 却是一次强制布局；
     读一次存起来，改设置（缩放可能改实际宽度）时由 applySettings 清空重测。 */
  function orbSize() {
    if (!state.orbSize) { state.orbSize = (els.orb && els.orb.offsetWidth) || 56; }
    return state.orbSize;
  }

  function placeOrb() {
    if (!els.orb) { return; }
    var vp = viewport();
    var w = vp.width;
    var h = vp.height;
    publishViewport(vp);
    var size = orbSize();
    var margin = ((window.innerWidth || 1024) <= 560 ? 12 : 16) +
      (state.settings.side === "right" ? safeInset("r") : 0);
    var y = state.settings.y;
    var top = Math.round(y * h - size / 2);
    top = Math.max(64, Math.min(h - size - 20, top));
    var left = state.settings.side === "left" ? leftSafe() : (w - size - margin);
    /* 和第三方悬浮球撞上时向上让位，绝不叠在它上面抢点击。 */
    var foreign = foreignOrbRect();
    if (foreign) {
      var gap = 8;
      var hit = !(left + size + gap <= foreign.left || foreign.right + gap <= left ||
                  top + size + gap <= foreign.top || foreign.bottom + gap <= top);
      if (hit) { top = Math.max(64, Math.round(foreign.top - size - gap)); }
    }
    els.root.style.setProperty("--ml-left-safe", leftSafe() + "px");
    els.orb.style.left = left + "px";
    els.orb.style.top = top + "px";
    els.orb.style.right = "auto";
    els.orb.style.bottom = "auto";
    els.root.setAttribute("data-side", state.settings.side);
  }

  function syncHost() {
    var host = readHost();
    if (host) { state.host = { apiVersion: host.apiVersion, layout: host.layout, tokens: host.tokens, visualTier: host.visualTier, caps: host.caps }; }
    else { state.host = null; }
    applySettings();
    applyLayout();
    if (state.open) { renderActive(false); }
  }

  /* ---------------------------------------------------------------- 构建 */

  function buildRoot() {
    var root = el("div", "ml-root", { id: "ml-root", "data-theme": "auto", "data-density": "cozy", "data-motion": "on" });
    root.style.setProperty("--ml-scale", String(state.settings.scale / 100));

    var scrim = el("div", "ml-scrim", { hidden: "" });
    scrim.addEventListener("pointerdown", function () {
      closePanel("scrim");
      /* 遮罩铺满视口，原生浮层的 ✖ 在它下面。点遮罩就是“点外面”：
         面板与底下的原生浮层一起收掉，否则面板开着时 ✖ 永远点不到。 */
      try {
        if (window.MapleLanternNative && typeof window.MapleLanternNative.closeNativeOverlay === "function") {
          window.MapleLanternNative.closeNativeOverlay();
        }
      } catch (e) { /* 原生层未就绪时只收面板 */ }
    });

    /* 主题环境层：单容器 + 8 颗粒子；只动 transform/opacity，中央留空。
       动效关闭时整层 hidden，不进入渲染树（见 applySettings）。 */
    var ambient = el("div", "ml-ambient", { "aria-hidden": "true" });
    for (var wi = 1; wi <= 8; wi += 1) {
      ambient.appendChild(el("span", "ml-ambient__wisp", { "data-wisp": String(wi) }));
    }
    jitterAmbient(ambient);
    /* 第 9 个节点是整幅慢流层，不参与粒子随机；只做一条 CSS transform 动画。 */
    ambient.appendChild(el("span", "ml-ambient__veil", { "data-layer": "veil" }));
    /* 第 10 个节点是天光底：放在 veil 之后，不改变 1~8 号粒子与 veil 的顺序；
       只加一个 CSS 层，星点/极光全部由伪元素承担，移动端不增加 JS 计算。 */
    ambient.appendChild(el("div", "ml-ambient__sky", { "data-layer": "sky", "aria-hidden": "true" }));

    var orb = el("button", "ml-orb", {
      type: "button",
      id: "ml-orb",
      "aria-haspopup": "dialog",
      "aria-expanded": "false",
      title: "灯台"
    });
    var ring = el("span", "ml-orb-ring", { "aria-hidden": "true" });
    var flame = el("span", "ml-orb-flame", { "aria-hidden": "true" });
    var dot = el("span", "ml-orb-dot", { "aria-hidden": "true" });
    orb.appendChild(ring); orb.appendChild(flame); orb.appendChild(dot);

    var panel = el("section", "ml-panel", {
      id: "ml-panel",
      role: "dialog",
      "aria-modal": "true",
      hidden: ""
    });
    var grip = el("div", "ml-grip", { "aria-hidden": "true" });

    var head = el("header", "ml-head");
    var brand = el("div", "ml-brand");
    var mark = el("span", "ml-mark", { "aria-hidden": "true" });
    var brandText = el("div", "ml-brand-text");
    var name = el("span", "ml-name");
    var sub = el("span", "ml-sub");
    brandText.appendChild(name); brandText.appendChild(sub);
    brand.appendChild(mark); brand.appendChild(brandText);

    var headRight = el("div", "ml-head-right");
    var miniClock = el("span", "ml-mini-clock", { "aria-hidden": "true" });
    var closeBtn = el("button", "ml-icon ml-close", { type: "button", "aria-label": "关闭" });
    closeBtn.appendChild(svg("close"));
    headRight.appendChild(miniClock); headRight.appendChild(closeBtn);
    head.appendChild(brand); head.appendChild(headRight);

    var tabs = el("div", "ml-tabs", { role: "tablist", "aria-label": "灯台分类" });

    var body = el("div", "ml-body", { id: "ml-pane-host" });

    var foot = el("footer", "ml-foot");
    var note = el("span", "ml-foot-note");
    var status = el("span", "ml-foot-status");
    var ver = el("span", "ml-ver");
    foot.appendChild(note); foot.appendChild(status); foot.appendChild(ver);

    var wash = el("span", "ml-theme-wash", { "aria-hidden": "true" });

    var toast = el("div", "ml-toast", { role: "status", "aria-live": "polite", hidden: "" });
    var sr = el("div", "ml-sr", { "aria-live": "polite" });
    var fxLayer = el("div", "ml-fx-layer", { "aria-hidden": "true" });

    /* 首次引导：默认 panel:false 时没有悬浮球，新玩家容易找不到入口。
       一次性小卡停在右下角，不挡正文；打开/知道了后写 seen，不再出现。 */
    var coach = el("div", "ml-coach", { role: "status", "aria-live": "polite", hidden: "" });
    var coachTitle = el("div", "ml-coach-title");
    var coachText = el("p", "ml-coach-text");
    var coachActions = el("div", "ml-coach-actions");
    var coachOpen = el("button", "ml-btn ml-coach-open", { type: "button" });
    var coachDismiss = el("button", "ml-btn ml-btn-quiet ml-coach-dismiss", { type: "button" });
    coachActions.appendChild(coachOpen); coachActions.appendChild(coachDismiss);
    coach.appendChild(coachTitle); coach.appendChild(coachText); coach.appendChild(coachActions);

    panel.appendChild(grip); panel.appendChild(head); panel.appendChild(tabs);
    panel.appendChild(body); panel.appendChild(foot); panel.appendChild(wash);

    root.appendChild(ambient); root.appendChild(scrim); root.appendChild(orb); root.appendChild(panel);
    root.appendChild(toast); root.appendChild(sr); root.appendChild(fxLayer); root.appendChild(coach);
    doc.body.appendChild(root);

    els.root = root; els.ambient = ambient; els.scrim = scrim; els.orb = orb; els.orbRing = ring; els.orbDot = dot;
    els.panel = panel; els.grip = grip; els.head = head; els.tabs = tabs; els.body = body;
    els.miniClock = miniClock; els.closeBtn = closeBtn;
    els.nameNode = name; els.subNode = sub;
    els.footNote = note; els.footStatus = status; els.footVer = ver;
    els.wash = wash;
    els.toast = toast; els.sr = sr; els.fxLayer = fxLayer;
    els.coach = coach; els.coachTitle = coachTitle; els.coachText = coachText;
    els.coachOpen = coachOpen; els.coachDismiss = coachDismiss;

    coachOpen.addEventListener("click", function () { openPanel(); });
    coachDismiss.addEventListener("click", function () { markSeen(); });

    closeBtn.addEventListener("click", function () { closePanel("button"); });
    orb.addEventListener("pointerdown", onOrbDown);
    orb.addEventListener("click", function (e) {
      if (state.orbDrag === "moved") { state.orbDrag = null; return; }
      togglePanel();
    });
    panel.addEventListener("keydown", onPanelKey);
    grip.addEventListener("pointerdown", onGripDown);
    body.addEventListener("scroll", markPanelScrolling, { passive: true });
    window.addEventListener("scroll", markPanelScrolling, { passive: true });
    bindSheen();
  }

  function renderChrome() {
    if (!els.root) { return; }
    var s = C.strings(state.lang);
    els.root.setAttribute("aria-label", s["a11y.panel"]);
    els.panel.setAttribute("aria-label", s["a11y.panel"]);
    els.miniClock.textContent = "";
    if (els.nameNode) { els.nameNode.textContent = s["app.name"]; }
    if (els.subNode) { els.subNode.textContent = s["app.sub"]; }
    els.closeBtn.setAttribute("aria-label", s["misc.close"]);
    els.tabs.setAttribute("aria-label", s["a11y.tabs"]);
    els.footNote.textContent = s["app.readonly"];
    els.footVer.textContent = "v" + C.VERSION;
    if (els.coachTitle) { els.coachTitle.textContent = s["onboard.title"]; }
    if (els.coachText) { els.coachText.textContent = s["onboard.text"]; }
    if (els.coachOpen) { els.coachOpen.textContent = s["onboard.open"]; }
    if (els.coachDismiss) { els.coachDismiss.textContent = s["onboard.dismiss"]; }

    renderTabs();
    renderFooterStatus();
    fitTabs();
  }

  function renderTabs() {
    if (!els.tabs) { return; }
    var s = C.strings(state.lang);
    els.tabs.textContent = "";
    var keys = C.TAB_KEYS;
    keys.forEach(function (key) {
      var btn = el("button", "ml-tab", {
        type: "button", role: "tab", id: "ml-tab-" + key,
        "aria-controls": "ml-pane", "aria-selected": state.tab === key ? "true" : "false",
        "data-tab": key, tabindex: state.tab === key ? "0" : "-1"
      });
      var icon = svg(key);
      var label = el("span", "ml-tab-label");
      label.textContent = s["tab." + key];
      btn.appendChild(icon); btn.appendChild(label);
      btn.addEventListener("click", function () { activateTab(key, true); });
      btn.addEventListener("keydown", onTabKey);
      els.tabs.appendChild(btn);
    });
    var glint = el("span", "ml-tab-glint", { "aria-hidden": "true" });
    els.tabs.appendChild(glint);
    syncTabGlint();
  }

  /* 页签自适应：英文标签比中文两字长，390px 手机和 379px 桌面面板都会溢出。
     逐个量“图标 + 间距 + 标签 + 内边距”，只要有一个超过等分宽度就切 4+3 两行；
     中文/短标签保持单行，不改变现有布局。 */
  function fitTabs() {
    if (!els.tabs) { return; }
    var buttons = Array.prototype.slice.call(els.tabs.querySelectorAll(".ml-tab"));
    if (buttons.length < 2) { els.tabs.removeAttribute("data-wrap"); return; }
    els.tabs.removeAttribute("data-wrap");
    /* 380px 以下 CSS 已经切成三列，不再叠加 4 列规则。 */
    try {
      if (window.matchMedia && window.matchMedia("(max-width: 380px)").matches) { return; }
    } catch (e) { /* ignore */ }
    var per = 0;
    try { per = buttons[0].getBoundingClientRect().width || buttons[0].offsetWidth || 0; } catch (e2) { per = 0; }
    if (!per) { return; }
    var widths = buttons.map(function (btn) {
      var icon = btn.querySelector(".ml-ico");
      var label = btn.querySelector(".ml-tab-label");
      var iw = 0, lw = 0;
      try { iw = icon ? (icon.getBoundingClientRect().width || icon.offsetWidth || 0) : 0; } catch (e3) { iw = 0; }
      try { lw = label ? (label.getBoundingClientRect().width || label.offsetWidth || 0) : 0; } catch (e4) { lw = 0; }
      return iw + lw + 6;
    });
    var needWrap = false;
    for (var wi = 0; wi < widths.length; wi++) {
      if (widths[wi] > per + 0.5) { needWrap = true; break; }
    }
    if (needWrap) { els.tabs.setAttribute("data-wrap", "4"); }
  }

  /* 光线指示器跟当前页签走：用 offsetLeft/offsetWidth（不含滚动与变换），
     左右各内缩 8px，与旧的 ::after 下划线视觉宽度一致。 */
  function syncTabGlint() {
    if (!els.tabs) { return; }
    var glint = els.tabs.querySelector(".ml-tab-glint");
    var active = els.tabs.querySelector('.ml-tab[aria-selected="true"]');
    if (!glint || !active) { return; }
    glint.style.width = Math.max(0, active.offsetWidth - 16) + "px";
    glint.style.transform = "translateX(" + (active.offsetLeft + 8) + "px)";
    glint.style.opacity = "1";
  }

  function renderFooterStatus() {
    if (!els.footStatus) { return; }
    var s = C.strings(state.lang);
    var cls = "ml-foot-status";
    var label = "";
    if (!state.storageOK) { label = s["storage.no"]; cls += " is-warn"; }
    else if (state.host) { label = s["host.on"].replace("{ver}", String(state.host.apiVersion)); cls += " is-ok"; }
    else { label = s["host.none"]; }
    els.footStatus.className = cls;
    els.footStatus.textContent = label;
  }

  function activateTab(key, focus) {
    if (C.TAB_KEYS.indexOf(key) < 0) { return; }
    state.tab = key;
    state.settings.tab = key;
    saveSettings();
    if (els.tabs) {
      Array.prototype.forEach.call(els.tabs.children, function (btn) {
        if (!btn.classList || !btn.classList.contains("ml-tab")) { return; }
        var on = btn.getAttribute("data-tab") === key;
        btn.setAttribute("aria-selected", on ? "true" : "false");
        btn.setAttribute("tabindex", on ? "0" : "-1");
      });
    }
    syncTabGlint();
    if (focus) {
      var btn = els.tabs && els.tabs.querySelector('[data-tab="' + key + '"]');
      if (btn) { btn.focus(); }
    }
    try {
      var active = els.tabs && els.tabs.querySelector('[data-tab="' + key + '"]');
      if (active && active.scrollIntoView) { active.scrollIntoView({ block: "nearest", inline: "nearest" }); }
    } catch (e) { /* 滚动失败不影响切换 */ }
    renderActive();
    if (els.body) { els.body.scrollTop = 0; }
    if (els.sr) { els.sr.textContent = C.strings(state.lang)["tab." + key]; }
  }

  function onTabKey(e) {
    var idx = C.TAB_KEYS.indexOf(state.tab);
    var next = null;
    if (e.key === "ArrowRight") { next = C.TAB_KEYS[(idx + 1) % C.TAB_KEYS.length]; }
    else if (e.key === "ArrowLeft") { next = C.TAB_KEYS[(idx - 1 + C.TAB_KEYS.length) % C.TAB_KEYS.length]; }
    else if (e.key === "Home") { next = C.TAB_KEYS[0]; }
    else if (e.key === "End") { next = C.TAB_KEYS[C.TAB_KEYS.length - 1]; }
    if (next) { e.preventDefault(); activateTab(next, true); }
  }

  /* ---------------------------------------------------------------- 渲染 */

  function renderActive(animate, model) {
    if (!els.body) { return; }
    var t0 = (window.performance && typeof window.performance.now === "function") ? window.performance.now() : 0;
    var modelSafe = model || readModel();
    state.modelDegraded = !!modelSafe.degraded;
    /* 换页时同一页签会整块重建：只有用户主动开面板/切页签才播入场，
       数据刷新（换 passage、resize、宿主重排）不重播，避免整块闪一下。 */
    var refresh = animate === false;
    var keepScroll = refresh ? els.body.scrollTop : 0;
    els.body.textContent = "";
    var pane = el("div", "ml-pane", { id: "ml-pane", role: "tabpanel", "aria-labelledby": "ml-tab-" + state.tab, tabindex: "0", "data-refresh": refresh ? "1" : "0" });
    if (state.tab === "now") { renderNow(pane, modelSafe); }
    else if (state.tab === "vitals") { renderVitals(pane, modelSafe); }
    else if (state.tab === "worn") { renderWorn(pane, modelSafe); }
    else if (state.tab === "deco") { renderDeco(pane); }
    else if (state.tab === "system") { renderSystem(pane); }
    else if (state.tab === "switches") { renderSwitches(pane); }
    else { renderSettings(pane); }
    els.body.appendChild(pane);
    if (refresh && keepScroll) { els.body.scrollTop = keepScroll; }

    var clock = modelSafe.clock;
    if (els.miniClock) { els.miniClock.textContent = clock ? C.formatClock(clock.hour, clock.minute) : ""; }
    updateOrb(clock);
    renderFooterStatus();
    if (t0) { state.lastRenderMs = Math.round((window.performance.now() - t0) * 100) / 100; }
  }

  function updateOrb(clock) {
    if (!els.orb) { return; }
    var s = C.strings(state.lang);
    var phase = clock && clock.phase ? clock.phase : "unknown";
    els.root.setAttribute("data-phase", phase);
    /* 时段联动只看“时段有没有变”，不每帧重算：同一个 passage 里反复 passageend 不抖。
       玩家手动选主题时 setSetting 会把 themeMode 拨回 fixed，这里也就自然停手。 */
    var phaseChanged = state.phase !== phase;
    state.phase = phase;
    if (phaseChanged && state.settings && state.settings.themeMode === "phase") {
      var want = C.themedFor(state.settings, phase);
      if (els.root.getAttribute("data-theme") !== want) {
        els.root.setAttribute("data-theme", want);
        pulseTheme();
      }
    }
    if (!clock) {
      els.root.style.setProperty("--ml-day-pct", "0%");
      els.orb.setAttribute("data-degraded", "1");
      els.orb.setAttribute("aria-label", s["app.name"]);
      els.orb.setAttribute("title", s["app.name"]);
      return;
    }
    var pct = clock.progress === null ? 0 : clock.progress;
    els.root.style.setProperty("--ml-day-pct", pct.toFixed(1) + "%");
    els.orb.setAttribute("data-phase", clock.phase);
    els.orb.setAttribute("data-degraded", state.modelDegraded ? "1" : "0");
    els.orb.setAttribute("aria-label", C.fmt(s["orb.label"], { date: clock.date, clock: C.formatClock(clock.hour, clock.minute) }));
    els.orb.setAttribute("title", C.formatClock(clock.hour, clock.minute) + " · " + s["phase." + clock.phase]);
  }

  function setBarFill(fill, pct) {
    var n = Math.max(0, Math.min(100, Number(pct) || 0));
    fill.style.setProperty("--ml-bar-scale", (n / 100).toFixed(3));
  }

  function statCard(label, value, tone) {
    var card = el("div", "ml-stat" + (tone ? " is-" + tone : ""));
    ui(card, "card", tone || "normal");
    var k = el("span", "ml-stat-k"); k.textContent = label;
    var v = el("strong", "ml-stat-v"); v.textContent = value;
    card.appendChild(k); card.appendChild(v);
    return card;
  }

  function deltaFor(key) {
    var list = state.deltas || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].key === key) { return list[i]; }
    }
    return null;
  }

  /* 本步变化：只列真正改变的项，方向和数值同时给出（不只靠颜色）。
     最多 3 条，其余收成“另有 N 项”，避免一屏数字刷屏。 */
  function renderDeltaStrip(pane) {
    var s = C.strings(state.lang);
    var list = state.deltas || [];
    var strip = el("div", "ml-delta", { "aria-live": "polite", "data-ml-delta": "1" });
    var head = el("div", "ml-delta-h");
    head.textContent = s["now.delta"];
    strip.appendChild(head);
    var go = el("button", "ml-delta-go", { type: "button", "aria-label": s["now.deltaGo"] });
    go.textContent = s["now.deltaGo"] + " ›";
    go.addEventListener("click", function () { setSetting("tab", "vitals", true); });
    if (!list.length) {
      var calm = el("span", "ml-delta-none");
      calm.textContent = s["now.deltaNone"];
      strip.appendChild(calm);
      strip.appendChild(go);
      pane.appendChild(strip);
      return;
    }
    var shown = list.slice(0, 3);
    shown.forEach(function (d) {
      var up = d.delta > 0;
      var chip = el("span", "ml-delta-chip " + barTone(d.key) + (up ? " is-up" : " is-down"), {
        "data-key": d.key,
        title: s["vital." + d.key] + " " + d.from + "% → " + d.to + "%"
      });
      var arrow = el("i", "ml-delta-arrow");
      arrow.textContent = up ? "↑" : "↓";
      var name = el("span", "ml-delta-k");
      name.textContent = s["vital." + d.key];
      var num = el("strong", "ml-delta-v");
      num.textContent = (up ? "+" : "−") + Math.abs(d.delta);
      chip.appendChild(arrow); chip.appendChild(name); chip.appendChild(num);
      strip.appendChild(chip);
    });
    if (list.length > shown.length) {
      var more = el("span", "ml-delta-more");
      more.textContent = C.fmt(s["delta.more"], { n: list.length - shown.length });
      strip.appendChild(more);
    }
    strip.appendChild(go);
    pane.appendChild(strip);
  }

  function renderNow(pane, model) {
    var s = C.strings(state.lang);
    var clock = model.clock;

    var hero = el("div", "ml-hero");
    var ring = el("div", "ml-ring");
    var pct = clock && clock.progress !== null ? clock.progress : 0;
    ring.style.setProperty("--ml-pct", Math.max(0.2, pct).toFixed(1) + "%");
    var core = el("div", "ml-ring-core");
    var timeNode = el("div", "ml-ring-time");
    timeNode.textContent = clock ? C.formatClock(clock.hour, clock.minute) : "--:--";
    var cap = el("div", "ml-ring-cap");
    cap.textContent = clock ? s["now.progress"] + " " + Math.round(pct) + "%" : s["now.noTime"];
    core.appendChild(timeNode); core.appendChild(cap);
    ring.appendChild(core);
    hero.appendChild(ring);

    var meta = el("div", "ml-hero-meta");
    var date = el("div", "ml-date");
    date.textContent = clock ? (clock.date + (clock.weekday ? " · " + clock.weekday : "")) : "—";
    var chip = el("div", "ml-chip");
    chip.textContent = clock ? s["phase." + clock.phase] : s["phase.unknown"];
    chip.setAttribute("data-phase", clock ? clock.phase : "unknown");
    var hint = el("div", "ml-hint");
    hint.textContent = s["now.clockHint"];
    meta.appendChild(date); meta.appendChild(chip); meta.appendChild(hint);
    hero.appendChild(meta);
    pane.appendChild(hero);
    renderDeltaStrip(pane);

    var cards = el("div", "ml-cards");
    cards.appendChild(statCard(s["now.money"], C.formatMoney(model.money), "accent"));
    var sceneCard = statCard(s["now.scene"], model.scene || s["misc.untitled"], "");
    var sceneVal = sceneCard.querySelector(".ml-stat-v");
    if (sceneVal && model.scene) { sceneVal.setAttribute("title", model.scene); }
    cards.appendChild(sceneCard);
    cards.appendChild(statCard(s["now.phase"], clock ? s["phase." + clock.phase] : s["phase.unknown"], ""));
    pane.appendChild(cards);

    /* 身心速览：只抽三项，填满此刻页留白，同时避免与“身心”页重复全量信息 */
    var quickKeys = ["willpower", "stress", "trauma"];
    var quickVitals = (model.vitals || []).filter(function (v) { return quickKeys.indexOf(v.key) >= 0; });
    if (quickVitals.length) {
      var quick = el("div", "ml-quick");
      ui(quick, "section", "normal");
      var quickHead = el("div", "ml-quick-h");
      quickHead.textContent = s["now.quick"];
      quick.appendChild(quickHead);
      var quickGrid = el("div", "ml-quick-grid");
      quickVitals.forEach(function (v) {
        var cell = el("div", "ml-quick-i");
        var top = el("div", "ml-quick-top");
        var dot = el("i", "ml-quick-dot " + barTone(v.key));
        var name = el("span", "ml-quick-k");
        name.textContent = s["vital." + v.key];
        var val = el("span", "ml-quick-v");
        val.textContent = C.numText(v.value);
        top.appendChild(dot); top.appendChild(name); top.appendChild(val);
        var track = el("span", "ml-quick-track");
        var fill = el("i", "ml-bar-fill " + barTone(v.key));
        setBarFill(fill, v.pct);
        track.appendChild(fill);
        cell.appendChild(top); cell.appendChild(track);
        quickGrid.appendChild(cell);
      });
      quick.appendChild(quickGrid);
      pane.appendChild(quick);
    }

    renderBridge(pane, model.thirdParty);

    if (model.degraded) {
      var warn = el("p", "ml-note is-warn");
      warn.textContent = s["misc.degraded"];
      pane.appendChild(warn);
    }
  }

  function renderBridge(pane, bridge) {
    if (!bridge) { return; }
    var s = C.strings(state.lang);
    var rows = [];
    var dyn = bridge.dynamicest;
    var deco = bridge.decorations;
    if (dyn && dyn.installed) {
      var dynMeta = dyn.initialized
        ? C.fmt(s["bridge.dynMeta"], {
            flash: onOff(dyn.flash), bar: onOff(dyn.timebar),
            opacity: dyn.opacity === null || dyn.opacity === undefined ? "?" : Math.round(Math.max(0, Math.min(1, dyn.opacity)) * 100)
          })
        : s["bridge.uninit"];
      rows.push(bridgeRow("dynamicest", s["bridge.dyn"], dynMeta, s));
    }
    if (deco && deco.installed) {
      var decoMeta = deco.initialized
        ? C.fmt(s["bridge.decoMeta"], {
            fg: deco.foreground || s["bridge.none"],
            bg: deco.background || s["bridge.none"],
            auto: onOff(deco.autoBackground)
          })
        : s["bridge.uninit"];
      rows.push(bridgeRow("decorations", s["bridge.deco"], decoMeta, s));
    }
    if (!rows.length) { return; }

    var wrap = el("div", "ml-bridge", { "aria-label": s["bridge.title"] });
    var head = el("div", "ml-bridge-h");
    var title = el("span", "ml-bridge-title"); title.textContent = s["bridge.title"];
    var note = el("span", "ml-bridge-note"); note.textContent = s["bridge.note"];
    head.appendChild(title); head.appendChild(note); wrap.appendChild(head);
    rows.forEach(function (row) { wrap.appendChild(row); });
    pane.appendChild(wrap);
    pane.addEventListener("click", function (ev) {
      var node = ev.target;
      while (node && node !== pane) {
        var kind = node.getAttribute && node.getAttribute("data-ml-bridge");
        if (kind) { ev.preventDefault(); openThirdParty(kind); return; }
        node = node.parentNode;
      }
    });
  }

  function bridgeRow(kind, name, meta, s) {
    var row = el("div", "ml-bridge-row");
    var main = el("div", "ml-bridge-main");
    var k = el("span", "ml-bridge-name"); k.textContent = name;
    var v = el("span", "ml-bridge-meta"); v.textContent = meta;
    main.appendChild(k); main.appendChild(v);
    var btn = el("button", "ml-btn ml-bridge-open", { type: "button", "data-ml-bridge": kind });
    btn.textContent = s["bridge.open"];
    row.appendChild(main); row.appendChild(btn);
    return row;
  }

  function onOff(value) {
    if (value === null || value === undefined) { return "?"; }
    return value ? C.strings(state.lang)["bridge.on"] : C.strings(state.lang)["bridge.off"];
  }

  function controlVisible(n) {
    if (!n || n.disabled) { return false; }
    if (doc.documentElement.contains && !doc.documentElement.contains(n)) { return false; }
    /* 灯台自己的浮卡也在这个文档里；不能把卡里的同名按钮当成第三方入口。 */
    if (n.closest && n.closest("#ml-root")) { return false; }
    try {
      var cs = window.getComputedStyle(n);
      if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) { return false; }
    } catch (e) { /* ignore */ }
    if (n.offsetParent !== null) { return true; }
    /* position:fixed 的控件 offsetParent 可能为 null，退回真实几何。 */
    try {
      var r = n.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    } catch (e2) { return false; }
  }

  function findButton(root, rx, allowAnchor, skipCe) {
    if (!root) { return null; }
    var nodes = root.querySelectorAll("button,input[type=button],a,div.div-link");
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      /* 原生 Options 只认按钮；第三方入口可能是 <a>，由 allowAnchor 放行。 */
      if (!allowAnchor && n.tagName === "A") { continue; }
      /* CE 面板自己也有叫「设置」的页签，找游戏 Options 时必须跳过，
         否则会把玩家丢进 CE 设置、再因为找不到第三方入口而报“没找到”。 */
      if (skipCe && n.closest && n.closest("#cheat_extended_options,#CE_settingsDiv,.CEtab,.CEbuttonBar,.CEDISPLAY,#mce-root")) { continue; }
      var label = n.tagName === "INPUT" ? n.value : (n.textContent || "");
      if (rx.test(label.trim()) && controlVisible(n)) { return n; }
    }
    return null;
  }

  function findOptionsButton() {
    /* 原生 Options 是按钮；不要扩大到全文档 <a>，否则正文里恰好叫“选项”的链接会被误认。
       DoL 与 CE 的原生菜单项有相当一部分是 div.div-link（内部 a 带 pointer-events:none），
       只在浮层/侧栏/菜单三个原生根里放宽文字，不放宽到全文档。 */
    var scoped = [doc.getElementById("customOverlay"), doc.getElementById("ui-bar"), doc.getElementById("menu")];
    for (var i = 0; i < scoped.length; i++) {
      var hit = findButton(scoped[i], /^(选项|Options|设置|Settings)$/i, true, true);
      if (hit) { return hit; }
    }
    return findButton(doc, /^(选项|Options)$/i, false, true);
  }

  function findOverlayButton(kind) {
    var rx = kind === "dynamicest" ? /极致动态|Dynamicest/i : /前景背景|DecoMod/i;
    /* decorations 的入口由 MapleBirch 的 MenuSmall 注入在侧栏
       #overlayButtons（FEATS 旁），并不在 #customOverlay 里；先查弹层，
       再查侧栏和菜单。 */
    var roots = [
      doc.getElementById("customOverlay"),
      doc.getElementById("overlayButtons"),
      doc.getElementById("ui-bar"),
      doc.getElementById("menu")
    ];
    for (var i = 0; i < roots.length; i++) {
      var hit = findButton(roots[i], rx, true);
      if (hit) { return hit; }
    }
    return null;
  }

  function openThirdParty(kind) {
    if (state.disposed) { return; }
    var existing = findOverlayButton(kind);
    if (existing) {
      closePanel("bridge");
      clearTimeout(state.thirdPartyTimer);
      state.thirdPartyTimer = setTimeout(function () {
        state.thirdPartyTimer = 0;
        if (state.disposed) { return; }
        if (existing.isConnected) { existing.click(); } else { toast(text("bridge.openFail")); }
      }, 260);
      return;
    }
    var options = findOptionsButton();
    if (!options) { toast(text("bridge.openFail")); return; }
    closePanel("bridge");
    try { options.click(); } catch (e) { toast(text("bridge.openFail")); return; }
    clearTimeout(state.thirdPartyTimer);
    state.thirdPartyTimer = setTimeout(function () {
      state.thirdPartyTimer = 0;
      if (state.disposed) { return; }
      var target = findOverlayButton(kind);
      if (target && target.isConnected) { target.click(); } else { toast(text("bridge.openFail")); }
    }, 450);
  }

  function barTone(key) {
    if (key === "willpower") { return "is-jade"; }
    if (key === "stress") { return "is-amber"; }
    if (key === "trauma") { return "is-danger"; }
    if (key === "arousal") { return "is-rose"; }
    return "is-cool";
  }

  function renderInsights(pane, model) {
    var s = C.strings(state.lang);
    var wrap = el("div", "ml-trend");
    ui(wrap, "section", "normal");
    var head = el("div", "ml-trend-head");
    var title = el("span", "ml-trend-title");
    title.textContent = s["vitals.trend"];
    var snap = el("button", "ml-btn ml-btn-quiet ml-trend-snap", { type: "button" });
    snap.textContent = s["vitals.snapshot"];
    snap.addEventListener("click", function () {
      var out = exportVitalsSnapshot(model);
      toast(text(out ? "vitals.snapshotOk" : "vitals.snapshotFail"));
    });
    head.appendChild(title); head.appendChild(snap);
    wrap.appendChild(head);

    var thresholds = {
      stress: state.settings.alertStress,
      trauma: state.settings.alertTrauma,
      tiredness: state.settings.alertTired,
      arousal: state.settings.alertArousal,
      pain: state.settings.alertPain
    };
    var byKey = {};
    (model.vitals || []).forEach(function (v) { byKey[v.key] = v; });
    var hits = [];
    INSIGHT_KEYS.forEach(function (key) {
      var v = byKey[key];
      var limit = thresholds[key];
      if (!v || typeof limit !== "number") { return; }
      if (v.pct >= limit) { hits.push({ key: key, v: v, limit: limit }); }
    });
    if (hits.length) {
      var alerts = el("div", "ml-trend-alerts", { role: "status", "aria-live": "polite" });
      var nextAlerts = {};
      hits.forEach(function (hit) {
        var isNew = !state.lastAlerts[hit.key];
        nextAlerts[hit.key] = true;
        var chip = el("span", "ml-trend-alert is-" + hit.key + (isNew ? " is-new" : ""), {
          "data-key": hit.key
        });
        /* 颜色 + 符号 + 文字三重冗余：色弱或灰度下仍能读出“超阈值”。 */
        var mark = el("i", "ml-trend-alert-mark", { "aria-hidden": "true" });
        mark.textContent = "!";
        var label = el("span", "ml-trend-alert-text");
        label.textContent = C.fmt(s["vitals.alert"], {
          name: s["vital." + hit.key], pct: Math.round(hit.v.pct), limit: hit.limit
        });
        chip.appendChild(mark); chip.appendChild(label);
        alerts.appendChild(chip);
      });
      state.lastAlerts = nextAlerts;
      wrap.appendChild(alerts);
    } else {
      state.lastAlerts = {};
      var calm = el("p", "ml-note is-faint ml-trend-calm");
      calm.textContent = s["vitals.alertNone"];
      wrap.appendChild(calm);
    }

    var points = (state.insights && state.insights.points) || [];
    if (points.length < 2) {
      var empty = el("p", "ml-note is-faint");
      empty.textContent = s["vitals.trendEmpty"];
      wrap.appendChild(empty);
      pane.appendChild(wrap);
      return;
    }
    var chart = el("div", "ml-trend-chart");
    var note = el("p", "ml-note is-faint ml-trend-detail");
    var noteDefault = C.fmt(s["vitals.trendNote"], { n: points.length }) + " · " + s["trend.hint"];
    note.textContent = noteDefault;
    function resetReadout() { note.textContent = noteDefault; }
    function showReadout(key, series, idx) {
      var item = series[idx];
      if (!item) { return; }
      note.textContent = C.fmt(s["trend.readout"], {
        name: s["vital." + key], pct: Math.round(item.v), step: item.step, total: points.length
      });
    }
    INSIGHT_KEYS.forEach(function (key) {
      var series = [];
      points.forEach(function (p, idx) {
        var v = p.values ? p.values[key] : NaN;
        if (isFinite(v)) { series.push({ v: v, step: idx + 1 }); }
      });
      if (series.length < 2) { return; }
      var values = series.map(function (item) { return item.v; });
      var row = el("div", "ml-trend-row", { "data-key": key });
      var label = el("span", "ml-trend-k");
      label.textContent = s["vital." + key];
      var line = sparkline(values, {
        threshold: thresholds[key],
        onPick: function (i) { showReadout(key, series, i); },
        onLeave: resetReadout
      });
      line.setAttribute("aria-label", s["vital." + key] + " " + Math.round(values[values.length - 1]) + "%");
      var value = el("span", "ml-trend-v");
      value.textContent = Math.round(values[values.length - 1]) + "%";
      var marks = el("span", "ml-trend-marks");
      marks.textContent = "▲" + Math.round(Math.max.apply(null, values)) + " ▼" + Math.round(Math.min.apply(null, values));
      marks.setAttribute("title", s["trend.peakHigh"] + " / " + s["trend.peakLow"]);
      row.appendChild(label); row.appendChild(line); row.appendChild(marks); row.appendChild(value);
      chart.appendChild(row);
    });
    wrap.appendChild(chart);
    wrap.appendChild(note);
    pane.appendChild(wrap);
  }

  function renderVitals(pane, model) {
    var s = C.strings(state.lang);
    renderInsights(pane, model);
    var list = el("div", "ml-vitals");
    var shown = 0;
    (model.vitals || []).forEach(function (v) {
      shown++;
      var row = el("div", "ml-vrow", { "data-key": v.key });
      ui(row, "row", v.over ? "danger" : "normal");
      var k = el("span", "ml-vrow-k");
      k.textContent = s["vital." + v.key];
      var bar = el("span", "ml-bar");
      var fill = el("i", "ml-bar-fill " + barTone(v.key));
      setBarFill(fill, v.pct);
      bar.appendChild(fill);
      var val = el("span", "ml-vrow-v");
      val.textContent = C.numText(v.value);
      if (v.max !== null && v.max !== undefined) {
        var small = el("small");
        small.textContent = "/" + C.numText(v.max) + (v.over ? " ↑" : "");
        val.appendChild(small);
      }
      row.appendChild(k); row.appendChild(bar); row.appendChild(val);
      var d = deltaFor(v.key);
      if (d) {
        var chip = el("span", "ml-vdelta " + barTone(v.key) + (d.delta > 0 ? " is-up" : " is-down"), {
          "data-key": v.key, title: d.from + "% → " + d.to + "%"
        });
        chip.textContent = (d.delta > 0 ? "↑" : "↓") + Math.abs(d.delta);
        row.appendChild(chip);
      }
      list.appendChild(row);
    });
    if (!shown) {
      var none = el("p", "ml-note");
      none.textContent = s["vital.none"];
      pane.appendChild(none);
    } else {
      pane.appendChild(list);
      if (model.missingVitals) {
        var miss = el("p", "ml-note is-warn");
        miss.textContent = C.fmt(s["vital.missing"], { n: model.missingVitals });
        pane.appendChild(miss);
      }
    }
  }

  function renderWorn(pane, model) {
    var s = C.strings(state.lang);
    var labels = C.SLOT_LABELS[state.lang] || C.SLOT_LABELS.zh;
    var head = el("p", "ml-note");
    head.textContent = C.fmt(s["worn.count"], { n: model.wornCount || 0, total: (model.worn || []).length });
    pane.appendChild(head);

    var grid = el("div", "ml-worn");
    (model.worn || []).forEach(function (w) {
      var cell = el("div", "ml-slot");
      var shown = state.lang === "zh" && w.cn ? w.cn : w.name;
      ui(cell, "card", shown ? "filled" : "empty");
      var sk = el("span", "ml-slot-k");
      sk.textContent = labels[w.slot] || w.slot;
      var sv = el("span", "ml-slot-v" + (shown ? "" : " is-empty"));
      sv.textContent = shown || s["worn.empty"];
      if (shown) { sv.setAttribute("title", w.cn && w.name ? w.cn + " · " + w.name : shown); }
      cell.appendChild(sk); cell.appendChild(sv);
      grid.appendChild(cell);
    });
    pane.appendChild(grid);

    var note = el("p", "ml-note is-faint");
    note.textContent = s["worn.note"];
    pane.appendChild(note);
  }

  function dlRow(key, value) {
    var row = el("div", "ml-dl-row");
    ui(row, "row", "normal");
    var dt = el("dt"); dt.textContent = key;
    var dd = el("dd"); dd.textContent = value;
    row.appendChild(dt); row.appendChild(dd);
    return row;
  }

  function viewportLabel() {
    var w = window.innerWidth || 0;
    var h = window.innerHeight || 0;
    return w + " × " + h;
  }

  function renderSystem(pane) {
    var s = C.strings(state.lang);
    var dl = el("dl", "ml-dl");

    dl.appendChild(dlRow(s["sys.version"], "v" + C.VERSION));
    dl.appendChild(dlRow(s["sys.game"], getGameVersion() || "—"));
    dl.appendChild(dlRow(s["sys.sugar"], getSugarVersion() || "—"));
    dl.appendChild(dlRow(s["sys.host"], state.host ? s["host.on"].replace("{ver}", String(state.host.apiVersion)) : s["host.none"]));
    dl.appendChild(dlRow(s["sys.layout"], viewportLabel() + " · " + (state.sheet ? s["sys.sheet"] : s["sys.float"])));
    dl.appendChild(dlRow(s["sys.storage"], state.storageOK ? s["storage.ok"] : s["storage.no"]));
    var configured = C.motionLevelOf(state.settings);
    var motionText = s["motion." + configured];
    if (prefersReduced() && configured !== "calm") {
      motionText = s["motion.reducedShort"];
      dl.appendChild(dlRow(s["sys.motion"], motionText));
      dl.appendChild(dlRow("", s["motion.reducedNote"]));
    } else {
      dl.appendChild(dlRow(s["sys.motion"], motionText));
    }
    dl.appendChild(dlRow(s["sys.mode"], state.settings.theme === "auto" ? s["mode.auto"] : s["mode.manual"]));
    var canary = C.selectorCanary(doc);
    dl.appendChild(dlRow(s["system.canary"], canary.ok ? (s["system.canaryOk"] + " · " + canary.hit + "/" + canary.total) : (s["system.canaryBad"] + ": " + canary.requiredMissing.join(", "))));
    pane.appendChild(dl);

    var compat = nativeCompat();
    var compatBox = el("section", "ml-compat", { "data-ml-compat": "1" });
    compatBox.appendChild(nodeText("h4", s["system.compat"], "ml-compat-title"));
    compatBox.appendChild(nodeText("p", s["system.compatHint"], "ml-note is-faint"));
    if (!compat) {
      compatBox.appendChild(nodeText("p", s["system.compatNone"], "ml-note"));
    } else if (!compat.detected.length) {
      compatBox.appendChild(nodeText("p", s["system.compatNone"], "ml-note"));
    } else {
      compat.detected.forEach(function (row) {
        var item = el("div", "ml-compat-row", { "data-compat-id": row.id });
        var head = el("div", "ml-compat-head");
        head.appendChild(nodeText("strong", row.name, "ml-compat-name"));
        head.appendChild(nodeText("span", row.hits.length ? (row.hits[0].selector + " · " + row.hits[0].count) : "api", "ml-compat-sel"));
        item.appendChild(head);
        var actionKey = row.actionKey || COMPAT_ACTION_KEYS[row.id];
        item.appendChild(nodeText("p", (actionKey && s[actionKey]) || row.action, "ml-compat-action"));
        compatBox.appendChild(item);
      });
    }
    pane.appendChild(compatBox);

    var perf = el("section", "ml-perf", { "data-ml-perf": "1" });
    perf.appendChild(nodeText("h4", s["system.perf"], "ml-perf-title"));
    perf.appendChild(nodeText("p", s["system.perfHint"], "ml-note is-faint"));
    var table = el("dl", "ml-dl ml-perf-dl");
    function perfRow(key, value) { table.appendChild(dlRow(s[key], value)); }
    var snap = null;
    try {
      var napi = window.MapleLanternNative;
      snap = napi && typeof napi.perfSnapshot === "function" ? napi.perfSnapshot() : null;
    } catch (e) { snap = null; }
    if (snap) {
      var saved = Number(snap.writesSaved) || 0;
      var wrote = Number(snap.writes) || 0;
      var ratio = wrote + saved > 0 ? Math.round(saved / (wrote + saved) * 100) : 0;
      perfRow("perf.applies", String(snap.applies));
      perfRow("perf.writes", String(wrote));
      perfRow("perf.saved", saved + " · " + ratio + "%");
      perfRow("perf.sweeps", String(snap.sweeps));
      perfRow("perf.packs", String(snap.packs));
      perfRow("perf.ce", String(snap.ceNorm));
    }
    perfRow("perf.render", state.lastRenderMs ? state.lastRenderMs + " ms" : "—");
    if (state.boot) {
      var worst = BOOT_STEPS.reduce(function (acc, k) {
        return state.boot[k] > state.boot[acc] ? k : acc;
      }, BOOT_STEPS[0]);
      perfRow("perf.boot", state.boot.total + " ms · " + s["perf." + worst] + " " + state.boot[worst]);
    }
    perfRow("perf.longTask", state.longTasks.n + " · " + state.longTasks.max + " ms");
    perf.appendChild(table);
    var perfActions = el("div", "ml-set-actions");
    var resetPerf = el("button", "ml-btn ml-btn-quiet ml-btn-sm", { type: "button" });
    resetPerf.textContent = s["perf.reset"];
    resetPerf.addEventListener("click", function () {
      try {
        var api = window.MapleLanternNative;
        if (api && typeof api.resetPerf === "function") { api.resetPerf(); }
      } catch (e) { /* 原生层不可用只影响计数 */ }
      state.lastRenderMs = 0;
      state.boot = null;
      state.longTasks = { n: 0, max: 0 };
      renderActive();
    });
    perfActions.appendChild(resetPerf);
    perf.appendChild(perfActions);
    pane.appendChild(perf);

    var copy = el("button", "ml-btn ml-btn-wide", { type: "button" });
    ui(copy, "action", "normal");
    copy.appendChild(svg("copy"));
    var span = el("span"); span.textContent = s["system.copy"];
    copy.appendChild(span);
    copy.addEventListener("click", function () {
      var payload = JSON.stringify(C.buildDiagnostics({
        game: getGameVersion(),
        sugarCube: getSugarVersion(),
        host: state.host,
        viewport: { width: window.innerWidth, height: window.innerHeight },
        breakpoint: state.sheet ? "sheet" : "float",
        storage: state.storageOK,
        reducedMotion: !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches),
        theme: state.settings.theme,
        lang: state.lang,
        repaired: state.repaired,
        stateReadable: !!getVars(),
        canary: C.selectorCanary(doc),
        compat: nativeCompat(),
        at: new Date().toISOString()
      }), null, 2);
      copyText(payload).then(function (ok) { toast(ok ? s["system.copied"] : s["system.copyFail"]); });
    });
    pane.appendChild(copy);
  }

  function copyText(value) {
    return new Promise(function (resolve) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(value).then(function () { resolve(true); }, function () { resolve(false); });
          return;
        }
      } catch (e) { /* fall through */ }
      try {
        var ta = doc.createElement("textarea");
        ta.value = value;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        doc.body.appendChild(ta);
        ta.select();
        var ok = doc.execCommand && doc.execCommand("copy");
        doc.body.removeChild(ta);
        resolve(!!ok);
      } catch (e2) { resolve(false); }
    });
  }

  /* 原生模块开关：只控制原版 UI 的替换层，不控制灯台浮窗自己的页签/页脚。 */
  function renderDeco(pane) {
    var api = window.MapleLanternDecoPanel;
    if (api && typeof api.renderPage === "function") {
      api.renderPage(pane);
      return;
    }
    var box = el("div", "ml-field");
    ui(box, "section", "loading");
    var hint = el("p", "ml-note is-faint");
    hint.textContent = C.strings(state.lang)["deco.loading"] || "布景模块尚未就绪";
    box.appendChild(hint);
    pane.appendChild(box);
  }

  function renderSwitches(pane) {
    var s = C.strings(state.lang);
    var note = el("p", "ml-note");
    note.textContent = s["switches.note"];
    pane.appendChild(note);

    var items = C.OPTION_SWITCHES.filter(function (def) { return !def.nested; }).map(function (def) {
      return {
        key: def.key,
        label: s[def.labelKey],
        hint: s[def.hintKey],
        defaultOn: def.defaultOn !== false
      };
    });

    items.forEach(function (item) {
      var box = el("div", "ml-field ml-field--opt", { "data-opt-key": item.key });
      ui(box, "section", "normal");
      var k = el("div", "ml-field-k");
      var label = el("span", "ml-field-label");
      label.textContent = item.label;
      k.appendChild(label);
      var hint = el("p", "ml-note is-faint");
      hint.textContent = item.hint;
      k.appendChild(hint);
      var wrap = el("div", "ml-switch-wrap");
      ui(wrap, "row", "normal");
      var isOn = C.optionEnabled(state.settings, item.key);
      var sizeBox = null;
      var quickBox = null;
      var quickDetail = null;
      if (item.key === "optFloatNext") {
        box.classList.add("ml-field--float");
        sizeBox = el("div", "ml-next-size", { "data-next-size": "1" });
        sizeBox.hidden = !isOn;
        var sizeHint = el("p", "ml-next-size-hint");
        sizeHint.textContent = s["next.sizeHint"];
        sizeBox.appendChild(sizeHint);
        [["nextWidth", 100, 240, "next.width"], ["nextHeight", 100, 200, "next.height"]].forEach(function (def) {
          var row = el("div", "ml-next-size-row");
          var sizeLabel = el("div", "ml-next-size-k");
          sizeLabel.textContent = s[def[3]];
          var ctl = makeRangeControl(def[0], def[1], def[2], 5, s[def[3]], function (v) { return v + "%"; }, syncNative);
          row.appendChild(sizeLabel);
          row.appendChild(ctl.node);
          sizeBox.appendChild(row);
        });

        quickBox = el("div", "ml-quick-settings", { "data-quick-next-settings": "1" });
        quickBox.hidden = !isOn;
        var quickOn = state.settings.optQuickNext === true;
        var qField = el("div", "ml-quick-field", { "data-opt-key": "optQuickNext" });
        var qK = el("div", "ml-field-k");
        var qLabel = el("span", "ml-field-label");
        qLabel.textContent = s["quick.title"];
        var qHint = el("p", "ml-note is-faint");
        qHint.textContent = s["quick.hint"];
        qK.appendChild(qLabel); qK.appendChild(qHint);
        var qWrap = el("div", "ml-switch-wrap");
        var qSw = el("button", "ml-switch", {
          type: "button", role: "switch",
          "aria-checked": quickOn ? "true" : "false",
          "aria-label": s["quick.title"]
        });
        qSw.appendChild(el("span", "ml-knob", { "aria-hidden": "true" }));
        qWrap.appendChild(qSw);
        qField.appendChild(qK); qField.appendChild(qWrap);
        quickBox.appendChild(qField);

        quickDetail = el("div", "ml-quick-detail", { "data-quick-detail": "1" });
        quickDetail.hidden = !quickOn;
        function addQuickText(def) {
          var field = el("div", "ml-quick-textfield");
          var lab = el("p", "ml-field-label");
          lab.textContent = def.label;
          var hintEl = el("p", "ml-note is-faint");
          hintEl.textContent = def.hint;
          var ta = el("textarea", "ml-textarea", {
            "data-quick-text": def.kind, rows: String(def.rows), spellcheck: "false",
            "aria-label": def.label
          });
          ta.value = (state.settings[def.key] || []).join("\n");
          var actions = el("div", "ml-quick-actions");
          var resetBtn = el("button", "ml-btn ml-btn-sm", { type: "button", "data-quick-action": def.action });
          resetBtn.textContent = def.actionLabel;
          if (def.kind === "rules") {
            ta.addEventListener("change", function () {
              var list = C.cleanQuickRules(String(ta.value || "").split(/\r?\n/));
              ta.value = list.join("\n");
              setSetting("quickNextRules", list, false);
            });
            resetBtn.addEventListener("click", function () {
              var list = C.QUICK_NEXT_RULES.slice();
              ta.value = list.join("\n");
              setSetting("quickNextRules", list, false);
            });
          } else {
            ta.addEventListener("change", function () {
              var list = C.cleanQuickBlacklist(String(ta.value || "").split(/\r?\n/));
              ta.value = list.join("\n");
              setSetting("quickNextBlacklist", list, false);
            });
            resetBtn.addEventListener("click", function () {
              ta.value = "";
              setSetting("quickNextBlacklist", [], false);
            });
          }
          actions.appendChild(resetBtn);
          field.appendChild(lab); field.appendChild(hintEl); field.appendChild(ta); field.appendChild(actions);
          return field;
        }
        quickDetail.appendChild(addQuickText({
          kind: "rules", key: "quickNextRules", rows: 5,
          label: s["quick.rules"], hint: s["quick.rulesHint"],
          action: "reset-rules", actionLabel: s["quick.resetRules"]
        }));
        quickDetail.appendChild(addQuickText({
          kind: "blacklist", key: "quickNextBlacklist", rows: 3,
          label: s["quick.blacklist"], hint: s["quick.blacklistHint"],
          action: "clear-blacklist", actionLabel: s["quick.clearBlacklist"]
        }));
        quickBox.appendChild(quickDetail);
        qSw.addEventListener("click", function () {
          var nextQuick = state.settings.optQuickNext !== true;
          state.settings.optQuickNext = nextQuick;
          qSw.setAttribute("aria-checked", nextQuick ? "true" : "false");
          if (quickDetail) { quickDetail.hidden = !nextQuick; }
          setSetting("optQuickNext", nextQuick, false);
        });
      }
      var sw = el("button", "ml-switch", {
        type: "button", role: "switch",
        "aria-checked": isOn ? "true" : "false",
        "aria-label": item.label
      });
      sw.appendChild(el("span", "ml-knob", { "aria-hidden": "true" }));
      sw.addEventListener("click", function () {
        var next = item.defaultOn === false
          ? state.settings[item.key] !== true
          : state.settings[item.key] === false;
        state.settings[item.key] = next;
        sw.setAttribute("aria-checked", next ? "true" : "false");
        if (sizeBox) { sizeBox.hidden = !next; }
        if (quickBox) { quickBox.hidden = !next; }
        setSetting(item.key, next, false);
      });
      wrap.appendChild(sw);
      if (item.key === "optFloatNext") {
        var reset = el("button", "ml-btn ml-btn-sm ml-next-reset", { type: "button" });
        reset.textContent = s["next.resetPos"];
        reset.addEventListener("click", function () {
          try { window.localStorage.removeItem("MapleLantern.nextPos.v1"); } catch (e) {}
          syncNative();
        });
        wrap.appendChild(reset);
      }
      box.appendChild(k); box.appendChild(wrap);
      if (sizeBox) { box.appendChild(sizeBox); }
      if (quickBox) { box.appendChild(quickBox); }
      pane.appendChild(box);
    });
  }

  /* 全量配置：基础设置 + 自定义外观。只读写灯台自己的 localStorage，
     不碰 State.variables，也不把布景图库/游戏存档装进 JSON。 */
  var CONFIG_SCHEMA = "maplelantern.config";
  var CONFIG_SCHEMA_VERSION = 1;
  var DOSSIER_KEY = "MapleLanternDossier.settings.v1";

  function cloneJSON(value) {
    try { return JSON.parse(JSON.stringify(value)); } catch (e) { return null; }
  }

  function readDossierConfig() {
    try {
      var raw = window.localStorage.getItem(DOSSIER_KEY);
      if (!raw) { return null; }
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (e) { return null; }
  }

  function exportConfigText() {
    return JSON.stringify({
      schema: CONFIG_SCHEMA,
      schemaVersion: CONFIG_SCHEMA_VERSION,
      version: C.VERSION,
      exportedAt: new Date().toISOString(),
      settings: cloneJSON(state.settings),
      dossier: readDossierConfig()
    }, null, 2);
  }

  /* 导入的自定义外观必须当场应用：只写 localStorage 的话，设置页会显示新值，
     但整页颜色/纸面要等刷新后才变，玩家会以为导入没生效。优先走自定义外观的
     setSettings（写盘 + Theme.apply）；模块不在时退化为直接写盘再手动 apply。 */
  function applyDossierConfig(custom) {
    var dc = window.MapleLanternDossierCore;
    var next = custom;
    if (!next && dc && typeof dc.sanitizeCustom === "function") {
      next = dc.sanitizeCustom(null);
    }
    try {
      var api = window.MapleLanternCustom;
      if (next && api && typeof api.setSettings === "function") {
        api.setSettings(next);
        return;
      }
      if (next) {
        window.localStorage.setItem(DOSSIER_KEY, JSON.stringify({ v: 1, custom: next }));
      } else {
        window.localStorage.removeItem(DOSSIER_KEY);
      }
      var theme = window.MapleLanternDossierTheme;
      if (next && theme && typeof theme.apply === "function") {
        theme.apply({ custom: next });
      }
    } catch (e) { /* 存储或主题层不可用时不影响基础设置 */ }
  }

  function importConfigText(text) {
    var rawText = String(text || "");
    if (rawText.length > IMPORT_MAX_CHARS) { return { ok: false, reason: "size" }; }
    var parsed;
    try { parsed = JSON.parse(rawText); } catch (e) { return { ok: false, reason: "json" }; }
    if (!parsed || parsed.schema !== CONFIG_SCHEMA || parsed.schemaVersion !== CONFIG_SCHEMA_VERSION) {
      return { ok: false, reason: "schema" };
    }
    if (!parsed.settings || typeof parsed.settings !== "object") {
      return { ok: false, reason: "settings" };
    }
    var hasDossier = Object.prototype.hasOwnProperty.call(parsed, "dossier");
    if (hasDossier && parsed.dossier !== null && typeof parsed.dossier !== "object") {
      return { ok: false, reason: "dossier" };
    }
    var cleaned = C.sanitizeSettings(parsed.settings);
    var custom = null;
    if (parsed.dossier && parsed.dossier.custom) {
      var dc = window.MapleLanternDossierCore;
      if (!dc || typeof dc.sanitizeCustom !== "function") {
        return { ok: false, reason: "dossier" };
      }
      custom = dc.sanitizeCustom(parsed.dossier.custom);
    }
    /* tab 不跟着配置走：导入后仍停在设置页，避免下一次打开跳到旧页签。 */
    var keepTab = state.tab;
    cleaned.value.tab = keepTab;
    state.settings = cleaned.value;
    state.lang = C.pickLang(state.settings.lang, navigator.language || "zh");

    if (hasDossier) { applyDossierConfig(custom); }

    saveSettings();
    applySettings();
    renderChrome();
    renderActive();
    syncNative();
    return { ok: true, repaired: !!cleaned.repaired };
  }

  function downloadConfig() {
    var text = exportConfigText();
    var name = "MapleLantern-config-" + new Date().toISOString().slice(0, 10) + ".json";
    return saveTextFile(name, text, "application/json;charset=utf-8");
  }

  function renderSettings(pane) {
    var s = C.strings(state.lang);

    /* 设置页很长：顶部 sticky 目录按块跳转，避免玩家在 8 屏控件里找一项。 */
    var nav = el("div", "ml-setnav", { role: "navigation", "aria-label": s["settings.title"] });
    [
      ["general", s["settings.nav.general"], null],
      ["look", s["settings.nav.look"], "ml-settings-look"],
      ["backup", s["settings.nav.backup"], "ml-settings-backup"],
      ["reset", s["settings.nav.reset"], "ml-settings-reset"]
    ].forEach(function (item) {
      var b = el("button", "ml-setnav-btn", { type: "button", "data-setnav": item[0] });
      b.textContent = item[1];
      b.addEventListener("click", function () {
        var target = item[2] ? doc.getElementById(item[2]) : pane;
        if (target && target.scrollIntoView) {
          try {
            target.scrollIntoView({ block: "start", behavior: state.settings.motion ? "smooth" : "auto" });
          } catch (e) { target.scrollIntoView(true); }
        }
        if (!item[2] && els.body) { els.body.scrollTop = 0; }
      });
      nav.appendChild(b);
    });
    pane.appendChild(nav);
    var generalHead = el("div", "ml-setsec-h", { id: "ml-settings-general" });
    generalHead.textContent = s["settings.generalTitle"];
    pane.appendChild(generalHead);

    /* 视觉预设：一键改一组现有设置项；不新增存档格式，套用后仍可逐项微调。 */
    var presetBox = el("div", "ml-field ml-field--presets", { "data-ml-presets": "1" });
    ui(presetBox, "section", "normal");
    var presetK = el("div", "ml-field-k");
    presetK.textContent = s["settings.preset"];
    var presetHint = el("p", "ml-note is-faint");
    presetHint.textContent = s["settings.presetHint"];
    presetK.appendChild(presetHint);
    presetBox.appendChild(presetK);
    var presetRow = el("div", "ml-presets", { role: "group", "aria-label": s["settings.preset"] });
    C.PRESETS.forEach(function (preset) {
      var btn = el("button", "ml-preset", { type: "button", "data-preset": preset.id });
      btn.textContent = s[preset.labelKey];
      btn.addEventListener("click", function () {
        var patch = C.presetPatch(preset.id);
        if (!patch) { return; }
        Object.keys(patch).forEach(function (key) { state.settings[key] = patch[key]; });
        state.settings.motion = C.motionLevelOf(state.settings) !== "calm";
        applySettings();
        saveSettings();
        syncNative();
        renderChrome();
        /* 整页重建会跳回顶部并丢焦点：预设是“原地套用”，
           保持滚动位置，再把焦点还给刚按的那颗按钮。 */
        renderActive(false);
        /* 重建后旧 pane 已脱离文档，必须从常驻的 body 里找新按钮 */
        var again = els.body.querySelector('[data-preset="' + preset.id + '"]');
        if (again && typeof again.focus === "function") { again.focus({ preventScroll: true }); }
        toast(text("preset.applied", { name: s[preset.labelKey] }));
      });
      presetRow.appendChild(btn);
    });
    presetBox.appendChild(presetRow);
    pane.appendChild(presetBox);

    function field(title, control) {
      var box = el("div", "ml-field");
      ui(box, "section", "normal");
      var k = el("div", "ml-field-k");
      k.textContent = title;
      box.appendChild(k); box.appendChild(control);
      return box;
    }

    function segmented(options, current, onPick, modifier) {
      function decorate(btn, opt) {
        if (!opt.preview) { btn.textContent = opt.label; return; }
        /* 设置页里的主题卡只读该主题调色板：卡内场景走 --ml-pv-*，
           卡片自身仍是当前已生效主题的控件，不整体切主题造成闪烁。 */
        var palette = C.paletteFor(opt.value);
        var pv = {
          "--ml-pv-bg": palette.bg,
          "--ml-pv-soft": palette.bgSoft,
          "--ml-pv-raise": palette.bgRaise,
          "--ml-pv-text": palette.text,
          "--ml-pv-muted": palette.muted,
          "--ml-pv-line": palette.line,
          "--ml-pv-accent": palette.accent,
          "--ml-pv-accent-ink": palette.accentInk,
          "--ml-pv-jade": palette.jade,
          "--ml-pv-rose": palette.rose
        };
        Object.keys(pv).forEach(function (k) { btn.style.setProperty(k, pv[k]); });
        btn.setAttribute("data-theme-preview", opt.value);
        btn.title = opt.label;
        ui(btn, "card", current === opt.value ? "selected" : "normal");
        var scene = el("span", "ml-theme-scene", { "aria-hidden": "true" });
        var name = el("span", "ml-theme-name");
        name.textContent = opt.label;
        btn.appendChild(scene); btn.appendChild(name);
      }

      if (UI && typeof UI.segmented === "function") {
        return UI.segmented({
          className: "ml-seg" + (modifier ? " " + modifier : ""),
          current: current,
          options: options,
          buttonClass: function (opt) { return opt.preview ? "ml-seg-btn ml-theme-tile" : "ml-seg-btn"; },
          decorate: decorate,
          onPick: onPick
        });
      }

      var group = el("div", modifier ? "ml-seg " + modifier : "ml-seg", { role: "radiogroup" });
      options.forEach(function (opt) {
        var btn = el("button", opt.preview ? "ml-seg-btn ml-theme-tile" : "ml-seg-btn", {
          type: "button", role: "radio",
          "aria-checked": current === opt.value ? "true" : "false",
          "data-value": opt.value
        });
        decorate(btn, opt);
        btn.addEventListener("click", function () {
          Array.prototype.forEach.call(group.children, function (b) {
            b.setAttribute("aria-checked", b.getAttribute("data-value") === opt.value ? "true" : "false");
          });
          onPick(opt.value);
        });
        group.appendChild(btn);
      });
      return group;
    }

    switchControl("native", s["settings.native"], s["settings.nativeHint"]);
    switchControl("panel", s["settings.panel"], s["settings.panelHint"]);
    switchControl("thirdPartyNative", s["settings.thirdPartyNative"], s["settings.thirdPartyNativeHint"]);

    var themeMetaList = C.THEME_META.map(function (meta) { return meta; });
    function themeMetaFor(id) {
      for (var ti = 0; ti < themeMetaList.length; ti++) {
        if (themeMetaList[ti].id === id) { return themeMetaList[ti]; }
      }
      return themeMetaList[0];
    }
    function themeCopy(id) {
      var meta = themeMetaFor(id);
      return { name: s[meta.labelKey] || meta.id, desc: s[meta.descKey] || "" };
    }
    var themeField = el("div", "ml-field");
    ui(themeField, "section", "normal");
    var themeLabel = el("div", "ml-field-k");
    themeLabel.textContent = s["settings.theme"];
    themeField.appendChild(themeLabel);

    var themeMetaBox = el("div", "ml-theme-meta");
    var themeDesc = el("div", "ml-theme-desc", { "aria-live": "polite" });
    var themeDescHead = el("div", "ml-theme-desc-head");
    var themeDescName = el("strong", "ml-theme-desc-name");
    var themePreviewFlag = el("span", "ml-theme-preview-flag");
    themePreviewFlag.textContent = s["theme.previewing"];
    themePreviewFlag.hidden = true;
    themeDescHead.appendChild(themeDescName);
    themeDescHead.appendChild(themePreviewFlag);
    var themeDescText = el("span", "ml-theme-desc-text");
    themeDesc.appendChild(themeDescHead);
    themeDesc.appendChild(themeDescText);
    var themeUndoBtn = el("button", "ml-theme-undo", { type: "button", title: s["theme.undoHint"] });
    themeUndoBtn.textContent = s["theme.undo"];
    themeUndoBtn.hidden = true;
    themeMetaBox.appendChild(themeDesc);
    themeMetaBox.appendChild(themeUndoBtn);
    themeField.appendChild(themeMetaBox);

    var themeGroup = null;
    var themeModeGroup = null;
    var undoPick = null;
    function paintThemeCopy(id, preview) {
      var copy = themeCopy(id);
      themeDescName.textContent = copy.name;
      themeDescText.textContent = copy.desc;
      themePreviewFlag.hidden = !preview;
    }
    function restoreThemeSurface() {
      applyThemeSurface(C.themedFor(state.settings, state.phase));
      paintThemeCopy(state.settings.theme, false);
    }
    function previewThemeSurface(id) {
      if (!els.root || !state.settings) { return; }
      /* 固定模式下悬停当前主题无需预览；跟时段模式里屏幕上的主题由时段决定，
         基准主题卡仍要能预览自己（点它会固定成该主题）。 */
      var fixedCurrent = state.settings.themeMode !== "phase" &&
        C.themedFor(state.settings, state.phase) === id;
      if (fixedCurrent) { restoreThemeSurface(); return; }
      applyThemeSurface(id);
      paintThemeCopy(id, true);
    }
    function setSelectedIn(group, value) {
      if (!group) { return; }
      Array.prototype.forEach.call(group.querySelectorAll("[data-value]"), function (node) {
        var on = node.getAttribute("data-value") === value;
        node.setAttribute("aria-checked", on ? "true" : "false");
        node.setAttribute("data-ui-state", on ? "selected" : "normal");
      });
    }
    function setSelectedTile(value) { setSelectedIn(themeGroup, value); }
    function syncModeControl() {
      setSelectedIn(themeModeGroup, state.settings.themeMode === "phase" ? "phase" : "fixed");
    }
    function clearUndo() {
      undoPick = null;
      themeUndoBtn.hidden = true;
    }
    themeUndoBtn.addEventListener("click", function () {
      if (!undoPick) { return; }
      var back = undoPick;
      clearUndo();
      state.settings.themeMode = "fixed";
      setSetting("theme", back.theme, false);
      state.settings.themeMode = back.mode;
      applySettings();
      saveSettings();
      syncNative();
      setSelectedTile(back.theme);
      syncModeControl();
      paintThemeCopy(back.theme, false);
      if (colorCtl) { colorCtl.refresh(); }
    });

    var themeOptions = themeMetaList.map(function (meta) {
      return { value: meta.id, label: s[meta.labelKey], preview: meta.preview };
    });
    var themeSeg = segmented(themeOptions, state.settings.theme, function (v) {
      var prevTheme = state.settings.theme;
      var prevMode = state.settings.themeMode;
      if (prevTheme === v && prevMode !== "phase") {
        clearUndo();
        paintThemeCopy(v, false);
        return;
      }
      if (prevMode === "phase") {
        if (prevTheme === v) {
          /* 选当前基准主题也要明确落回固定模式，否则时段联动会把它换走。 */
          state.settings.themeMode = "fixed";
          setSetting("theme", v, false);
          toast(text("toast.themeModeOff"));
        } else {
          /* 换别的主题时让 setSetting 走“手动改主题→自动固定”的统一路径，
             这样既有提示，也不会悄悄把时段联动关掉而不告知。 */
          setSetting("theme", v, false);
        }
      } else {
        setSetting("theme", v, false);
      }
      undoPick = { theme: prevTheme, mode: prevMode };
      themeUndoBtn.hidden = false;
      syncModeControl();
      paintThemeCopy(v, false);
      if (colorCtl) { colorCtl.refresh(); }
    }, "ml-seg--themes");
    themeGroup = themeSeg;
    /* 鼠标离开时不能只按“焦点是否在组内”就原地不动：焦点停在 A 卡、
       鼠标又掠过 B 卡再移开时，会把 B 的预览留在屏上。改为回到当前焦点卡
       （没有焦点卡就回已保存主题），让鼠标与键盘两路预览互不串味。 */
    function restoreAfterPointer() {
      var active = doc.activeElement;
      var focusId = active && themeGroup && themeGroup.contains(active)
        ? active.getAttribute("data-theme-preview") : null;
      if (focusId) { previewThemeSurface(focusId); }
      else { restoreThemeSurface(); }
    }
    Array.prototype.forEach.call(themeSeg.querySelectorAll("[data-theme-preview]"), function (btn) {
      var id = btn.getAttribute("data-theme-preview");
      btn.addEventListener("pointerenter", function (ev) {
        if (ev.pointerType && ev.pointerType !== "mouse") { return; }
        previewThemeSurface(id);
      });
      btn.addEventListener("pointerleave", function (ev) {
        if (ev.pointerType && ev.pointerType !== "mouse") { return; }
        restoreAfterPointer();
      });
      btn.addEventListener("focus", function () { previewThemeSurface(id); });
      btn.addEventListener("blur", function () {
        if (themeSeg.contains(doc.activeElement)) { return; }
        restoreThemeSurface();
      });
    });
    if (themeSeg.addEventListener) {
      themeSeg.addEventListener("pointerleave", function () {
        restoreAfterPointer();
      });
      themeSeg.addEventListener("focusout", function () {
        setTimeout(function () {
          if (state.disposed) { return; }
          if (!themeGroup || themeGroup.contains(doc.activeElement)) { return; }
          restoreThemeSurface();
        }, 0);
      });
    }
    paintThemeCopy(state.settings.theme, false);
    themeField.appendChild(themeSeg);
    var themeHint = el("p", "ml-note is-faint");
    themeHint.textContent = s["settings.themeHint"];
    themeField.appendChild(themeHint);
    pane.appendChild(themeField);

    switchControl("ornament", s["settings.ornament"], s["settings.ornamentHint"]);

    /* 正文文字色：预设直接取自当前主题调色板（都过 4.5:1），
       自定义走原生取色器并当场校验，不合格就不落值。
       换主题只重画这一行色点，不重建整页（焦点与滚动位置都保留）。 */
    function colorControl() {
      var box = el("div", "ml-color-box");
      var wrap = el("div", "ml-color", { role: "radiogroup", "aria-label": s["settings.textColor"] });
      var note = el("p", "ml-note is-faint ml-color-note");
      note.hidden = true;
      box.appendChild(wrap); box.appendChild(note);

      function paint() {
        while (wrap.firstChild) { wrap.removeChild(wrap.firstChild); }
        var theme = state.settings.theme;
        var current = state.settings.textColor;
        var choices = C.textColorChoices(theme);
        var known = choices.some(function (c) { return c.value === current; });
        var inactive = current !== "auto" && !C.textColorFor(current, theme);
        wrap.setAttribute("data-inactive", inactive ? "1" : "0");
        note.hidden = !inactive;
        note.textContent = inactive ? s["settings.textColorInactive"] : "";

        choices.forEach(function (choice) {
          var isAuto = choice.value === "auto";
          var label = isAuto ? s["textColor.auto"] : choice.value;
          var dot = el("button", isAuto ? "ml-color-dot is-auto" : "ml-color-dot", {
            type: "button", role: "radio",
            "aria-checked": current === choice.value ? "true" : "false",
            "aria-label": label, title: label
          });
          dot.style.setProperty("--ml-dot", choice.swatch);
          dot.addEventListener("click", function () {
            setSetting("textColor", choice.value, true);
          });
          wrap.appendChild(dot);
        });

        var custom = el("button", "ml-color-dot is-custom", {
          type: "button", role: "radio",
          "aria-checked": (current !== "auto" && !known) ? "true" : "false",
          "aria-label": s["textColor.custom"], title: s["textColor.custom"]
        });
        var input = doc.createElement("input");
        input.type = "color";
        input.setAttribute("aria-label", s["textColor.custom"]);
        input.value = C.normalizeHex(current) || C.paletteFor(theme).text;
        input.addEventListener("change", function () {
          var hex = C.normalizeHex(input.value);
          if (!hex || !C.textColorFor(hex, theme)) {
            toast(text("toast.colorContrast"));
            input.value = C.normalizeHex(state.settings.textColor) || C.paletteFor(theme).text;
            return;
          }
          setSetting("textColor", hex, true);
        });
        custom.appendChild(input);
        wrap.appendChild(custom);
      }

      paint();
      return { node: box, refresh: paint };
    }

    var colorCtl = colorControl();
    pane.appendChild(field(s["settings.textColor"], colorCtl.node));
    var colorHint = el("p", "ml-note is-faint");
    colorHint.textContent = s["settings.textColorHint"];
    pane.appendChild(colorHint);

    function rangeControl(key, min, max, step, label, format) {
      var ctl = makeRangeControl(key, min, max, step, label, format);
      pane.appendChild(field(label, ctl.node));
      return { set: ctl.set, refresh: ctl.refresh };
    }

    var scaleCtl = rangeControl("scale", 80, 140, 5, s["settings.scale"], function (v) { return v + "%"; });
    rangeControl("lineHeight", 80, 180, 5, s["settings.lineHeight"], function (v) { return v + "%"; });
    rangeControl("paraGap", 80, 180, 5, s["settings.paraGap"], function (v) { return v + "%"; });
    var glassCtl = rangeControl("glass", 0, 100, 5, s["settings.glass"], function (v) { return v + "%"; });
    var glassHint = el("p", "ml-note is-faint");
    glassHint.textContent = s["settings.glassHint"];
    pane.appendChild(glassHint);
    /* 实底模式：与玻璃滑杆并列的一键实底，滑杆调到 0 也只是“不透明但仍带纹理”。 */
    switchControl("solid", s["settings.solid"], s["settings.solidHint"]);
    /* 主题跟随时段：默认固定；开启后按 Time.dayState 换主题，手动选主题会自动关掉。 */
    themeModeGroup = segmented([
      { value: "fixed", label: s["themeMode.fixed"] },
      { value: "phase", label: s["themeMode.phase"] }
    ], state.settings.themeMode === "phase" ? "phase" : "fixed", function (v) {
      /* 手动改了主题时段模式，之前的“撤销本次主题切换”不再代表当前状态；
         留着旧快照会让撤销把后来的模式选择一起回滚。 */
      clearUndo();
      setSetting("themeMode", v, false);
    });
    pane.appendChild(field(s["settings.themeMode"], themeModeGroup));
    var themeModeHint = el("p", "ml-note is-faint");
    themeModeHint.textContent = s["settings.themeModeHint"];
    pane.appendChild(themeModeHint);

    var alertHead = el("div", "ml-setsec-h");
    alertHead.textContent = s["settings.alerts"];
    pane.appendChild(alertHead);
    [
      ["alertStress", s["settings.alertStress"]],
      ["alertTrauma", s["settings.alertTrauma"]],
      ["alertTired", s["settings.alertTired"]],
      ["alertArousal", s["settings.alertArousal"]],
      ["alertPain", s["settings.alertPain"]]
    ].forEach(function (item) {
      rangeControl(item[0], 20, 100, 5, item[1], function (v) { return v + "%"; });
    });
    var alertHint = el("p", "ml-note is-faint");
    alertHint.textContent = s["settings.alertsHint"];
    pane.appendChild(alertHint);

    pane.appendChild(field(s["settings.density"], segmented([
      { value: "cozy", label: s["density.cozy"] },
      { value: "compact", label: s["density.compact"] }
    ], state.settings.density, function (v) { setSetting("density", v, false); })));

    function switchControl(key, label, hintText) {
      var wrap = el("div", "ml-switch-wrap");
      ui(wrap, "row", "normal");
      var sw = el("button", "ml-switch", {
        type: "button", role: "switch",
        "aria-checked": state.settings[key] ? "true" : "false",
        "aria-label": label
      });
      var knob = el("span", "ml-knob", { "aria-hidden": "true" });
      sw.appendChild(knob);
      sw.addEventListener("click", function () {
        var next = !state.settings[key];
        sw.setAttribute("aria-checked", next ? "true" : "false");
        setSetting(key, next, false);
      });
      wrap.appendChild(sw);
      pane.appendChild(field(label, wrap));
      if (hintText) {
        var hintNode = el("p", "ml-note is-faint");
        hintNode.textContent = hintText;
        pane.appendChild(hintNode);
      }
      return sw;
    }

    pane.appendChild(field(s["settings.motion"], segmented(C.MOTION_LEVELS.map(function (lv) {
      return { value: lv, label: s["motion." + lv] };
    }), C.motionLevelOf(state.settings), function (v) { setSetting("motionLevel", v, false); })));
    var motionHint = el("p", "ml-note is-faint");
    motionHint.textContent = s["settings.motionHint"];
    pane.appendChild(motionHint);
    if (prefersReduced() && C.motionLevelOf(state.settings) !== "calm") {
      pane.appendChild(nodeText("p", s["motion.reducedNote"], "ml-note is-warn"));
    }

    pane.appendChild(field(s["settings.contrast"], segmented(C.CONTRAST_MODES.map(function (mode) {
      return { value: mode, label: s["contrast." + mode] };
    }), state.settings.contrast, function (v) { setSetting("contrast", v, false); })));
    var contrastHint = el("p", "ml-note is-faint");
    contrastHint.textContent = s["settings.contrastHint"];
    pane.appendChild(contrastHint);

    switchControl("colorBlind", s["settings.colorBlind"], s["settings.colorBlindHint"]);

    pane.appendChild(field(s["settings.lang"], segmented([
      { value: "auto", label: s["lang.auto"] },
      { value: "zh", label: s["lang.zh"] },
      { value: "en", label: s["lang.en"] }
    ], state.settings.lang, function (v) { setSetting("lang", v); })));

    pane.appendChild(field(s["settings.position"], segmented([
      { value: "left", label: s["pos.left"] },
      { value: "right", label: s["pos.right"] }
    ], state.settings.side, function (v) {
      state.settings.side = v;
      saveSettings();
      placeOrb();
      renderSettingsPaneRefresh();
    })));

    /* 外观组由 dossier-panel 注入到这个容器；模块不在时保留一个说明位。 */
    var look = el("section", "ml-setsec", { id: "ml-settings-look" });
    var lookHead = el("div", "ml-setsec-h");
    lookHead.textContent = s["settings.lookTitle"];
    look.appendChild(lookHead);
    var lookBody = el("div", "ml-settings-look-body", { id: "ml-settings-look-body" });
    look.appendChild(lookBody);
    pane.appendChild(look);

    var backup = el("section", "ml-setsec", { id: "ml-settings-backup" });
    var backupHead = el("div", "ml-setsec-h");
    backupHead.textContent = s["settings.backupTitle"];
    backup.appendChild(backupHead);
    var backupNote = el("p", "ml-note is-faint");
    backupNote.textContent = s["settings.exportHint"];
    backup.appendChild(backupNote);
    var backupActions = el("div", "ml-set-actions");
    var exportBtn = el("button", "ml-btn ml-btn-quiet", { type: "button" });
    exportBtn.textContent = s["settings.export"];
    var importBtn = el("button", "ml-btn ml-btn-quiet", { type: "button" });
    importBtn.textContent = s["settings.import"];
    var importFile = doc.createElement("input");
    importFile.type = "file";
    importFile.accept = ".json,application/json";
    importFile.hidden = true;
    var backupStatus = el("p", "ml-note is-faint");
    backupStatus.setAttribute("role", "status");
    backupStatus.textContent = s["settings.importHint"];
    /* 导入会重建设置页，旧 backupStatus 节点会被替换；状态必须写到新节点，
       否则回执停在“只恢复…”的提示上，玩家看不到成功/失败。 */
    function paintBackupStatus(message, warn) {
      var live = doc.querySelector("#ml-settings-backup p[role=status]");
      var target = live || backupStatus;
      if (!target) { return; }
      target.textContent = message;
      target.className = "ml-note is-faint" + (warn ? " is-warn" : "");
    }
    exportBtn.addEventListener("click", function () {
      var out = downloadConfig();
      paintBackupStatus(out === "copy" ? s["settings.exportCopy"] : (out ? s["settings.exportOk"] : s["settings.exportFail"]), !out);
    });
    importBtn.addEventListener("click", function () {
      try { importFile.click(); } catch (e) { paintBackupStatus(s["settings.importFail"], true); }
    });
    importFile.addEventListener("change", function () {
      var file = importFile.files && importFile.files[0];
      try { importFile.value = ""; } catch (e) { /* ignore */ }
      if (!file || file.size > IMPORT_MAX_CHARS) {
        paintBackupStatus(C.strings(state.lang)["settings.importFail"], true);
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        var res = importConfigText(reader.result);
        var cs = C.strings(state.lang);
        paintBackupStatus(res.ok ? cs["settings.importOk"] : cs["settings.importFail"], !res.ok);
      };
      reader.onerror = function () {
        paintBackupStatus(C.strings(state.lang)["settings.importFail"], true);
      };
      reader.readAsText(file);
    });
    backupActions.appendChild(exportBtn);
    backupActions.appendChild(importBtn);
    backup.appendChild(backupActions);
    backup.appendChild(importFile);
    backup.appendChild(backupStatus);
    pane.appendChild(backup);

    var resetHead = el("div", "ml-setsec", { id: "ml-settings-reset" });
    var resetHeadText = el("div", "ml-setsec-h");
    resetHeadText.textContent = s["settings.resetTitle"];
    resetHead.appendChild(resetHeadText);
    pane.appendChild(resetHead);

    var resets = el("div", "ml-resets");
    function resetBtn(label, fn) {
      var b = el("button", "ml-btn ml-btn-quiet", { type: "button" });
      b.appendChild(svg("reset"));
      var sp = el("span"); sp.textContent = label;
      b.appendChild(sp);
      b.addEventListener("click", fn);
      return b;
    }
    resets.appendChild(resetBtn(s["reset.scale"], function () { scaleCtl.set(100); }));
    resets.appendChild(resetBtn(s["reset.glass"], function () { glassCtl.set(60); }));
    resets.appendChild(resetBtn(s["reset.density"], function () { setSetting("density", "cozy"); }));
    resets.appendChild(resetBtn(s["reset.theme"], function () { setSetting("theme", "auto"); }));
    resets.appendChild(resetBtn(s["reset.textColor"], function () { setSetting("textColor", "auto", true); }));
    resets.appendChild(resetBtn(s["reset.pos"], function () {
      state.settings.side = D.side; state.settings.y = D.y;
      saveSettings(); placeOrb(); renderSettingsPaneRefresh();
    }));
    pane.appendChild(resets);
  }

  function renderSettingsPaneRefresh() {
    if (state.tab === "settings") { renderActive(); }
  }

  /* ---------------------------------------------------------------- 开关面板 */

  function focusables() {
    if (!els.panel) { return []; }
    return Array.prototype.filter.call(
      els.panel.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'),
      function (node) { return !node.disabled && node.offsetParent !== null; }
    );
  }

  function markPanelScrolling() {
    if (!state.open || !els.panel) { return; }
    els.panel.setAttribute("data-scrolling", "1");
    clearTimeout(state.scrollTimer);
    state.scrollTimer = window.setTimeout(function () {
      if (els.panel) { els.panel.removeAttribute("data-scrolling"); }
    }, 160);
  }

  function openPanel() {
    if (!els.panel || state.open) { return; }
    /* 打开前先按当前视口重算：缩放/窗口宽度可能在面板关闭期间变过，
       否则会沿用旧的 --ml-vw 和 data-sheet，非抽屉面板会横向拉出屏幕。 */
    applyLayout();
    state.open = true;
    markSeen();
    state.lastFocus = doc.activeElement;
    clearTimeout(state.closeTimer);
    els.panel.hidden = false;
    els.panel.setAttribute("data-open", "0");
    els.root.setAttribute("data-open", "1");
    /* 面板刚可见，补一次几何测量：横屏居中面板与右侧悬浮球错开时撤销安全带。 */
    reserveForeignOrb();
    els.orb.setAttribute("aria-expanded", "true");
    if (state.sheet) {
      els.scrim.hidden = false;
      els.scrim.setAttribute("data-on", "1");
      els.orb.setAttribute("aria-hidden", "true");
    }

    renderActive();
    fitTabs();
    syncPanelOrigin();
    syncTabGlint();
    var first = els.tabs && els.tabs.querySelector('[data-tab="' + state.tab + '"]');
    if (first) {
      first.focus();
      try { first.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch (e) { /* ignore */ }
    }
    requestAnimationFrame(function () {
      if (els.panel && state.open) { els.panel.setAttribute("data-open", "1"); }
    });
    doc.addEventListener("pointerdown", onDocPointer, true);
  }

  /* 面板从球心长出来：把球心换算成面板内坐标，写进 transform-origin 变量。
     量不到尺寸（隐藏/旧档/jsdom）时 core 会退回 50% 100%，不会写 NaN。 */
  function syncPanelOrigin() {
    if (!els.panel || !els.orb) { return; }
    /* 用布局坐标而不是 getBoundingClientRect：面板此刻还带着 translateY(10px) scale(.98)，
       量 rect 会把过渡中的形变一起算进去，原点会偏。offset 系列不含 transform。 */
    var box = {
      left: els.panel.offsetLeft,
      top: els.panel.offsetTop,
      width: els.panel.offsetWidth,
      height: els.panel.offsetHeight
    };
    /* 球 rect 已乘过 body zoom，面板 offset 没有；先除以 zoom 再进同一坐标系。 */
    var vp = viewport();
    var rect = els.orb.getBoundingClientRect();
    var orb = {
      left: rect.left / vp.zoom,
      top: rect.top / vp.zoom,
      width: rect.width / vp.zoom,
      height: rect.height / vp.zoom
    };
    var o = C.panelOrigin(box, orb);
    els.panel.style.setProperty("--ml-origin-x", o.x);
    els.panel.style.setProperty("--ml-origin-y", o.y);
  }

  function closePanel(reason) {
    if (!els.panel || !state.open) { return; }
    state.open = false;
    /* 关闭前重算一次：切页签会改面板高度，上次打开算的原点已经过期。 */
    syncPanelOrigin();
    if (els.panel) { els.panel.removeAttribute("data-light"); }
    clearTimeout(state.scrollTimer);
    els.panel.removeAttribute("data-scrolling");
    els.panel.setAttribute("data-open", "0");
    els.root.setAttribute("data-open", "0");
    els.orb.setAttribute("aria-expanded", "false");
    els.orb.removeAttribute("aria-hidden");
    els.scrim.hidden = true;
    els.scrim.removeAttribute("data-on");
    doc.removeEventListener("pointerdown", onDocPointer, true);

    var delay = prefersReduced() || !state.settings.motion ? 0 : 160;
    clearTimeout(state.closeTimer);
    state.closeTimer = setTimeout(function () {
      if (!state.open && els.panel) { els.panel.hidden = true; }
    }, delay);

    if (state.sheet) {
      var story = doc.getElementById("passages") || doc.getElementById("story");
      if (story) {
        try {
          story.setAttribute("tabindex", "-1");
          story.focus();
          story.removeAttribute("tabindex");
        } catch (e) { /* 焦点交还给游戏正文，失败则留在原地 */ }
      }
    } else if (state.lastFocus && state.lastFocus.focus) {
      try { state.lastFocus.focus(); } catch (e) { /* ignore */ }
    }
    if (els.grip) { els.grip.style.transform = ""; }
  }

  function togglePanel() {
    if (state.open) { closePanel("toggle"); } else { openPanel(); }
  }

  function onDocPointer(e) {
    if (!state.open) { return; }
    var t = e.target;
    if (els.panel && els.panel.contains(t)) { return; }
    if (els.orb && els.orb.contains(t)) { return; }
    if (state.sheet) { return; }
    closePanel("outside");
  }

  function onPanelKey(e) {
    if (e.key === "Escape") { e.stopPropagation(); closePanel("escape"); return; }
    if (e.key !== "Tab") { return; }
    var list = focusables();
    if (!list.length) { return; }
    var first = list[0];
    var last = list[list.length - 1];
    if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function prefersReduced() {
    try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
    catch (e) { return false; }
  }

  /* 凝光：只在精确指针（鼠标/触控笔）下启用，触摸端退回主题固定光源。
     每帧只写两个 CSS 变量，面板背景层跟着重绘，不新建节点、不改布局。 */
  function sheenAllowed() {
    if (!state.settings.motion || prefersReduced()) { return false; }
    try {
      if (window.matchMedia && !window.matchMedia("(pointer: fine)").matches) { return false; }
    } catch (e) { return false; }
    return true;
  }

  var sheenRaf = 0;

  function bindSheen() {
    if (!els.panel) { return; }
    els.panel.addEventListener("pointermove", function (ev) {
      if (!state.open || ev.pointerType === "touch" || !sheenAllowed()) { return; }
      if (sheenRaf) { return; }
      var x = ev.clientX;
      var y = ev.clientY;
      sheenRaf = window.requestAnimationFrame(function () {
        sheenRaf = 0;
        if (!els.panel || !state.open) { return; }
        var r = els.panel.getBoundingClientRect();
        if (!r.width || !r.height) { return; }
        var px = Math.max(0, Math.min(100, ((x - r.left) / r.width) * 100));
        var py = Math.max(-10, Math.min(110, ((y - r.top) / r.height) * 100));
        els.panel.style.setProperty("--ml-light-x", px.toFixed(1) + "%");
        els.panel.style.setProperty("--ml-light-y", py.toFixed(1) + "%");
        els.panel.setAttribute("data-light", "1");
      });
    }, { passive: true });
    els.panel.addEventListener("pointerleave", function () {
      if (els.panel) { els.panel.removeAttribute("data-light"); }
    });
  }

  /* 后台暂停：只暂停动画播放，不改状态；回到前台自动续播。 */
  function onVisibility() {
    if (!els.root) { return; }
    els.root.setAttribute("data-paused", doc.hidden ? "1" : "0");
  }

  /* ---------------------------------------------------------------- 拖动 */

  function onOrbDown(e) {
    if (e.button !== undefined && e.button !== 0) { return; }
    /* 第二根手指不接管：同一时间只允许一个指针按住球。
       注意不能拿 orbDrag 当锁：它要留 220ms 吞掉拖拽尾随的 click。 */
    if (state.orbPointer !== null) { return; }
    var id = e.pointerId;
    state.orbPointer = id;
    var startClientX = e.clientX, startClientY = e.clientY;
    var startX = startClientX / viewport().zoom;
    var startY = startClientY / viewport().zoom;
    var moved = false;
    state.orbDrag = "pending";
    var size = orbSize();
    var baseLeft = parseFloat(els.orb.style.left) || 0;
    var baseTop = parseFloat(els.orb.style.top) || 0;
    var last = { left: baseLeft, top: baseTop };
    try { els.orb.setPointerCapture(id); } catch (err) { /* ignore */ }

    /* 边缘橡皮筋：拖出可视区只跟 35%，最多 18px，松手弹回。 */
    function rubber(value, min, max) {
      if (value < min) { return min - Math.min(18, (min - value) * .35); }
      if (value > max) { return max + Math.min(18, (value - max) * .35); }
      return value;
    }

    function onMove(ev) {
      var vp = viewport();
      var dx = (ev.clientX - startClientX) / vp.zoom;
      var dy = (ev.clientY - startClientY) / vp.zoom;
      if (!moved && Math.abs(dx) + Math.abs(dy) > 6) {
        moved = true;
        state.orbDrag = "moved";
        els.root.setAttribute("data-dragging", "1");
      }
      if (!moved) { return; }
      size = els.orb.offsetWidth || size;
      var minLeft = 8, maxLeft = Math.max(8, vp.width - size - 8);
      var minTop = 56, maxTop = Math.max(56, vp.height - size - 12);
      var rawLeft = startX + dx - size / 2;
      var rawTop = startY + dy - size / 2;
      last.left = Math.max(minLeft, Math.min(maxLeft, rawLeft));
      last.top = Math.max(minTop, Math.min(maxTop, rawTop));
      els.orb.style.transform = "translate3d(" +
        Math.round(rubber(rawLeft, minLeft, maxLeft) - baseLeft) + "px," +
        Math.round(rubber(rawTop, minTop, maxTop) - baseTop) + "px,0) scale(1.04)";
    }

    function onUp() {
      state.orbPointer = null;
      els.orb.removeEventListener("pointermove", onMove);
      els.orb.removeEventListener("pointerup", onUp);
      els.orb.removeEventListener("pointercancel", onUp);
      els.orb.removeEventListener("lostpointercapture", onUp);
      if (!moved) {
        state.orbDrag = null;
        els.root.removeAttribute("data-dragging");
        return;
      }
      /* 位移先落到 left/top，transform 只留 scale：同一帧完成，不产生跳变；下一帧回弹到 1。 */
      els.orb.style.left = Math.round(last.left) + "px";
      els.orb.style.top = Math.round(last.top) + "px";
      els.orb.style.transform = "scale(1.04)";
      els.root.removeAttribute("data-dragging");
      window.requestAnimationFrame(function () {
        if (els.orb) { els.orb.style.transform = ""; }
      });
      var vp = viewport();
      state.settings.side = (last.left + size / 2) < vp.width / 2 ? "left" : "right";
      state.settings.y = Math.max(0.12, Math.min(0.92, (last.top + size / 2) / (vp.height || 1)));
      saveSettings();
      placeOrb();
      setTimeout(function () { state.orbDrag = null; }, 220);
    }

    els.orb.addEventListener("pointermove", onMove);
    els.orb.addEventListener("pointerup", onUp);
    els.orb.addEventListener("pointercancel", onUp);
    els.orb.addEventListener("lostpointercapture", onUp);
  }

  function onGripDown(e) {
    if (!state.sheet || !state.settings.motion) { return; }
    var startY = e.clientY;
    var active = true;
    var id = e.pointerId;
    var lastY = startY, lastT = e.timeStamp || Date.now(), vel = 0;
    try { els.grip.setPointerCapture(id); } catch (err) { /* ignore */ }

    function onMove(ev) {
      if (!active) { return; }
      var now = ev.timeStamp || Date.now();
      if (now > lastT) { vel = (ev.clientY - lastY) / (now - lastT); }
      lastY = ev.clientY; lastT = now;
      var dy = Math.max(0, ev.clientY - startY);
      els.panel.style.setProperty("--ml-sheet-drag", dy + "px");
      els.grip.style.transform = "translateY(" + dy + "px)";
    }
    function finish(ev, cancelled) {
      if (!active) { return; }
      active = false;
      els.grip.removeEventListener("pointermove", onMove);
      els.grip.removeEventListener("pointerup", onUp);
      els.grip.removeEventListener("pointercancel", onCancel);
      els.grip.removeEventListener("lostpointercapture", onCancel);
      els.panel.style.removeProperty("--ml-sheet-drag");
      els.grip.style.transform = "";
      if (cancelled) {
        /* 手势被系统取消（滚动接管/来电等）时只复位，不按取消时的坐标判关闭。 */
        return;
      }
      /* 动效按手势速度给时序：快甩 90ms 收住，慢拖 220ms 回弹。 */
      var ms = Math.abs(vel) > 1.2 ? 90 : Math.abs(vel) > .5 ? 150 : 220;
      els.panel.style.setProperty("--ml-sheet-dur", ms + "ms");
      if (ev.clientY - startY > 64) { closePanel("swipe"); }
      setTimeout(function () { if (els.panel) { els.panel.style.removeProperty("--ml-sheet-dur"); } }, ms + 60);
    }
    function onUp(ev) { finish(ev, false); }
    function onCancel(ev) { finish(ev, true); }
    els.grip.addEventListener("pointermove", onMove);
    els.grip.addEventListener("pointerup", onUp);
    els.grip.addEventListener("pointercancel", onCancel);
    els.grip.addEventListener("lostpointercapture", onCancel);
  }

  /* ---------------------------------------------------------------- 提示 */

  function toast(message) {
    if (!els.toast || !message) { return; }
    els.toast.textContent = message;
    els.toast.hidden = false;
    els.toast.setAttribute("data-on", "1");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      if (!els.toast) { return; }
      els.toast.removeAttribute("data-on");
      setTimeout(function () { if (els.toast) { els.toast.hidden = true; } }, 200);
    }, 2600);
  }

  /* ---------------------------------------------------------------- 事件 */

  var passagePending = false;

  function applyPassage() {
    if (state.disposed || state.failed) { return; }
    try {
      var model = readModel();
      var clock = model.clock;
      var deltas = observeInsights(model);
      state.deltas = Array.isArray(deltas) ? deltas : [];
      updateOrb(clock);
      /* 行动模式切换/战斗重绘走 passageend，不保证触发 resize；
         这里补一次落位，避免旧宽视口留下的 left 把球卡在屏外。 */
      placeOrb();
      if (els.miniClock && clock) { els.miniClock.textContent = C.formatClock(clock.hour, clock.minute); }
      if (state.open && state.tab !== "settings") { renderActive(false, model); }
      else { renderFooterStatus(); }
    } catch (e) { fail(e); }
  }

  function onPassage() {
    if (state.disposed || state.failed || passagePending) { return; }
    passagePending = true;
    var run = function () { passagePending = false; applyPassage(); };
    if (typeof window.requestAnimationFrame === "function") { window.requestAnimationFrame(run); }
    else { setTimeout(run, 0); }
  }

  /* 手机软键盘弹出/收起在 Android WebView 上会触发 window.resize。
     此时若重建当前页签，正在编辑的 textarea/input 会被替换，焦点丢失，系统随即
     收起键盘，表现为“一点输入框键盘就闪退”。编辑期间只重算布局，不重渲染 DOM。 */
  function panelEditing() {
    var ae = doc.activeElement;
    if (!ae || !els.body || !els.body.contains(ae)) { return false; }
    return ae.tagName === "INPUT" || ae.tagName === "TEXTAREA" || ae.tagName === "SELECT" || ae.isContentEditable === true;
  }

  function onResize() {
    clearTimeout(moveTimer);
    moveTimer = setTimeout(function () {
      if (state.disposed) { return; }
      applySettings();
      applyLayout();
      if (state.open) {
        if (!panelEditing()) { renderActive(false); }
        syncPanelOrigin();
        fitTabs();
        syncTabGlint();
      }
    }, 150);
  }

  /* body.zoom 变化不派发 resize；观察 body[style]，有效缩放变了才重排。 */
  function watchZoom() {
    if (state.zoomObserver || typeof window.MutationObserver !== "function" || !doc.body) { return; }
    var last = viewport().zoom;
    state.zoomObserver = new window.MutationObserver(function () {
      if (state.disposed) { return; }
      var next = viewport().zoom;
      if (!isFinite(next) || Math.abs(next - last) < 0.005) { return; }
      last = next;
      onResize();
    });
    state.zoomObserver.observe(doc.body, { attributes: true, attributeFilter: ["style"] });
  }

  function onKeyDown(e) {
    if (state.disposed) { return; }
    var t = e.target;
    var typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
    if (typing) { return; }
    if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === "l" || e.key === "L")) {
      e.preventDefault();
      togglePanel();
    } else if (e.key === "Escape" && state.open) {
      closePanel("escape");
    }
  }

  function fail(err) {
    state.failed = true;
    try {
      if (window.console && console.warn) { console.warn("[MapleLantern] disabled after error:", err && err.message ? err.message : err); }
    } catch (e) { /* ignore */ }
    try { destroy(); } catch (e2) { /* ignore */ }
  }

  function destroy() {
    if (state.disposed) { return; }
    state.disposed = true;
    state.open = false;
    clearTimeout(state.closeTimer);
    clearTimeout(state.scrollTimer);
    clearTimeout(state.thirdPartyTimer);
    clearTimeout(state.mountTimer);
    clearTimeout(state.mountRetryTimer);
    clearTimeout(toastTimer);
    clearTimeout(moveTimer);
    if (state.coachTimer) { clearTimeout(state.coachTimer); state.coachTimer = 0; }
    clearPressTimers();
    var panelBody = els.body;
    try {
      if (window.jQuery) { window.jQuery(doc).off(":passageend", onPassage); }
      doc.removeEventListener("passageend", onPassage);
      doc.removeEventListener("dol-ui-runtime-ready", syncHost);
      doc.removeEventListener("keydown", onKeyDown);
      doc.removeEventListener("pointerdown", onDocPointer, true);
      doc.removeEventListener("pointerdown", onPressFx, true);
      doc.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", onResize);
      if (panelBody) { panelBody.removeEventListener("scroll", markPanelScrolling); }
      window.removeEventListener("scroll", markPanelScrolling);
      if (state.domReadyBound) { doc.removeEventListener("DOMContentLoaded", mount); state.domReadyBound = false; }
    } catch (e) { /* ignore */ }
    if (state.zoomObserver) { state.zoomObserver.disconnect(); state.zoomObserver = null; }
    if (state.longTaskObserver) {
      try { state.longTaskObserver.disconnect(); } catch (e) { /* 已失效的观察器忽略 */ }
      state.longTaskObserver = null;
      state.longTaskBound = false;
    }
    /* 子层各自持有 DOM / 观察器 / 全局监听；只拆渲染层会留下悬挂引用。 */
    [
      window.MapleLanternNative,
      window.MapleLanternDossierTheme,
      window.MapleLanternDossierPanel,
      window.MapleLanternDecoPanel
    ].forEach(function (api) {
      if (!api || typeof api.destroy !== "function") { return; }
      try { api.destroy(); } catch (e2) { /* 任一子层失败不得阻断其余层 */ }
    });
    if (els.root && els.root.parentNode) { els.root.parentNode.removeChild(els.root); }
    els = {};
  }

  /* ---------------------------------------------------------------- 挂载 */

  var PRESS_SELECTOR = ".ml-btn,.ml-tab,.ml-seg-btn,.ml-icon,.ml-switch,.ml-quick,.ml-native-entry,.ml-option-group,a.link-internal.macro-link[data-ml-option=\"1\"]";
  var pressTimers = [];

  function clearPressTimers() {
    while (pressTimers.length) { clearTimeout(pressTimers.pop()); }
  }

  /* 效果层「视觉 px / 本地 px」比：正常 = 1，body.zoom = 0.8 时 = 0.8。
     只接受 0.2–5 的合理值，异常读数一律回 1，绝不写 NaN 把环丢到视口外。 */
  function fxVisualScale(layer, lr) {
    var ow = layer && layer.offsetWidth ? layer.offsetWidth : 0;
    var rw = lr && lr.width ? lr.width : 0;
    if (ow > 0 && rw > 0) {
      var measured = rw / ow;
      if (isFinite(measured) && measured > 0.2 && measured < 5) { return measured; }
    }
    var z = NaN;
    try { z = parseFloat(doc.body.style.zoom); } catch (e) { z = NaN; }
    if (!isFinite(z) || z <= 0) {
      try { z = parseFloat(window.getComputedStyle(doc.body).zoom); } catch (e2) { z = NaN; }
    }
    return (isFinite(z) && z > 0.2 && z < 5) ? z : 1;
  }

  function onPressFx(e) {
    if (!els.root || prefersReduced() || !state.settings.motion) { return; }
    if (typeof e.button === "number" && e.button !== 0) { return; }
    var target = e.target;
    if (!target || typeof target.closest !== "function") { return; }
    var node = target.closest(".ml-option-group");
    if (!node) { node = target.closest(PRESS_SELECTOR); }
    if (!node) { return; }
    var inRoot = els.root.contains(node);
    var isEntry = node.classList.contains("ml-native-entry");
    var isOption = node.classList.contains("ml-option-group") ||
      (node.getAttribute && node.getAttribute("data-ml-option") === "1");
    if (!inRoot && !isEntry && !isOption) { return; }
    var pressedClass = inRoot ? "ml-is-pressed" : "mln-is-pressed";
    var hostClass = inRoot ? "ml-press-host" : "mln-press-host";
    var ringClass = inRoot ? "ml-press-ring" : "mln-press-ring";

    node.classList.add(pressedClass);
    var timer = setTimeout(function () {
      node.classList.remove(pressedClass);
      var idx = pressTimers.indexOf(timer);
      if (idx >= 0) { pressTimers.splice(idx, 1); }
    }, 160);
    pressTimers.push(timer);

    if (typeof e.clientX !== "number" || typeof e.clientY !== "number") { return; }
    var layer = els.fxLayer;
    if (!layer) { return; }
    var lr = layer.getBoundingClientRect();
    /* DoL 的游戏缩放是 body.style.zoom：效果层挂在 body 里，left/top 会被再乘一次
       zoom（渲染坐标 = 本地 px × zoom），而 clientX/clientY 是视觉视口坐标。
       用「矩形宽 ÷ 布局宽」实测这一层在本机的视觉/本地比，既能吃掉 zoom，
       也能吃掉以后可能出现的祖先 transform 缩放；量不到才退回 body zoom。 */
    var scale = fxVisualScale(layer, lr);
    var x = (e.clientX - (lr && lr.width ? lr.left : 0)) / scale;
    var y = (e.clientY - (lr && lr.height ? lr.top : 0)) / scale;
    if (!node.classList.contains(hostClass)) { node.classList.add(hostClass); }
    var old = layer.querySelectorAll("." + ringClass);
    Array.prototype.forEach.call(old, function (n) { if (n.parentNode) { n.parentNode.removeChild(n); } });
    var ring = el("span", ringClass, { "aria-hidden": "true" });
    ring.style.left = x + "px";
    ring.style.top = y + "px";
    layer.appendChild(ring);
    setTimeout(function () { if (ring.parentNode) { ring.parentNode.removeChild(ring); } }, 520);
  }

  function bind() {
    var boundJq = false;
    try {
      if (window.jQuery) { window.jQuery(doc).on(":passageend", onPassage); boundJq = true; }
    } catch (e) { /* jQuery 异常时走原生兜底 */ }
    if (!boundJq) { doc.addEventListener("passageend", onPassage); }
    doc.addEventListener("dol-ui-runtime-ready", syncHost);
    doc.addEventListener("keydown", onKeyDown);
    doc.addEventListener("pointerdown", onPressFx, true);
    doc.addEventListener("visibilitychange", onVisibility);
    onVisibility();
    window.addEventListener("resize", onResize, { passive: true });
    watchZoom();
  }

  function mount() {
    if (state.disposed) { return; }
    if (state.mounted) { return; }
    if (!doc.body) { state.mountRetryTimer = setTimeout(mount, 30); return; }
    var tick = bootClock();
    var boot = {};
    loadSettings();
    boot.settings = tick();
    state.canary = C.selectorCanary(doc);
    buildRoot();
    boot.root = tick();
    renderChrome();
    boot.chrome = tick();
    applySettings();
    boot.apply = tick();
    syncHost();
    applyLayout();
    boot.layout = tick();
    applyPassage();
    boot.passage = tick();
    bind();
    boot.bind = tick();
    syncNative();
    boot.native = tick();
    boot.total = Math.round((boot.settings + boot.root + boot.chrome + boot.apply + boot.layout + boot.passage + boot.bind + boot.native) * 10) / 10;
    state.boot = boot;
    watchLongTasks();
    state.mounted = true;
    if (!state.settings.seen) { state.coachTimer = setTimeout(showCoach, 900); }

    if (state.repaired) {
      /* 修复/迁移后的值要写回，否则旧设置会每次启动重复修复并反复弹提示。 */
      saveSettings();
      toast(text("toast.repaired"));
    }
    else if (!state.storageOK) { toast(text("toast.storage")); }
  }

  function boot() {
    if (state.mounted || state.failed) { return; }
    try {
      if (doc.readyState === "loading") {
        state.domReadyBound = true;
        doc.addEventListener("DOMContentLoaded", mount, { once: true });
        state.mountTimer = setTimeout(function () {
          state.mountTimer = 0;
          if (!state.mounted) { mount(); }
        }, 400);
      } else {
        mount();
      }
    } catch (e) { fail(e); }
  }

  window.MapleLantern = {
    __mounted: true,
    version: C.VERSION,
    open: openPanel,
    close: function () { closePanel("api"); },
    toggle: togglePanel,
    destroy: destroy,
    _fitTabs: fitTabs,
    updateSetting: function (key, value) { setSetting(key, value, false); },
    _exportConfigText: exportConfigText,
    _importConfigText: importConfigText,
    /* 诊断与测试两用：首帧分段、长任务账、最近渲染耗时。 */
    perf: function () {
      return {
        boot: state.boot ? Object.assign({}, state.boot) : null,
        longTasks: { n: state.longTasks.n, max: state.longTasks.max },
        lastRenderMs: state.lastRenderMs
      };
    },
    _recordLongTask: recordLongTask,
    _state: function () { return state; },
    _reloadInsights: function () { state.insights = readInsights(); if (state.open) { renderActive(false); } },
    reset: function () {
      try { window.localStorage.removeItem(C.STORAGE_KEY); } catch (e) { /* ignore */ }
      state.storageOK = true;
      state.settings = Object.assign({}, D);
      state.lang = C.pickLang(D.lang, navigator.language || "zh");
      applySettings(); renderChrome(); renderActive(); placeOrb(); syncNative();
    },
    diagnostics: function () {
      return C.buildDiagnostics({
        game: getGameVersion(), sugarCube: getSugarVersion(), host: state.host,
        viewport: { width: window.innerWidth, height: window.innerHeight },
        breakpoint: state.sheet ? "sheet" : "float", storage: state.storageOK,
        reducedMotion: prefersReduced(), theme: state.settings && state.settings.theme,
        lang: state.lang, repaired: state.repaired, stateReadable: !!getVars(),
        renderMs: state.lastRenderMs,
        canary: C.selectorCanary(doc),
        compat: nativeCompat(),
        at: new Date().toISOString()
      });
    }
  };

  boot();
})();
