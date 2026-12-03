"""P1 真机生效探针：面板打开时环境层动画是否真的停住，关闭后是否恢复。

python tests/perf-pause-probe.py

为什么要这一层：单测只能证明 CSS 里写了 animation-play-state: paused，
证明不了浏览器真的把它算进了 computed style、真的停了。而这条改动唯一的
价值就是「停住」——停不住等于没改。

判据（按 effects.css 的实际层数，视口 1280 宽）：
  A 关闭态 running >= 10        环境层动画确实在跑
  B 打开态 running == 0         全部停住
  C 打开态动画总数 == 关闭态    证明是暂停，不是 display:none 把元素摘了
  D 重新关闭后 running 回到 A   证明暂停可恢复（不能用 animation:none）
"""
import base64
import io
import json
import pathlib
import shutil
import subprocess
import sys
import time
import urllib.parse
import urllib.request

import websocket
from PIL import Image, ImageChops

EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT.parent / "src"
PROFILE = ROOT / "_edge_profile_pause"
PORT = 9261

CSS_ORDER = ["style.css", "ui-kit.css", "maplelantern-native.css", "effects.css",
             "custom.css", "deco.css", "ornaments.css"]

WISPS = "".join('<span class="ml-ambient__wisp"></span>' for _ in range(8))

BODY = (
    '<div id="ml-root" data-open="0" data-theme="fog">'
    '  <div class="ml-ambient">'
    + WISPS +
    '    <div class="ml-ambient__veil"></div>'
    '    <div class="ml-ambient__sky"></div>'
    '  </div>'
    '</div>'
    '<div id="ml-sentinel">probe</div>'
)

COUNT_JS = """(() => {
  const all = document.getAnimations();
  const running = all.filter(a => a.playState === 'running');
  const paused  = all.filter(a => a.playState === 'paused');
  return JSON.stringify({
    total: all.length,
    running: running.length,
    paused: paused.length,
    names: [...new Set(all.map(a => a.animationName || ''))].filter(Boolean).sort()
  });
})()"""

# 动画时间轴：暂停必须是「原地冻结」，不能重置到 0；恢复必须从冻结处续跑。
TIMES_JS = """(() => {
  const out = {};
  for (const a of document.getAnimations()) {
    const n = a.animationName || '(anon)';
    if (out[n] === undefined && a.currentTime !== null) { out[n] = a.currentTime; }
  }
  return JSON.stringify(out);
})()"""


# 合成层提示：暂停期间必须收回 will-change，否则层照样占着，等于白停。
WC_JS = """(() => {
  const sky = document.querySelector('.ml-ambient__sky');
  const veil = document.querySelector('.ml-ambient__veil');
  return JSON.stringify({
    veil: veil ? getComputedStyle(veil).willChange : null,
    skyBefore: sky ? getComputedStyle(sky, '::before').willChange : null,
    skyAfter: sky ? getComputedStyle(sky, '::after').willChange : null
  });
})()"""


FREEZE_JS = """(() => {
  for (const a of document.getAnimations()) {
    a.pause();
    a.currentTime = 5000;
  }
  return 1;
})()"""


def shot(cdp):
    r = cdp.call("Page.captureScreenshot", {"format": "png"})
    return Image.open(io.BytesIO(base64.b64decode(r["data"]))).convert("RGB")


def diff_stats(a, b):
    d = ImageChops.difference(a, b)
    if d.getbbox() is None:
        return 0, 0.0
    peak = max(hi for _, hi in d.getextrema())
    hist = d.convert("L").histogram()
    total = sum(hist) or 1
    mean = sum(i * c for i, c in enumerate(hist)) / total
    return peak, mean


class CDP:
    def __init__(self, url):
        self.ws = websocket.create_connection(url, timeout=30)
        self.mid = 0

    def call(self, method, params=None):
        self.mid += 1
        mid = self.mid
        self.ws.send(json.dumps({"id": mid, "method": method, "params": params or {}}))
        while True:
            msg = json.loads(self.ws.recv())
            if msg.get("id") == mid:
                if "error" in msg:
                    raise RuntimeError(method + ": " + json.dumps(msg["error"], ensure_ascii=False))
                return msg.get("result", {})

    def wait_event(self, name, timeout=25):
        end = time.time() + timeout
        while time.time() < end:
            msg = json.loads(self.ws.recv())
            if msg.get("method") == name:
                return msg
        raise TimeoutError(name)

    def eval(self, expr):
        r = self.call("Runtime.evaluate", {"expression": expr, "returnByValue": True, "awaitPromise": True})
        if r.get("exceptionDetails"):
            raise RuntimeError(json.dumps(r["exceptionDetails"], ensure_ascii=False)[:500])
        return r["result"].get("value")


def launch():
    if PROFILE.exists():
        shutil.rmtree(PROFILE, ignore_errors=True)
    subprocess.Popen(
        [EDGE, "--headless=new", "--hide-scrollbars", "--no-first-run",
         "--allow-file-access-from-files", "--force-device-scale-factor=1",
         "--window-size=1280,800",
         "--remote-debugging-port=" + str(PORT), "--user-data-dir=" + str(PROFILE),
         "about:blank"],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(120):
        try:
            with urllib.request.urlopen("http://127.0.0.1:%d/json" % PORT, timeout=1) as r:
                pages = [t for t in json.loads(r.read().decode()) if t.get("type") == "page"]
            if pages:
                return pages[0]["webSocketDebuggerUrl"]
        except Exception:
            pass
        time.sleep(0.4)
    sys.exit("Edge 未在预期时间内暴露 CDP")


def main():
    css = "\n".join((SRC / n).read_text(encoding="utf-8") for n in CSS_ORDER)
    html = ("<!doctype html><html data-ml-native=\"on\"><head><meta charset=\"utf-8\">"
            "<style>html,body{margin:0;padding:0;background:#0b0d10;}"
            "#ml-root{position:fixed;inset:0;overflow:hidden;}</style>"
            "<style id=\"ml-css\">" + css + "</style></head><body>" + BODY + "</body></html>")

    out = ROOT / "shots" / "perf-pause"
    out.mkdir(parents=True, exist_ok=True)
    page = out / "host.html"
    page.write_text(html, encoding="utf-8")

    ws_url = launch()
    cdp = CDP(ws_url)
    cdp.call("Page.enable")
    cdp.call("Runtime.enable")
    cdp.call("Emulation.setDeviceMetricsOverride",
             {"width": 1280, "height": 800, "deviceScaleFactor": 1, "mobile": False})
    cdp.call("Page.navigate", {"url": "file:///" + urllib.parse.quote(str(page).replace("\\", "/"))})
    cdp.wait_event("Page.loadEventFired")
    time.sleep(0.6)

    def snap(tag, open_state):
        cdp.eval("document.getElementById('ml-root').setAttribute('data-open','%s')" % open_state)
        time.sleep(0.35)  # 给浏览器重算样式
        data = json.loads(cdp.eval(COUNT_JS))
        wc = json.loads(cdp.eval(WC_JS))
        print("  [%s] data-open=%s  total=%d running=%d paused=%d"
              % (tag, open_state, data["total"], data["running"], data["paused"]))
        print("        will-change: veil=%s sky::before=%s sky::after=%s"
              % (wc["veil"], wc["skyBefore"], wc["skyAfter"]))
        data["wc"] = wc
        return data

    print("== 环境层动画状态 ==")
    closed1 = snap("关闭", "0")
    t_closed = json.loads(cdp.eval(TIMES_JS))

    opened = snap("打开", "1")
    t_open1 = json.loads(cdp.eval(TIMES_JS))
    time.sleep(0.4)
    t_open2 = json.loads(cdp.eval(TIMES_JS))

    closed2 = snap("再关", "0")
    time.sleep(0.3)
    t_closed2 = json.loads(cdp.eval(TIMES_JS))

    fails = []
    if closed1["running"] < 10:
        fails.append("关闭态只有 %d 个动画在跑，预期 >= 10，探针本身不成立" % closed1["running"])
    if opened["running"] != 0:
        fails.append("打开态仍有 %d 个动画在跑，P1 未生效" % opened["running"])
    if opened["total"] != closed1["total"]:
        fails.append("打开态动画总数 %d != 关闭态 %d，说明是元素被摘掉而不是暂停"
                     % (opened["total"], closed1["total"]))
    if closed2["running"] != closed1["running"]:
        fails.append("重新关闭后 running %d != 初始 %d，暂停不可恢复"
                     % (closed2["running"], closed1["running"]))

    # will-change：暂停必须收回，恢复必须还回去
    print()
    print("== will-change ==")
    for key in ("veil", "skyBefore", "skyAfter"):
        off_v, on_v, back_v = closed1["wc"][key], opened["wc"][key], closed2["wc"][key]
        print("  %-10s 关闭 %-22s → 暂停 %-10s → 复跑 %s" % (key, off_v, on_v, back_v))
        if off_v in (None, "auto") and back_v in (None, "auto"):
            continue  # 该层本来就没挂 will-change，跳过
        if on_v != "auto":
            fails.append("%s 暂停时 will-change 仍为 %s，合成层没释放" % (key, on_v))
        if back_v == "auto":
            fails.append("%s 恢复后 will-change 没还回去（%s），动画会掉帧" % (key, back_v))

    # 像素：收回 will-change 只该省合成层，不该改画面。中和 opacity 后同刻对比。
    print()
    print("== 像素等效（同一动画时刻，只差 will-change）==")
    cdp.eval("(()=>{const s=document.createElement('style');s.id='wc-neutral';"
             "s.textContent='#ml-root .ml-ambient{opacity:1 !important;}';"
             "document.head.appendChild(s);return 1;})()")
    cdp.eval("document.getElementById('ml-root').setAttribute('data-open','1')")
    time.sleep(0.3)
    cdp.eval(FREEZE_JS)
    time.sleep(0.25)
    img_auto = shot(cdp)

    cdp.eval("document.getElementById('ml-root').setAttribute('data-open','0')")
    time.sleep(0.3)
    cdp.eval(FREEZE_JS)
    time.sleep(0.25)
    img_keep = shot(cdp)

    peak, mean = diff_stats(img_auto, img_keep)
    print("  will-change:auto  vs  will-change:transform   peak=%d  mean=%.4f" % (peak, mean))
    if peak > 3 or mean > 0.35:
        fails.append("收回 will-change 改变了画面：peak=%d mean=%.4f（阈值 3 / 0.35）"
                     % (peak, mean))

    # 时间轴：暂停 = 原地冻结（不回到 0），恢复 = 从冻结处续跑
    print()
    print("== 时间轴（ms）==")
    for name in sorted(t_closed):
        seq = [t_closed.get(name), t_open1.get(name), t_open2.get(name), t_closed2.get(name)]
        if any(v is None for v in seq):
            continue
        print("  %-20s 关闭 %8.1f → 暂停 %8.1f → 再等 400ms %8.1f → 复跑 %8.1f"
              % (name, seq[0], seq[1], seq[2], seq[3]))
        if abs(seq[1] - seq[2]) > 5:
            fails.append("%s 暂停后时间仍在推进（%.1f → %.1f），不是冻住" % (name, seq[1], seq[2]))
        if seq[1] < 50:
            fails.append("%s 暂停瞬间时间被重置到 %.1f，恢复会从头播" % (name, seq[1]))
        if seq[3] <= seq[2] + 100:
            fails.append("%s 复跑后时间没前进（%.1f → %.1f），动画没续上" % (name, seq[2], seq[3]))

    print()
    if fails:
        print("FAIL")
        for f in fails:
            print("  - " + f)
        code = 1
    else:
        print("PASS  关闭态 %d 层在跑 → 打开态 0 层在跑（总数 %d 不变）→ 再关回到 %d 层"
              % (closed1["running"], opened["total"], closed2["running"]))
        code = 0

    try:
        cdp.call("Browser.close")
    except Exception:
        pass
    time.sleep(0.5)
    shutil.rmtree(PROFILE, ignore_errors=True)
    sys.exit(code)


if __name__ == "__main__":
    main()
