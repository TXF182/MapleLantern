# 主题矩阵视觉基线

`theme-matrix/` 存放 9 套主题 ×「设置」「此刻」两页的 390×844（DPR1）截图基线，共 18 张 WebP(q85) + `manifest.json`。

- 重拍基线（仅有意改视觉时）：`node tools/theme-matrix.js --update`
- 回归对比：`node tools/theme-matrix.js --check`（YIQ 色差同 pixelmatch 口径，threshold 0.12；单图差异像素 >0.3% 判失败）
- `tests/theme-matrix.test.js` 在单测里校验主题顺序、18 张文件、哈希、几何指标与工具存在，不启动浏览器。
- 截图在 Chromium 里固定禁用动画与过渡；不要手改 WebP 或 manifest 哈希。
- 工具只依赖 Playwright + Chromium（`ML_PLAYWRIGHT` / `ML_CHROMIUM` 可覆盖路径），编码/解码/像素差都在浏览器 canvas 内完成。