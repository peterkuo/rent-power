# RentPower 交接文件

## 目標與使用情境
- **產品名稱**：RentPower（台灣租屋電費級距對帳器）
- **資料夾／儲存庫／Pages 路徑**：`rent-power`（`https://peterkuo.github.io/rent-power/`）
- **版本**：`v005`（已於 `v004` 轉正畢業並補上回饋連結；`v005` 依 `docs/REVIEW.md` 完成 Top 3 與關鍵 Bug 修繕：手機置頂精簡判決條、預設改為單月月結防呆、去主介面 Emoji 與 80/20 減法、Canvas 轉 `<img>` 支援 LINE/iOS 長按存圖、手寫文案保護、情境套用 Undo、輸入空值防暴衝、`rAF` 節流、共用總錶預設提醒＋反推整棟合理度數與 `R098` Top Layer Toast）
- **使用情境**：協助台灣租屋族以電錶度數或滑桿在 3 秒內核對房東收費與台電 6 段累進電價（支援夏月／非夏月／6/1 與 10/1 跨季按天數比例分攤、雙月／單月、2–8 間分租共用總錶模擬），並一鍵匯出 `1080×1350` PNG 核對圖卡與可貼上 LINE / Threads 的對帳文案。

## 使用者已確認的偏好、專案例外及原因
- 使用者於 2026-12-25 明確授權全權委任升級最新 `webapp-kit` 規範（`d6540e5`）、UI/互動打磨、自動封存舊版、自動 `git commit` 與 `git push` 發布，並維持既有 `Beta` 標記、不修改公開清單 `webApps`（由協調者統一批次同步）。
- **R053 分享按鈕歸類**：純個人即時工具，置於「？」說明頁頂端顯眼處（`#shareApp`），守住主頁 80/20 極簡。點擊優先呼叫 `navigator.share`，不支援時降級複製乾淨正式網址 `https://peterkuo.github.io/rent-power/`（不洩漏電錶度數與私密參數）並顯示 1.8s 不擠動版面 Toast，18 語系已補齊翻譯。
- **穩健性底線**：`localStorage` 全包 `try/catch` 並帶 `schemaVersion: 2`（平滑遷移舊版資料、損毀 JSON 安全降級）；加入全域 `error` / `unhandledrejection` 逃生出口（`#errorRescue`，提供重設設定 `removeItem` 與重新載入 `history.go(0)`）；嚴格零外部執行期 CDN 依賴。
- **系列一致性與 UI 打磨**：對齊共用 Design Tokens（`--bg/--surface/--ink/--accent/--line/--radius/--tap-min: 44px`）、補強 WCAG AA 對比度（`--text-muted: #526071`、`--accent: #047857`、`--red-dark: #b91c1c`）、全部主要互動目標拉升至 ≥ 44px、補齊 `@media (prefers-reduced-motion: reduce)`、按壓微回饋 `:active`、Open Graph（`og:type/url/title/description/image`）、統一快捷鍵（`?` 開關說明、`Esc` 關彈窗、`Ctrl/⌘+S` 下載離線單檔），並修好電錶輸入框 `input` 事件呼叫 `syncControls()` 搶游標的問題。
- **轉正評估（保留 `v003 · Beta`）**：維持既有 `Beta` 標記至實體手機驗收完成（iOS/Android 安裝、PNG 下載、LINE 貼上、GoatCounter 後台實際收件）。
- **費率基準**：預設採台電住宅表燈非時間電價 2025/10/01 現行費率（夏月 `1.78/2.55/3.80/5.14/6.44/8.86`；非夏月 `1.78/2.26/3.13/4.24/5.27/7.03`），提供 `2024/04` 舊費率對照切換。

## 檔案分工、資料保存、版本與快取機制
- `index.html`、`style.css`、`app.js`：主要畫面（含 OG meta、`#shareApp`、`#errorRescue`）、共用 Design Tokens 樣式（含 WCAG AA 修正與 `prefers-reduced-motion`）、計算引擎（含跨季加權）、`schemaVersion: 2` 安全儲存、雙風格 Canvas 繪圖與快捷鍵。
- `locales.js`：18 語系系統文案＋完整產品試算／判決／法規／圖卡／R053 分享／逃生出口文案（`en` 共 170 鍵，全部 18 語系齊備無英文回退）。
- `version.js`、`sw.js`、`site.js`、`download.js`、`versions.js`：版號 `v003`、雙模式快取隔離、GoatCounter 統計（固定路徑 `/rent-power/`）、離線單檔下載（`Ctrl+S · ⌘S`）與按需歷史版本。
- `tools/smoke.mjs`、`.github/workflows/verify.yml`：GitHub Actions CI（Node 24 + `tools/verify.mjs` + Playwright 雙視口煙霧測試 + 部署後 Pages 檢查）。
- `history/index.json`、`history/v002.html`、`history/v001.html`：已依序封存 `v002`（`16e0f6fd1a34337de350f9e028f26df089c68171`）與 `v001`（`0f51ff2866033ec3295d1ed0e8a01cea9650d2a3`），隔離 `localStorage` 且移除外連。
- `localStorage` 鍵：`rent-power.language`、`rent-power.state`（含 `schemaVersion: 2` 與 `splitStart`/`splitEnd`，僅使用 `getItem` / `setItem` / `removeItem`）。
- `offline.html`：零外連單檔離線版（已重建對應 `v003`，保留 R053 分享正式網址與錯誤逃生出口）。

## 單檔離線版產生與驗收、授權和素材來源
- 建置指令：`node tools/prepare-preview.mjs`
- 授權與素材：MIT License（`TaiOne`），客製 PNG 圖示由純 Node.js `tools/icons.mjs` 繪製，使用系統字型，詳見 `docs/RIGHTS.md`。

## 本機預覽、測試、建置及發布指令
```sh
node tools/icons.mjs --force   # 必要時重建客製圖示
node tools/prepare-preview.mjs # 預編版號與重建 offline.html
node --test tools/verify.mjs   # 21 項契約、R2 規範、18 語系、跨季公式與歷史隔離測試
node tools/smoke.mjs           # Playwright 桌面/手機煙霧測試（CI 使用）
node tools/preview.mjs         # 本機預覽 http://127.0.0.1:4173/
node tools/publish.mjs         # 乾淨 main 發布與核對（會同步 webApps，批次協調時改用 history.mjs + git push）
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- GitHub 儲存庫：`https://github.com/peterkuo/rent-power`（公開，分支 `main`）
- 正式網址：`https://peterkuo.github.io/rent-power/`
- 本版提交：`release: v003 (R2 spec upgrade, R053 share, UI polish & CI)`（以 `git log -1` 查閱 SHA）
- 公開清單 `webApps`：**留給協調者統一同步**（本輪未修改 `webApps`，待協調者批次將 `app47` 版號同步至 `v003`）。

## 已測項目與結果、實機待測項目
- `v005` 驗證結果（2026-12-26）：
  - `node --check app.js`、`node --check locales.js`：通過。
  - `node --test tools/verify.mjs`：**21/21 PASS**（含新增 `computeBreakEvenKwh` 反推整棟度數精確度測試、18 語系全量鍵值與無英文回退、離線單檔 `offline.html` 同步檢查）。
  - `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs rent-power`：**0 error(s), 0 warn(s)**（已落實 `R098` `popover="manual"` Top Layer Toast）。
  - `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs rent-power`：**5/5 gates PASS**。
- **實機待測**：iOS Safari / LINE 內建瀏覽器長按 `<img id="sharePreviewImg">` 存圖、Android Chrome 安裝與 PNG 下載、GoatCounter 後台實際收件確認。

## 已知限制與下一步
- 不支援營業用電、時間電價（二段/三段式）及公電分攤公式；多戶總錶模擬假設各間用電相近。
- 下一步：
  1. 由協調者統一同步 `webApps` 公開清單 `app47` 至 `v003`（維持 `data-beta`）。
  2. 完成實體手機驗收後，升版 `v004` 移除 `Beta` 標記與 `betaNotice` 並同步移除 `webApps` 的 `data-beta`。

- 2026-12-27 (v006): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
