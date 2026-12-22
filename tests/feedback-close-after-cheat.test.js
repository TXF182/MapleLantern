/* 1.9.9：作弊面板退出后，属性/社交弹层 ✖ 点不动。
   取证：hideCeLayers 只加 .hidden，灯台自己的 display:flex !important 会把它顶回来，
   容器上的 .hidden 也会被后续开层忽略 —— 于是层还在，"关"这个动作永远不生效。
   修法：硬隐藏带标记，重开时按标记自愈。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./env.js");
const { makeTick } = require("./helpers.js");

const tick = makeTick(40);

test("作弊退出后层必须真隐藏，重开属性面板能看见并仍能关闭", async () => {
  const { w } = createEnv();
  const doc = w.document;
  /* 1.9.11 起不再依赖「硬隐藏标记常驻」：标记只活到下一拍，
     真正保证隐藏的是 #customOverlay.hidden 的 display:none !important。
     jsdom 不加载游戏样式表，这里补同义规则，断言对应用户可见结果。 */
  const st = doc.createElement("style");
  st.textContent = ".hidden{display:none !important;}";
  doc.head.appendChild(st);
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
  assert.equal(w.getComputedStyle(overlay).display, "none", "关层后 overlay 必须真的不可见");
  assert.equal(w.getComputedStyle(host).display, "none", "关层后容器必须真的不可见");

  // 重开普通属性面板
  content.innerHTML = '<div class="characteristic-box-list">属性</div>';
  show(); w.MapleLanternNative.refresh(); await tick(w, 320);
  assert.equal(overlay.getAttribute("data-mln-hard-hidden"), null, "重开时不得残留硬隐藏标记");
  assert.equal(overlay.style.getPropertyValue("display"), "", "重开时内联 display 必须清空");
  assert.equal(overlay.classList.contains("hidden"), false, "属性面板要能打开");

  closeBtn().dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await tick(w, 140);
  assert.equal(overlay.classList.contains("hidden"), true, "属性面板 ✖ 必须能关");
});
