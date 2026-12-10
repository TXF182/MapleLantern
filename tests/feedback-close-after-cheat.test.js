/* 1.9.9：作弊面板退出后，属性/社交弹层 ✖ 点不动。
   取证：hideCeLayers 只加 .hidden，灯台自己的 display:flex !important 会把它顶回来，
   容器上的 .hidden 也会被后续开层忽略 —— 于是层还在，"关"这个动作永远不生效。
   修法：硬隐藏带标记，重开时按标记自愈。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./env.js");

const tick = (w, ms) => new Promise((r) => w.setTimeout(r, ms || 40));

test("作弊退出落硬隐藏标记，重开属性面板自愈并仍能关闭", async () => {
  const { w } = createEnv();
  const doc = w.document;
  await tick(w, 60);
  const overlay = doc.getElementById("customOverlay");
  const host = doc.getElementById("customOverlayContainer");
  const content = doc.getElementById("customOverlayContent");
  const show = () => { host.classList.remove("hidden"); overlay.classList.remove("hidden"); };
  const closeBtn = () => {
    const b = doc.createElement("div");
    b.className = "customOverlayClose";
    b.getBoundingClientRect = () => ({ x: 0, y: 0, width: 24, height: 24 });
    overlay.appendChild(b);
    return b;
  };

  content.innerHTML = '<div id="cheat_extended_options"><button class="CEtab">状态</button></div><div class="CEDISPLAY">x</div>';
  show(); w.MapleLanternNative.refresh(); await tick(w, 320);
  closeBtn().dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await tick(w, 140);

  assert.equal(overlay.classList.contains("hidden"), true);
  assert.equal(overlay.getAttribute("data-mln-hard-hidden"), "1", "关层必须落硬隐藏标记");
  assert.equal(overlay.style.getPropertyValue("display"), "none", "硬隐藏要写内联 display:none");

  // 重开普通属性面板
  content.innerHTML = '<div class="characteristic-box-list">属性</div>';
  show(); w.MapleLanternNative.refresh(); await tick(w, 320);
  assert.equal(overlay.getAttribute("data-mln-hard-hidden"), null, "重开时必须撤掉标记");
  assert.equal(overlay.style.getPropertyValue("display"), "", "重开时内联 display 必须清空");
  assert.equal(overlay.classList.contains("hidden"), false, "属性面板要能打开");

  closeBtn().dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await tick(w, 140);
  assert.equal(overlay.classList.contains("hidden"), true, "属性面板 ✖ 必须能关");
});
