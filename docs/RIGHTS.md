# RentPower 素材與授權

起始程式、通用 18 語系系統說明與建置／驗證工具來自本機 `webapp-kit` 範本（MIT 授權），保留原著作權聲明。作者筆名 `TaiOne` 僅作純文字署名，商標已依共用紀錄查核過，不再重複查核。

| 內容與來源 | 權利人與授權 | 修改與散布條件 | 聲明位置及查核日期 |
| --- | --- | --- | --- |
| 核心 UI、計算引擎、雙風格 Canvas 繪圖、文宣與設計 | TaiOne（依設計規格書與原型全新實作） | MIT License，允許修改與再散布 | `LICENSE`、`README.md`（2026-12-25） |
| 應用程式圖示 `icons/app-{180,192,512}.png` | TaiOne（`tools/icons.mjs` 純 Node.js 程式繪製） | MIT License，無外部素材 | `tools/icons.mjs`（2026-12-25） |
| 通用字型 | 裝置系統字型（`Noto Sans TC` / `PingFang TC` / `Microsoft JhengHei` / `system-ui`），未內嵌或載入外部字型檔 | 依作業系統授權 | `style.css`（2026-12-25） |
| 台電住宅表燈非時間電價費率數字 | 台灣電力公司公開費率表（政府／公用事業公開資訊事實資料：2025/10/01 現行與 2024/04 舊費率） | 僅引用費率事實數值供試算參考，未重製台電官方商標或表單圖像 | `app.js`、`README.md`（2026-12-25） |
| 租屋電費新制法規重點 | 內政部公告與《消費者保護法》第 56 條之 1 公開法規重點摘要 | 僅作一般消費資訊提醒，不構成法律意見 | `app.js`、`index.html`（2026-12-25） |
| 通用離線快取、更新、下載、歷史版本與驗證工具 | 本機 `webapp-kit`（TaiOne / MIT License） | 保留原 MIT 授權 | `LICENSE`、`sw.js`、`download.js`、`versions.js`（2026-12-25） |

## 歷史版本

`v002 · Beta` 發布前將由 `tools/history.mjs` 自動封存 `v001` 的 `offline.html` 至 `history/v001.html`，並寫入 `history/index.json`，隔離 `localStorage` 且移除所有統計與網路呼叫。

## 瀏覽統計（2026-12-25）

正式站以 [GoatCounter 計數端點](https://www.goatcounter.com/help/pixel) 統計連線瀏覽，固定路徑 `/rent-power/`，不載入第三方 JS、不傳送網址參數或任何電費輸入資料。本機預覽、離線啟動與下載單檔不統計。詳見 [隱私說明](https://www.goatcounter.com/help/privacy) 與 [使用條款](https://www.goatcounter.com/help/terms)。
