/* 1.9.10：手机端属性/社交 ✕ 点了没反应。
   原版 0.5.13.8：桌面 <<closeButton>> → div.customOverlayClose；
   手机 <<closeButtonMobile>> → #overlayTabs 里的 <button>Close</button>（走 <<run closeOverlay()>>）。
   灯台旧逻辑只认 .customOverlayClose，且「点在 #customOverlay 内就放弃兜底」，
   手机端整条关闭链都进不去。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./env.js");
const { makeTick } = require("./helpers.js");
const tick = makeTick(40);

test("手机 Close 按钮能关掉属性面板（作弊退出后同样成立）", async () => {
  const { w } = createEnv(); const doc = w.document;
  await tick(w, 60);
  const overlay = doc.getElementById("customOverlay");
  const host = doc.getElementById("customOverlayContainer");
  const title = doc.getElementById("customOverlayTitle");
  const content = doc.getElementById("customOverlayContent");
  const show = () => { host.classList.remove("hidden"); overlay.classList.remove("hidden"); };

  const openPanel = (inner) => {
    title.innerHTML = '<div id="overlayTabs" class="tab"><button>Close</button><button>Social</button></div>';
    content.innerHTML = inner;
    show(); w.MapleLanternNative.refresh();
  };

  openPanel('<div id="cheat_extended_options"><button class="CEtab">状态</button></div>');
  await tick(w, 320);
  title.querySelector("#overlayTabs button").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await tick(w, 160);
  assert.equal(overlay.classList.contains("hidden"), true, "作弊面板要先能关");

  openPanel('<div class="characteristic-box-list">属性</div>');
  await tick(w, 320);
  title.querySelector("#overlayTabs button").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await tick(w, 160);
  assert.equal(overlay.classList.contains("hidden"), true, "属性面板的手机 ✕ 必须能关");
});
