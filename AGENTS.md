# RentPower 專案規則

此為獨立的 GitHub Pages 靜態 Web App：**RentPower（台灣租屋電費級距對帳器）**，專案資料夾、儲存庫與 Pages 路徑一律為 `rent-power`。先讀共用庫 `../webapp-kit/AGENTS.md` 及其共用章節；無法存取時讀 [docs/WEBAPP-RULES.md](docs/WEBAPP-RULES.md)。

## 適用範圍與本專案特有需求

- **定位與核心功能**：專為台灣租屋族打造的 3 秒電費溢收診斷與對帳圖卡生成器，純前端離線計算，零會員、零廣告、零後端 API。
- **費率基準**：預設採台電 2025/10/01 現行住宅表燈非時間電價 6 段累進費率（夏月 1.78 / 2.55 / 3.80 / 5.14 / 6.44 / 8.86；非夏月 1.78 / 2.26 / 3.13 / 4.24 / 5.27 / 7.03），另提供 2024/04 舊費率對照切換。
- **Beta 試作標記（`v003 · Beta`）**：已完成全部 18 語系產品試算與分享/錯誤逃生文案（含 RTL 阿拉伯文與 Canvas 圖卡）、台電 6/1 與 10/1 跨季按天數比例分攤計算，以及 R2 規範升級（四層知識庫、R053 分享鈕置於「？」頂端、OG meta、Design Tokens、WCAG AA 對比度、`schemaVersion: 2`、全域錯誤逃生出口與 GitHub Actions CI）；保留 `Beta` 標記待實體手機驗收完成後轉正。公開清單 `tools/directory-names.json` 已填妥 18 語系當地名稱。
- **隱私與統計**：所有度數、單價、模擬房數僅在瀏覽器本機運算並存於 `localStorage`（`rent-power.state` / `rent-power.language`），絕不上傳。正式站僅在 `https://peterkuo.github.io/rent-power/` 頂層可見連線載入時透過 GoatCounter 計數端點統計固定路徑瀏覽。
- **開發與驗收指令**：
  - `node tools/icons.mjs --force`：重建客製 PNG 圖示（已有客製圖示時勿隨意覆蓋）
  - `node tools/prepare-preview.mjs`：預編版號並產生 `offline.html`
  - `node --test tools/verify.mjs`：執行 `webapp-kit` 契約、R2 規範與離線/隱私/歷史/語系驗證
  - `node tools/smoke.mjs`：執行 Playwright 桌面/手機煙霧測試（CI 使用）
  - `node tools/preview.mjs`：本機預覽（`http://127.0.0.1:4173/`）
  - `node tools/publish.mjs`：確認授權後於乾淨 `main` 推送發布並核對版號

## 檔案與協作原則

- 嚴格遵守專案鎖（`../webapp-kit/tools/lock.mjs`），不同時修改其他專案。
- `offline.html` 為建置產物，不可手工修改，必須與原始檔同步提交。
- `localStorage` 僅使用 `localStorage.getItem` / `setItem` / `removeItem`，確保 `tools/history.mjs` 可自動隔離歷史版本偏好。
- 保留「？」說明頁內的版本歷史、離線單檔下載（`Ctrl+S · ⌘S`）、安裝說明、作者署名 `by TaiOne`、MIT 授權與公開清單連結。
