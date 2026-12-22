/* 灯台测试公共 helper：只放被多份测试重复复制的纯工具，不承载任何断言口径。 */
"use strict";

const ICON = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

/* jsdom 定时器推进。各套件历史默认延时不同（30/40/60/80/120ms），用 makeTick 固化，行为不变。 */
function makeTick(defaultMs) {
  return (w, ms) => new Promise((resolve) => w.setTimeout(resolve, ms || defaultMs));
}

/* 正文 + OPTIONS 入口的标准宿主外壳（反馈回归常用）。 */
function shell(html) {
  return "<div id='story'><div id='passages'><div class='passage'>" + html + "</div></div></div>" +
    "<div id='overlayButtons'><button>OPTIONS</button></div>";
}

/* 按选择器精确取 CSS 规则体（允许出现在逗号分隔的选择器组里）。 */
function makeRuleBodies(css) {
  return function ruleBodies(sel) {
    const out = [];
    const escaped = sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp("(?:^|\\n)" + escaped + "\\s*(?:,[^{}]*)?\\{([^}]*)\\}", "g");
    let m;
    while ((m = re.exec(css))) { out.push(m[1]); }
    return out;
  };
}

module.exports = { ICON, makeTick, shell, makeRuleBodies };