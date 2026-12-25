# RentPower 交接文件

## 目標與使用情境
- **產品名稱**：RentPower（台灣租屋電費級距對帳器）
- **資料夾／儲存庫／Pages 路徑**：`rent-power`（`https://peterkuo.github.io/rent-power/`）
- **版本**：`v002 · Beta`（已補齊跨季分攤與全 18 語系產品文案；保留 `Beta` 待實體手機驗收完成後轉正）
- **使用情境**：協助台灣租屋族以電錶度數或滑桿在 3 秒內核對房東收費與台電 6 段累進電價（支援夏月／非夏月／**6/1 與 10/1 跨季按天數比例分攤**、雙月／單月、2–8 間分租共用總錶模擬），並一鍵匯出 `1080×1350` PNG 核對圖卡與可貼上 LINE / Threads 的對帳文案。

## 使用者已確認的偏好、專案例外及原因
- 使用者於 2026-12-25 明確授權依專業判斷落實上一輪高價值微調（跳過需實體手機決定項目）、驗證測試、提交、推送與發布 `v002`。
- **完整 18 語系（v002）**：產品試算介面、動態判決、法規彈窗、分享文案、Canvas 圖卡、Toast 與阿拉伯文 RTL 均已完成 18 語系在地化（無英文回退）。
- **跨季按天數比例分攤（v002）**：`#seasonSegment` 新增「跨季分攤」選項（預設隱藏日期區間維持 80/20 低心智負擔），依台電官方公式以 `6/1–9/30` 夏月天數比例加權折算各段單價，附 6/1（5/15–7/14）與 10/1（9/13–11/11）快捷鈕。
- **轉正評估（保留 `v002 · Beta`）**：程式面與 18 語系已達正式版水準，但依 `publishing.md` 尚未完成實體手機驗收（iOS/Android 安裝、PNG 下載、LINE 貼上、GoatCounter 後台實際入帳），且公開目錄 `webApps` 目前仍標記 `data-beta`，因此本版維持 `v002 · Beta` 以保持一致，待實機檢視後再升版轉正並同步移除 `data-beta`。
- **費率基準**：預設採台電住宅表燈非時間電價 2025/10/01 現行費率（夏月 1.78/2.55/3.80/5.14/6.44/8.86；非夏月 1.78/2.26/3.13/4.24/5.27/7.03），提供 `2024/04` 舊費率對照切換。

## 檔案分工、資料保存、版本與快取機制
- `index.html`、`style.css`、`app.js`：主要畫面、樣式（含 `#splitControls` 與 `.num` RTL 數字隔離）、計算引擎（含 `parseIsoDate`/`countSeasonDays`/跨季加權）、雙風格 Canvas 繪圖與互動。
- `locales.js`：18 語系系統文案＋18 語系完整產品試算／動態判決／法規／圖卡文案（以 `fmt(tpl, vars)` 插值）。
- `version.js`、`sw.js`、`site.js`、`download.js`、`versions.js`：版號 `v002`、雙模式快取隔離、GoatCounter 統計（固定路徑 `/rent-power/`）、離線單檔下載（`Ctrl+S · ⌘S`）與按需歷史版本。
- `history/index.json`、`history/v001.html`：已自動封存 `v001`（來源提交 `0f51ff2866033ec3295d1ed0e8a01cea9650d2a3`），隔離 `localStorage` 且移除所有外連。
- `localStorage` 鍵：`rent-power.language`、`rent-power.state`（含 `splitStart` / `splitEnd`，僅使用 `getItem` / `setItem` / `removeItem`）。
- `offline.html`：零外連單檔離線版（約 314 KB，無 `dir-link` 與 `href=` 字樣）。

## 單檔離線版產生與驗收、授權和素材來源
- 建置指令：`node tools/prepare-preview.mjs`
- 授權與素材：MIT License（`TaiOne`），客製 PNG 圖示由純 Node.js `tools/icons.mjs` 繪製，使用系統字型，詳見 `docs/RIGHTS.md`。

## 本機預覽、測試、建置及發布指令
```sh
node tools/icons.mjs --force   # 必要時重建客製圖示
node tools/prepare-preview.mjs # 預編版號與重建 offline.html
node --test tools/verify.mjs   # 20 項契約、18 語系無回退、跨季公式與歷史隔離測試
node tools/preview.mjs         # 本機預覽 http://127.0.0.1:4173/
node tools/publish.mjs         # 乾淨 main 發布與核對
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- GitHub 儲存庫：`https://github.com/peterkuo/rent-power`（公開，分支 `main`）
- 本版提交：`e033e0f`（`feat: add seasonal split and 18 locales (v002 Beta)`）、`d149b47`（`release: v002` 封存 `v001`）
- GitHub Pages 來源：`main` 根目錄 `/`；Pages 建置狀態：`d149b47` 已 `built`（Deployment `8834194108` `success`）
- 正式網址：`https://peterkuo.github.io/rent-power/`
- Local 測試清單：`C:\projects\webApp\webapp-kit\webApps.html` 已刷新為 **`v002`**（`http://192.168.1.25:4417/rent-power/`）
- 公開清單 `webApps`：**待同步**（本次 `webApps` 鎖由 `finger-roulette` 佔用，且本機直連 `*.github.io` 逾時；待鎖釋放且網路可達時執行 `node tools/publish-app.mjs rent-power --sync` 將 `app47` 版號由 `v001` 同步至 `v002`）。

## 已測項目與結果、實機待測項目
- `node --test tools/verify.mjs`：**20/20 PASS**（0 fail、0 skip，含封存後驗證 `history/v001.html` 與台電官方跨季範例 `9/13–11/11` 350 度 = `$685.37`）。
- 靜態掃描：70 個唯一 `id`、0 重複、0 寫死根路徑、0 外部資產、CSS 0 `url()`/`@import`、JS `node --check` 全部通過。
- 無頭 Edge CDP 煙霧測試：**15/15 PASS**（桌面 `1280×800` 與手機 `390×844` 展開跨季面板下**全部 18 語系零水平溢位**、阿拉伯文 `dir="rtl"`、2025/10 與 2024/04 試算、跨季 10/1 `$685` 與 6/1 預設／錯誤日期防呆、`localStorage` 重整還原、雙風格 Canvas 繪製、多戶總錶模擬、雙彈窗、`file://` 離線單檔開啟、0 `console.error` / `pageerror` / 失敗請求）。
- **實機待測**：iOS Safari 主畫面安裝與頂端安全區實機視覺、Android Chrome 安裝與 PNG 下載、LINE 貼上文案實機確認、GoatCounter 後台實際收件確認、本機直連恢復後以瀏覽器抽查正式站與 `history/v001.html`。

## 已知限制與下一步
- 不支援營業用電、時間電價（二段/三段式）及公電分攤公式；多戶總錶模擬假設各間用電相近。
- 下一步：
  1. 待 `webApps` 鎖釋放且 `*.github.io` 可直連時，執行 `node tools/publish-app.mjs rent-power --sync` 同步公開目錄 `app47` 至 `v002`。
  2. 完成實體手機驗收後，升版 `v003` 移除 `Beta` 標記與 `betaNotice` 並同步移除 `webApps` 的 `data-beta`。
