/* 灯台 MapleLantern — native 适配层生命周期专项回归
   覆盖：重复挂载幂等、弹层开关幂等、反复开关无容器/样式残留、
   destroy 清理标记且不再被刷新重建、重复 apply 计数有界不倍增。 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { createEnv } = require("./env.js");
const { makeTick } = require("./helpers.js");

const tick = makeTick(60);
const NATIVE_SRC = fs.readFileSync(path.join(__dirname, "..", "src", "maplelantern-native.js"), "utf8");

function openOverlay(w) {
  const overlay = w.document.getElementById("customOverlay");
  const host = w.document.getElementById("customOverlayContainer");
  overlay.classList.remove("hidden");
  host.classList.remove("hidden");
  overlay.style.removeProperty("display");
  overlay.removeAttribute("data-mln-hard-hidden");
}

test("二次挂载被顶层守卫拦截，不重置接口、不产生第二份根", async () => {
  const { w } = createEnv();
  await tick(w);
  const first = w.MapleLanternNative;
  assert.equal(first.__mounted, true);
  assert.equal(w.document.querySelectorAll("#ml-root").length, 1);

  w.eval(NATIVE_SRC);

  assert.equal(w.MapleLanternNative, first, "二次 eval 必须保留首次挂载实例");
  assert.equal(w.MapleLanternNative.__mounted, true);
  assert.equal(w.document.querySelectorAll("#ml-root").length, 1, "不产生第二份 #ml-root");
});

test("弹层关闭幂等：打开后关闭返回 true，重复关闭返回 false 且不抛错", async () => {
  const { w } = createEnv();
  await tick(w);
  const overlay = w.document.getElementById("customOverlay");

  openOverlay(w);
  const closed = w.MapleLanternNative.closeNativeOverlay();
  assert.equal(closed, true);
  assert.ok(overlay.classList.contains("hidden"), "关闭后弹层带回 .hidden");

  assert.doesNotThrow(() => {
    assert.equal(w.MapleLanternNative.closeNativeOverlay(), false, "已关再关必须幂等返回 false");
  });
});

test("反复开关不残留悬挂容器子节点，关闭后弹层回到隐藏态", async () => {
  const { w } = createEnv();
  await tick(w);
  const host = w.document.getElementById("customOverlayContainer");
  const overlay = w.document.getElementById("customOverlay");
  const beforeChildren = host.childElementCount;

  for (let i = 0; i < 10; i++) {
    openOverlay(w);
    w.MapleLanternNative.closeNativeOverlay();
  }

  assert.equal(host.childElementCount, beforeChildren, "开关循环不增删容器子节点");
  assert.ok(overlay.classList.contains("hidden"), "末次结束弹层为隐藏态");
});

test("destroy 清掉原生与侧栏标记，且后续 refresh/apply 不再重建", async () => {
  const { w } = createEnv();
  await tick(w);
  w.document.documentElement.setAttribute("data-ml-sidebar-open", "1");

  w.MapleLanternNative.destroy();

  assert.equal(w.document.documentElement.getAttribute("data-ml-native"), "off");
  assert.equal(w.document.documentElement.hasAttribute("data-ml-sidebar-open"), false);

  w.MapleLanternNative.refresh();
  w.MapleLanternNative.apply();
  await tick(w);
  assert.equal(w.document.documentElement.getAttribute("data-ml-native"), "off", "destroy 后不再被刷新重建");
});

test("重复 apply 计数单调且有界，不出现一次调用重复倍增", async () => {
  const { w } = createEnv();
  await tick(w);
  const before = w.MapleLanternNative.stats().applies;

  for (let i = 0; i < 5; i++) { w.MapleLanternNative.apply(); }
  await tick(w);

  const after = w.MapleLanternNative.stats().applies;
  assert.ok(after >= before + 1, "apply 应被计入 perf 计数");
  assert.ok(after <= before + 5, "不允许一次 apply 被重复计数");
});
