# RentPower 交接文件

## 目標與使用情境
- **產品名稱**：RentPower（台灣租屋電費級距對帳器）
- **資料夾／儲存庫／Pages 路徑**：`rent-power`（`https://peterkuo.github.io/rent-power/`）
- **版本**：`v001 · Beta`（首發試作版）
- **使用情境**：協助台灣租屋族以電錶度數或滑桿在 3 秒內核對房東收費與台電 6 段累進電價（支援夏月/非夏月、雙月/單月、2–8 間分租共用總錶模擬），並一鍵匯出 `1080×1350` PNG 核對圖卡與可貼上 LINE / Threads 的對帳文案。

## 使用者已確認的偏好、專案例外及原因
- 使用者全權授權一次性完成建置、測試驗收、本機 Git 提交、GitHub 公開儲存庫建立與 Pages 部署、Local 清單登記與公開清單 `webApps` 同步，標記為 `v001 · Beta`。
- **Beta 期語言範圍**：保留 `webapp-kit` 完整 18 語系系統說明翻譯與 `tools/directory-names.json` 18 語系名稱；產品試算介面先完整支援繁體中文（台灣）與英文，其餘 16 語系暫以英文回退，待轉正前補齊。
- **費率升級**：查證台電住宅表燈非時間電價自 2025/10/01 起調整（夏月 1.78/2.55/3.80/5.14/6.44/8.86；非夏月 1.78/2.26/3.13/4.24/5.27/7.03），預設採用現行費率並提供 `2024/04` 舊費率對照切換。

## 檔案分工、資料保存、版本與快取機制
- `index.html`、`style.css`、`app.js`：主要畫面、樣式、計算引擎、雙風格 Canvas 繪圖與互動。
- `locales.js`：18 語系系統文案＋中英雙語產品文案。
- `version.js`、`sw.js`、`site.js`、`download.js`、`versions.js`：版號、雙模式快取隔離（瀏覽器自動查版／安裝版手動更新）、GoatCounter 統計（固定路徑 `/rent-power/`）、離線單檔下載（`Ctrl+S · ⌘S`）與按需歷史版本。
- `localStorage` 鍵：`rent-power.language`、`rent-power.state`（僅使用 `getItem` / `setItem` / `removeItem`，以相容 `tools/history.mjs` 歷史隔離）。
- `offline.html`：由 `tools/prepare-preview.mjs`／`tools/offline.mjs` 產生之零外連單檔離線版（已移除 `dir-link` 與 `href=` 字樣，通過 `history.mjs` 靜態隔離檢查）。

## 單檔離線版產生與驗收、授權和素材來源
- 建置指令：`node tools/prepare-preview.mjs`
- 授權與素材：MIT License（`TaiOne`），客製 PNG 圖示由純 Node.js `tools/icons.mjs` 繪製，使用系統字型，詳見 `docs/RIGHTS.md`。

## 本機預覽、測試、建置及發布指令
```sh
node tools/icons.mjs --force   # 必要時重建客製圖示
node tools/prepare-preview.mjs # 預編版號與重建 offline.html
node --test tools/verify.mjs   # 18 項契約與離線/隱私/語系/歷史測試
node tools/preview.mjs         # 本機預覽 http://127.0.0.1:4173/
node tools/publish.mjs         # 乾淨 main 發布與核對
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- GitHub 儲存庫：`https://github.com/peterkuo/rent-power`（公開，分支 `main`）
- GitHub Pages 來源：`main` 根目錄 `/`
- 正式網址：`https://peterkuo.github.io/rent-power/`
- 公開清單：`https://peterkuo.github.io/webApps/`（`data-version-file data-beta`）

## 已測項目與結果、實機待測項目
- `node --test tools/verify.mjs`：**18/18 PASS**（0 fail、0 skip）。
- 靜態掃描：65 個唯一 `id`、0 寫死根路徑、0 外部資產。
- 無頭 Edge CDP 煙霧測試：桌面 `1280×800` 與手機 `390×844` 無水平溢位、0 `console.error` / `pageerror` / 失敗請求；驗證 2025/10（`$1,141` / 溢收 `$1,979`）與 2024/04（`$1,089`）計算、佛心房東情境切換、1200 度 6 段全啟動與社群圖卡 Canvas 繪製、多戶總錶模擬、`#lawDialog` 與 `#helpDialog`、`localStorage` 重整還原、`curr <= prev` 邊界防呆、`en`/`ar` RTL 排版與 `file://` 離線單檔開啟。
- **實機待測**：iOS Safari 主畫面安裝與頂端安全區實機視覺、Android Chrome 安裝與 PNG 下載、LINE 貼上文案實機確認、GoatCounter 後台實際收件確認。

## 已知限制與下一步
- 不支援營業用電、時間電價（二段/三段式）及公電分攤公式；多戶總錶模擬假設各間用電相近。
- 下一步：依使用者檢視成品後的回饋微調文案／配色／互動；轉正前補齊剩餘 16 語系產品文案並移除 `Beta` 標記。
