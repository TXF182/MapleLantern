/* 2.1.3 审查修复回归 — dossier 模块（core / panel / assets / theme）
 * 每条修复对应一个断言；纯逻辑层直接 require，DOM 层复用 tests/env.js 的 jsdom 夹具。
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { createEnv } = require("./env.js");

const SRC = path.join(__dirname, "..", "src");
const load = (w, file) => w.eval(fs.readFileSync(path.join(SRC, file), "utf8"));
const Core = require(path.join(SRC, "dossier-core.js"));

const HOST_HTML = "<body>" +
  "<div id='ml-panel'><div id='ml-root' data-open='1'><div id='ml-pane-host'>" +
  "<div id='ml-pane'><div id='ml-settings-look-body'></div></div>" +
  "</div></div></div>" +
  "<div id='ml-tab-settings' aria-selected='true'></div>" +
  "</body>";

function setupDossier() {
  const { w } = createEnv({ seed: null, html: HOST_HTML });
  load(w, "dossier-core.js");
  load(w, "dossier-assets.js");
  load(w, "dossier-theme.js");
  load(w, "dossier-panel.js");
  return w;
}

function fakeIDB() {
  const data = {};
  function makeReq(result) {
    const r = { result: result, onsuccess: null, onerror: null, onabort: null, oncomplete: null };
    setTimeout(function () { if (r.oncomplete) r.oncomplete(); }, 0);
    return r;
  }
  const db = {
    objectStoreNames: { contains: () => true },
    createObjectStore: () => {},
    transaction: () => {
      const tx = {
        objectStore: () => ({
          put: (v, k) => { data[k] = v; return makeReq(undefined); },
          get: (k) => makeReq(data[k]),
          delete: (k) => { delete data[k]; return makeReq(undefined); }
        })
      };
      /* 真实 IDB 在请求完成后触发 transaction oncomplete。 */
      setTimeout(function () { if (tx.oncomplete) tx.oncomplete(); }, 0);
      return tx;
    }
  };
  return {
    open: () => {
      const r = { result: db, onupgradeneeded: null, onsuccess: null, onerror: null, onblocked: null };
      setTimeout(function () { if (r.onsuccess) r.onsuccess(); }, 0);
      return r;
    },
    _data: data
  };
}

/* -------------------------------------------------------------------------
 * dossier-core.js
 * ---------------------------------------------------------------------- */

test("core: 损坏设置 JSON 回落默认并留痕一次，消费后清零", () => {
  const store = new Map();
  const storage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };
  assert.equal(Core.consumeSettingsReset(), false, "初始无标记");
  store.set(Core.SETTINGS_KEY, "{broken");
  const s = Core.readSettings(storage);
  assert.equal(s.custom.bgOpacity, 100, "坏 JSON 回落默认");
  assert.equal(Core.consumeSettingsReset(), true, "留痕一次");
  assert.equal(Core.consumeSettingsReset(), false, "消费后清零");
});

test("core: clone 对数组做浅拷贝，不共享引用", () => {
  const base = { colors: ["#111111", "#222222"], nested: { a: 1 } };
  const copy = Core.clone(base);
  copy.colors.push("#333333");
  assert.equal(base.colors.length, 2, "源数组不被副本改动");
  copy.nested.a = 9;
  assert.equal(base.nested.a, 1, "嵌套对象按引用拷贝（既有口径）");
});

test("core: RESET_GROUPS 不含不可达的 veil 条目", () => {
  assert.equal("veil" in Core.RESET_GROUPS, false);
  assert.ok(Core.RESET_GROUPS.bg && Core.RESET_GROUPS.type && Core.RESET_GROUPS.all);
});

/* -------------------------------------------------------------------------
 * dossier-assets.js
 * ---------------------------------------------------------------------- */

test("assets: 无 IDB 时退化内存、available 置假；destroy 后句柄复位可重试", async () => {
  const w = setupDossier();
  const Assets = w.MapleLanternDossierAssets;
  delete w.indexedDB;
  assert.equal(Assets.dbState(), "no-idb");
  const rec = await Assets.load("bg");
  assert.equal(rec, null, "无 IDB 时 load 静默退化到空");
  assert.equal(Assets.available(), false);
  assert.ok(["no-idb", "broken"].indexOf(Assets.dbState()) >= 0);
  Assets.destroy();
  assert.ok(["no-idb", "closed"].indexOf(Assets.dbState()) >= 0);
  assert.equal(Assets.available(), hasIDB(w), "destroy 后熔断标记复位");
  w.close();
});

function hasIDB(w) { return !!w.indexedDB; }

test("assets: 首次打开失败后重试成功，fake IDB 保存/读取闭环", async () => {
  const w = setupDossier();
  const Assets = w.MapleLanternDossierAssets;
  delete w.indexedDB;
  await Assets.load("bg");
  w.indexedDB = fakeIDB();
  const blob = new w.Blob([new Uint8Array([137, 80, 78, 7, 1, 2])], { type: "image/png" });
  const ok = await Assets.save("bg", blob, { w: 10, h: 8, bytes: blob.size, type: "image/png" });
  assert.equal(ok, true);
  const rec = await Assets.load("bg");
  assert.ok(rec && rec.blob, "重试后能从图库读回记录");
  assert.equal(rec.meta.w, 10);
  assert.equal(rec.version, 1, "记录带 schema 版本");
  w.close();
});

test("assets: 非图片按扩展名/魔数早拒绝；空 type 的 .png 扩展名放行", async () => {
  const w = setupDossier();
  w.indexedDB = fakeIDB();
  const Assets = w.MapleLanternDossierAssets;

  const textFile = { type: "text/plain", name: "x.txt", size: 10 };
  await assert.rejects(Assets.process(textFile), (e) => e.code === "not-image");

  const noTypeTxt = { type: "", name: "note.txt", size: 10 };
  await assert.rejects(Assets.process(noTypeTxt), (e) => e.code === "not-image");

  const noTypePng = { type: "", name: "photo.png", size: 10 };
  await assert.rejects(Assets.process(noTypePng), (e) => e.code !== "not-image",
    "空类型但扩展名是 png 不得在类型校验处被拦");
  w.close();
});

test("assets: reject 只带 code/detail，不携带中文句子", async () => {
  const w = setupDossier();
  w.indexedDB = fakeIDB();
  const Assets = w.MapleLanternDossierAssets;
  await assert.rejects(Assets.process({ type: "text/html", name: "x.html", size: 10 }), (e) => {
    assert.equal(e.code, "not-image");
    assert.equal(/[\u4e00-\u9fa5]/.test(e.message || ""), false, "message 不含中文");
    return true;
  });
  w.close();
});

test("assets: save 成功后清掉内存退化记录，下次 load 走 IDB", async () => {
  const w = setupDossier();
  const Assets = w.MapleLanternDossierAssets;
  delete w.indexedDB;
  const blob = new w.Blob([new Uint8Array([1, 2, 3])], { type: "image/png" });
  const fellBack = await Assets.save("btn", blob, { w: 1, h: 1 });
  assert.equal(fellBack, false, "无 IDB 时退化内存并返回 false");
  w.indexedDB = fakeIDB();
  const ok = await Assets.save("btn", blob, { w: 2, h: 2 });
  assert.equal(ok, true, "IDB 恢复后保存成功");
  const rec = await Assets.load("btn");
  assert.ok(rec && rec.meta && rec.meta.w === 2, "读到的是成功后刷新的记录");
  w.close();
});

/* -------------------------------------------------------------------------
 * dossier-panel.js
 * ---------------------------------------------------------------------- */

test("panel: 两次 inject 复用同一组节点（组挂在 #ml-settings-look-body 内）", () => {
  const w = setupDossier();
  const panel = w.MapleLanternDossierPanel;
  panel.inject();
  const g1 = w.document.querySelector("[data-mdd-custom]");
  assert.ok(g1, "首次注入有控件组");
  panel.inject();
  const g2 = w.document.querySelector("[data-mdd-custom]");
  assert.equal(g1, g2, "第二次 inject 不得重建节点");
  const host = w.document.getElementById("ml-settings-look-body");
  assert.ok(host.contains(g1), "组挂在外观子容器内");
  panel.destroy();
  w.close();
});

test("panel: destroy 摘除在途拖动监听、复位 drag/img，并回收 Theme/Assets", () => {
  const w = setupDossier();
  w.localStorage.setItem(Core.SETTINGS_KEY, JSON.stringify({ custom: { bgOn: true } }));
  const Assets = w.MapleLanternDossierAssets;
  const Theme = w.MapleLanternDossierTheme;
  const panel = w.MapleLanternDossierPanel;
  panel.inject();

  const removed = [];
  const docRemove = w.document.removeEventListener.bind(w.document);
  w.document.removeEventListener = function (type, fn, opts) {
    removed.push(type);
    return docRemove(type, fn, opts);
  };

  panel.setImage("bg", { url: "data:,", w: 100, h: 100 });
  const stage = panel.stage();
  assert.ok(stage);
  /* jsdom 无真实布局：给舞台补一个矩形，让 stageInfo 能算出拖动余量。 */
  stage.getBoundingClientRect = () => ({ width: 300, height: 400, top: 0, left: 0, bottom: 400, right: 300 });
  stage.dispatchEvent(new w.Event("touchstart", { bubbles: true }));

  panel.destroy();
  const imgs = panel.images();
  assert.equal(imgs.bg, null, "bg 图缓存复位");
  assert.equal(imgs.btn, null, "btn 图缓存复位");
  assert.equal(imgs.card, null, "card 图缓存复位");
  assert.equal(w.document.documentElement.getAttribute("data-mlc"), null, "Theme 图层属性清除");
  assert.ok(removed.indexOf("touchmove") >= 0 || removed.indexOf("pointermove") >= 0,
    "在途拖动 move 监听被摘除");
  assert.equal(w.MapleLanternDossierPanel, null, "面板符号复位，允许重载");
  Theme.destroy();
  Assets.destroy();
  w.close();
});

test("panel: 提交失败时开关 aria 按落盘值回刷，不与存储分叉", () => {
  const w = setupDossier();
  w.MapleLanternCustom = {
    getSettings: () => ({
      custom: {
        syncMl: false, bgOn: false, bgOpacity: 100, btnOn: false, cardOn: false,
        colors: { accent: "", surface: "", text: "", line: "" }
      }
    }),
    setSettings: () => false
  };
  const panel = w.MapleLanternDossierPanel;
  panel.inject();
  const sw = w.document.querySelector("[role=switch]");
  assert.ok(sw);
  assert.equal(sw.getAttribute("aria-checked"), "false");
  sw.click();
  assert.equal(sw.getAttribute("aria-checked"), "false", "失败后回刷为落盘值");
  panel.destroy();
  w.close();
});

test("panel: host getSettings 返回 null 时回落本地设置，不抛 TypeError", () => {
  const w = setupDossier();
  w.MapleLanternCustom = {
    getSettings: () => null,
    setSettings: () => false
  };
  assert.doesNotThrow(() => w.MapleLanternDossierPanel.inject());
  assert.ok(w.document.querySelector("[data-mdd-custom]"));
  w.MapleLanternDossierPanel.destroy();
  w.close();
});

test("panel: 损坏设置注入后提示一次 toast.settingsReset", () => {
  const w = setupDossier();
  w.localStorage.setItem(Core.SETTINGS_KEY, "{broken");
  w.eval(fs.readFileSync(path.join(SRC, "dossier-core.js"), "utf8"));
  const panel = w.MapleLanternDossierPanel;
  panel.inject();
  const hint = w.document.querySelector(".md-stage-hint");
  assert.ok(hint);
  assert.equal(hint.textContent, "设置数据损坏，已恢复默认");
  panel.destroy();
  w.close();
});

test("panel: 资产错误 code 全部有词典条目，errText 按 code 取句", () => {
  const src = fs.readFileSync(path.join(SRC, "dossier-panel.js"), "utf8");
  const dict = fs.readFileSync(path.join(SRC, "core.js"), "utf8");
  ["no-file", "not-image", "too-large", "canvas-unavailable", "decode-failed",
    "encode-failed", "no-idb", "idb-blocked"].forEach((code) => {
    assert.match(dict, new RegExp('"assets\\.err\\.' + code + '":\\s*"[^"]+"'), "缺词典键 assets.err." + code);
  });
  assert.match(src, /assets\.err\./, "panel 错误句走 assets.err.<code> 查词典");
  assert.match(src, /errText\(e\)/, "catch 走 code 词典解析");
});

test("panel: 观察器目标收窄到 ml-pane，不再挂整棵 body 子树", () => {
  const src = fs.readFileSync(path.join(SRC, "dossier-panel.js"), "utf8");
  assert.match(src, /getElementById\("ml-pane"\)/);
  assert.doesNotMatch(src, /observer\.observe\(doc\.body,/);
});

test("panel: 无 PointerEvent 环境 touchstart 可触发舞台按下兜底", () => {
  const w = setupDossier();
  const panel = w.MapleLanternDossierPanel;
  panel.inject();
  const stage = panel.stage();
  stage.dispatchEvent(new w.Event("touchstart", { bubbles: true }));
  const hint = w.document.querySelector(".md-stage-hint");
  assert.match(hint.textContent, /先在下面导入背景图/, "未启用背景时给出拖拽提示");
  panel.destroy();
  w.close();
});

test("panel: 源码契约仍在：loaded 读取成功才置位、文件框复用", () => {
  const src = fs.readFileSync(path.join(SRC, "dossier-panel.js"), "utf8");
  assert.match(src, /loaded\[kind\] = true;/);
  assert.match(src, /var filePicker = null/);
  assert.match(src, /Theme\.destroy\(\)/);
  assert.match(src, /Assets\.destroy\(\)/);
});

/* -------------------------------------------------------------------------
 * dossier-theme.js
 * ---------------------------------------------------------------------- */

test("theme: destroy 幂等，重复调用不抛", () => {
  const w = setupDossier();
  const Theme = w.MapleLanternDossierTheme;
  Theme.apply({ custom: { bgOn: false, accent: "#112233" } });
  Theme.destroy();
  assert.doesNotThrow(() => Theme.destroy());
  assert.equal(w.document.documentElement.getAttribute("data-mlc"), null);
  w.close();
});
