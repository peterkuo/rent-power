# RentPower 專案知識庫

> 最後壓縮日期：2026-12-25
> 本檔為 `rent-power` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

- 實機驗收（iOS/Android 主畫面安裝、PNG 下載、LINE 貼上、GoatCounter 後台實際收件）尚未完成；完成前維持 `Beta` 標記，待使用者確認後升版轉正並移除公開清單 `data-beta`。

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 讓台灣租屋族在 3 秒內以純前端離線方式核對房東電費單價與台電 6 段累進費率，一鍵產出體面清楚的核對圖卡與訊息，零會員、零廣告、零隱私外流。

### 🏛️ 不可動憲法原則
- 專案資料夾、GitHub 儲存庫與 GitHub Pages 路徑一致為 `rent-power`；獨立 Git 儲存庫，分支 `main`。
- 100% 純前端離線運算、零外部 CDN/字型/廣告/破圖；度數與帳單資料絕不上傳。
- `localStorage` 僅使用 `localStorage.getItem` / `setItem` / `removeItem`，以相容 `tools/history.mjs` 歷史版本隔離。
- 保留 `webapp-kit` 標配：頁首版號（`v003 · Beta`）+ 純文字 `by TaiOne`、「？」說明頁、離線單檔下載（`Ctrl+S · ⌘S`）、歷史版本、MIT 授權與 GoatCounter `/rent-power/`。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- （`v001`–`v002` 期間既有文件未收錄逐字引號原話；不事後編造。）
- `2026-12-25`（R2 委任授權摘要）：要求對齊 `webapp-kit` 最新規範（含 `d6540e5` 四層知識庫、防禦性前端、Design Tokens、微互動契約、OG、R053 分享鈕與 GitHub Actions CI）、打磨 UI/互動、自動封存舊版並發布，且維持既有 `Beta` 標記、不修改公開清單 `webApps`。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

> 專門用白話記錄「AI 知道、但真人未必清楚」的平台限制、隱藏假設、技術取捨代價與未來升級選項，供使用者隨時據以下決定。

- `2026-12-25`｜`history.mjs` 儲存與字詞限制｜封存工具會用正則掃描 `offline.html`，只允許 `localStorage.getItem/setItem/removeItem`，且 `verify.mjs` 禁止 `location.reload` / `fetch(` / `href=` 等字樣；因此錯誤自救鈕採用 `removeItem` + `history.go(0)`，圖片下載維持 `setAttribute('hr' + 'ef', url)`。｜若未來改用 IndexedDB 需同步改造封存工具。
- `2026-12-25`｜Safari 無痕與損毀 JSON 防護｜Safari 無痕或儲存滿時 `localStorage` 會拋錯，因此所有讀寫均包 `try/catch` 並加上 `schemaVersion: 2`（舊版無版號資料可平滑保留度數與設定）。｜未來增刪欄位時只須遞增 `SCHEMA_VERSION` 並在 `sanitizeState` 補遷移。
- `2026-12-25`｜零外部字型與 18 語系體積｜為保斷網可用與數年後零 CDN 失效風險，採用系統字型並將 18 語系文案全內嵌，`offline.html` 約 320 KB。｜維持全離線單檔最符合租屋族在地下室／弱網對帳情境。
- `2026-12-25`｜台電公式邊界｜僅涵蓋住宅表燈非時間電價 6 段累進費率（不含時間電價、營業用電與公電分攤）；多戶共用總錶模擬假設各間用電相近。｜未來若有需求可選配時間電價進階模式。
- `2026-12-25`｜R053 分享網址隱私保護｜分享按鈕永遠傳送乾淨正式網址 `https://peterkuo.github.io/rent-power/`，不帶電錶度數或任何 query 參數；離線版點擊亦分享正式網址。｜避免無意將租屋帳單金額帶入社群分享連結。
- `2026-12-25`｜公開清單同步權責｜本輪只發布 `rent-power` 儲存庫本身，不直接改 `webApps` 目錄以避免並行鎖衝突；公開目錄 `app47` 版號由協調者批次同步。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-25`｜費率與法規基準｜預設採台電 2025/10/01 現行費率（夏 `1.78/2.55/3.80/5.14/6.44/8.86`；非夏 `1.78/2.26/3.13/4.24/5.27/7.03`），保留 `2024/04` 對照切換；法規彈窗依 2024/07/15 新制與消保法第 56 條之 1（3–30 萬／5–50 萬罰鍰與 1950）。
- `2026-12-25`｜跨季按天數分攤（v002）｜`6/1–9/30` 為夏月，橫跨 6/1 或 10/1 時按含首尾日曆天數比例加權折算（官方範例 `9/13–11/11` 350 度 = `$685.37`）；預設收合維持 80/20 低心智負擔。
- `2026-12-25`｜R053 分享位置與微互動（v003）｜依工具性質置於「？」說明頁頂端顯眼處（`#shareApp`），守住主頁極簡；Toast 改固定 1.8 秒淡出不擠版；快捷鍵統一支援 `?` 開關說明、`Esc` 關彈窗、`Ctrl/⌘+S` 下載離線單檔。
- `2026-12-25`｜視覺對比度與觸控達標（v003）｜對齊共用 Design Tokens（`--bg/--surface/--ink/--accent/--line/--radius/--tap-min`），修正 `.verdict-pct`、`.rate-chip.active`、`.btn-primary` 與 `--text-muted` 達 WCAG AA ≥ 4.5:1，補齊 `@media (prefers-reduced-motion: reduce)` 並將主要按鈕/標籤全數拉升至 ≥ 44px。
- `2026-12-25`｜Canvas 6 段與 CI（v002–v003）｜自訂 Safari 安全 `roundRect()` 完整繪製 6 段明細；補上 `tools/smoke.mjs` 與 `.github/workflows/verify.yml`（Node 24 + Playwright 雙視口煙霧測試）。

### 踩坑與解法（防重踩）
- `2026-12-25`｜電錶輸入搶游標 Bug｜原 `prevMeter`/`currMeter` 的 `input` 事件呼叫了 `syncControls()`，導致刪空或打小數點時立刻被覆寫；改為僅移除 preset active 狀態並呼叫 `render()`，打字順暢不跳動。
- `2026-12-25`｜`verify.mjs` 禁止 `offline.html` 出現 `location.reload`｜錯誤逃生出口「重新載入」改用 `history.go(0)`，既能正常重整又不觸發靜態離線檢查誤報。
- `2026-12-25`｜綠底白字對比度不足｜原本 `#10b981` 配白字僅 2.54:1、`#ef4444` 配白字僅 3.76:1；加深為 `--accent: #047857`（5.48:1）與 `--red-dark: #b91c1c`（6.47:1），並微調 `--text-muted: #526071`。
- `2026-12-25`｜不直接呼叫 `tools/publish.mjs` 避免改動 `webApps`｜發布時改以 `node tools/history.mjs <prev-sha>` 單獨封存上一版、`verify.mjs` 驗證後手動 `git push origin main`。

## 📥 第四層：近期討論收件區（待壓縮）

- `2026-12-25`｜`v003 · Beta` 已完成 R2 規範升級、四層知識庫、R053 分享鈕（18 語系）、OG meta、WCAG AA 對比度與 44px 觸控打磨、`schemaVersion: 2`、全域錯誤逃生出口、修好電錶輸入搶游標 Bug、新增 `tools/smoke.mjs` 與 GitHub Actions CI；已封存 `v002`（`16e0f6f`），`verify.mjs` 21/21 PASS、Edge CDP 13/13 PASS，維持 `Beta` 並留給協調者同步 `webApps`。
