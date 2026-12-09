# 上游兼容矩阵（MapleLantern 1.9.4）

> 目的：把“支持 0.5.12.13–0.5.13.x”拆成可复查的证据，而不是一句版本区间。
> 更新：2026-12-09。结论只认本机实际文件、实际测试与探针输出；没有页面/设备的一律标 NOT TESTED。

## 1. 结论表

| 上游版本 | 本机材料 | 验证方式 | 结论 |
|---|---|---|---|
| 0.5.12.13 | `DoL-Project\game\Degrees of Lewdity.html`，64,576,232 B，SHA256 `9ecc02d91e481054bed564a4fe1975dd5c2e38edc051e9fac350ae5bebe282a5` | 真实 `file://` + ModLoader Neo 安装 1.9.4 主包 + 1.9.0 图库包；`deco-pack-probe`；`check_ui_mod.py` | PASS：双包可装、7 页签、9 层、图库 121+121、透明度/本地图/320+140 页签探针通过；1.9.4 实跑全项 PASS、pageErrors 0 |
| 0.5.13.7 | `DoL-Project\DoL-5137-text-extract\output\passages.json`，16,455 passage 文本；无完整可运行 HTML | `tests\ui-compat-0513.test.js` 契约（滚动条/农业 details/单选组/肤色滑杆选择器）+ 六源版本/依赖断言 | CONTRACT ONLY：选择器与样式契约通过；未在 0.5.13.7 完整页面跑真实 DOM |
| 0.5.13.8 | `DoL-ModLoader-Neo-0.5.13.8-v1.0.7.html`，66,808,443 B，SHA256 `5793c52633e264081c6af0e82f6458e6c965923e5e04019844af1ed64b42be1d` | 真实 `file://` + ModLoader Neo v1.0.7（Chromium 146）安装 1.9.3 主包 + 1.9.0 图库包；`tests/loader-neo-107.test.js`；390×844 / 1280×900 布局量测 | PASS：双包可装、7 页签、图库 `Background 121 / Foreground 121`、Thug 映射与缩略图 512×256；管理器 / 悬浮球零改写；手机抽屉预留 76px 安全带，底栏与悬浮球不重叠；桌面 1280×900 不留白 |
| 0.5.14.x | 无本机完整包 | `GameVersion >=0.5.12.13 && <0.5.14.0` 明确拒绝 | 不声称支持 |
| Android / iOS 真机 | 无设备 | Edge/Playwright 视口模拟（320/390/1280） | SIMULATOR ONLY：不能当真实 WebView 结论 |

## 1.1 1.9.4 UI 修复的验证边界

- 材料：用户上传的 0.5.13.8 角色创建截图（864×1920）；当前 Windows 工作机未找到 0.5.13.8 完整 HTML，结构按 0.5.12.13 与 0.5.13.7 的同一角色背景段落复核。
- 复现：432 CSS px 视口下，修复前单选组为两列 `177px 177px`，所有选项落在右列 `x=220`；修复后容器恢复整行，选项 `x=35`、宽 362。
- 回归：中文背景组写入 `tests/native-grid.test.js`；`tests/ui-compat-0513.test.js` 增加选项名单行契约；全量测试以当轮输出为准。
- 边界：1.9.4 未重跑 0.5.13.8 整包实机；场景映射与图库未改，0.5.13.8 的整包 PASS 记录仍对应 1.9.3。
- 兼容记录：0.5.12.13 已用 1.9.4 主包 + 1.9.0 图库包实跑双包探针，121+121 通过；旧 106+106 记录已由本轮替换。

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
set ML_GAME=<0.5.13.8 单文件 HTML> && set ML_ZIP=dist\MapleLantern-1.9.4.mod.zip && node tools\loader-neo-smoke.js
python C:\Users\27352\Doubao\skills\dol-ui-design\scripts\check_ui_mod.py dist\MapleLantern-1.9.4.mod.zip
pwsh .\pack.ps1 -Force
```

## 4.1 加载器共存（ModLoader Neo v1.0.7）

| 项 | 实测值 | 灯台策略 |
|---|---|---|
| 管理器 `#MyConfig` / `.neo-shell` | z-index 2147483000，自带皮肤与滚动区 | 不接管、不写样式；适配器只报告让位 |
| 悬浮球 `#neo-manager-orb` | 44×44、右下 14/24、z-index 2147482600 | 只读位置；抽屉按球高 + 8px 预留，自己的悬浮球撞上时上移 |
| 手机 390×844 | 抽屉 8,364→382,844 与球 332,776→376,820 相交 | 预留 76px；实测底栏 9,737.5→9,768 与球不重叠 |
| 横屏 844×390 | 面板 142→702，球 786→830，横向错开 | 不预留；底栏回到底部 359.5→390 |
| 桌面 1280×900 | 面板 16→636，球顶 832，错开 | 不预留，`--ml-foreign-orb` 保持 0px |

## 5. 缺口（不掩盖）

- 0.5.13.7 只有文本抽取，没有可运行全量页；0.5.13.8 已用官方 66.8MB 单文件在 Chromium 实测，但没有真机 WebView。
- 0.5.14 未支持，版本门禁会拒绝。
- 真 Android/iOS WebView 未测；320/390 只是 Chromium 视口模拟。
- 本地图导入只在 Edge `file://` 探针验证，未在真实手机 WebView 验证 IndexedDB 配额与 Canvas 解码。
- 单文件 HTML 缺旁挂图片时，天气 `bannerOvercastClouds` / `location` 会刷 `drawImage` 错误；1.9.0 与 1.9.1 同型（294 / 301 条），不是灯台引入。
