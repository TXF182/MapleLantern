# 上游兼容矩阵（MapleLantern 1.7.12）

> 目的：把“支持 0.5.12.13–0.5.13.x”拆成可复查的证据，而不是一句版本区间。
> 更新：2026-11-30。结论只认本机实际文件、实际测试与探针输出；没有页面/设备的一律标 NOT TESTED。

## 1. 结论表

| 上游版本 | 本机材料 | 验证方式 | 结论 |
|---|---|---|---|
| 0.5.12.13 | `DoL-Project\game\Degrees of Lewdity.html`，64,576,232 B，SHA256 `9ecc02d91e481054bed564a4fe1975dd5c2e38edc051e9fac350ae5bebe282a5` | 真实 `file://` + ModLoader Neo 安装主包+图库包；`deco-pack-probe`；`check_ui_mod.py` | PASS：双包可装、7 页签、9 层、图库 106+106、透明度/本地图/320+140 页签探针通过 |
| 0.5.13.7 | `DoL-Project\DoL-5137-text-extract\output\passages.json`，16,455 passage 文本；无完整可运行 HTML | `tests\ui-compat-0513.test.js` 契约（滚动条/农业 details/单选组/肤色滑杆选择器）+ 六源版本/依赖断言 | CONTRACT ONLY：选择器与样式契约通过；未在 0.5.13.7 完整页面跑真实 DOM |
| 0.5.13.8 | 无本机完整包 | 仅 `satisfiesGameRange("0.5.13.8")` 放行断言 | NOT TESTED：允许安装，但未验证 |
| 0.5.14.x | 无本机完整包 | `GameVersion >=0.5.12.13 && <0.5.14.0` 明确拒绝 | 不声称支持 |
| Android / iOS 真机 | 无设备 | Edge/Playwright 视口模拟（320/390/1280） | SIMULATOR ONLY：不能当真实 WebView 结论 |

## 2. 启动锚点（canary）

`src\core.js#selectorCanary` 的必需锚点：

| 锚点 | 级别 | 用途 | 0.5.12.13 实测 | 0.5.13.x |
|---|---|---|---|---|
| `#passages` | 必需 | 正文挂载根 | 命中 | 契约断言 |
| `#ui-bar` | 必需 | 原生侧栏/移动端布局 | 命中 | 契约断言 |
| `.passage` | 可选 | 正文段落接管 | 命中 | 契约断言 |
| `#customOverlay` | 可选 | MapleBirchCE 面板宿主 | 命中时让位/接管 | 未验证 |
| `#mobileStats` | 可选 | 移动端状态条 | 命中 | 未验证 |
| `#storyCaption` | 可选 | 故事说明区 | 命中 | 未验证 |
| `#cheat_extended_options` | 可选 | CE 扩展菜单 | 命中 | 未验证 |

缺必需锚点时系统页显示降级原因；缺可选锚点只记录 `clear=false`，不阻断启动。

## 3. 第三方适配器签名

`src\maplelantern-native.js#COMPAT_ADAPTERS`，系统页只读展示命中选择器、命中数与让位原因：

| 适配器 | 代表选择器 | 策略 |
|---|---|---|
| DoLGameUI | `window.DoLGameUI` / `#customOverlay` | 保留原生回退；不抢宿主容器 |
| MapleBirchCE | `#cheat_extended_options` / CE 面板类 | 让出面板与选项按钮样式 |
| MyExhibitionism (MEE) | `#statmeters` 追加行 / MEE 类 | 不覆盖四行扩展读数 |
| BasicNeeds | 需求条相关类 | 只读，不改数值 |
| DolSmartPhone | `#phone-wrapper` | 排除滚动条与手机岛子树 |

## 4. 复查命令

```powershell
cd C:\Users\27352\Doubao\chats\2026-10-19\new-chat\DoL-Project\MapleLantern
node --test tests\*.test.js
node tools\version-check.js
node tools\deco-pack-probe.js
python C:\Users\27352\Doubao\skills\dol-ui-design\scripts\check_ui_mod.py dist\MapleLantern-1.7.0.mod.zip
pwsh .\pack.ps1 -Force
```

## 5. 缺口（不掩盖）

- 0.5.13.7 只有文本抽取，没有可运行全量页；0.5.13.8 没有本机包。
- 0.5.14 未支持，版本门禁会拒绝。
- 真 Android/iOS WebView 未测；320/390 只是 Chromium 视口模拟。
- 本地图导入只在 Edge `file://` 探针验证，未在真实手机 WebView 验证 IndexedDB 配额与 Canvas 解码。
