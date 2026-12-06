# 榕耀元件規格
樣式在 `assets/bundle.css`，預覽在 `assets/components/<名稱>/preview.html`。色彩一律取 token。

## Alert

表單與頁面的提示框，四種狀態：`danger`（錯誤）、`success`（成功）、`warning`（警告）、`info`（說明）。底色用對應的 `*-surface`，左側 4px 色條與粗體標題用狀態色，內文用 `ink`。一定要有文字標題，不能只靠顏色傳達狀態。錯誤用 `role="alert"`，其他用 `role="status"`。

## Button

行動按鈕。用 `.rr-btn` 加 `.rr-btn--primary`（每個畫面一顆）或 `.rr-btn--secondary`。文字寫具體的下一步，例如「聊聊您的管理挑戰」。

## Card

服務步驟或重點卡片。一張卡一個重點：標籤、小標、一至兩句具體做法。以 `line` 細框分隔，不加左側色條。

## DataTable

資料表格。外框用 `border`，圓角 `radius-lg`，底色 `surface-raised`。表頭底色 `surface`、文字 `heading`，表頭下方用 `border`；列與列之間用 `line`。

每張表都要有 `caption` 說明內容，表頭用 `th scope="col"`。數字欄靠右，用等寬數字（`.rr-num`）；次要說明用 `.rr-muted`。

狀態用 `.rr-status`：圓點加文字，顏色取自狀態色，不能只用顏色表達。不用斑馬紋。

手機上外層可以橫向捲動。超過 5 欄時，改成卡片列表。課程日期、價格這類內容要以實際資料為準。

## FormField

表單欄位。每個欄位用 `.rr-field` 包起來，由上而下是 `label`、輸入元件、說明或錯誤訊息。

輸入框、下拉選單、多行文字都用 `.rr-input`：
- 高度至少 44px。
- 字級 16px，避免手機自動放大。
- 邊框 `border-strong`，底色 `surface-raised`，圓角 `radius-md`。

各種狀態：
- **滑過：** 邊框加深成 `heading`。
- **焦點：** 加 2px `focus` 外框。
- **錯誤：** 設 `aria-invalid="true"`，邊框改成 2px `danger`。下方 `.rr-error` 用文字說明要怎麼改，並用 `aria-describedby` 連到欄位。
- **停用：** 底色 `surface`，文字 `ink-muted`。

必填欄位標紅色星號，按鈕旁寫「* 為必填」。label 一律放在欄位上方，不要用 placeholder 取代 label；placeholder 只放範例。桌面版兩欄，720px 以下改單欄。送出後整張表單的結果，用「提示框」元件（Alert）顯示。

## SiteFooter

官網頁尾。亮底、深底兩個主題都固定用 `brand-midnight` 底色和 `on-dark` 文字，標誌用橫式反白版，高 44px。

版面：第一欄放標誌和一句品牌承諾，後面接 2–3 欄連結。欄標題用 `brand-sprout`，亮綠只出現在深底上，符合色彩規則。最底下用一條細線隔開版權和標語。

連結滑過時加底線，焦點外框用亮綠。720px 以下改成兩欄。電話、地址、統編這類資料以實際資料為準，還沒確認的先不要放。

## SiteNav

官網頂部導覽列，高 72px，底色 `surface`，底邊一條 `line`。左側放橫式標誌，高 40px，深色主題自動換成反白版。右側放 4–5 個主選單和一顆主要按鈕。

目前所在頁面用 `aria-current="page"` 標示：文字加粗，加 2px `brand-gold` 底線；滑鼠滑過時底線用 `border`。主要按鈕整條導覽列只放這一顆，文字寫具體的下一步。

寬度 720px 以下收起選單，改用漢堡選單；展開面板沿用同樣的連結樣式。選單超過 5 項就合併，不要讓它換行。

## SlideCover

提案與簡報的深色封面（16:9）。使用者提供標題、一句輔助說明、署名與日期。標誌用橫式反白版，直接放在 `brand-midnight` 上；標題上方的短線用 `brand-gold`。

## Tag

服務分類標籤。管理與人才用 `.rr-tag--solid`，AI 用 `.rr-tag--sprout`（小面積），其他用 `.rr-tag--outline`。使用者提供分類文字。
